import { useEffect, useRef, type MutableRefObject } from 'react'
import { createWorld, type WorldBridge } from './world'
import type { Point } from './geometry'

export type WorldControls = {
  move: (direction: Point) => void
  interact: () => void
  chat: (open: boolean) => void
}

export function GameWorld({ bridge, controlsRef }: {
  bridge: WorldBridge
  controlsRef: MutableRefObject<WorldControls | null>
}) {
  const parent = useRef<HTMLDivElement>(null)
  const latest = useRef(bridge)
  useEffect(() => { latest.current = bridge }, [bridge])
  useEffect(() => {
    if (!parent.current) return
    const game = createWorld(parent.current, {
      status: status => latest.current.status(status),
      talk: () => latest.current.talk(),
    })
    controlsRef.current = {
      move: direction => game.events.emit('world-move', direction),
      interact: () => game.events.emit('world-interact'),
      chat: open => game.events.emit('world-chat', open),
    }
    return () => {
      controlsRef.current = null
      game.destroy(true)
    }
  }, [controlsRef])
  return <div className="game-canvas" ref={parent} role="img" aria-label="LinguaWay interactive town and restaurant. Use the movement buttons or arrow keys." />
}
