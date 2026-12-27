export type Step = 'order' | 'drink' | 'bill' | 'complete'
export type LanguageLevel = 'A1' | 'A2'
export type ChatMessage = { role: 'waiter' | 'learner'; text: string }
export type DemoSession = {
  step: Step
  messages: ChatMessage[]
  accepted: number
  attempts: number
  ordered: string | null
  drink: string | null
  feedback: string
}

export const menu = [
  { name: 'Soup', price: 6, description: 'Tomato soup' },
  { name: 'Pasta', price: 9, description: 'Fresh tomato pasta' },
  { name: 'Salad', price: 7, description: 'Garden salad' },
  { name: 'Water', price: 2, description: 'Still water' },
  { name: 'Tea', price: 3, description: 'Hot tea' },
  { name: 'Juice', price: 4, description: 'Orange juice' },
] as const

export const goals = [
  { step: 'order', label: 'Order a meal', hint: 'Ovqat buyurtma qiling', sample: 'I would like the pasta, please.' },
  { step: 'drink', label: 'Choose a drink', hint: 'Ichimlik tanlang', sample: 'Can I have water, please?' },
  { step: 'bill', label: 'Ask for the bill', hint: 'Hisobni so‘rang', sample: 'Could I have the bill, please?' },
] as const

const waiter = (text: string): ChatMessage => ({ role: 'waiter', text })
export function newSession(level: LanguageLevel): DemoSession {
  return {
    step: 'order', accepted: 0, attempts: 0, ordered: null, drink: null, feedback: '',
    messages: [waiter(level === 'A1'
      ? 'Hello! Welcome to the Green Bistro. What would you like to eat?'
      : 'Good afternoon! Welcome to the Green Bistro. What would you like to order today?')],
  }
}

export function submitTurn(session: DemoSession, input: string): DemoSession {
  const text = input.trim().slice(0, 400)
  if (!text || session.step === 'complete') return session
  // Conservative scripted matching: refusals and ambiguous choices do not
  // earn progress. This is not a general English grammar or intent classifier.
  const normalized = text.toLowerCase().replace(/[’]/g, "'")
  const words: string[] = normalized.match(/[a-z]+/g) ?? []
  const negation = /\b(?:no|not|never|without|instead|don't|can't|cannot|won't|wouldn't|isn't|aren't|haven't|hasn't)\b/.test(normalized)
  const match = (options: readonly string[]) => {
    const matches = options.filter(word => words.includes(word))
    return !negation && matches.length === 1 ? matches[0] : undefined
  }
  const next = {
    ...session,
    attempts: session.attempts + 1,
    messages: [...session.messages, { role: 'learner' as const, text }],
  }
  let response: string
  const goal = goals.find(g => g.step === session.step)!
  if (session.step === 'order') {
    const food = match(['soup', 'pasta', 'salad'])
    if (!food) response = 'We have soup, pasta and salad. Which would you like?'
    else {
      next.ordered = food
      next.step = 'drink'
      response = `Great choice! One ${food}. What would you like to drink?`
    }
  } else if (session.step === 'drink') {
    const drink = match(['water', 'tea', 'juice'])
    if (!drink) response = 'You can choose water, tea or juice. What would you like?'
    else {
      next.drink = drink
      next.step = 'bill'
      response = `One ${drink}. Enjoy your meal! Let me know when you are ready for the bill.`
    }
  } else if (!negation && (words.includes('bill') || words.includes('check'))) {
    const total = menu.filter(item => [session.ordered, session.drink].includes(item.name.toLowerCase())).reduce((sum, item) => sum + item.price, 0)
    next.step = 'complete'
    response = `Of course! Your total is $${total}. Thank you for visiting!`
  } else {
    response = 'Would you like the bill? You can say: Could I have the bill, please?'
  }
  const advanced = next.step !== session.step
  next.accepted = session.accepted + Number(advanced)
  // This is fixed teaching feedback, not a grammar assessment or real AI.
  next.feedback = advanced
    ? `Goal completed! Polite example: "${goal.sample}"`
    : `Try again. Example: "${goal.sample}"`
  next.messages.push(waiter(response))
  return next
}
