import assert from 'node:assert/strict'
import test from 'node:test'
import { createHmac, randomUUID } from 'node:crypto'
import { createServer } from 'node:http'
import { verifyTelegramInitData, digest, makeSessionToken, isSessionToken } from '../linguaway_back/src/modules/learning/security.ts'
import { missionForDay, decideTurn, utcDay, acceptedGoals } from '../linguaway_back/src/modules/learning/mission.ts'
import { ApiError } from '../linguaway_back/src/modules/learning/http.ts'
import { learningHandler, learningPaths } from '../linguaway_back/src/modules/learning/routes.ts'

const testToken='synthetic-telegram-token-for-unit-tests'
function signedInitData(id=123456,seconds=Math.floor(Date.now()/1000)){
  const params=new URLSearchParams({auth_date:String(seconds),user:JSON.stringify({id,first_name:'Test'}),query_id:'synthetic'})
  const check=[...params.entries()].sort(([a],[b])=>a<b?-1:a>b?1:0).map(([k,v])=>k+'='+v).join('\n')
  const key=createHmac('sha256','WebAppData').update(testToken).digest()
  params.set('hash',createHmac('sha256',key).update(check).digest('hex'))
  return params.toString()
}

test('Telegram sign-in validates HMAC, freshness, duplication and identity',()=>{
  const now=Date.now(),valid=signedInitData(42,Math.floor(now/1000))
  const result=verifyTelegramInitData(valid,testToken,now)
  assert.equal(result.telegramId,'42')
  assert.equal(result.claimHash.length,64)
  assert.equal(verifyTelegramInitData(valid.replace('42','43'),testToken,now),null)
  assert.equal(verifyTelegramInitData(valid+'&auth_date=1',testToken,now),null)
  assert.equal(verifyTelegramInitData(valid,'wrong',now),null)
  assert.equal(verifyTelegramInitData(signedInitData(42,Math.floor(now/1000)-601),testToken,now),null)
  assert.equal(verifyTelegramInitData(signedInitData(42,Math.floor(now/1000)+61),testToken,now),null)
  assert.equal(verifyTelegramInitData(signedInitData(-1),testToken,now),null)
  const token=makeSessionToken()
  assert.ok(isSessionToken(token))
  assert.notEqual(token,makeSessionToken())
  assert.equal(digest(token).length,64)
})

test('daily mission rotates, checks required items and never allows skipped steps',()=>{
  const days=['2026-12-26','2026-12-27','2026-12-28'].map(day=>missionForDay(day))
  assert.equal(new Set(days.map(m=>m.key)).size,3)
  const mission=missionForDay('2026-12-26','salad-water')
  const initial={step:'order',ordered:null,drink:null}
  assert.equal(decideTurn(initial,mission,'Could I have the bill?').step,'order')
  assert.equal(decideTurn(initial,mission,"I don't want salad").step,'order')
  assert.equal(decideTurn(initial,mission,'pasta please').step,'order')
  const meal=decideTurn(initial,mission,'Salad please')
  assert.equal(meal.step,'drink')
  assert.equal(decideTurn(meal,mission,'Tea please').step,'drink')
  const drink=decideTurn(meal,mission,'Water please')
  const finish=decideTurn(drink,mission,'Could I have the bill please?')
  assert.equal(finish.step,'complete')
  assert.equal(finish.total,9)
  assert.equal(acceptedGoals(finish.step),3)
  assert.equal(decideTurn(finish,mission,'Bill please').advanced,false)
})

test('HTTP route enforces auth, feature gates, ownership, request retry and voice restrictions using test fixtures',async()=>{
  process.env.TELEGRAM_BOT_TOKEN=testToken
  process.env.LINGUAWAY_PILOT_TELEGRAM_IDS='123456'
  process.env.OPENAI_API_KEY='fixture-not-a-real-key'
  process.env.OPENAI_TEXT_MODEL='fixture'
  process.env.OPENAI_STT_MODEL='fixture'
  process.env.OPENAI_TTS_MODEL='fixture'
  process.env.OPENAI_TTS_VOICE='fixture'
  process.env.LINGUAWAY_LIVE_AI_ENABLED='true'
  const learner={id:randomUUID(),level:'A1'}
  const other={id:randomUUID(),level:'A1'}
  const token=makeSessionToken(),otherToken=makeSessionToken()
  const mission=missionForDay(utcDay(),'bistro-lunch')
  const session={id:randomUUID(),mission,level:'A1',step:'order',ordered:null,drink:null,accepted:0,attempts:0,version:0,messages:[{id:randomUUID(),role:'waiter',text:'Welcome!'}]}
  const requests=new Set(),claims=new Set()
  let providerCalls=0,voiceCalls=0
  const progress=()=>({xp:session.step==='complete'?30:0,completedDays:session.step==='complete'?1:0})
  const profile=()=>({...learner,liveAiEnabled:true,voiceEnabled:true,progress:progress(),mission})
  const store={
    login:async(id,claim)=>{if(claims.has(claim))throw new ApiError(409,'Replay');claims.add(claim);return{token,expiresAt:new Date().toISOString(),learner:profile()}},
    authenticate:async(header)=>{if(header==='Bearer '+token)return learner;if(header==='Bearer '+otherToken)return other;throw new ApiError(401,'Sign in')},
    profile:async()=>profile(),progress:async()=>progress(),consume:async()=>{},
    start:async()=>session,
    session:async(id,sid)=>{if(id!==learner.id||sid!==session.id)throw new ApiError(404,'Not found');return session},
    hasRequest:async(_sid,key)=>requests.has(key),
    append:async(_learner,_session,key,text,reply,decision,feedback)=>{
      requests.add(key);session.messages.push({id:randomUUID(),role:'learner',text,feedback},{id:randomUUID(),role:'waiter',text:reply})
      Object.assign(session,{step:decision.step,ordered:decision.ordered,drink:decision.drink,accepted:acceptedGoals(decision.step),version:session.version+1,attempts:session.attempts+1})
      return 'ok'
    },
  }
  const deps={store:()=>store,reply:async(_state,_input,decision)=>{providerCalls++;return{reply:decision.outcome,feedback:{correction:'Good',explanation:'Yaxshi',vocabulary:['bill']}}},
    transcribe:async()=>{voiceCalls++;return 'Salad please'},speech:async()=>{voiceCalls++;return {bytes:Buffer.from([1,2,3]),contentType:'audio/wav'}}}
  const server=createServer((req,res)=>learningHandler(req,res,req.url==='/api/transcribe'?'transcribe':learningPaths[req.url],deps))
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  const base='http://127.0.0.1:'+server.address().port
  const send=async(path,body,auth=token)=>fetch(base+path,{method:body===undefined?'GET':'POST',headers:{...(auth?{Authorization:'Bearer '+auth}:{}),...(body?{'Content-Type':'application/json'}:{})},body:body===undefined?undefined:JSON.stringify(body)})
  try{
    assert.equal((await send('/api/me',undefined,null)).status,401)
    const invalid=await send('/api/auth/telegram',{initData:'bad'},null)
    assert.equal(invalid.status,401)
    assert.equal((await send('/api/auth/telegram',{initData:signedInitData(777)},null)).status,403)
    const initData=signedInitData()
    assert.equal((await send('/api/auth/telegram',{initData},null)).status,200)
    assert.equal((await send('/api/auth/telegram',{initData},null)).status,409)
    process.env.LINGUAWAY_LIVE_AI_ENABLED='false'
    assert.equal((await send('/api/practice/start',{level:'A1'})).status,503)
    process.env.LINGUAWAY_LIVE_AI_ENABLED='true'
    assert.equal((await send('/api/practice/start',{level:'B2'})).status,400)
    assert.equal((await send('/api/practice/start',{level:'A1'})).status,200)
    const requestId=randomUUID(),first={sessionId:session.id,requestId,version:0,input:'Pasta please'}
    assert.equal((await send('/api/practice/message',first,otherToken)).status,404)
    assert.equal(providerCalls,0)
    let response=await send('/api/practice/message',first)
    assert.equal(response.status,200);assert.equal((await response.json()).step,'drink')
    assert.equal((await send('/api/practice/message',first)).status,200)
    assert.equal(providerCalls,1)
    assert.equal((await send('/api/practice/message',{...first,requestId:randomUUID()})).status,409)
    for(const input of ['Tea please','Bill please']){
      response=await send('/api/practice/message',{sessionId:session.id,requestId:randomUUID(),version:session.version,input})
      assert.equal(response.status,200)
    }
    assert.equal(providerCalls,3)
    response=await send('/api/practice/finish',{sessionId:session.id})
    assert.equal((await response.json()).progress.xp,30)
    assert.equal((await send('/api/practice/finish',{sessionId:session.id},otherToken)).status,404)
    assert.equal((await send('/api/speech',{sessionId:session.id,messageId:session.messages[1].id})).status,404)
    const audio=await send('/api/speech',{sessionId:session.id,messageId:session.messages[0].id})
    assert.equal(audio.headers.get('Content-Type'),'audio/wav')
    assert.equal((await audio.arrayBuffer()).byteLength,3)
    const stt=await fetch(base+'/api/transcribe',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'audio/webm'},body:Buffer.from([1,2,3])})
    assert.equal((await stt.json()).text,'Salad please')
    assert.equal(voiceCalls,2)
    const jsonAudio=await send('/api/transcribe',{audio:'invalid'})
    assert.equal(jsonAudio.status,415)
  }finally{
    await new Promise(resolve=>server.close(resolve))
    for(const key of ['TELEGRAM_BOT_TOKEN','LINGUAWAY_PILOT_TELEGRAM_IDS','OPENAI_API_KEY','OPENAI_TEXT_MODEL','OPENAI_STT_MODEL','OPENAI_TTS_MODEL','OPENAI_TTS_VOICE','LINGUAWAY_LIVE_AI_ENABLED'])delete process.env[key]
  }
})
