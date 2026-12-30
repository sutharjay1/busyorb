"use client"

import { useEffect, useRef, type ComponentProps } from "react"
import {
  createBusyorb,
  type BusyorbHandle,
  type BusyorbOptions,
} from "./busyorb"
import { clamp01 } from "./fill"

export interface BusyorbProps
  extends BusyorbOptions, Omit<ComponentProps<"span">, "children" | "ref"> {
  /** Says what is loading. Without it an orb that shows no progress is hidden
   *  from screen readers, so put the words next to it. */
  label?: string
}

export function Busyorb({
  shape,
  state,
  progress,
  level,
  size = 48,
  speed,
  paused,
  colors,
  errorColor,
  flat,
  label,
  style,
  ...props
}: BusyorbProps) {
  const host = useRef<HTMLSpanElement>(null)
  const orb = useRef<BusyorbHandle | null>(null)
  const { deep, bright, rest, low, high, glow, night } = colors ?? {}

  useEffect(() => {
    const options: BusyorbOptions = {
      shape,
      state,
      progress,
      level,
      size,
      speed,
      paused,
      errorColor,
      flat,
      colors: Object.fromEntries(
        Object.entries({ deep, bright, rest, low, high, glow, night }).filter(
          ([, value]) => value
        )
      ),
    }
    if (orb.current) orb.current.set(options)
    else if (host.current) orb.current = createBusyorb(host.current, options)
  }, [
    shape,
    state,
    progress,
    level,
    size,
    speed,
    paused,
    errorColor,
    flat,
    deep,
    bright,
    rest,
    low,
    high,
    glow,
    night,
  ])

  useEffect(
    () => () => {
      orb.current?.destroy()
      orb.current = null
    },
    []
  )

  const measured =
    progress != null && (state === undefined || state === "progress")
  const role = measured
    ? {
        role: "progressbar",
        "aria-label": label ?? "Loading",
        "aria-valuemin": 0,
        "aria-valuemax": 100,
        // Rounded down, so 100 is only said when it is true.
        "aria-valuenow": Math.floor(clamp01(progress) * 100),
      }
    : label
      ? { role: "img", "aria-label": label }
      : { "aria-hidden": true }

  return (
    <span
      {...role}
      {...props}
      ref={host}
      style={{
        position: "relative",
        display: "inline-block",
        flexShrink: 0,
        width: size,
        height: size,
        verticalAlign: "middle",
        ...style,
      }}
    />
  )
}
