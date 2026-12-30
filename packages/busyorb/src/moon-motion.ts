import { clamp01 } from "./fill"
import { Spring, type BusyorbState, type Goal, type Movement } from "./motion"
import { nearestTurn, phaseAngle } from "./phase"

const RING_SECONDS = 0.9
const REST: Partial<Record<BusyorbState, number>> = {
  idle: 0.72,
  thinking: 0.5,
  listening: 0.62,
  done: 1,
  error: 1,
}

export class MoonMotion implements Movement {
  private angle: Spring
  private level = new Spring(14)
  private eclipse = new Spring(7)
  private ringTime = -1
  private spin = 0.6
  private time = 0
  private state: BusyorbState

  constructor(goal: Goal) {
    this.state = goal.state
    this.angle = new Spring(9, this.rest(goal))
    this.eclipse.jump(goal.state === "error" ? 1 : 0)
  }

  private rest(goal: Goal) {
    return phaseAngle(
      goal.state === "progress" ? goal.progress : (REST[goal.state] ?? 1)
    )
  }

  step(goal: Goal, dt: number) {
    if (goal.state !== this.state) {
      if (goal.state === "done") this.ringTime = 0
      this.state = goal.state
    }
    const moving = dt * goal.speed
    this.time += moving
    this.spin += moving * 0.22

    const angle = this.angle
    if (goal.state === "thinking") {
      // The light goes round, and hurries through the dark part of its turn.
      const dark = (1 - Math.cos(angle.value)) / 2
      const pace = -(1.7 + 2.3 * dark) * goal.speed
      angle.velocity += (pace - angle.velocity) * (1 - Math.exp(-6 * dt))
      angle.value += angle.velocity * dt
    } else {
      const sway = goal.state === "idle" ? Math.sin(this.time * 0.7) * 0.14 : 0
      angle.step(nearestTurn(this.rest(goal), angle.value) + sway, dt)
    }

    const listening = goal.state === "listening"
    this.level.step(listening ? clamp01(goal.level) : 0, dt)
    this.eclipse.step(goal.state === "error" ? 1 : 0, dt)
    if (this.ringTime >= 0) this.ringTime += dt
    if (this.ringTime > RING_SECONDS || goal.state !== "done")
      this.ringTime = -1
    return this.pose()
  }

  settle(goal: Goal) {
    this.state = goal.state
    this.angle.jump(this.rest(goal))
    this.level.jump(0)
    this.eclipse.jump(goal.state === "error" ? 1 : 0)
    this.ringTime = -1
    return this.pose()
  }

  private pose() {
    const t = Math.max(0, this.ringTime) / RING_SECONDS
    return {
      angle: this.angle.value,
      spin: this.spin,
      time: this.time,
      level: Math.max(0, this.level.value),
      eclipse: clamp01(this.eclipse.value),
      ring: 1 - Math.pow(1 - Math.min(t, 1), 3),
    }
  }
}
