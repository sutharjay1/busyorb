import { clamp01, levelFor } from "./fill"

export type BusyorbState =
  "idle" | "thinking" | "listening" | "progress" | "done" | "error"

/** Everything one frame needs to know. */
export interface Pose {
  time: number
  energy: number
  level: number
  whole: number
  broken: number
  measured: number
  /** 0 to 1, the share that is filled. */
  progress: number
  /** The same as a height, from -1 to 1. */
  fill: number
}

export interface Goal {
  state: BusyorbState
  progress: number
  level: number
  speed: number
}

/** Moves a value to its goal without passing it, and keeps its speed when the
 *  goal changes halfway. */
class Spring {
  value = 0
  private velocity = 0
  constructor(private stiffness: number) {}
  step(goal: number, dt: number) {
    const w = this.stiffness
    const offset = this.value - goal
    const push = (this.velocity + w * offset) * dt
    const decay = Math.exp(-w * dt)
    this.velocity = (this.velocity - w * push) * decay
    this.value = goal + (offset + push) * decay
  }
  jump(goal: number) {
    this.value = goal
    this.velocity = 0
  }
}

export class Motion {
  private springs = {
    energy: new Spring(6),
    level: new Spring(16),
    whole: new Spring(9),
    broken: new Spring(10),
    measured: new Spring(12),
    progress: new Spring(9),
  }
  private time: number

  constructor(goal: Goal, time = 1.4) {
    this.time = time
    this.settle(goal)
  }

  private goals({ state, progress, level }: Goal) {
    return {
      energy: state === "thinking" ? 1 : 0,
      level: state === "listening" ? clamp01(level) : 0,
      whole: state === "done" ? 1 : 0,
      broken: state === "error" ? 1 : 0,
      measured: state === "progress" ? 1 : 0,
      progress: clamp01(progress),
    }
  }

  step(goal: Goal, dt: number): Pose {
    const { springs } = this
    const goals = this.goals(goal)
    // Nothing shows the old progress any more, so start from the new one
    // instead of falling back from a full orb.
    if (goals.measured && springs.measured.value < 0.02)
      springs.progress.jump(goals.progress)
    if (goals.measured || springs.measured.value < 0.02)
      springs.progress.step(goals.progress, dt)
    springs.energy.step(goals.energy, dt)
    springs.level.step(goals.level, dt)
    springs.whole.step(goals.whole, dt)
    springs.broken.step(goals.broken, dt)
    springs.measured.step(goals.measured, dt)
    this.time += dt * goal.speed * (1 + 0.9 * springs.energy.value)
    return this.pose()
  }

  /** The end of every movement at once, for people who ask for less motion. */
  settle(goal: Goal): Pose {
    const goals = this.goals(goal)
    for (const key of Object.keys(goals) as (keyof typeof goals)[])
      this.springs[key].jump(goals[key])
    this.springs.level.jump(0)
    return this.pose()
  }

  private pose(): Pose {
    const { energy, level, whole, broken, measured, progress } = this.springs
    return {
      time: this.time,
      energy: energy.value,
      level: Math.max(0, level.value),
      whole: clamp01(whole.value),
      broken: clamp01(broken.value),
      measured: clamp01(measured.value),
      progress: clamp01(progress.value),
      // A little past the ends, so 0 shows no colour and 1 leaves none out.
      fill: levelFor(progress.value) * 1.08,
    }
  }
}
