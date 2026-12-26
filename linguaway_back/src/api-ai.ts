import { createClient } from '@supabase/supabase-js'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { generateText, transcribeAudio } from './ai.js'
import { learningHandler } from './modules/learning/routes.js'

type Request = IncomingMessage & { body?: unknown }

function json(res: ServerResponse, status: number, body: unknown): void {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
  res.end(JSON.stringify(body))
}

async function authorize(req: Request, res: ServerResponse): Promise<boolean> {
  const token = /^Bearer (\S+)$/i.exec(req.headers.authorization || '')?.[1]
  if (!token) { json(res, 401, { error: 'Authentication required' }); return false }
  const url = process.env.SUPABASE_URL
  const key = process.env.SUPABASE_PUBLISHABLE_KEY
  const secret = process.env.SUPABASE_SECRET_KEY
  if (!url || !key || !secret) { json(res, 503, { error: 'Service not configured' }); return false }
  const options = { auth: { persistSession: false, autoRefreshToken: false } }
  const auth = createClient(url, key, options)
  const { data: { user }, error } = await auth.auth.getUser(token)
  if (error || !user) { json(res, 401, { error: 'Invalid session' }); return false }
  const admin = createClient(url, secret, options)
  const { data: allowed, error: limitError } = await admin.rpc('consume_api_request', { p_user_id: user.id })
  if (limitError) { json(res, 503, { error: 'Rate limit unavailable' }); return false }
  if (!allowed) { json(res, 429, { error: 'Rate limit exceeded' }); return false }
  return true
}

async function readBody(req: Request, limit: number): Promise<Buffer> {
  if (Number(req.headers['content-length'] || 0) > limit) throw new RangeError('Body too large')
  if (req.body !== undefined) {
    const body = Buffer.isBuffer(req.body) ? req.body : Buffer.from(
      typeof req.body === 'string' ? req.body : JSON.stringify(req.body),
    )
    if (body.length > limit) throw new RangeError('Body too large')
    return body
  }
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of req) {
    const buffer = Buffer.from(chunk)
    size += buffer.length
    if (size > limit) throw new RangeError('Body too large')
    chunks.push(buffer)
  }
  return Buffer.concat(chunks)
}

export async function aiHandler(req: Request, res: ServerResponse, kind: 'text' | 'transcribe'): Promise<void> {
  if (kind === 'transcribe' && /^Bearer lw_/i.test(req.headers.authorization ?? '')) {
    return learningHandler(req,res,'transcribe')
  }
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); json(res, 405, { error: 'Method not allowed' }); return }
  try {
    if (process.env.LINGUAWAY_LIVE_AI_ENABLED !== 'true' || process.env.LINGUAWAY_LEGACY_AI_ENABLED !== 'true' || process.env.LINGUAWAY_TELEGRAM_AUTH_ENABLED === 'true') { json(res, 503, { error: 'Legacy AI route not enabled' }); return }
    if (!await authorize(req, res)) return
    if (kind === 'text') {
      const body = JSON.parse((await readBody(req, 16_384)).toString()) as { input?: unknown }
      if (typeof body.input !== 'string' || !body.input.trim() || body.input.length > 4000) {
        json(res, 400, { error: 'Input must be 1–4000 characters' }); return
      }
      json(res, 200, { text: await generateText(body.input) })
    } else {
      const type = (req.headers['content-type'] || '').split(';')[0].toLowerCase()
      const extensions: Record<string, string> = {
        'audio/wav': 'wav', 'audio/x-wav': 'wav', 'audio/mpeg': 'mp3',
        'audio/mp4': 'm4a', 'audio/webm': 'webm', 'audio/ogg': 'ogg', 'audio/flac': 'flac',
      }
      const ext = extensions[type]
      if (!ext) { json(res, 415, { error: 'Unsupported audio type' }); return }
      const bytes = await readBody(req, 4 * 1024 * 1024)
      if (!bytes.length) { json(res, 400, { error: 'Empty audio' }); return }
      const file = new File([Uint8Array.from(bytes)], `audio.${ext}`, { type })
      json(res, 200, { text: await transcribeAudio(file) })
    }
  } catch (error) {
    if (error instanceof RangeError) json(res, 413, { error: 'Request too large' })
    else if (error instanceof SyntaxError) json(res, 400, { error: 'Invalid JSON' })
    else json(res, 503, { error: 'Service unavailable' })
  }
}
