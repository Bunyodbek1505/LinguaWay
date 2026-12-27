import type { DailyMission, LearningLevel, PracticeStep } from '@linguaway/shared'

const catalog = [
  { key: 'bistro-lunch', title: 'Lunch at the bistro', food: null, drink: null,
    description: 'Order any meal and drink, then ask for the bill.' },
  { key: 'salad-water', title: 'A light lunch', food: 'salad', drink: 'water',
    description: 'Order a salad and water, then ask for the bill.' },
  { key: 'pasta-tea', title: 'Pasta and tea', food: 'pasta', drink: 'tea',
    description: 'Order pasta and tea, then ask for the bill.' },
] as const
export const prices: Record<string, number> = { soup: 6, pasta: 9, salad: 7, water: 2, tea: 3, juice: 4 }

export function missionForDay(day: string, key?: string): DailyMission {
  const index = Math.floor(Date.parse(day + 'T00:00:00Z') / 86_400_000)
  if (!Number.isFinite(index)) throw new Error('Invalid mission date')
  const spec = key ? catalog.find(item => item.key === key) : catalog[((index % catalog.length) + catalog.length) % catalog.length]
  if (!spec) throw new Error('Unknown mission')
  return {
    ...spec, day, rewardXp: 30,
    goals: [
      { step: 'order', label: spec.food ? 'Order ' + spec.food : 'Order a meal', hint: 'Ovqat buyurtma qiling',
        sample: 'I would like the ' + (spec.food ?? 'pasta') + ', please.', sampleUz: 'Iltimos, ' + (spec.food === 'salad' ? 'salat' : 'pasta') + ' xohlayman.' },
      { step: 'drink', label: spec.drink ? 'Order ' + spec.drink : 'Choose a drink', hint: 'Ichimlik tanlang',
        sample: 'Can I have ' + (spec.drink ?? 'water') + ', please?', sampleUz: (spec.drink === 'tea' ? 'Choy' : 'Suv') + ' bersangiz, iltimos.' },
      { step: 'bill', label: 'Ask for the bill', hint: 'Hisobni so‘rang', sample: 'Could I have the bill, please?', sampleUz: 'Hisobni bersangiz, iltimos.' },
    ],
  }
}
export const utcDay = (now = new Date()) => now.toISOString().slice(0, 10)
export const acceptedGoals = (step: PracticeStep) => ['order', 'drink', 'bill', 'complete'].indexOf(step)
export function greeting(level: LearningLevel, mission: DailyMission) {
  return (level === 'A1' ? 'Hello! Welcome to the Green Bistro.' : 'Good afternoon! Welcome to the Green Bistro. What would you like to order today?') +
    (mission.food ? ' Today, practise ordering ' + mission.food + '.' : ' What would you like to eat?')
}

export type TurnPosition = { step: PracticeStep; ordered: string | null; drink: string | null }
export type TurnDecision = TurnPosition & { advanced: boolean; outcome: string; total: number | null }

/** Only a deterministic positive order/check advances a mission. The model cannot grant XP. */
export function decideTurn(state: TurnPosition, mission: DailyMission, input: string): TurnDecision {
  const result: TurnDecision = { ...state, advanced: false, outcome: '', total: null }
  const normalized = input.toLowerCase().replace(/[’]/g, "'")
  const words: string[] = normalized.match(/[a-z]+/g) ?? []
  const negation = /\b(?:no|not|never|without|instead|don't|do not|can't|cannot)\b/.test(normalized)
  const choice = (allowed: string[]) => {
    const matches = allowed.filter(item => words.includes(item))
    return !negation && matches.length === 1 ? matches[0] : null
  }
  if (state.step === 'order') {
    const food = choice(['soup', 'pasta', 'salad'])
    if (food && (!mission.food || mission.food === food)) {
      result.step = 'drink'; result.ordered = food; result.advanced = true
      result.outcome = 'One ' + food + ' ordered. Ask which drink the learner wants.'
    } else result.outcome = 'No meal ordered. Ask for ' + (mission.food ?? 'one meal: soup, pasta or salad') + '.'
  } else if (state.step === 'drink') {
    const drink = choice(['water', 'tea', 'juice'])
    if (drink && (!mission.drink || mission.drink === drink)) {
      result.step = 'bill'; result.drink = drink; result.advanced = true
      result.outcome = 'One ' + drink + ' ordered. Tell the learner how to ask for the bill.'
    } else result.outcome = 'No drink ordered. Ask for ' + (mission.drink ?? 'one drink: water, tea or juice') + '.'
  } else if (state.step === 'bill') {
    if (!negation && (words.includes('bill') || words.includes('check'))) {
      result.step = 'complete'; result.advanced = true
      result.total = (prices[state.ordered ?? ''] ?? 0) + (prices[state.drink ?? ''] ?? 0)
      result.outcome = 'Mission completed. The exact total is $' + result.total + '.'
    } else result.outcome = 'The learner has not asked for the bill. Ask again politely.'
  } else result.outcome = 'Mission already completed.'
  return result
}
