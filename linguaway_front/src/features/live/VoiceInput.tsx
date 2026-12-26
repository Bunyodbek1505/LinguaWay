import { useEffect, useRef, useState } from 'react'

export function VoiceInput({disabled,onTranscribe,onText}:{
  disabled:boolean;onTranscribe:(audio:Blob)=>Promise<string>;onText:(text:string)=>void
}){
  const [recording,setRecording]=useState(false)
  const [working,setWorking]=useState(false)
  const [error,setError]=useState('')
  const recorder=useRef<MediaRecorder|null>(null)
  const stream=useRef<MediaStream|null>(null)
  const timer=useRef<ReturnType<typeof setTimeout>|null>(null)
  const alive=useRef(true)
  const busy=useRef(false)
  useEffect(()=>{
    alive.current=true
    return()=>{
      alive.current=false
      if(timer.current)clearTimeout(timer.current)
      if(recorder.current?.state==='recording')recorder.current.stop()
      stream.current?.getTracks().forEach(track=>track.stop())
    }
  },[])
  function stop(){
    if(timer.current)clearTimeout(timer.current)
    if(recorder.current?.state==='recording')recorder.current.stop()
    stream.current?.getTracks().forEach(track=>track.stop())
  }
  async function start(){
    if(busy.current||disabled)return
    setError('');busy.current=true;setWorking(true)
    if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==='undefined'){
      setError('Microphone recording is unavailable in this browser. You can type instead.');busy.current=false;setWorking(false);return
    }
    try{
      const media=await navigator.mediaDevices.getUserMedia({audio:true})
      if(!alive.current){media.getTracks().forEach(track=>track.stop());return}
      stream.current=media
      const supported=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus'].find(type=>MediaRecorder.isTypeSupported(type))
      const capture=supported?new MediaRecorder(media,{mimeType:supported}):new MediaRecorder(media)
      recorder.current=capture
      const chunks:Blob[]=[]
      capture.ondataavailable=event=>{if(event.data.size)chunks.push(event.data)}
      capture.onerror=()=>{
        stop();chunks.length=0
        if(alive.current){setError('Recording failed. Try typing instead.');setWorking(false);setRecording(false)}
        busy.current=false
      }
      capture.onstop=async()=>{
        if(timer.current)clearTimeout(timer.current)
        media.getTracks().forEach(track=>track.stop())
        recorder.current=null;stream.current=null
        if(!alive.current)return
        setRecording(false);setWorking(true)
        try{
          const blob=new Blob(chunks,{type:capture.mimeType||chunks[0]?.type||'audio/webm'})
          if(!blob.size||blob.size>4*1024*1024)throw new Error('Recording is empty or too large')
          const result=await onTranscribe(blob)
          if(alive.current)onText(result)
        }catch(err){if(alive.current)setError(err instanceof Error?err.message:'Transcription failed')}
        finally{busy.current=false;if(alive.current)setWorking(false)}
      }
      capture.start()
      setRecording(true);setWorking(false)
      timer.current=setTimeout(stop,20_000)
    }catch(err){
      stream.current?.getTracks().forEach(track=>track.stop())
      if(alive.current){setRecording(false);setWorking(false);setError(err instanceof Error?err.message:'Microphone permission denied')}
      busy.current=false
    }
  }
  return <div className="voice-controls">
    <p>Voice is optional. Recording is sent for transcription only; raw recordings are not saved by LinguaWay. Review the text before sending.</p>
    <button className="voice-button" disabled={disabled||working} type="button" onClick={recording?stop:start}>
      {recording?'■ Stop recording':working?'Transcribing…':'🎙 Record (20 sec max)'}
    </button>
    {error&&<p className="live-error" role="alert">{error}</p>}
  </div>
}
