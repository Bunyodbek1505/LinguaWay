import { dispatchApi } from './api-dispatch.js'
import { type LearningDependencies } from './modules/learning/routes.js'
import { telegramWebhookFetch } from './telegram.js'
import { FetchResponseWriter, fromWebRequest } from './web-http.js'

/** Native Fetch handler. Only the transport changes; the authenticated API is shared. */
export function makeNetlifyHandler(deps?:LearningDependencies){
  return async(request:Request):Promise<Response>=>{
    try{
      const path=new URL(request.url).pathname
      if(path==='/api/telegram')return telegramWebhookFetch(request)
      const writer=new FetchResponseWriter()
      await dispatchApi(path,fromWebRequest(request),writer,deps)
      return writer.toResponse()
    }catch{
      return Response.json({error:'Service unavailable'},{status:503,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}})
    }
  }
}
