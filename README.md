# Moonling

Loading orbs for the web that fill like a moon. The lit share of the disc is the progress: 40% done is 40% lit.
There is a React component and a plain JavaScript version, and neither needs another package.

**[moonling.pages.dev](https://moonling.pages.dev)**

![Six moons side by side: chalk, tide, ember, gale, frost and etch, each with more of its disc in the light](docs/worlds.jpg)

## Install

In a project set up for [shadcn](https://ui.shadcn.com), this copies the source into `components/moonling`:

```bash
npx shadcn@latest add https://moonling.pages.dev/r/moonling.json
```

## Use it

```tsx
import { Moonling } from "@/components/moonling/react"

<Moonling progress={0.4} label="Uploading photos" />
<Moonling state="thinking" world="tide" size={16} />
<Moonling state="listening" level={() => mic.volume} />
```

Without React:

```js
import { createMoonling } from "@/components/moonling"

const moon = createMoonling(element, { world: "ember", progress: 0.4 })
moon.set({ state: "done" })
moon.destroy()
```

## States

| State       | What the moon does                                        |
| ----------- | --------------------------------------------------------- |
| `idle`      | Turns slowly, about three quarters lit                    |
| `thinking`  | The light goes round, for work without a known end        |
| `listening` | The glow and the edge follow `level`                      |
| `progress`  | Fills to `progress`. The default when `progress` is set   |
| `done`      | Becomes full and sends out one ring                       |
| `error`     | A second disc slides in front, with a red ring around it  |

The glow is half a radius wide on each side. If a large moon sits near the edge of the window, put
`overflow-x: clip` on its parent so the glow does not add a scrollbar.

A change of state starts from where the moon is, so it never jumps.

## Options

| Option       | Default   | What it does                                                           |
| ------------ | --------- | ---------------------------------------------------------------------- |
| `world`      | `"chalk"` | `chalk`, `tide`, `ember`, `gale`, `frost` or `etch`                    |
| `state`      | `"idle"`  | One of the states above                                                |
| `progress`   |           | 0 to 1. This share of the disc is lit                                  |
| `level`      | `0`       | Loudness from 0 to 1, or a function that is read on every frame        |
| `size`       | `48`      | Diameter in CSS pixels. The glow falls outside and takes no space      |
| `speed`      | `1`       | How fast it turns                                                      |
| `paused`     | `false`   | Holds the current frame                                                |
| `colors`     |           | Replaces any of `low`, `high`, `glow` and `night` with a CSS colour    |
| `errorColor` | `#ff4d3d` | The ring in the `error` state                                          |
| `flat`       | `false`   | Draws the version that browsers without a GPU get                      |
| `label`      |           | React only. What a screen reader says                                  |

## How it works

- **Phase.** The edge of the light on a sphere looks like half an ellipse, so the lit share of the disc is
  `(1 + cos a) / 2` for an angle `a` between the light and the viewer. `phase.ts` turns that around, and a test
  checks it by counting points on a disc. Craters and soft edges can move the drawn share by a point or two.
- **Drawing.** All moons on a page share one WebGL2 context and one animation loop. The loop skips moons that are
  out of view and stops when the tab is hidden. Small moons leave out the fine detail.
- **No GPU.** The same phase is drawn in two flat colours on a 2D canvas.
- **Accessibility.** With `progress` the React component is a `progressbar`. With only a `label` it is an image, and
  with neither it is hidden from screen readers. Visitors who ask for less motion get a still moon that updates
  when its options change.

## Work on it

```bash
npm install
npm run dev
```

| Command             | What it does                                                       |
| ------------------- | ------------------------------------------------------------------ |
| `npm test`          | Tests the phase and the movement                                   |
| `npm run build:lib` | Builds the package into `packages/moonling/dist`                   |
| `npm run build`     | Builds the install file and the site into `out/`                   |
| `npm run deploy`    | Builds and uploads the site to the Cloudflare Pages project `moonling` |

The library is in `packages/moonling/src`, and the page is `components/landing.tsx`. To add a world, add an entry
to `worlds.ts` with four colours and two GLSL functions, `relief` and `surface`. The site picks it up by itself.

The live site counts visits and copied commands with Kobbe. The library sends nothing.

## Credits

The site uses [Fluid Functionalism](https://www.fluidfunctionalism.com) components and
[Keyline icons](https://keylineicons.com).
