import { createServer } from 'node:http'
import { dispatchApi } from './api-dispatch.js'
import { telegramWebhook } from './telegram.js'

const port=Number(process.env.PORT||3001)
createServer(async(req,res)=>{
  const path=new URL(req.url||'/','http://localhost').pathname
  try{
    if(path==='/api/telegram') await telegramWebhook(req,res)
    else await dispatchApi(path,req,res)
  }catch{
    if(!res.headersSent)res.writeHead(503,{'Content-Type':'application/json','Cache-Control':'no-store'}).end(JSON.stringify({error:'Service unavailable'}))
    else res.end()
  }
}).listen(port,'127.0.0.1',()=>console.log(`Backend: http://127.0.0.1:${port}`))
