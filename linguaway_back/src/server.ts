import { createServer } from 'node:http'
import { health } from './health.js'
import { telegramWebhook } from './telegram.js'
import { aiHandler } from './api-ai.js'
import { learningHandler, learningPaths } from './modules/learning/routes.js'

const port = Number(process.env.PORT || 3001)
createServer(async (req, res) => {
  const path = new URL(req.url || '/', 'http://localhost').pathname
  if (path === '/api/health' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(health()))
  } else if (path === '/api/telegram') {
    await telegramWebhook(req, res)
  } else if (path === '/api/text' || path === '/api/transcribe') {
    await aiHandler(req, res, path === '/api/text' ? 'text' : 'transcribe')
  } else if (Object.hasOwn(learningPaths,path)) {
    await learningHandler(req,res,learningPaths[path])
  } else {
    res.writeHead(404).end()
  }
}).listen(port, '127.0.0.1', () => console.log(`Backend: http://127.0.0.1:${port}`))
