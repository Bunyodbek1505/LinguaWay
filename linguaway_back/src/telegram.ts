import { Bot, webhookCallback } from 'grammy'
import type { IncomingMessage, ServerResponse } from 'node:http'

let handler: ((req: IncomingMessage, res: ServerResponse) => Promise<void>) | undefined

export function requireHttpsUrl(value: string | undefined): string {
  if (!value) throw new Error('MINI_APP_URL is required')
  const url = new URL(value)
  if (url.protocol !== 'https:' || url.username || url.password) {
    throw new Error('MINI_APP_URL must be an HTTPS URL without credentials')
  }
  return url.toString()
}

export function requireWebhookSecret(value: string | undefined): string {
  if (!value || !/^[A-Za-z0-9_-]{1,256}$/.test(value)) {
    throw new Error('TELEGRAM_WEBHOOK_SECRET must contain 1–256 URL-safe characters')
  }
  return value
}

export async function telegramWebhook(req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (req.method !== 'POST') {
    res.writeHead(405, { Allow: 'POST' }).end()
    return
  }
  try {
    if (!handler) {
      const token = process.env.TELEGRAM_BOT_TOKEN
      if (!token) throw new Error('Bot is not configured')
      const secretToken = requireWebhookSecret(process.env.TELEGRAM_WEBHOOK_SECRET)
      const url = requireHttpsUrl(process.env.MINI_APP_URL)
      const bot = new Bot(token)
      bot.command('start', async (ctx) => {
        if (ctx.chat.type !== 'private') return
        await ctx.reply('LinguaWay ga xush kelibsiz!', {
          reply_markup: { keyboard: [[{ text: 'LinguaWay ni ochish', web_app: { url } }]], resize_keyboard: true },
        })
      })
      handler = webhookCallback(bot, 'https', { secretToken })
    }
  } catch {
    res.writeHead(503).end('Telegram configuration is incomplete')
    return
  }
  try {
    await handler(req, res)
  } catch {
    if (!res.headersSent) res.writeHead(500).end('Webhook failed')
  }
}
