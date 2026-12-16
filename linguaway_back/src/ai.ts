import OpenAI from 'openai'

// Server-side helpers. Call only from an authenticated, rate-limited route.
function client(): OpenAI {
  if (!process.env.OPENAI_API_KEY) throw new Error('OPENAI_API_KEY is required')
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
}

export async function generateText(input: string): Promise<string> {
  const model = process.env.OPENAI_TEXT_MODEL
  if (!model) throw new Error('OPENAI_TEXT_MODEL is required')
  const response = await client().responses.create({ model, input, max_output_tokens: 300 })
  return response.output_text
}

export async function transcribeAudio(file: File): Promise<string> {
  const model = process.env.OPENAI_STT_MODEL
  if (!model) throw new Error('OPENAI_STT_MODEL is required')
  const result = await client().audio.transcriptions.create({ model, file })
  return result.text
}
