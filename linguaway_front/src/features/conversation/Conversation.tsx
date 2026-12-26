import { useEffect, useRef, useState, type FormEvent } from 'react'
import { goals, menu, type DemoSession } from './demoMachine'

export function Conversation({ session, onSend, onClose, onRestart }: {
  session: DemoSession
  onSend: (text: string) => void
  onClose: () => void
  onRestart: () => void
}) {
  const [input, setInput] = useState('')
  const end = useRef<HTMLDivElement>(null)
  const goal = goals.find(g => g.step === session.step)
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }) }, [session.messages.length])
  function submit(event: FormEvent) {
    event.preventDefault()
    if (!input.trim()) return
    onSend(input)
    setInput('')
  }
  return <section className="conversation" aria-label="Restaurant conversation">
    <header className="conversation-head">
      <div className="avatar">M</div>
      <div><h2>Maya</h2><p>Restaurant waiter <span>· Scripted demo</span></p></div>
      <button className="icon-button" type="button" onClick={onClose} aria-label="Close conversation">×</button>
    </header>
    <div className="menu-strip" aria-label="Restaurant menu">
      {menu.map(item => <div key={item.name}><strong>{item.name}</strong><span>${item.price}</span></div>)}
    </div>
    <div className="messages" role="log" aria-live="polite">
      {session.messages.map((message, index) => <div className={'message ' + message.role} key={index}>
        <span>{message.role === 'waiter' ? 'Maya' : 'You'}</span>
        <p>{message.text}</p>
      </div>)}
      <div ref={end} />
    </div>
    {session.feedback && <p className="feedback" role="status">{session.feedback}</p>}
    {goal ? <>
      <p className="goal-hint"><strong>{goal.label}</strong> · {goal.hint}</p>
      <button type="button" className="sample" onClick={() => setInput(goal.sample)}>Use example: {goal.sample}</button>
      <form className="message-form" onSubmit={submit}>
        <input maxLength={400} value={input} onChange={event => setInput(event.target.value)} placeholder="Type in English…" aria-label="Your English reply" />
        <button type="submit" disabled={!input.trim()}>Send</button>
      </form>
    </> : <div className="completed">
      <p>✓ Mission complete! <strong>+30 demo XP</strong></p>
      <p>{session.accepted} / 3 goals · {session.attempts} attempts</p>
      <button type="button" onClick={onRestart}>Practice again</button>
    </div>}
  </section>
}
