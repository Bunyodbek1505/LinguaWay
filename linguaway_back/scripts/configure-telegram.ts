import { Api } from 'grammy'
import { requireHttpsUrl, requireWebhookSecret } from '../src/telegram.js'

const token = process.env.TELEGRAM_BOT_TOKEN
if (!token) throw new Error('TELEGRAM_BOT_TOKEN is required')
const miniAppUrl = requireHttpsUrl(process.env.MINI_APP_URL)
const secretToken = requireWebhookSecret(process.env.TELEGRAM_WEBHOOK_SECRET)
const webhookUrl = requireHttpsUrl(process.env.TELEGRAM_WEBHOOK_URL)
const api = new Api(token)
await api.setWebhook(webhookUrl, { secret_token: secretToken, allowed_updates: ['message'] })
await api.setChatMenuButton({ menu_button: { type: 'web_app', text: 'LinguaWay', web_app: { url: miniAppUrl } } })
console.log('Telegram webhook and menu button configured.')
