import type { LearnerProfile, LearningProgress, LoginResponse, PracticeState, LearningLevel } from '@linguaway/shared'

type TelegramApp = { initData?: string; ready?: () => void; expand?: () => void }
declare global { interface Window { Telegram?: { WebApp?: TelegramApp } } }
const tokenKey='linguaway.session.v1'
export class LearningApiError extends Error {
  readonly status:number
  constructor(status:number,message:string) {super(message);this.status=status}
}
async function initBinding(initData:string){
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(initData))
  return Array.from(new Uint8Array(bytes),byte=>byte.toString(16).padStart(2,'0')).join('')
}
function savedToken(binding:string) {
  try {
    const saved=JSON.parse(sessionStorage.getItem(tokenKey)??'null') as {token?:unknown;binding?:unknown}|null
    return saved?.binding===binding&&typeof saved.token==='string'?saved.token:null
  } catch {return null}
}
function saveToken(token:string|null,binding?:string) {
  try {if(token&&binding) sessionStorage.setItem(tokenKey,JSON.stringify({token,binding})); else sessionStorage.removeItem(tokenKey)} catch { /* in-memory session remains usable */ }
}

async function call(path:string,token?:string,body?:object|Blob):Promise<Response> {
  const headers=new Headers()
  if (token) headers.set('Authorization','Bearer '+token)
  if (body) headers.set('Content-Type',body instanceof Blob ? body.type : 'application/json')
  const response=await fetch(path,{method:body?'POST':'GET',headers,body:body instanceof Blob ? body : body ? JSON.stringify(body):undefined,
    cache:'no-store',credentials:'same-origin'})
  if (!response.ok) {
    const result=await response.json().catch(()=>null) as {error?:string}|null
    if (response.status===401) saveToken(null)
    throw new LearningApiError(response.status,result?.error??'Request failed. Try again.')
  }
  return response
}
async function data<T>(path:string,token?:string,body?:object|Blob):Promise<T> {
  return (await call(path,token,body)).json() as Promise<T>
}
export type LiveAuth={token:string;learner:LearnerProfile}
let exchange:Promise<LiveAuth|null>|null=null
export function connectTelegram():Promise<LiveAuth|null> {
  // React StrictMode and concurrent mounts share the one-time signed login exchange.
  if (exchange) return exchange
  exchange=(async()=>{
    const webApp=window.Telegram?.WebApp
    webApp?.ready?.()
    webApp?.expand?.()
    // A saved token is only reused for the same Telegram launch payload.
    // A different account/reopened launch must pass server validation again.
    if(!webApp?.initData){saveToken(null);return null}
    const binding=await initBinding(webApp.initData)
    const saved=savedToken(binding)
    if(saved){
      try {return {token:saved,learner:await data<LearnerProfile>('/api/me',saved)}}
      catch(error){if(!(error instanceof LearningApiError)||error.status!==401)throw error}
    }
    saveToken(null)
    const response=await data<LoginResponse>('/api/auth/telegram',undefined,{initData:webApp.initData})
    saveToken(response.token,binding)
    return {token:response.token,learner:response.learner}
  })().finally(()=>{exchange=null})
  return exchange
}
export const startPractice=(token:string,level:LearningLevel)=>data<PracticeState>('/api/practice/start',token,{level})
export const sendPractice=(token:string,session:PracticeState,input:string,requestId:string)=>
  data<PracticeState>('/api/practice/message',token,{sessionId:session.id,version:session.version,input,requestId})
export const finishPractice=(token:string,sessionId:string)=>
  data<{session:PracticeState;progress:LearningProgress}>('/api/practice/finish',token,{sessionId})
export const transcribe=(token:string,audio:Blob)=>data<{text:string}>('/api/transcribe',token,audio)
export async function speak(token:string,sessionId:string,messageId:string){
  const response=await call('/api/speech',token,{sessionId,messageId})
  return response.blob()
}
