export const clamp01 = (value: number) =>
  Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0

/** The share of a disc below a level, from -1 at the bottom to 1 at the top. */
export const shareBelow = (level: number) => {
  const h = Math.min(1, Math.max(-1, level))
  return 0.5 + (Math.asin(h) + h * Math.sqrt(1 - h * h)) / Math.PI
}

/** The level that leaves this share of the disc below it. A disc is narrow at
 *  its ends, so 10% done is higher up than 10% of the height. */
export function levelFor(share: number) {
  const goal = clamp01(share)
  let low = -1
  let high = 1
  for (let i = 0; i < 24; i++) {
    const middle = (low + high) / 2
    if (shareBelow(middle) < goal) low = middle
    else high = middle
  }
  return goal === 0 ? -1 : goal === 1 ? 1 : (low + high) / 2
}
