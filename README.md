# Busyorb

Six 3D loading orbs for the web. They move while something is going on, fill with colour as it gets done, and close
into one whole orb at the end. There is a React component and a plain JavaScript version, and neither needs another
package.

**[busyorb.pages.dev](https://busyorb.pages.dev)**

![Six loading orbs side by side: stack, coil, gyre, petal, merge and twist](docs/shapes.jpg)

## Install

In a project set up for [shadcn](https://ui.shadcn.com), this copies the source into `components/busyorb`:

```bash
npx shadcn@latest add https://busyorb.pages.dev/r/busyorb.json
```

## Use it

```tsx
import { Busyorb } from "@/components/busyorb/react"

<Busyorb state="thinking" size={16} />
<Busyorb progress={0.4} shape="coil" label="Uploading photos" />
<Busyorb state="listening" level={() => mic.volume} />
```

Without React:

```js
import { createBusyorb } from "@/components/busyorb"

const orb = createBusyorb(element, { shape: "twist", state: "thinking" })
orb.set({ state: "done" })
orb.destroy()
```

## Shapes

| Shape   | How it moves                                          |
| ------- | ----------------------------------------------------- |
| `stack` | A wave runs through a pile of discs                   |
| `coil`  | One thread keeps climbing around a ball               |
| `gyre`  | Three hoops turn around a bead, each on its own axis  |
| `petal` | Eight wedges open and close in turn                   |
| `merge` | Drops chase each other, part and run together         |
| `twist` | A cut ball turns one layer at a time                  |

## States

| State       | What the orb does                                             |
| ----------- | ------------------------------------------------------------- |
| `idle`      | Moves slowly                                                  |
| `thinking`  | Moves faster and further, for work without a known end        |
| `listening` | Swells with `level`                                           |
| `progress`  | Fills with colour from the bottom. The default with `progress` |
| `done`      | Closes into one smooth orb                                    |
| `error`     | Splits in two and turns red                                   |

A change of state starts from the shape on screen, so it never jumps.

## Options

| Option       | Default   | What it does                                                        |
| ------------ | --------- | ------------------------------------------------------------------- |
| `shape`      | `"stack"` | One of the shapes above                                             |
| `state`      | `"idle"`  | One of the states above                                             |
| `progress`   |           | 0 to 1. How much of the orb has its colour                          |
| `level`      | `0`       | Loudness from 0 to 1, or a function that is read on every frame     |
| `size`       | `48`      | Diameter in CSS pixels                                              |
| `speed`      | `1`       | How fast it moves                                                   |
| `paused`     | `false`   | Holds the current frame                                             |
| `colors`     |           | Replaces any of `deep`, `bright` and `rest` with a CSS colour       |
| `errorColor` | `#ff3b30` | The colour in the `error` state                                     |
| `flat`       | `false`   | Draws the version that browsers without a GPU get                   |
| `label`      |           | React only. What a screen reader says                               |

## How it works

- **Shapes.** Each orb is a short distance function in GLSL, and one shared shader lights it. There are no models or
  images to load.
- **Progress.** A ball is narrow at its ends, so 10% of its area is higher up than 10% of its height. `fill.ts` finds
  the right height, and a test checks it by counting points on a disc. The gaps in a shape can move the coloured
  share a little. The colour never runs ahead of the number you pass.
- **Drawing.** All orbs on a page share one WebGL2 context and one animation loop. The loop skips orbs that are out of
  view and stops when the tab is hidden.
- **No GPU.** The same states are drawn as a flat disc on a 2D canvas.
- **Accessibility.** With `progress` the React component is a `progressbar`. With only a `label` it is an image, and
  with neither it is hidden from screen readers. Visitors who ask for less motion get a still orb that updates when
  its options change.

## Work on it

```bash
npm install
npm run dev
```

| Command             | What it does                                                       |
| ------------------- | ------------------------------------------------------------------ |
| `npm test`          | Tests the fill and the movement                                    |
| `npm run build:lib` | Builds the package into `packages/busyorb/dist`                   |
| `npm run build`     | Builds the install file and the site into `out/`                   |
| `npm run deploy`    | Builds and uploads the site to the Cloudflare Pages project `busyorb` |

The library is in `packages/busyorb/src`, and the page is `components/landing.tsx`. To add a shape, add an entry
to `shapes.ts` with three colours and a GLSL function that returns the distance to the orb. The site picks it up by itself.

The live site counts visits and copied commands with Kobbe. The library sends nothing.

## Credits

The site uses [Fluid Functionalism](https://www.fluidfunctionalism.com) components and
[Keyline icons](https://keylineicons.com).
