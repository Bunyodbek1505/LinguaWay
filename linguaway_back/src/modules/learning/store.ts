import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { LearningLevel, LearningFeedback, LearnerProfile, LearningProgress, PracticeState, PracticeStep, PracticeMessage } from '@linguaway/shared'
import { ApiError } from './http.js'
import { acceptedGoals, greeting, missionForDay, utcDay, type TurnDecision } from './mission.js'
import { digest, isSessionToken, makeSessionToken } from './security.js'
import { pilotConfig, requirePilotTester, type PilotConfig } from './pilot.js'

interface Learner { id: string; level: LearningLevel; telegram_id: string }
interface SessionRow {
  id: string; learner_id: string; mission_id: string; day: string; level: LearningLevel
  step: PracticeStep; ordered: string | null; drink: string | null; attempts: number; version: number
}
interface MessageRow { id: string; role: 'learner' | 'waiter'; text: string; turn: number; request_id: string | null }
interface FeedbackRow extends LearningFeedback { message_id: string }
export type TurnResult = 'ok' | 'duplicate' | 'conflict' | 'not_found' | 'expired' | 'closed' | 'invalid'

export const authConfigured = () => process.env.LINGUAWAY_TELEGRAM_AUTH_ENABLED === 'true'
export const liveAiEnabled = () => process.env.LINGUAWAY_LIVE_AI_ENABLED === 'true' && !!process.env.OPENAI_API_KEY && !!process.env.OPENAI_TEXT_MODEL
export const voiceEnabled = () => liveAiEnabled() && !!process.env.OPENAI_STT_MODEL && !!process.env.OPENAI_TTS_MODEL && !!process.env.OPENAI_TTS_VOICE
function dbError(): never { throw new ApiError(503,'Learning database unavailable') }

export function createLearningStore() {
  if (!authConfigured()) throw new ApiError(503,'Telegram sign-in is not enabled yet')
  const url = process.env.SUPABASE_URL
  const secret = process.env.SUPABASE_SECRET_KEY
  if (!url || !secret) throw new ApiError(503,'Learning database is not configured')
  const db = createClient(url,secret,{ auth:{ persistSession:false,autoRefreshToken:false } })
  return new LearningStore(db,pilotConfig())
}

export class LearningStore {
  constructor(private readonly db: SupabaseClient, private readonly pilot: PilotConfig) {}

  async learner(id: string): Promise<Learner> {
    const { data,error } = await this.db.from('learners').select('id,level,telegram_id').eq('id',id).maybeSingle()
    if (error) dbError()
    if (!data) throw new ApiError(401,'Session expired')
    const learner=data as Learner
    requirePilotTester(learner.telegram_id,this.pilot)
    return learner
  }
  async login(telegramId: string, claimHash: string) {
    requirePilotTester(telegramId,this.pilot)
    const token = makeSessionToken()
    const expiresAt = new Date(Date.now()+12*60*60*1000).toISOString()
    const { data,error } = await this.db.rpc('learning_login',{
      p_telegram_id:telegramId,p_claim_hash:claimHash,p_token_hash:digest(token),p_expires:expiresAt,
    })
    if (error) dbError()
    if (!data) throw new ApiError(409,'Telegram sign-in was already used. Reopen the Mini App.')
    return { token,expiresAt,learner:await this.profile(await this.learner(String(data))) }
  }
  async authenticate(header: string | undefined): Promise<Learner> {
    const token = /^Bearer (\S+)$/i.exec(header ?? '')?.[1] ?? ''
    if (!isSessionToken(token)) throw new ApiError(401,'Sign in through Telegram')
    const { data,error } = await this.db.from('auth_sessions').select('learner_id').eq('token_hash',digest(token))
      .gt('expires_at',new Date().toISOString()).maybeSingle()
    if (error) dbError()
    if (!data) throw new ApiError(401,'Session expired. Reopen Telegram.')
    return this.learner(data.learner_id as string)
  }
  async progress(learnerId: string): Promise<LearningProgress> {
    const { data,error } = await this.db.rpc('learning_progress',{ p_learner:learnerId })
    if (error || !data) dbError()
    return data as LearningProgress
  }
  async profile(learner: Learner): Promise<LearnerProfile> {
    return { id:learner.id,level:learner.level,liveAiEnabled:liveAiEnabled(),voiceEnabled:voiceEnabled(),
      progress:await this.progress(learner.id),mission:missionForDay(utcDay()) }
  }
  async consume(learnerId: string) {
    const {data,error} = await this.db.rpc('learning_consume_pilot_request',{ p_learner:learnerId,p_daily_cap:this.pilot.dailyRequests })
    if (error) dbError()
    if (!data) throw new ApiError(429,'Practice limit reached. Try later.')
  }
  async start(learnerId: string,level: LearningLevel) {
    const mission = missionForDay(utcDay())
    const {data,error} = await this.db.rpc('learning_start',{
      p_learner:learnerId,p_day:mission.day,p_mission:mission.key,p_level:level,p_greeting:greeting(level,mission),
    })
    if (error || !data) dbError()
    return this.session(learnerId,String(data))
  }
  async session(learnerId: string,sessionId: string): Promise<PracticeState> {
    const {data,error} = await this.db.from('practice_sessions').select('*')
      .eq('id',sessionId).eq('learner_id',learnerId).maybeSingle()
    if (error) dbError()
    if (!data) throw new ApiError(404,'Practice session not found')
    const row = data as SessionRow
    const { data:raw,error:messageError } = await this.db.from('messages').select('id,role,text,turn,request_id')
      .eq('session_id',row.id).order('turn',{ascending:true}).order('role',{ascending:true})
    if (messageError || !raw) dbError()
    const messages = raw as MessageRow[]
    const ids = messages.filter(m=>m.role==='learner').map(m=>m.id)
    let feedback: FeedbackRow[] = []
    if (ids.length) {
      const {data:rows,error:feedbackError}=await this.db.from('feedback')
        .select('message_id,correction,explanation,vocabulary').in('message_id',ids)
      if (feedbackError || !rows) dbError()
      feedback = rows as FeedbackRow[]
    }
    const mapped: PracticeMessage[] = messages.map(m=>{
      const f = feedback.find(item=>item.message_id===m.id)
      return { id:m.id,role:m.role,text:m.text,...(f?{feedback:{correction:f.correction,explanation:f.explanation,vocabulary:f.vocabulary}}:{}) }
    })
    return { id:row.id,mission:missionForDay(row.day,row.mission_id),level:row.level,step:row.step,ordered:row.ordered,
      drink:row.drink,accepted:acceptedGoals(row.step),attempts:row.attempts,version:row.version,messages:mapped }
  }
  async hasRequest(sessionId: string,requestId: string) {
    // Only after the caller has verified session ownership.
    const {data,error} = await this.db.from('messages').select('id').eq('session_id',sessionId).eq('request_id',requestId).maybeSingle()
    if (error) dbError()
    return !!data
  }
  async append(learnerId:string,session:PracticeState,requestId:string,input:string,reply:string,decision:TurnDecision,feedback:LearningFeedback):Promise<TurnResult> {
    const {data,error}=await this.db.rpc('learning_append_turn',{
      p_learner:learnerId,p_session:session.id,p_request:requestId,p_version:session.version,p_input:input,p_reply:reply,
      p_step:decision.step,p_ordered:decision.ordered,p_drink:decision.drink,
      p_correction:feedback.correction,p_explanation:feedback.explanation,p_vocabulary:feedback.vocabulary,
    })
    if (error || !data) dbError()
    return data as TurnResult
  }
}
