import type { IncomingMessage, ServerResponse } from 'node:http'
import { learningHandler } from '../../linguaway_back/src/modules/learning/routes.js'
export default function handler(req: IncomingMessage,res:ServerResponse) {
  return learningHandler(req,res,'message')
}
