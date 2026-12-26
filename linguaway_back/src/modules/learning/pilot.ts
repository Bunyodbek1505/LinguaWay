import { ApiError } from './http.js'

export type PilotConfig = { telegramIds: ReadonlySet<string>; dailyRequests: number }

/** Deliberately fail closed until a maintainer configures a small, approved pilot. */
export function pilotConfig(env: NodeJS.ProcessEnv = process.env): PilotConfig {
  const values=(env.LINGUAWAY_PILOT_TELEGRAM_IDS??'').split(',').map(x=>x.trim()).filter(Boolean)
  const ids=new Set(values)
  if(!ids.size||ids.size>5||values.some(id=>!(/^[1-9][0-9]{0,15}$/.test(id)))) {
    throw new ApiError(503,'Pilot tester allowlist is not configured')
  }
  const cap=env.LINGUAWAY_PILOT_DAILY_REQUEST_LIMIT??'12'
  if(!/^[1-9][0-9]?$/.test(cap)||Number(cap)>60) {
    throw new ApiError(503,'Pilot AI request limit is invalid')
  }
  return {telegramIds:ids,dailyRequests:Number(cap)}
}
export function requirePilotTester(id:string,config: PilotConfig = pilotConfig()) {
  if(!config.telegramIds.has(id)) throw new ApiError(403,'This is a private learning pilot')
}
