import type { IncomingHttpHeaders } from 'node:http'
/** Small transport boundary shared by the Node HTTP server and Netlify Fetch functions. */
export interface ApiRequest extends AsyncIterable<Uint8Array|string> {
  method?: string
  headers: IncomingHttpHeaders
  body?: unknown
}
export interface ApiResponse {
  setHeader(name: string, value: string): unknown
  writeHead(status: number, headers?: Record<string,string>): ApiResponse
  end(chunk?: string|Uint8Array): unknown
}
export class ApiError extends Error {
  constructor(readonly status: number, message: string) { super(message) }
}
export function json(res: ApiResponse, status: number, body: unknown) {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' })
  res.end(JSON.stringify(body))
}
export async function readBody(req: ApiRequest, maxBytes: number) {
  if (Number(req.headers['content-length'] ?? 0) > maxBytes) throw new ApiError(413, 'Request too large')
  if (req.body !== undefined) {
    const content = Buffer.isBuffer(req.body) ? req.body
      : req.body instanceof Uint8Array ? Buffer.from(req.body)
      : typeof req.body === 'string' ? Buffer.from(req.body)
      : Buffer.from(JSON.stringify(req.body))
    if (content.byteLength > maxBytes) throw new ApiError(413, 'Request too large')
    return content
  }
  const chunks: Buffer[] = []
  let length = 0
  for await (const chunk of req) {
    const buffer = Buffer.from(chunk)
    length += buffer.length
    if (length > maxBytes) throw new ApiError(413, 'Request too large')
    chunks.push(buffer)
  }
  return Buffer.concat(chunks)
}
export async function readJson(req: ApiRequest, maxBytes = 8192): Promise<Record<string, unknown>> {
  try {
    const body = JSON.parse((await readBody(req,maxBytes)).toString('utf8'))
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw new ApiError(400,'JSON object required')
    return body
  } catch (err) {
    if (err instanceof ApiError) throw err
    throw new ApiError(400,'Invalid JSON')
  }
}
export function boundedText(value: unknown, max = 400) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) throw new ApiError(400, 'Invalid text')
  return value.trim()
}
export const audioTypes: Record<string,string> = {
  'audio/wav': 'wav', 'audio/x-wav': 'wav', 'audio/mpeg': 'mp3', 'audio/mp4': 'm4a',
  'audio/x-m4a': 'm4a', 'audio/webm': 'webm', 'audio/ogg': 'ogg', 'audio/flac': 'flac',
}
export async function readAudio(req: ApiRequest) {
  const type = (req.headers['content-type'] ?? '').split(';')[0].trim().toLowerCase()
  const extension = audioTypes[type]
  if (!extension) throw new ApiError(415, 'Unsupported audio format')
  // Reject parsed objects for binary routes. Do not forward serialized JSON as audio.
  if (req.body !== undefined && !Buffer.isBuffer(req.body) && !(req.body instanceof Uint8Array)) {
    throw new ApiError(400,'Raw audio bytes required')
  }
  const bytes = await readBody(req,4*1024*1024)
  if (!bytes.length) throw new ApiError(400, 'Empty audio')
  return new File([Uint8Array.from(bytes)], 'practice.'+extension, { type })
}
