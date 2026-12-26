import assert from 'node:assert/strict'
import test from 'node:test'
import { randomUUID } from 'node:crypto'
import handler,{config} from '../netlify/functions/api.ts'
import { makeNetlifyHandler } from '../linguaway_back/src/netlify-api.ts'
import { telegramWebhookFetch } from '../linguaway_back/src/telegram.ts'
import { ApiError } from '../linguaway_back/src/modules/learning/http.ts'
import { learningPaths } from '../linguaway_back/src/modules/learning/routes.ts'
import { makeSessionToken } from '../linguaway_back/src/modules/learning/security.ts'
import { missionForDay, utcDay } from '../linguaway_back/src/modules/learning/mission.ts'

const base='https://pilot.example.invalid'
const request=(path,init={})=>new Request(base+path,init)
test('Netlify native entry covers every existing API URL and keeps health/feature gates safe',async()=>{
  const expected=['/api/health','/api/telegram','/api/text','/api/transcribe',...Object.keys(learningPaths)]
  assert.deepEqual([...config.path].sort(),expected.sort())
  const health=await handler(request('/api/health'))
  assert.equal(health.status,200)
  assert.equal(health.headers.get('cache-control'),'no-store')
  assert.equal(health.headers.get('x-content-type-options'),'nosniff')
  assert.equal((await health.json()).status,'ok')
  const wrongMethod=await handler(request('/api/health',{method:'POST'}))
  assert.equal(wrongMethod.status,405)
  assert.equal(wrongMethod.headers.get('allow'),'GET')
  assert.equal((await handler(request('/api/unknown'))).status,404)
  const was=process.env.LINGUAWAY_LIVE_AI_ENABLED
  process.env.LINGUAWAY_LIVE_AI_ENABLED='false'
  try{
    assert.equal((await handler(request('/api/text',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({input:'Hello'})}))).status,503)
  }finally{if(was===undefined)delete process.env.LINGUAWAY_LIVE_AI_ENABLED;else process.env.LINGUAWAY_LIVE_AI_ENABLED=was}
})

test('Fetch function preserves auth headers, request body bytes, JSON, retry logic and WAV responses',async()=>{
  const keys=['LINGUAWAY_LIVE_AI_ENABLED','OPENAI_API_KEY','OPENAI_TEXT_MODEL','OPENAI_STT_MODEL','OPENAI_TTS_MODEL','OPENAI_TTS_VOICE']
  const before=Object.fromEntries(keys.map(k=>[k,process.env[k]]))
  process.env.LINGUAWAY_LIVE_AI_ENABLED='true'
  for(const key of keys.slice(1))process.env[key]='fixture-only'
  const owner={id:randomUUID(),level:'A1',telegram_id:'123'}
  const token=makeSessionToken(),sessionId=randomUUID(),messageId=randomUUID()
  const mission=missionForDay(utcDay(),'bistro-lunch')
  const session={id:sessionId,mission,level:'A1',step:'order',ordered:null,drink:null,accepted:0,attempts:0,version:0,messages:[{id:messageId,role:'waiter',text:'Welcome!'}]}
  let ai=0,stt=0,tts=0,rate=0,lastBytes
  const seen=new Set()
  const store={
    authenticate:async(header)=>{if(header!=='Bearer '+token)throw new ApiError(401,'Sign in');return owner},
    profile:async()=>({id:owner.id,level:'A1',liveAiEnabled:true,voiceEnabled:true,mission,progress:{xp:0,completedDays:0}}),
    start:async()=>session,session:async(id,sid)=>{if(id!==owner.id||sid!==sessionId)throw new ApiError(404,'Not found');return session},
    hasRequest:async(_session,req)=>seen.has(req),consume:async()=>{rate++},
    append:async(_owner,_session,id,input,reply,decision,feedback)=>{
      seen.add(id);Object.assign(session,{step:decision.step,ordered:decision.ordered,drink:decision.drink,accepted:1,version:1,attempts:1})
      session.messages.push({id:randomUUID(),role:'learner',text:input,feedback},{id:randomUUID(),role:'waiter',text:reply})
      return 'ok'
    },
  }
  const fn=makeNetlifyHandler({store:()=>store,reply:async()=>{ai++;return{reply:'One pasta. Choose a drink.',feedback:{correction:'Good',explanation:'Yaxshi',vocabulary:[]}}},
    transcribe:async(file)=>{stt++;lastBytes=Buffer.from(await file.arrayBuffer());assert.equal(file.type,'audio/webm');return 'Pasta please'},
    speech:async(text)=>{tts++;assert.equal(text,'Welcome!');return{bytes:Buffer.from([82,73,70,70,0,0,0,0]),contentType:'audio/wav'}},
  })
  const post=(path,body,auth=token)=>request(path,{method:'POST',headers:{'Content-Type':'application/json',...(auth?{Authorization:'Bearer '+auth}:{})},body:JSON.stringify(body)})
  try{
    assert.equal((await fn(request('/api/me'))).status,401)
    assert.equal((await fn(post('/api/practice/start',{level:'A1'}))).status,200)
    const req={sessionId,version:0,input:'Pasta please',requestId:randomUUID()}
    let reply=await fn(post('/api/practice/message',req))
    assert.equal(reply.status,200);assert.equal((await reply.json()).step,'drink')
    assert.equal((await fn(post('/api/practice/message',req))).status,200);assert.equal(ai,1)
    const binary=new Uint8Array([0,255,17,42,128])
    reply=await fn(request('/api/transcribe',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'audio/webm; codecs=opus'},body:binary}))
    assert.equal(reply.status,200);assert.equal((await reply.json()).text,'Pasta please')
    assert.deepEqual(lastBytes,Buffer.from(binary));assert.equal(stt,1)
    reply=await fn(post('/api/speech',{sessionId,messageId}))
    assert.equal(reply.headers.get('content-type'),'audio/wav')
    assert.deepEqual(Buffer.from(await reply.arrayBuffer()),Buffer.from([82,73,70,70,0,0,0,0]))
    assert.equal(tts,1);assert.equal(rate,3)
    assert.equal((await fn(post('/api/speech',{sessionId:randomUUID(),messageId}))).status,404)
    assert.equal((await fn(request('/api/transcribe',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'audio/webm'},body:new Uint8Array(4*1024*1024+1)}))).status,413)
    assert.equal(stt,1)
  }finally{
    for(const [key,value] of Object.entries(before)){if(value===undefined)delete process.env[key];else process.env[key]=value}
  }
})

test('Netlify Telegram webhook rejects before bot initialization and preserves verified update JSON',async()=>{
  const keys=['TELEGRAM_WEBHOOK_SECRET','TELEGRAM_BOT_TOKEN','MINI_APP_URL']
  const before=Object.fromEntries(keys.map(k=>[k,process.env[k]]))
  process.env.TELEGRAM_WEBHOOK_SECRET='fixture-secret'
  process.env.TELEGRAM_BOT_TOKEN='fixture-bot'
  process.env.MINI_APP_URL='https://pilot.example.invalid'
  let invoked=0
  const fixture=()=>async(req)=>{
    invoked++
    assert.equal(req.headers.get('x-telegram-bot-api-secret-token'),'fixture-secret')
    assert.equal((await req.json()).update_id,17)
    return Response.json({ok:true})
  }
  const post=(secret,body)=>request('/api/telegram',{method:'POST',headers:{'Content-Type':'application/json','X-Telegram-Bot-Api-Secret-Token':secret},body})
  try{
    assert.equal((await telegramWebhookFetch(request('/api/telegram'),fixture)).status,405)
    assert.equal((await telegramWebhookFetch(post('wrong','invalid json'),fixture)).status,401)
    assert.equal((await telegramWebhookFetch(post('fixture-secret','invalid json'),fixture)).status,400)
    assert.equal((await telegramWebhookFetch(post('fixture-secret',JSON.stringify({update_id:17,padding:'x'.repeat(300_000)})),fixture)).status,413)
    assert.equal(invoked,0)
    const result=await telegramWebhookFetch(post('fixture-secret',JSON.stringify({update_id:17})),fixture)
    assert.equal(result.status,200)
    assert.equal(result.headers.get('cache-control'),'no-store')
    assert.equal(invoked,1)
  }finally{
    for(const [key,value] of Object.entries(before)){if(value===undefined)delete process.env[key];else process.env[key]=value}
  }
})
