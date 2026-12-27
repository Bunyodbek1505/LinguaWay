import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto'

export const digest = (value: string) => createHash('sha256').update(value).digest('hex')
export const makeSessionToken = () => 'lw_' + randomBytes(32).toString('base64url')
export const isSessionToken = (value: string) => /^lw_[A-Za-z0-9_-]{43}$/.test(value)
export const isUuid = (value: unknown): value is string =>
  typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)

/** Telegram's bot-token HMAC validation, with a ten-minute freshness window. */
export function verifyTelegramInitData(initData: string, botToken: string, now = Date.now()) {
  if (!botToken || !initData || initData.length > 16_384) return null
  const params = new URLSearchParams(initData)
  const seen = new Set<string>()
  for (const [key] of params) {
    if (seen.has(key)) return null
    seen.add(key)
  }
  const hash = params.get('hash')
  const authDateText = params.get('auth_date')
  if (!hash || !/^[a-f0-9]{64}$/i.test(hash) || !authDateText || !/^\d{1,12}$/.test(authDateText)) return null
  const authDate = Number(authDateText)
  const nowSeconds = Math.floor(now / 1000)
  if (!Number.isSafeInteger(authDate) || authDate > nowSeconds + 60 || nowSeconds - authDate > 600) return null
  params.delete('hash')
  const check = [...params.entries()].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)
    .map(([key, value]) => key + '=' + value).join('\n')
  const secret = createHmac('sha256', 'WebAppData').update(botToken).digest()
  const expected = createHmac('sha256', secret).update(check).digest()
  if (!timingSafeEqual(expected, Buffer.from(hash, 'hex'))) return null
  try {
    const user = JSON.parse(params.get('user') ?? '') as { id?: unknown }
    if (typeof user.id !== 'number' || !Number.isSafeInteger(user.id) || user.id <= 0) return null
    // The signed hash (not raw initData) is the one-time login claim.
    return { telegramId: String(user.id), claimHash: digest(hash.toLowerCase()), authDate }
  } catch {
    return null
  }
}
