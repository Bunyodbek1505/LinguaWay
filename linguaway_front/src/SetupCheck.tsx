import { useState } from 'react'
import type { HealthResponse } from '@linguaway/shared'
import { supabase } from './lib/supabase'

export function SetupCheck() {
  const [result, setResult] = useState('')
  async function check() {
    if (!supabase) {
      setResult('Supabase sozlanmagan: .env.local faylini tekshiring.')
      return
    }
    setResult('Tekshirilmoqda…')
    const { data, error } = await supabase.rpc('setup_health')
    const health = data as HealthResponse | null
    setResult(error || health?.status !== 'ok' ? 'Supabase so‘rovi bajarilmadi.' : 'Supabase: ulanish ishlayapti.')
  }
  return <aside><button type="button" onClick={check}>Supabase ulanishini tekshirish</button><p role="status">{result}</p></aside>
}
