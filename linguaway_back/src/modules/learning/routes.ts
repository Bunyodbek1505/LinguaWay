import type { LearningLevel, PracticeState } from '@linguaway/shared'
import { generatePracticeReply, synthesizeSpeech, transcribeAudio } from '../../ai.js'
import { ApiError, type ApiRequest, type ApiResponse, boundedText, json, readAudio, readJson } from './http.js'
import { decideTurn, utcDay } from './mission.js'
import { isUuid, verifyTelegramInitData } from './security.js'
import { createLearningStore, liveAiEnabled, voiceEnabled } from './store.js'
import { requirePilotTester } from './pilot.js'

export type LearningRoute = 'login'|'me'|'missions'|'start'|'message'|'finish'|'transcribe'|'speech'|'progress'
export const learningPaths: Record<string, LearningRoute> = {
  '/api/auth/telegram':'login','/api/me':'me','/api/missions':'missions',
  '/api/practice/start':'start','/api/practice/message':'message','/api/practice/finish':'finish',
  '/api/speech':'speech','/api/progress':'progress',
}
const postRoutes=new Set<LearningRoute>(['login','start','message','finish','transcribe','speech'])
function requireLive() { if (!liveAiEnabled()) throw new ApiError(503,'Live AI has not been enabled') }
function requireVoice() { if (!voiceEnabled()) throw new ApiError(503,'Voice practice has not been enabled') }

// Store/provider dependencies can be replaced by local test fixtures; the deployed route never installs fixtures.
export type LearningDependencies = {
  store: typeof createLearningStore
  reply: typeof generatePracticeReply
  transcribe: typeof transcribeAudio
  speech: typeof synthesizeSpeech
}
const defaults: LearningDependencies={store:createLearningStore,reply:generatePracticeReply,transcribe:transcribeAudio,speech:synthesizeSpeech}

export async function learningHandler(req: ApiRequest,res:ApiResponse,route:LearningRoute,deps:LearningDependencies=defaults):Promise<void> {
  const method=postRoutes.has(route)?'POST':'GET'
  if (req.method!==method) {res.setHeader('Allow',method);json(res,405,{error:'Method not allowed'});return}
  try {
    const store=deps.store()
    if (route==='login') {
      const body=await readJson(req,24_576)
      const botToken=process.env.TELEGRAM_BOT_TOKEN
      if (!botToken) throw new ApiError(503,'Telegram sign-in is not configured')
      const value=boundedText(body.initData,16_384)
      const identity=verifyTelegramInitData(value,botToken)
      if (!identity) throw new ApiError(401,'Invalid or expired Telegram sign-in. Reopen the Mini App.')
      requirePilotTester(identity.telegramId)
      json(res,200,await store.login(identity.telegramId,identity.claimHash))
      return
    }
    const learner=await store.authenticate(req.headers.authorization)
    if (route==='me') {json(res,200,await store.profile(learner));return}
    if (route==='missions') {json(res,200,{mission:(await store.profile(learner)).mission});return}
    if (route==='progress') {json(res,200,await store.progress(learner.id));return}
    if (route==='start') {
      requireLive()
      const body=await readJson(req)
      if (body.level!=='A1'&&body.level!=='A2') throw new ApiError(400,'Choose A1 or A2')
      json(res,200,await store.start(learner.id,body.level as LearningLevel));return
    }
    if (route==='transcribe') {
      requireVoice()
      const file=await readAudio(req)
      await store.consume(learner.id)
      const text=(await deps.transcribe(file)).trim().slice(0,400)
      if (!text) throw new ApiError(422,'No speech detected')
      json(res,200,{text});return
    }
    const body=await readJson(req)
    const sessionId=body.sessionId
    if (!isUuid(sessionId)) throw new ApiError(400,'Invalid session id')
    const session:PracticeState=await store.session(learner.id,sessionId)
    if (route==='finish') {
      if (session.step!=='complete') throw new ApiError(409,'Complete the mission first')
      json(res,200,{session,progress:await store.progress(learner.id)});return
    }
    if (route==='speech') {
      requireVoice()
      if (!isUuid(body.messageId)) throw new ApiError(400,'Invalid message id')
      const message=session.messages.find(m=>m.id===body.messageId&&m.role==='waiter')
      if (!message) throw new ApiError(404,'Waiter message not found')
      await store.consume(learner.id)
      const audio=await deps.speech(message.text)
      res.writeHead(200,{'Content-Type':audio.contentType,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'})
      res.end(audio.bytes);return
    }
    if (route==='message') {
      requireLive()
      const requestId=body.requestId
      if (!isUuid(requestId)||!Number.isInteger(body.version)) throw new ApiError(400,'Invalid turn request')
      const input=boundedText(body.input)
      if (await store.hasRequest(session.id,requestId)) {json(res,200,await store.session(learner.id,session.id));return}
      if (body.version!==session.version) throw new ApiError(409,'Conversation updated. Reopen it to continue.')
      if (session.mission.day!==utcDay()) throw new ApiError(409,'A new daily mission is available')
      if (session.step==='complete'||session.attempts>=30) throw new ApiError(409,'Daily practice session completed or attempt limit reached')
      const decision=decideTurn(session,session.mission,input)
      await store.consume(learner.id)
      const result=await deps.reply(session,input,decision)
      const status=await store.append(learner.id,session,requestId,input,result.reply,decision,result.feedback)
      if (status!=='ok'&&status!=='duplicate') throw new ApiError(status==='not_found'?404:409,'Conversation changed. Reopen it to continue.')
      json(res,200,await store.session(learner.id,session.id));return
    }
    throw new ApiError(404,'Not found')
  } catch (err) {
    if (err instanceof ApiError) json(res,err.status,{error:err.message})
    else json(res,503,{error:'Learning service unavailable. Please try again.'})
  }
}
