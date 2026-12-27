import { useEffect, useRef, useState } from 'react'
import type { LearningLevel, PracticeState } from '@linguaway/shared'
import { connectTelegram, finishPractice, sendPractice, speak, startPractice, transcribe, type LiveAuth } from './client'

const errorText=(error:unknown)=>error instanceof Error ? error.message : 'Something went wrong. Try again.'
type Retry={sessionId:string;version:number;input:string;requestId:string}
export function useLiveLearning(){
  const [auth,setAuth]=useState<LiveAuth|null>(null)
  const [authStatus,setAuthStatus]=useState<'checking'|'guest'|'ready'|'unavailable'>('checking')
  const [authError,setAuthError]=useState('')
  const [session,setSession]=useState<PracticeState|null>(null)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const pending=useRef(false)
  const retry=useRef<Retry|null>(null)

  useEffect(()=>{
    let alive=true
    connectTelegram().then(result=>{
      if(!alive)return
      setAuth(result)
      setAuthStatus(result?'ready':'guest')
    }).catch(err=>{
      if(!alive)return
      setAuthStatus('unavailable');setAuthError(errorText(err))
    })
    return ()=>{alive=false}
  },[])

  async function syncProgress(current:LiveAuth,currentSession:PracticeState){
    if(currentSession.step!=='complete')return
    try{
      const result=await finishPractice(current.token,currentSession.id)
      setAuth(previous=>previous?{...previous,learner:{...previous.learner,progress:result.progress}}:previous)
    }catch{setError('Mission completed. Reopen the conversation to refresh saved XP.')}
  }

  async function begin(level:LearningLevel){
    if(!auth||pending.current)return
    pending.current=true;setBusy(true);setError('')
    try{
      const result=await startPractice(auth.token,level)
      retry.current=null;setSession(result)
      await syncProgress(auth,result)
    }catch(err){setError(errorText(err))}
    finally{pending.current=false;setBusy(false)}
  }

  async function send(input:string):Promise<boolean>{
    if(!auth||!session||pending.current)return false
    pending.current=true;setBusy(true);setError('')
    try{
      const prior=retry.current
      const requestId=prior?.sessionId===session.id && prior.version===session.version && prior.input===input
        ? prior.requestId : crypto.randomUUID()
      retry.current={sessionId:session.id,version:session.version,input,requestId}
      const result=await sendPractice(auth.token,session,input,requestId)
      retry.current=null;setSession(result);await syncProgress(auth,result)
      return true
    }catch(err){setError(errorText(err));return false}
    finally{pending.current=false;setBusy(false)}
  }
  return {auth,authStatus,authError,session,busy,error,begin,send,
    transcribe:async(audio:Blob)=>{
      if(!auth)throw new Error('Sign in for voice practice')
      return (await transcribe(auth.token,audio)).text
    },
    speak:async(messageId:string)=>{
      if(!auth||!session)throw new Error('Conversation unavailable')
      return speak(auth.token,session.id,messageId)
    },
  }
}
