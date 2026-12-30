import type { Goal, Movement } from "./motion"

/** The orbs use deep, bright and rest. The moons use low, high, glow and night. */
export type ColorName =
  "deep" | "bright" | "rest" | "low" | "high" | "glow" | "night"

export type Colors = Partial<Record<ColorName, string>>

/** Numbers for one frame. The shader reads `time` as `u_time`, and so on. */
export type Pose = Record<string, number>

export interface Frame {
  pose: Pose
  colors: Colors
  /** The colour in the error state. */
  alert: string
  /** Side of the square canvas in device pixels. */
  side: number
}

/** What the orbs have in common, and what the moons have in common. */
export interface Family {
  /** Half the canvas, in radii. The rest is room for glow and movement. */
  reach: number
  /** Puts the GLSL of one look into the shader of the family. */
  fragment(glsl: string): string
  /** How much work a pixel gets at this diameter in device pixels. */
  detail(diameter: number): Pose
  start(goal: Goal): Movement
  /** The same states in flat colours, for browsers without a GPU. */
  flat(target: CanvasRenderingContext2D, frame: Frame): void
}

export interface Look {
  family: Family
  colors: Colors
  glsl: string
  /** Fixed numbers for the shader. */
  values?: Pose
}
