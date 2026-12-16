import type { IncomingMessage, ServerResponse } from 'node:http'
import { health } from '../linguaway_back/src/health.js'

export default function handler(req: IncomingMessage, res: ServerResponse): void {
  if (req.method !== 'GET') {
    res.writeHead(405, { Allow: 'GET' }).end()
    return
  }
  res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(health()))
}
