import type { ApiRequest, ApiResponse } from './modules/learning/http.js'

/** Keep raw binary bodies intact; limits are enforced by the existing API readers. */
export function fromWebRequest(request: Request):ApiRequest {
  return {
    method:request.method,
    headers:Object.fromEntries(request.headers.entries()),
    async *[Symbol.asyncIterator]() {
      if(!request.body)return
      const reader=request.body.getReader()
      let complete=false
      try{
        while(true){
          const result=await reader.read()
          if(result.done){complete=true;break}
          yield result.value
        }
      }finally{
        if(!complete)await reader.cancel().catch(()=>{})
        reader.releaseLock()
      }
    },
  }
}
export class FetchResponseWriter implements ApiResponse {
  private status=200
  private readonly headers=new Headers()
  private content:string|Uint8Array|null=null
  private ended=false
  setHeader(name:string,value:string){this.headers.set(name,value)}
  writeHead(status:number,headers:Record<string,string>={}){
    this.status=status
    for(const [key,value] of Object.entries(headers)) this.headers.set(key,value)
    return this
  }
  end(chunk?:string|Uint8Array){
    if(this.ended)throw new Error('Response already ended')
    this.ended=true
    this.content=chunk??null
  }
  toResponse(){
    if(!this.ended)throw new Error('API handler did not send a response')
    this.headers.set('Cache-Control','no-store')
    this.headers.set('X-Content-Type-Options','nosniff')
    // Copy a Node Buffer to a standard ArrayBuffer for the Fetch API.
    const body=typeof this.content==='string'?this.content:this.content?Uint8Array.from(this.content).buffer:null
    return new Response(body,{status:this.status,headers:this.headers})
  }
}
