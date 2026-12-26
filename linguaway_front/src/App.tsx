import { useRef, useState } from 'react'
import { GameWorld, type WorldControls } from './game/GameWorld'
import { type WorldStatus } from './game/world'
import { Conversation } from './features/conversation/Conversation'
import { goals, newSession, submitTurn, type LanguageLevel } from './features/conversation/demoMachine'
import { SetupCheck } from './SetupCheck'
import './App.css'

function App() {
  const [level, setLevel] = useState<LanguageLevel>('A1')
  const [world, setWorld] = useState<WorldStatus>({ location: 'town', interaction: null })
  const [session, setSession] = useState(() => newSession('A1'))
  const [chatOpen, setChatOpen] = useState(false)
  const controls = useRef<WorldControls | null>(null)
  const goal = goals.find(g => g.step === session.step)
  const action = world.interaction === 'enter' ? 'Enter restaurant'
    : world.interaction === 'talk' ? 'Talk to Maya'
    : world.interaction === 'exit' ? 'Return to town' : null
  const openChat = () => setChatOpen(true)
  const closeChat = () => {
    controls.current?.chat(false)
    setChatOpen(false)
  }
  const move = (x: number, y: number) => controls.current?.move({ x, y })
  return (
    <main className="app">
      <header className="topbar">
        <div className="brand"><div className="brand-mark">L<span>↗</span></div><div><h1>LinguaWay</h1><p>Explore. Speak. Learn.</p></div></div>
        <div className="top-actions">
          <label className="level-label">English <select aria-label="English level" value={level} disabled={session.attempts > 0 || chatOpen} onChange={event => {
            const next = event.target.value as LanguageLevel
            setLevel(next)
            setSession(newSession(next))
          }}><option>A1</option><option>A2</option></select></label>
          <div className="xp-pill">✦ {session.step === 'complete' ? 30 : 0} <span>XP</span></div>
        </div>
      </header>
      <section className="intro">
        <div><p className="eyebrow">YOUR FIRST ADVENTURE</p><h2>Everyday English, in a little world.</h2></div>
        <span className="demo-badge"><i /> Local demo · No live AI</span>
      </section>
      <div className={'workspace' + (chatOpen ? ' chat-open' : '')}>
        <section className="game-card">
          <div className="game-toolbar"><div><span className="location-dot" /> {world.location === 'town' ? 'LinguaWay Town' : 'The Green Bistro'}</div><span>2D exploration</span></div>
          <div className="world-panel">
            <GameWorld bridge={{ status: setWorld, talk: openChat }} controlsRef={controls} />
            <div className="game-instruction">
              {world.location === 'town' ? 'Head right along the path to the golden ENTER marker.' : 'Find Maya at the counter to practise English.'}
            </div>
            <div className="movement-controls" aria-label="Movement controls">
              {([{ label: 'Move up', arrow: '↑', x: 0, y: -1 }, { label: 'Move left', arrow: '←', x: -1, y: 0 }, { label: 'Move down', arrow: '↓', x: 0, y: 1 }, { label: 'Move right', arrow: '→', x: 1, y: 0 }]).map(direction => <button
                type="button" className={'direction direction-' + direction.label.split(' ')[1]} key={direction.label}
                aria-label={direction.label} disabled={chatOpen}
                onPointerDown={event => {
                  event.currentTarget.setPointerCapture(event.pointerId)
                  move(direction.x, direction.y)
                }}
                onPointerUp={() => move(0, 0)} onPointerCancel={() => move(0, 0)}
                onLostPointerCapture={() => move(0, 0)}
                onKeyDown={event => { if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); move(direction.x, direction.y) } }}
                onKeyUp={event => { if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); move(0, 0) } }}
              >{direction.arrow}</button>)}
            </div>
            {action && !chatOpen && <button className="interact-button" type="button" onClick={() => controls.current?.interact()}>{action} <span>↵</span></button>}
          </div>
          <div className="game-footer"><span>Tap a destination or hold the arrows</span><span>W A S D · Enter</span></div>
        </section>
        {chatOpen ? <Conversation session={session} onSend={text => setSession(previous => submitTurn(previous, text))}
          onClose={closeChat} onRestart={() => setSession(newSession(level))} /> : <aside className="mission-card">
          <p className="eyebrow">MISSION 01</p>
          <div className="mission-symbol">♨</div>
          <h2>Lunch at the bistro</h2>
          <p className="mission-copy">Explore the town and practise ordering food in English.</p>
          <div className="progress-label"><span>Mission progress</span><strong>{session.accepted} / 3</strong></div>
          <div className="progress-track"><div style={{ width: (session.accepted / 3 * 100) + '%' }} /></div>
          <ol className="goals">{goals.map((item, index) => <li className={index < session.accepted ? 'done' : ''} key={item.step}>
            <span>{index < session.accepted ? '✓' : index + 1}</span><div><strong>{item.label}</strong><small>{item.hint}</small></div>
          </li>)}</ol>
          <div className="next-goal">{goal ? <><strong>Next step</strong><p>{world.location === 'town' ? 'Head right, then up to the bistro’s entrance.' : 'Walk to Maya near the counter.'}</p></> : <><strong>Mission complete!</strong><p>Return to Maya to practise again.</p></>}</div>
        </aside>}
      </div>
      {import.meta.env.DEV && <details className="dev-check"><summary>Developer setup check</summary><SetupCheck /></details>}
      <footer className="app-footer">Prototype · Conversation and XP are local only. Telegram authentication, real AI and voice are planned for the next phase.</footer>
    </main>
  )
}

export default App
