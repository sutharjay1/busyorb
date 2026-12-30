"use client"

import { SiGithub, SiX } from "@icons-pack/react-simple-icons"
import { useState, type ReactNode } from "react"
import { moonNames, orbNames, type BusyorbState, type ShapeName } from "busyorb"
import { Busyorb } from "busyorb/react"
import { InstallButton } from "@/components/install-button"
import { ThemeButton } from "@/components/theme-button"
import { CodeBlock } from "@/components/ui/code-block"
import { InputCopy } from "@/components/ui/input-copy"
import { Slider } from "@/components/ui/slider"
import { Tabs, TabsItem } from "@/components/ui/tabs"
import { track } from "@/lib/analytics"
import { fontWeights } from "@/lib/font-weight"
import { useShape } from "@/lib/shape-context"
import { installCommand, site } from "@/lib/site"
import { typeClass } from "@/lib/type-scale"
import { cn } from "@/lib/utils"

const states: {
  id: Exclude<BusyorbState, "idle">
  label: string
  line: (percent: number) => string
}[] = [
  { id: "thinking", label: "Thinking", line: () => "Reading 12 files" },
  { id: "listening", label: "Listening", line: () => "Listening" },
  {
    id: "progress",
    label: "Progress",
    line: (percent) => `Uploading photos, ${percent}%`,
  },
  { id: "done", label: "Done", line: () => "Photos uploaded" },
  { id: "error", label: "Error", line: () => "Upload failed" },
]
const PROGRESS = states.findIndex(({ id }) => id === "progress")

const sets: { title: string; names: ShapeName[] }[] = [
  { title: "Shapes", names: orbNames },
  { title: "Moons", names: moonNames },
]

const heading = { fontVariationSettings: fontWeights.semibold }

const sizes = [16, 24, 40, 72, 112]

const options = [
  ["shape", `"stack"`, "Any shape or moon from the picker above"],
  ["state", `"idle"`, "idle, thinking, listening, progress, done or error"],
  ["progress", "none", "0 to 1. Colour fills a shape, light fills a moon"],
  ["level", "0", "Loudness while listening, or a function that returns it"],
  ["size", "48", "Diameter in pixels"],
  [
    "colors",
    "none",
    "Replaces deep, bright and rest, or low, high, glow and night",
  ],
  ["label", "none", "What a screen reader says"],
] as const

/** Stands in for a microphone: a few words, then a breath. */
function pretendVoice() {
  const t = performance.now() / 1000
  const talking = Math.max(0, Math.sin(t * 1.1) + 0.45)
  return Math.min(
    1,
    talking * (0.45 + 0.35 * Math.abs(Math.sin(t * 7.3) * Math.sin(t * 3.1)))
  )
}

function FooterLink({
  href,
  label,
  icon,
  children,
}: {
  href: string
  label?: string
  icon: ReactNode
  children: string
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label={label}
      className="group relative inline-flex items-center gap-2 text-foreground outline-none before:absolute before:-inset-x-2 before:-inset-y-3 focus-visible:ring-1 focus-visible:ring-(--focus-ring)"
    >
      {icon}
      <span className="underline-offset-4 group-hover:underline">
        {children}
      </span>
    </a>
  )
}

export function Landing() {
  const corners = useShape()
  const [shape, setShape] = useState<ShapeName>("stack")
  const [stateIndex, setStateIndex] = useState(0)
  const [percent, setPercent] = useState(40)
  const [language, setLanguage] = useState(0)

  const state = states[stateIndex]
  const orb = {
    shape,
    state: state.id,
    progress: state.id === "progress" ? percent / 100 : undefined,
    level: pretendVoice,
  }
  const shown =
    state.id === "progress"
      ? {
          react: `progress={${percent / 100}}`,
          plain: `progress: ${percent / 100}`,
        }
      : { react: `state="${state.id}"`, plain: `state: "${state.id}"` }
  const level = state.id === "listening"

  const react = `import { Busyorb } from "@/components/busyorb/react"

<Busyorb
  shape="${shape}"
  ${shown.react}${level ? "\n  level={() => mic.volume}" : ""}
  size={48}
  label="${state.line(0).split(",")[0]}"
/>`
  const plain = `import { createBusyorb } from "@/components/busyorb"

const orb = createBusyorb(element, {
  shape: "${shape}",
  ${shown.plain},${level ? "\n  level: () => mic.volume," : ""}
  size: 48,
})

orb.set({ state: "done" })`

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-12 overflow-x-clip px-5 pt-5 pb-10 sm:gap-16 sm:px-8">
      <header className="flex items-center justify-between">
        <span
          className={cn(typeClass("title"), "flex items-center gap-2.5")}
          style={heading}
        >
          <Busyorb shape={shape} state="idle" size={20} />
          {site.name}
        </span>
        <ThemeButton />
      </header>

      <main className="flex flex-col gap-16 sm:gap-20">
        <section className="flex flex-col gap-8">
          <div className="grid items-center gap-x-6 gap-y-12 sm:grid-cols-[1fr_auto]">
            <div className="flex flex-col items-start gap-5 max-sm:order-2">
              <h1
                className="max-w-[12ch] text-[length:clamp(2.25rem,7.2vw,3.25rem)] leading-[1.08] text-balance"
                style={heading}
              >
                Loading orbs that show what is going on
              </h1>
              <p
                className={cn(
                  typeClass("title"),
                  "max-w-[38ch] text-pretty text-muted-foreground"
                )}
              >
                Twelve small loading orbs for React and plain JavaScript. Six
                are shapes that move and fill with colour. Six are moons that
                fill with light.
              </p>
              <InstallButton />
            </div>
            <div className="flex justify-center py-6 sm:p-4">
              <Busyorb {...orb} size={264} label={state.line(percent)} />
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <div className="scrollbar-hide scroll-fade-x overflow-x-auto">
              <Tabs
                selectedIndex={stateIndex}
                onSelect={setStateIndex}
                idPrefix="state"
                aria-label="State"
                className="w-max"
              >
                {states.map(({ id, label }, index) => (
                  <TabsItem key={id} index={index} label={label} />
                ))}
              </Tabs>
            </div>
            {/* The other states do not read it. Touching it brings it back. */}
            <div
              className={cn(
                "transition-opacity duration-150 focus-within:opacity-100 hover:opacity-100",
                state.id !== "progress" && "opacity-50"
              )}
            >
              <Slider
                size="default"
                variant="scrubber"
                label="Progress"
                value={percent}
                onChange={(value) => {
                  setPercent(value as number)
                  setStateIndex(PROGRESS)
                }}
                formatValue={(value) => `${value}%`}
              />
            </div>
            {sets.map(({ title, names }) => (
              <fieldset key={title}>
                <legend
                  className={cn(
                    typeClass("body"),
                    "pb-2 text-muted-foreground"
                  )}
                >
                  {title}
                </legend>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                  {names.map((name) => (
                    <label
                      key={name}
                      className={cn(
                        typeClass("body"),
                        "flex cursor-pointer flex-col items-center gap-3 pt-5 pb-3 text-muted-foreground capitalize select-none",
                        corners.container,
                        "transition-colors duration-80 hover:text-foreground",
                        "has-checked:bg-active has-checked:text-foreground",
                        "has-focus-visible:ring-1 has-focus-visible:ring-(--focus-ring)"
                      )}
                    >
                      <input
                        type="radio"
                        name="shape"
                        value={name}
                        checked={shape === name}
                        onChange={() => setShape(name)}
                        className="sr-only"
                      />
                      <Busyorb
                        {...orb}
                        shape={name}
                        size={44}
                        role="presentation"
                        aria-hidden
                      />
                      {name}
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
          </div>
        </section>

        <section className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <h2 className={typeClass("display")} style={heading}>
              Clear at 16 pixels
            </h2>
            <p
              className={cn(
                typeClass("title"),
                "max-w-[56ch] text-pretty text-muted-foreground"
              )}
            >
              Small shapes get extra samples so thin lines stay clean, and small
              moons leave out the craters. All orbs on a page share one WebGL
              context, and the ones out of view stop drawing.
            </p>
          </div>
          <div
            className={cn(
              corners.container,
              "flex flex-col gap-8 bg-surface-2 p-6 shadow-surface-2 sm:p-8"
            )}
          >
            <p
              className={cn(
                typeClass("title"),
                "flex items-center gap-2.5 tabular-nums"
              )}
            >
              <Busyorb {...orb} size={16} role="presentation" aria-hidden />
              {state.line(percent)}
            </p>
            <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-8">
              {sizes.map((size) => (
                <div
                  key={size}
                  className="flex flex-col items-center gap-4 max-sm:last:hidden"
                >
                  <Busyorb
                    {...orb}
                    size={size}
                    role="presentation"
                    aria-hidden
                  />
                  <span
                    className={cn(
                      typeClass("caption"),
                      "text-muted-foreground tabular-nums"
                    )}
                  >
                    {size}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <h2 className={typeClass("display")} style={heading}>
              Add it to your project
            </h2>
            <p
              className={cn(
                typeClass("title"),
                "max-w-[56ch] text-pretty text-muted-foreground"
              )}
            >
              The command copies the source into a project set up for shadcn. It
              adds no packages.
            </p>
          </div>
          <InputCopy
            value={installCommand}
            aria-label="Install command"
            onCopy={() => track("copied", { what: "install" })}
          />
          <div className="flex flex-col gap-3">
            <Tabs
              selectedIndex={language}
              onSelect={setLanguage}
              idPrefix="language"
              aria-label="Language"
              className="w-max"
            >
              <TabsItem index={0} label="React" />
              <TabsItem index={1} label="JavaScript" />
            </Tabs>
            <CodeBlock
              code={language === 0 ? react : plain}
              title={language === 0 ? "loading.tsx" : "loading.js"}
              onCopy={() =>
                track("copied", {
                  what: language === 0 ? "react" : "javascript",
                })
              }
            />
          </div>
          <div className="overflow-x-auto">
            <table className={cn(typeClass("body"), "w-full text-left")}>
              <thead>
                <tr className="text-muted-foreground">
                  <th scope="col" className="py-2 pr-6 font-normal">
                    Option
                  </th>
                  <th
                    scope="col"
                    className="py-2 pr-6 font-normal max-sm:hidden"
                  >
                    Default
                  </th>
                  <th scope="col" className="py-2 font-normal">
                    What it does
                  </th>
                </tr>
              </thead>
              <tbody>
                {options.map(([name, initial, meaning]) => (
                  <tr
                    key={name}
                    className="border-t-[0.5px] border-border align-top"
                  >
                    <th
                      scope="row"
                      className="py-2.5 pr-6 font-mono font-normal"
                    >
                      {name}
                    </th>
                    <td className="py-2.5 pr-6 font-mono text-muted-foreground max-sm:hidden">
                      {initial}
                    </td>
                    <td className="py-2.5">{meaning}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      <footer
        className={cn(
          typeClass("subtitle"),
          "flex flex-wrap items-end justify-between gap-x-6 gap-y-4 text-muted-foreground"
        )}
      >
        <div className="flex flex-col gap-1">
          <span>11 KB gzipped. Draws a flat orb where there is no GPU.</span>
          <span>Holds still for visitors who ask for less motion.</span>
        </div>
        <div className={cn(typeClass("title"), "flex gap-6")}>
          <FooterLink
            href={site.author.url}
            label="@sutharjay0 on X"
            icon={
              // Square and thin, so a little smaller and heavier than the round mark.
              <SiX
                size={18}
                stroke="currentColor"
                // eslint-disable-next-line ff/icon-stroke -- a filled logo, not a line icon
                strokeWidth={0.5}
                className="overflow-visible"
                title=""
                aria-hidden
              />
            }
          >
            @sutharjay0
          </FooterLink>
          <FooterLink
            href={site.repo}
            icon={<SiGithub size={20} title="" aria-hidden />}
          >
            GitHub
          </FooterLink>
        </div>
      </footer>
    </div>
  )
}
