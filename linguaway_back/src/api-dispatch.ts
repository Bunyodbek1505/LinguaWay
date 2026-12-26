import { aiHandler } from './api-ai.js'
import { health } from './health.js'
import { json, type ApiRequest, type ApiResponse } from './modules/learning/http.js'
import { learningHandler, learningPaths, type LearningDependencies } from './modules/learning/routes.js'

/** Application routing stays identical across the local Node server and Netlify. */
export async function dispatchApi(path:string,req:ApiRequest,res:ApiResponse,deps?:LearningDependencies) {
  if(path==='/api/health'){
    if(req.method!=='GET'){res.setHeader('Allow','GET');json(res,405,{error:'Method not allowed'});return}
    json(res,200,health());return
  }
  if(path==='/api/transcribe'&&/^Bearer lw_/i.test(req.headers.authorization??'')){
    await learningHandler(req,res,'transcribe',deps);return
  }
  if(path==='/api/text'||path==='/api/transcribe'){
    await aiHandler(req,res,path==='/api/text'?'text':'transcribe');return
  }
  if(Object.hasOwn(learningPaths,path)){
    await learningHandler(req,res,learningPaths[path],deps);return
  }
  json(res,404,{error:'Not found'})
}
