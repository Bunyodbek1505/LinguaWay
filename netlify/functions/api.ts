import { makeNetlifyHandler } from '../../linguaway_back/src/netlify-api.js'

// Explicit routes preserve the Mini App URLs and avoid exposing catch-all functions.
export const config={
  path:[
    '/api/health','/api/telegram','/api/text','/api/transcribe','/api/auth/telegram',
    '/api/me','/api/missions','/api/practice/start','/api/practice/message',
    '/api/practice/finish','/api/speech','/api/progress',
  ],
}
export default makeNetlifyHandler()
