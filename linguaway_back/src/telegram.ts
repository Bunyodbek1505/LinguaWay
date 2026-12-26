import { Bot, webhookCallback } from 'grammy'
import { timingSafeEqual } from 'node:crypto'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { fromWebRequest } from './web-http.js'
import { ApiError, readJson } from './modules/learning/http.js'

let nodeHandler: ((req:IncomingMessage,res:ServerResponse)=>Promise<void>)|undefined
let webHandler: ((req:Request)=>Promise<Response>)|undefined

export function requireHttpsUrl(value:string|undefined):string{
  if(!value)throw new Error('MINI_APP_URL is required')
  const url=new URL(value)
  if(url.protocol!=='https:'||url.username||url.password)throw new Error('MINI_APP_URL must be an HTTPS URL without credentials')
  return url.toString()
}
export function requireWebhookSecret(value:string|undefined):string{
  if(!value||!(/^[A-Za-z0-9_-]{1,256}$/.test(value)))throw new Error('TELEGRAM_WEBHOOK_SECRET must contain 1–256 URL-safe characters')
  return value
}
function validSecret(header:string|string[]|null|undefined,secret:string){
  if(typeof header!=='string')return false
  const a=Buffer.from(header),b=Buffer.from(secret)
  return a.length===b.length&&timingSafeEqual(a,b)
}
function configuredBot(){
  const token=process.env.TELEGRAM_BOT_TOKEN
  if(!token)throw new Error('Bot is not configured')
  const url=requireHttpsUrl(process.env.MINI_APP_URL)
  const bot=new Bot(token)
  bot.command('start',async ctx=>{
    if(ctx.chat.type!=='private')return
    await ctx.reply('LinguaWay ga xush kelibsiz!',{
      reply_markup:{keyboard:[[{text:'LinguaWay ni ochish',web_app:{url}}]],resize_keyboard:true},
    })
  })
  return bot
}
function makeWebHandler(secretToken:string){
  return webHandler??=webhookCallback(configuredBot(),'std/http',{secretToken})
}
export async function telegramWebhookFetch(request:Request,createHandler=makeWebHandler):Promise<Response>{
  const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}
  if(request.method!=='POST')return new Response(null,{status:405,headers:{...headers,Allow:'POST'}})
  try{
    const secret=requireWebhookSecret(process.env.TELEGRAM_WEBHOOK_SECRET)
    // Reject before grammY's bot.init or any external Telegram call.
    if(!validSecret(request.headers.get('x-telegram-bot-api-secret-token'),secret))return new Response(null,{status:401,headers})
    if(!process.env.TELEGRAM_BOT_TOKEN||!process.env.MINI_APP_URL)return new Response('Telegram configuration is incomplete',{status:503,headers})
    requireHttpsUrl(process.env.MINI_APP_URL)
    const update=await readJson(fromWebRequest(request),256*1024)
    if(!Number.isSafeInteger(update.update_id)||Number(update.update_id)<0)throw new ApiError(400,'Invalid Telegram update')
    const sanitized=new Request(request.url,{method:'POST',headers:{'Content-Type':'application/json','x-telegram-bot-api-secret-token':secret},body:JSON.stringify(update)})
    const response=await createHandler(secret)(sanitized)
    const resultHeaders=new Headers(response.headers)
    for(const [key,value] of Object.entries(headers))resultHeaders.set(key,value)
    return new Response(response.body,{status:response.status,headers:resultHeaders})
  }catch(err){
    if(err instanceof ApiError)return new Response(err.message,{status:err.status,headers})
    return new Response('Webhook unavailable',{status:503,headers})
  }
}
export async function telegramWebhook(req:IncomingMessage,res:ServerResponse):Promise<void>{
  res.setHeader('Cache-Control','no-store')
  if(req.method!=='POST'){res.writeHead(405,{Allow:'POST'}).end();return}
  try{
    const secretToken=requireWebhookSecret(process.env.TELEGRAM_WEBHOOK_SECRET)
    if(!validSecret(req.headers['x-telegram-bot-api-secret-token'],secretToken)){res.writeHead(401).end();return}
    nodeHandler??=webhookCallback(configuredBot(),'https',{secretToken})
  }catch{res.writeHead(503).end('Telegram configuration is incomplete');return}
  try{await nodeHandler(req,res)}
  catch{if(!res.headersSent)res.writeHead(500).end('Webhook failed');else res.end()}
}
