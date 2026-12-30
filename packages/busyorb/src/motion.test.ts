import { describe, expect, it } from "vitest"
import { levelFor, shareBelow } from "./fill"
import { OrbMotion, type Goal, type Movement } from "./motion"

/** Counts points of a disc under a level, without the formula under test. */
function countBelow(level: number, steps = 700) {
  let below = 0
  let all = 0
  for (let i = 0; i < steps; i++) {
    for (let j = 0; j < steps; j++) {
      const x = ((i + 0.5) / steps) * 2 - 1
      const y = ((j + 0.5) / steps) * 2 - 1
      if (x * x + y * y > 1) continue
      all++
      if (y < level) below++
    }
  }
  return below / all
}

const goal = (change: Partial<Goal>): Goal => ({
  state: "progress",
  progress: 0,
  level: 0,
  speed: 1,
  ...change,
})

function run(motion: Movement, to: Goal, seconds: number) {
  let pose = motion.step(to, 0)
  for (let t = 0; t < seconds; t += 1 / 60) pose = motion.step(to, 1 / 60)
  return pose
}

describe("fill", () => {
  it.each([0, 0.1, 0.25, 0.4, 0.5, 0.75, 0.9, 1])(
    "fills %f of the disc",
    (share) => {
      expect(countBelow(levelFor(share))).toBeCloseTo(share, 2)
      expect(shareBelow(levelFor(share))).toBeCloseTo(share, 5)
    }
  )

  it("keeps values outside 0 to 1 on the orb", () => {
    expect(levelFor(-1)).toBe(-1)
    expect(levelFor(7)).toBe(1)
    expect(levelFor(NaN)).toBe(-1)
  })
})

describe("motion", () => {
  it("starts on the given progress", () => {
    const to = goal({ progress: 0.4 })
    const pose = new OrbMotion(to).step(to, 0)
    expect(pose.progress).toBeCloseTo(0.4)
    expect(pose.measured).toBe(1)
  })

  it("never shows more than the progress it was given", () => {
    const motion = new OrbMotion(goal({ progress: 0.1 }))
    let before = 0
    for (let i = 0; i < 180; i++) {
      const { progress } = motion.step(goal({ progress: 0.6 }), 1 / 60)
      expect(progress).toBeLessThanOrEqual(0.6 + 1e-9)
      expect(progress).toBeGreaterThanOrEqual(before)
      before = progress
    }
    expect(before).toBeCloseTo(0.6, 3)
  })

  it("goes from thinking to progress without passing it", () => {
    const motion = new OrbMotion(goal({ state: "thinking", progress: 0.9 }))
    run(motion, goal({ state: "thinking" }), 1)
    expect(motion.step(goal({ progress: 0.3 }), 1 / 60).progress).toBeCloseTo(
      0.3
    )
  })

  it("closes when done and breaks on an error", () => {
    const motion = new OrbMotion(goal({ progress: 0.9 }))
    expect(run(motion, goal({ state: "done" }), 2).whole).toBeGreaterThan(0.99)
    const pose = run(motion, goal({ state: "error" }), 2)
    expect(pose.whole).toBeLessThan(0.01)
    expect(pose.broken).toBeGreaterThan(0.99)
  })
})
