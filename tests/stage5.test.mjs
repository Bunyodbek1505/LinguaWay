import assert from 'node:assert/strict'
import test from 'node:test'
import { pilotConfig, requirePilotTester } from '../linguaway_back/src/modules/learning/pilot.ts'
test('pilot allowlist fails closed and limits the total request budget',()=>{
  assert.throws(()=>pilotConfig({}),/allowlist/)
  assert.throws(()=>pilotConfig({LINGUAWAY_PILOT_TELEGRAM_IDS:'x,123'}),/allowlist/)
  assert.throws(()=>pilotConfig({LINGUAWAY_PILOT_TELEGRAM_IDS:'1,2,3,4,5,6'}),/allowlist/)
  const config=pilotConfig({LINGUAWAY_PILOT_TELEGRAM_IDS:'123, 456'})
  assert.equal(config.dailyRequests,12)
  assert.doesNotThrow(()=>requirePilotTester('123',config))
  assert.throws(()=>requirePilotTester('789',config),/private learning pilot/)
  assert.throws(()=>pilotConfig({LINGUAWAY_PILOT_TELEGRAM_IDS:'123',LINGUAWAY_PILOT_DAILY_REQUEST_LIMIT:'61'}),/limit/)
  assert.equal(pilotConfig({LINGUAWAY_PILOT_TELEGRAM_IDS:'123',LINGUAWAY_PILOT_DAILY_REQUEST_LIMIT:'6'}).dailyRequests,6)
})

import { EventEmitter } from 'node:events'
import { collectRealtimeSpeech, pcmToWav } from '../linguaway_back/src/modules/learning/realtime-speech.ts'
class FixtureSocket extends EventEmitter {
  events=[]
  closed=false
  send(event){this.events.push(event)}
  close(){this.closed=true}
}
test('Realtime speech fixture configures an out-of-band audio-only turn and packages PCM safely',async()=>{
  const socket=new FixtureSocket()
  const result=collectRealtimeSpeech(socket,'Your pasta is ready.','alloy')
  socket.emit('session.created',{})
  socket.emit('session.updated',{})
  assert.equal(socket.events[0].session.audio.output.format.rate,24000)
  assert.equal(socket.events[1].response.conversation,'none')
  assert.deepEqual(socket.events[1].response.tools,[])
  assert.equal(socket.events[1].response.max_output_tokens,1600)
  socket.emit('session.updated',{})
  assert.equal(socket.events.length,2)
  socket.emit('response.output_audio.delta',{delta:Buffer.from([1,2,3,4]).toString('base64')})
  socket.emit('response.done',{response:{status:'completed'}})
  const output=await result
  assert.equal(output.contentType,'audio/wav');assert.equal(output.bytes.subarray(0,4).toString(),'RIFF')
  assert.equal(output.bytes.readUInt32LE(24),24000);assert.equal(output.bytes.readUInt32LE(40),4)
  assert.equal(socket.closed,true)
  assert.throws(()=>pcmToWav(Buffer.from([1])),/Invalid/)
})
test('Realtime incomplete response or timeout produces no partial audio',async()=>{
  const socket=new FixtureSocket()
  const result=collectRealtimeSpeech(socket,'Test.','alloy')
  socket.emit('session.created',{});socket.emit('session.updated',{})
  socket.emit('response.output_audio.delta',{delta:'AQI='})
  socket.emit('response.done',{response:{status:'incomplete'}})
  await assert.rejects(result,/incomplete/);assert.ok(socket.closed)
  const waiting=new FixtureSocket()
  await assert.rejects(collectRealtimeSpeech(waiting,'Test.','alloy',5),/timed out/)
  assert.ok(waiting.closed)
})
