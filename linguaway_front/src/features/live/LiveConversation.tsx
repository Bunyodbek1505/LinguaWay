import { useEffect, useRef, useState, type FormEvent } from 'react'
import type { PracticeState } from '@linguaway/shared'
import { menu } from '../conversation/demoMachine'
import { VoiceInput } from './VoiceInput'

export function LiveConversation({session,busy,error,voiceEnabled,onSend,onClose,onRetry,onDemo,onTranscribe,onSpeak}:{
  session:PracticeState|null;busy:boolean;error:string;voiceEnabled:boolean
  onSend:(text:string)=>Promise<boolean>;onClose:()=>void;onRetry:()=>void;onDemo:()=>void
  onTranscribe:(audio:Blob)=>Promise<string>;onSpeak:(messageId:string)=>Promise<Blob>
}){
  const [input,setInput]=useState('')
  const [audio,setAudio]=useState<{id:string;url:string}|null>(null)
  const [speaking,setSpeaking]=useState(false)
  const [speechError,setSpeechError]=useState('')
  const end=useRef<HTMLDivElement>(null)
  const audioUrl=useRef<string|null>(null)
  const alive=useRef(true)
  const speechPending=useRef(false)
  useEffect(()=>{
    alive.current=true
    return()=>{alive.current=false;if(audioUrl.current)URL.revokeObjectURL(audioUrl.current)}
  },[])
  useEffect(()=>{end.current?.scrollIntoView({block:'nearest'})},[session?.messages.length])
  const goal=session?.mission.goals.find(g=>g.step===session.step)
  const feedback=session?.messages.findLast(message=>message.feedback)?.feedback
  async function submit(event:FormEvent){
    event.preventDefault()
    const text=input.trim()
    if(!text||busy)return
    if(await onSend(text))setInput('')
  }
  async function playMessage(id:string){
    if(speechPending.current)return
    speechPending.current=true;setSpeaking(true);setSpeechError('')
    try{
      const response=await onSpeak(id)
      if(!alive.current)return
      if(audioUrl.current)URL.revokeObjectURL(audioUrl.current)
      const url=URL.createObjectURL(response);audioUrl.current=url;setAudio({id,url})
    }catch(err){if(alive.current)setSpeechError(err instanceof Error?err.message:'Speech unavailable')}
    finally{speechPending.current=false;if(alive.current)setSpeaking(false)}
  }
  return <section className="conversation" aria-label="Live restaurant conversation">
    <header className="conversation-head"><div className="avatar">M</div><div><h2>Maya</h2><p>AI waiter · Live practice</p></div>
      <button className="icon-button" type="button" onClick={onClose} aria-label="Close conversation">×</button></header>
    {!session ? <div className="live-loading"><p>{busy?'Starting your daily mission…':'Your practice is not available yet.'}</p>
      {error&&<p className="live-error" role="alert">{error}</p>}
      <button type="button" className="voice-button" disabled={busy} onClick={onRetry}>Retry</button>
      <button type="button" className="sample" onClick={onDemo}>Use local demo instead</button></div> : <>
      <div className="menu-strip" aria-label="Restaurant menu">{menu.map(item=><div key={item.name}><strong>{item.name}</strong><span>${item.price}</span></div>)}</div>
      <div className="live-mission-title">{session.mission.title} · {session.accepted}/3 goals</div>
      <div className="messages" role="log" aria-live="polite">{session.messages.map(message=><div className={'message '+message.role} key={message.id}>
        <span>{message.role==='waiter'?'Maya':'You'}</span><p>{message.text}</p>
        {message.role==='waiter'&&voiceEnabled&&<button className="listen-button" type="button" disabled={speaking||busy} onClick={()=>playMessage(message.id)}>🔊 {speaking?'Preparing…':'Listen to AI voice'}</button>}
        {audio?.id===message.id&&<audio src={audio.url} controls preload="none" aria-label="AI-generated voice"/>}
      </div>)}<div ref={end}/></div>
      {speechError&&<p className="live-error" role="alert">{speechError}</p>}
      {feedback&&<div className="feedback" role="status"><strong>AI feedback</strong>
        {feedback.correction&&<p>{feedback.correction}</p>}{feedback.explanation&&<p>{feedback.explanation}</p>}
        {feedback.vocabulary.length>0&&<p>Vocabulary: {feedback.vocabulary.join(' · ')}</p>}
      </div>}
      {error&&<div className="live-loading"><p className="live-error" role="alert">{error}</p><button type="button" className="sample" disabled={busy} onClick={onRetry}>Sync conversation</button></div>}
      {goal ? <>
        <p className="goal-hint"><strong>{goal.label}</strong> · {goal.hint}</p>
        <button type="button" className="sample" disabled={busy} onClick={()=>setInput(goal.sample)}>HELP: {goal.sample}<br/><small>{goal.sampleUz}</small></button>
        {voiceEnabled ? <VoiceInput disabled={busy} onTranscribe={onTranscribe} onText={setInput}/> : <p className="goal-hint">Voice is not enabled yet. Text practice is available.</p>}
        <form className="message-form" onSubmit={submit}><input maxLength={400} value={input} onChange={event=>setInput(event.target.value)} placeholder="Type in English…" aria-label="Your English reply"/>
          <button type="submit" disabled={busy||!input.trim()}>{busy?'Wait…':'Send'}</button></form>
      </>:<div className="completed"><p>✓ Daily mission complete! <strong>+30 XP</strong></p><p>{session.accepted}/3 goals · {session.attempts} attempts</p><p>One reward per day. Return tomorrow for another mission.</p></div>}
    </>}
  </section>
}
