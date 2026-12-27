import Phaser from 'phaser'
import { distance, movePlayer, type Obstacle, type Point } from './geometry'

export type Location = 'town' | 'restaurant'
export type Interaction = 'enter' | 'talk' | 'exit'
export type GuideDirection = 'up'|'down'|'left'|'right'
export type WorldStatus = { location: Location; interaction: Interaction | null; guide: GuideDirection | null }
export type WorldBridge = {
  status: (state: WorldStatus) => void
  talk: () => void
}

type Destination = { point: Point; label: string; interaction: Interaction }
const palette = {
  green: 0x7db98b, leaf: 0x397d61, dark: 0x243e38,
  path: 0xe6d8b6, road: 0x8b9ba6, cream: 0xffead0,
  brick: 0xd78c62, pink: 0xebac9e, teal: 0x3a9a86,
}

export function createWorld(parent: HTMLDivElement, bridge: WorldBridge) {
  class WorldScene extends Phaser.Scene {
    private readonly place: Location
    private player!: Phaser.GameObjects.Container
    private obstacles: Obstacle[] = []
    private destinations: Destination[] = []
    private position: Point = { x: 0, y: 0 }
    private bounds: Point = { x: 1120, y: 760 }
    private target: Point | null = null
    private touch: Point = { x: 0, y: 0 }
    private prompt: Interaction | null = null
    private guide: GuideDirection | null = null
    private keys: Record<string, Phaser.Input.Keyboard.Key> | undefined
    private pausedForChat = false

    constructor(place: Location) {
      super({ key: place })
      this.place = place
    }

    private tree(g: Phaser.GameObjects.Graphics, x: number, y: number) {
      g.fillStyle(0x466e56, 0.23).fillEllipse(x + 5, y + 12, 50, 24)
      g.fillStyle(0x855c42).fillRoundedRect(x - 5, y - 5, 10, 26, 4)
      g.fillStyle(palette.leaf).fillCircle(x, y - 10, 24)
      g.fillStyle(0x5d9b70).fillCircle(x - 9, y - 17, 16)
      g.fillStyle(0x8ac78c).fillCircle(x - 14, y - 23, 7)
      this.obstacles.push({ x: x - 13, y: y - 1, w: 26, h: 24 })
    }

    private tag(x: number, y: number, text: string, color = '#243e38') {
      this.add.text(x, y, text, {
        fontFamily: 'Arial, sans-serif', fontSize: '15px', fontStyle: 'bold',
        color, align: 'center', backgroundColor: '#fff9e8', padding: { x: 9, y: 6 },
      }).setOrigin(0.5)
    }

    private marker(g: Phaser.GameObjects.Graphics, x: number, y: number, label: string) {
      g.fillStyle(0xf5c85c, 0.42).fillCircle(x, y, 27)
      g.lineStyle(3, 0xfff6d1).strokeCircle(x, y, 21)
      g.fillStyle(0xf5c85c).fillCircle(x, y, 8)
      this.tag(x, y - 43, label)
    }

    private house(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, roof: number) {
      g.fillStyle(0x37554f, 0.2).fillRoundedRect(x + 9, y + 18, w, h, 12)
      g.fillStyle(palette.cream).fillRoundedRect(x, y + 14, w, h - 14, 8)
      g.fillStyle(roof).fillRoundedRect(x - 7, y - 8, w + 14, h * 0.62, 10)
      g.fillStyle(0xffffff, 0.16).fillRoundedRect(x + 5, y, w - 10, 9, 4)
      for (const wx of [x + 24, x + w - 52]) {
        g.fillStyle(0x466d79).fillRoundedRect(wx, y + h - 42, 28, 25, 3)
        g.lineStyle(2, 0xffeac5).strokeRect(wx + 2, y + h - 40, 24, 21)
      }
      g.fillStyle(0x654b38).fillRoundedRect(x + w / 2 - 16, y + h - 44, 32, 44, 4)
      this.obstacles.push({ x, y, w, h })
    }

    private town(g: Phaser.GameObjects.Graphics) {
      g.fillStyle(palette.green).fillRect(0, 0, this.bounds.x, this.bounds.y)
      // Pedestrian avenue and a crossing; walkable routes connect every landmark.
      g.fillStyle(palette.path).fillRoundedRect(40, 315, 1035, 158, 26)
      g.fillStyle(palette.path).fillRoundedRect(475, 30, 140, 700, 28)
      g.fillStyle(palette.road).fillRect(0, 555, 1120, 135)
      g.lineStyle(4, 0xe6dea9)
      for (let x = 20; x < 1100; x += 78) g.lineBetween(x, 625, x + 36, 625)
      g.fillStyle(0xf4f1e6)
      for (let y = 565; y < 690; y += 22) g.fillRect(493, y, 104, 10)
      g.fillStyle(0xc3ddac).fillRoundedRect(75, 58, 335, 213, 20)
      g.fillStyle(0x7eb3c3).fillEllipse(235, 170, 138, 88)
      g.lineStyle(10, 0xd3cab0).strokeEllipse(235, 170, 145, 95)
      g.fillStyle(0xe9f5f1).fillCircle(235, 165, 12)
      this.obstacles.push({ x: 165, y: 120, w: 140, h: 100 })
      this.tag(235, 82, 'PARK')
      this.house(g, 705, 64, 300, 228, 0xbd6949)
      g.fillStyle(0xffe7c0).fillRoundedRect(745, 168, 220, 44, 9)
      this.add.text(855, 190, 'THE GREEN BISTRO', {
        fontFamily: 'Arial, sans-serif', fontSize: '17px', fontStyle: 'bold', color: '#573b2c',
      }).setOrigin(0.5)
      g.fillStyle(0xf7d8b2).fillRect(818, 292, 75, 22)
      this.house(g, 80, 710, 270, 48, 0x7c889d)
      this.house(g, 790, 714, 240, 44, 0x9e7771)
      for (const [x, y] of [[55, 65], [410, 80], [390, 244], [655, 70], [1065, 100], [1065, 278], [60, 504], [345, 508], [660, 514], [1035, 520]]) {
        this.tree(g, x, y)
      }
      this.destinations = [{ point: { x: 855, y: 340 }, label: 'Restaurant', interaction: 'enter' }]
      this.marker(g, 855, 340, 'ENTER')
      this.tag(270, 390, 'LINGUAWAY TOWN')
      this.tag(620, 395, 'BISTRO →')
      this.position = { x: 260, y: 440 }
    }

    private restaurant(g: Phaser.GameObjects.Graphics) {
      this.bounds = { x: 960, y: 650 }
      g.fillStyle(0xd7b588).fillRect(0, 0, 960, 650)
      g.fillStyle(0xe9cfa6).fillRect(34, 40, 892, 575)
      g.lineStyle(1, 0xcda97d, 0.65)
      for (let x = 34; x < 926; x += 50) g.lineBetween(x, 40, x, 615)
      for (let y = 40; y < 615; y += 50) g.lineBetween(34, y, 926, y)
      // Counter and seating leave a clear central aisle.
      g.fillStyle(0x654b38).fillRoundedRect(80, 70, 800, 110, 12)
      g.fillStyle(0x976d48).fillRoundedRect(80, 70, 800, 76, 12)
      g.fillStyle(0xf5dcae).fillRoundedRect(130, 94, 220, 26, 4)
      this.obstacles.push({ x: 80, y: 65, w: 800, h: 115 })
      this.tag(480, 98, 'GREEN BISTRO • MENU')
      for (const [x, y] of [[175, 300], [785, 300], [175, 490], [785, 490]]) {
        g.fillStyle(0x765b43, 0.26).fillEllipse(x + 8, y + 11, 123, 82)
        g.fillStyle(0x9b694b).fillRoundedRect(x - 53, y - 36, 106, 72, 14)
        g.fillStyle(0xf6d5a0).fillRoundedRect(x - 49, y - 32, 98, 64, 13)
        g.fillStyle(0xffffff).fillCircle(x - 21, y, 14).fillCircle(x + 21, y, 14)
        g.fillStyle(0x8b4d3d).fillRoundedRect(x - 26, y - 62, 52, 20, 5)
        g.fillRoundedRect(x - 26, y + 42, 52, 20, 5)
        this.obstacles.push({ x: x - 60, y: y - 66, w: 120, h: 132 })
      }
      g.fillStyle(0x457d68).fillRoundedRect(397, 566, 166, 48, 8)
      this.marker(g, 480, 235, 'TALK')
      this.tag(560, 202, 'MAYA')
      this.marker(g, 480, 580, 'TOWN')
      this.drawPerson(480, 196, 0xb96a50, true).setDepth(4)
      this.destinations = [
        { point: { x: 480, y: 235 }, label: 'Talk to Maya', interaction: 'talk' },
        { point: { x: 480, y: 580 }, label: 'Back to town', interaction: 'exit' },
      ]
      this.position = { x: 480, y: 475 }
    }

    private drawPerson(x: number, y: number, shirt: number, npc = false) {
      const body = this.add.graphics()
      body.fillStyle(0x18332d, 0.24).fillEllipse(2, 12, 35, 17)
      body.fillStyle(0x36464c).fillRoundedRect(-11, 5, 9, 13, 4).fillRoundedRect(3, 5, 9, 13, 4)
      body.fillStyle(shirt).fillRoundedRect(-15, -17, 30, 29, 10)
      body.fillStyle(0xe6b387).fillCircle(0, -24, 13)
      body.fillStyle(0x503b35).fillRoundedRect(-13, -37, 26, 12, 6)
      body.fillStyle(0x372f2a).fillCircle(-4, -24, 1.7).fillCircle(4, -24, 1.7)
      if (npc) body.fillStyle(0xffeee2).fillRoundedRect(-8, -8, 16, 18, 4)
      else body.fillStyle(0xeee5d0).fillRoundedRect(-8, -10, 16, 7, 2)
      return this.add.container(x, y, [body])
    }

    create() {
      this.obstacles = []
      this.destinations = []
      this.target = null
      this.touch = { x: 0, y: 0 }
      this.prompt = null
      this.pausedForChat = false
      this.bounds = { x: 1120, y: 760 }
      const g = this.add.graphics()
      if (this.place === 'town') this.town(g)
      else this.restaurant(g)
      this.player = this.drawPerson(this.position.x, this.position.y, palette.teal).setDepth(10)
      this.cameras.main.setBounds(0, 0, this.bounds.x, this.bounds.y)
      this.cameras.main.startFollow(this.player, true, 0.14, 0.14)
      this.cameras.main.setZoom(1)
      this.keys = this.input.keyboard?.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT', false) as typeof this.keys
      this.input.on('pointerdown', this.pointTo, this)
      this.game.events.on('world-move', this.setTouch, this)
      this.game.events.on('world-interact', this.interact, this)
      this.game.events.on('world-chat', this.setChat, this)
      this.input.keyboard?.on('keydown-ENTER', this.interact, this)
      this.events.once('shutdown', () => {
        this.input.off('pointerdown', this.pointTo, this)
        this.input.keyboard?.off('keydown-ENTER', this.interact, this)
        this.game.events.off('world-move', this.setTouch, this)
        this.game.events.off('world-interact', this.interact, this)
        this.game.events.off('world-chat', this.setChat, this)
      })
      this.guide=this.directionToGoal()
      bridge.status({location:this.place,interaction:null,guide:this.guide})
    }

    private directionToGoal():GuideDirection|null {
      const destination=this.destinations[0]?.point
      if(!destination||distance(this.position,destination)<65)return null
      const dx=destination.x-this.position.x,dy=destination.y-this.position.y
      return Math.abs(dx)>=Math.abs(dy)?(dx>=0?'right':'left'):(dy>=0?'down':'up')
    }

    private pointTo(pointer: Phaser.Input.Pointer) {
      if (this.pausedForChat) return
      const p = this.cameras.main.getWorldPoint(pointer.x, pointer.y)
      this.target = { x: p.x, y: p.y }
    }

    private setTouch(direction: Point) {
      this.target = null
      this.touch = direction
    }

    private setChat(open: boolean) {
      this.pausedForChat = open
      this.target = null
      this.touch = { x: 0, y: 0 }
    }

    private interact() {
      if (this.pausedForChat) return
      if (this.prompt === 'enter') this.scene.start('restaurant')
      else if (this.prompt === 'exit') this.scene.start('town')
      else if (this.prompt === 'talk') {
        this.setChat(true)
        bridge.talk()
      }
    }

    update(_time: number, delta: number) {
      if (this.pausedForChat) return
      const active = document.activeElement
      const typing = active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement
      const down = (name: string) => !typing && Boolean(this.keys?.[name]?.isDown)
      const k = {
        x: Number(down('RIGHT') || down('D')) - Number(down('LEFT') || down('A')),
        y: Number(down('DOWN') || down('S')) - Number(down('UP') || down('W')),
      }
      let direction = k.x || k.y ? k : this.touch
      if (direction.x || direction.y) this.target = null
      else if (this.target) {
        if (distance(this.position, this.target) < 8) this.target = null
        else direction = { x: this.target.x - this.position.x, y: this.target.y - this.position.y }
      }
      const length = Math.hypot(direction.x, direction.y)
      if (length) {
        const speed = Math.min(delta, 40) / 1000 * 235
        const step = this.target ? Math.min(speed, length) : speed
        const next = movePlayer(this.position, { x: direction.x / length * step, y: direction.y / length * step }, this.bounds, this.obstacles)
        if (this.target && distance(this.position, next) < 0.01) this.target = null
        this.position = next
        this.player.setPosition(next.x, next.y)
      }
      const near = this.destinations.find(d => distance(this.position, d.point) < 65)?.interaction ?? null
      const guide=this.directionToGoal()
      if (near !== this.prompt||guide!==this.guide) {
        this.prompt = near
        this.guide=guide
        bridge.status({ location: this.place, interaction: near, guide })
      }
    }
  }

  return new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: 800,
    height: 480,
    backgroundColor: '#7db98b',
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: [new WorldScene('town'), new WorldScene('restaurant')],
    render: { antialias: true },
  })
}
