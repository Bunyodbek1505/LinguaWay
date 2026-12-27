import { useRef, useState } from 'react'
import { GameWorld, type WorldControls } from './game/GameWorld'
import { type WorldStatus } from './game/world'
import { Conversation } from './features/conversation/Conversation'
import { LiveConversation } from './features/live/LiveConversation'
import { useLiveLearning } from './features/live/useLiveLearning'
import { goals, newSession, submitTurn, type LanguageLevel } from './features/conversation/demoMachine'
import { SetupCheck } from './SetupCheck'
import './App.css'

function App() {
  const [levelChoice, setLevelChoice] = useState<LanguageLevel|null>(null)
  const [world, setWorld] = useState<WorldStatus>({ location: 'town', interaction: null, guide:'right' })
  const [session, setSession] = useState(() => newSession('A1'))
  const [chatOpen, setChatOpen] = useState(false)
  const [chatMode,setChatMode]=useState<'demo'|'live'>('demo')
  const live=useLiveLearning()
  const level=levelChoice??live.auth?.learner.level??'A1'
  const isLive=!!live.auth?.learner.liveAiEnabled
  const showLive=chatOpen?chatMode==='live':isLive
  const activeMission=showLive?live.session?.mission??live.auth?.learner.mission:null
  const activeGoals=activeMission?.goals??goals
  const accepted=showLive?live.session?.accepted??0:session.accepted
  const controls = useRef<WorldControls | null>(null)
  const goal = activeGoals.find(g => g.step === (showLive?live.session?.step??'order':session.step))
  const action = world.interaction === 'enter' ? 'Enter restaurant'
    : world.interaction === 'talk' ? 'Talk to Maya'
    : world.interaction === 'exit' ? 'Return to town' : null
  const openChat = () => {
    setChatMode(isLive?'live':'demo');setChatOpen(true)
    if(isLive)void live.begin(level)
  }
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
          <label className="level-label">English <select aria-label="English level" value={showLive&&live.session?live.session.level:level} disabled={chatOpen||(showLive&&!!live.session)||(!isLive&&session.attempts>0)} onChange={event => {
            const next = event.target.value as LanguageLevel
            setLevelChoice(next)
            setSession(newSession(next))
          }}><option>A1</option><option>A2</option></select></label>
          <div className="xp-pill">✦ {showLive?(live.auth?.learner.progress.xp??0):session.step==='complete'?30:0} <span>XP</span></div>
        </div>
      </header>
      <section className="intro">
        <div><p className="eyebrow">YOUR FIRST ADVENTURE</p><h2>Everyday English, in a little world.</h2></div>
        <span className="demo-badge"><i /> {showLive?'Live AI practice':live.authStatus==='checking'?'Checking Telegram…':'Local demo · No live AI'}</span>
      </section>
      {!showLive&&live.authStatus==='unavailable'&&<p className="auth-notice" role="status">{live.authError} Local demo is available.</p>}
      {!showLive&&live.authStatus==='ready'&&!isLive&&<p className="auth-notice" role="status">Telegram connected. Live AI is not enabled yet; local demo is available.</p>}
      <div className={'workspace' + (chatOpen ? ' chat-open' : '')}>
        <section className="game-card">
          <div className="game-toolbar"><div><span className="location-dot" /> {world.location === 'town' ? 'LinguaWay Town' : 'The Green Bistro'}</div><span>2D exploration</span></div>
          <div className="world-panel">
            <GameWorld bridge={{ status: setWorld, talk: openChat }} controlsRef={controls} />
            <div className="game-instruction" data-testid="world-guide" data-direction={world.guide??''}>
              {world.guide?'Move '+world.guide+(world.location==='town'?' toward the bistro.':' toward Maya.'):world.location==='town'?'Entrance reached. Enter the restaurant!':'Talk to Maya at the counter.'}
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
        {chatOpen&&chatMode==='live' ? <LiveConversation session={live.session} busy={live.busy} error={live.error}
          voiceEnabled={!!live.auth?.learner.voiceEnabled} onSend={live.send} onClose={closeChat} onRetry={()=>void live.begin(level)}
          onDemo={()=>setChatMode('demo')} onTranscribe={live.transcribe} onSpeak={live.speak}/> : chatOpen ? <Conversation session={session} onSend={text => setSession(previous => submitTurn(previous, text))}
          onClose={closeChat} onRestart={() => setSession(newSession(level))} /> : <aside className="mission-card">
          <p className="eyebrow">MISSION 01</p>
          <div className="mission-symbol">♨</div>
          <h2>{activeMission?.title??'Lunch at the bistro'}</h2>
          <p className="mission-copy">{activeMission?.description??'Explore the town and practise ordering food in English.'}</p>
          <div className="progress-label"><span>Mission progress</span><strong>{accepted} / 3</strong></div>
          <div className="progress-track"><div style={{ width: (accepted / 3 * 100) + '%' }} /></div>
          <ol className="goals">{activeGoals.map((item, index) => <li className={index < accepted ? 'done' : ''} key={item.step}>
            <span>{index < accepted ? '✓' : index + 1}</span><div><strong>{item.label}</strong><small>{item.hint}</small></div>
          </li>)}</ol>
          <div className="next-goal">{goal ? <><strong>Next step</strong><p>{world.location === 'town' ? 'Head right, then up to the bistro’s entrance.' : 'Walk to Maya near the counter.'}</p></> : <><strong>Mission complete!</strong><p>{showLive?'Return tomorrow for a new mission.':'Return to Maya to practise again.'}</p></>}</div>
        </aside>}
      </div>
      {import.meta.env.DEV && <details className="dev-check"><summary>Developer setup check</summary><SetupCheck /></details>}
      <footer className="app-footer">{showLive?'Live AI practice · Progress and text are saved. Voice is optional and raw recordings are not stored by LinguaWay.':'Prototype · Local conversation and XP only. Open through Telegram for live practice when enabled.'}</footer>
    </main>
  )
}

export default App
