import type { IncomingMessage, ServerResponse } from 'node:http'
import { aiHandler } from '../linguaway_back/src/api-ai.js'

export default function handler(req: IncomingMessage, res: ServerResponse) {
  return aiHandler(req, res, 'transcribe')
}
