import type { Look } from "./look"
import { moons } from "./moons"
import { orbs } from "./orbs"

export type OrbName = keyof typeof orbs
export type MoonName = keyof typeof moons
export type ShapeName = OrbName | MoonName

export const orbNames = Object.keys(orbs) as OrbName[]
export const moonNames = Object.keys(moons) as MoonName[]
export const shapes: Record<ShapeName, Look> = { ...orbs, ...moons }
