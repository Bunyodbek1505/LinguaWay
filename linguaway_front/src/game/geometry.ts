export type Point = { x: number; y: number }
export type Obstacle = { x: number; y: number; w: number; h: number }

export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

export function movePlayer(
  position: Point, delta: Point, bounds: Point, obstacles: Obstacle[], radius = 14,
): Point {
  const clamp = (n: number, max: number) => Math.min(max - radius, Math.max(radius, n))
  const blocked = (p: Point) => obstacles.some(r =>
    p.x + radius > r.x && p.x - radius < r.x + r.w &&
    p.y + radius > r.y && p.y - radius < r.y + r.h)
  // Resolve per axis so players can slide along walls.
  const x = clamp(position.x + delta.x, bounds.x)
  const next = blocked({ x, y: position.y }) ? { ...position } : { x, y: position.y }
  const y = clamp(next.y + delta.y, bounds.y)
  if (!blocked({ x: next.x, y })) next.y = y
  return next
}
