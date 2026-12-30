import { clamp01 } from "./fill"
import type { Colors, Look } from "./look"
import type { BusyorbState, Goal, Movement } from "./motion"
import { painter } from "./painter"
import { shapes, type ShapeName } from "./shapes"

export interface BusyorbOptions {
  /** Which orb or moon. */
  shape?: ShapeName
  /** What it shows. Defaults to "progress" when `progress` is set, else "idle". */
  state?: BusyorbState
  /** 0 to 1. This share of the orb has its colour, or its light. */
  progress?: number | null
  /** 0 to 1, the loudness while listening. Pass a function to have it read on
   *  every frame. */
  level?: number | (() => number)
  /** Diameter in CSS pixels. */
  size?: number
  /** 1 is normal and 0 holds the shape still. */
  speed?: number
  paused?: boolean
  /** Replaces some or all colours of the orb. Orbs have deep, bright and rest,
   *  and moons have low, high, glow and night. */
  colors?: Colors
  /** The colour in the error state. */
  errorColor?: string
  /** Draws the flat version that browsers without a GPU get. */
  flat?: boolean
}

export interface BusyorbHandle {
  /** Changes the given options and keeps the others. */
  set(options: BusyorbOptions): void
  destroy(): void
}

const FRAME_MS = 1000 / 61

class Orb {
  readonly canvas = document.createElement("canvas")
  private context = this.canvas.getContext("2d")
  private family: Look["family"]
  private motion: Movement
  visible = true

  constructor(public options: BusyorbOptions) {
    this.canvas.setAttribute("aria-hidden", "true")
    this.family = this.look().family
    this.motion = this.family.start(this.goal())
    this.resize()
  }

  private look() {
    return shapes[this.options.shape ?? "stack"]
  }

  goal(): Goal {
    const { state, progress, level, speed } = this.options
    return {
      state: state ?? (progress == null ? "idle" : "progress"),
      progress: clamp01(progress ?? 0),
      level: typeof level === "function" ? level() : (level ?? 0),
      speed: Math.max(0, speed ?? 1),
    }
  }

  resize() {
    const { family } = this.look()
    if (family !== this.family) {
      this.family = family
      this.motion = family.start(this.goal())
    }
    const box = Math.max(1, this.options.size ?? 48) * family.reach
    const side = Math.max(
      2,
      Math.round(box * Math.min(window.devicePixelRatio || 1, 2))
    )
    if (this.canvas.width !== side)
      this.canvas.width = this.canvas.height = side
    this.canvas.style.cssText = `position:absolute;left:50%;top:50%;width:${box}px;height:${box}px;max-width:none;transform:translate(-50%,-50%);pointer-events:none`
  }

  paint(dt: number, still: boolean) {
    if (!this.context) return
    const {
      shape = "stack",
      colors,
      errorColor = "#ff3b30",
      flat,
    } = this.options
    const { family, colors: own } = this.look()
    const goal = this.goal()
    const frame = {
      pose: still ? this.motion.settle(goal) : this.motion.step(goal, dt),
      colors: { ...own, ...colors },
      alert: errorColor,
      side: this.canvas.width,
    }
    if (flat || !painter().paint(this.context, shape, frame))
      family.flat(this.context, frame)
  }
}

// One loop draws every orb on the page, and stops when none can be seen.
const orbs = new Set<Orb>()
let frame = 0
let last = 0
let watcher: IntersectionObserver | null = null
let calm: MediaQueryList | null = null

function tick(now: number) {
  frame = 0
  if (now - last >= FRAME_MS) {
    const dt = Math.min((now - last) / 1000, 0.05)
    last = now
    for (const orb of orbs) {
      if (orb.visible && !orb.options.paused) orb.paint(dt, false)
    }
  }
  wake()
}

function wake() {
  if (frame || calm?.matches || document.hidden) return
  for (const orb of orbs) {
    if (orb.visible && !orb.options.paused) {
      frame = requestAnimationFrame(tick)
      return
    }
  }
}

function repaint() {
  for (const orb of orbs) {
    orb.resize()
    orb.paint(0, !!calm?.matches)
  }
  wake()
}

function start() {
  if (watcher) return
  watcher = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        for (const orb of orbs)
          if (orb.canvas === target) orb.visible = isIntersecting
      }
      wake()
    },
    { rootMargin: "64px" }
  )
  calm = window.matchMedia("(prefers-reduced-motion: reduce)")
  calm.addEventListener("change", repaint)
  document.addEventListener("visibilitychange", wake)
  window.addEventListener("resize", repaint)
}

function stop() {
  cancelAnimationFrame(frame)
  frame = 0
  watcher?.disconnect()
  watcher = null
  calm?.removeEventListener("change", repaint)
  document.removeEventListener("visibilitychange", wake)
  window.removeEventListener("resize", repaint)
}

/** Puts an orb in the middle of an element. */
export function createBusyorb(
  element: HTMLElement,
  options: BusyorbOptions = {}
): BusyorbHandle {
  start()
  const orb = new Orb(options)
  if (getComputedStyle(element).position === "static")
    element.style.position = "relative"
  element.append(orb.canvas)
  orbs.add(orb)
  watcher?.observe(orb.canvas)
  orb.paint(0, !!calm?.matches)
  wake()

  return {
    set(next) {
      orb.options = { ...orb.options, ...next }
      orb.resize()
      const still = !!calm?.matches || !!orb.options.paused
      if (still || !frame) orb.paint(0, still)
      wake()
    },
    destroy() {
      watcher?.unobserve(orb.canvas)
      orbs.delete(orb)
      orb.canvas.remove()
      if (orbs.size === 0) stop()
    },
  }
}
