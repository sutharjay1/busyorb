# Busyorb

Twelve loading orbs for the web: six 3D shapes that move and fill with colour, and six moons that fill with light. They
show thinking, listening, progress, done and error. There is a React component and a plain JavaScript version, and
neither needs another package.

**[busyorb.pages.dev](https://busyorb.pages.dev)**

![A row of six shapes: stack, coil, gyre, petal, merge and twist. Below it a row of six moons: chalk, tide, ember, gale, frost and etch](docs/shapes.jpg)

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
<Busyorb progress={0.4} shape="tide" />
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

## Moons

| Moon    | What it looks like                              |
| ------- | ----------------------------------------------- |
| `chalk` | Pale ground with craters                        |
| `tide`  | Blue sea under moving clouds                    |
| `ember` | A dark crust with glowing cracks                |
| `gale`  | Bands of gas and one storm                      |
| `frost` | Ice with long cracks                            |
| `etch`  | Drawn with fine lines, like a print             |

Pass either name as `shape`.

## States

| State       | A shape                                    | A moon                                            |
| ----------- | ------------------------------------------ | ------------------------------------------------- |
| `idle`      | Moves slowly                               | Turns slowly, about three quarters lit            |
| `thinking`  | Moves faster and further                   | The light goes round                              |
| `listening` | Swells with `level`                        | The glow and the edge follow `level`              |
| `progress`  | Fills with colour from the bottom          | That share of the disc is lit                     |
| `done`      | Closes into one smooth orb                 | Becomes full and sends out one ring               |
| `error`     | Splits in two and turns red                | A second disc covers it, with a red ring around it |

`progress` is the default state when you set `progress`. The glow of a moon is half a radius wide on each side. If a
large moon sits near the edge of the window, put `overflow-x: clip` on its parent.

A change of state starts from what is on screen, so it never jumps.

## Options

| Option       | Default   | What it does                                                        |
| ------------ | --------- | ------------------------------------------------------------------- |
| `shape`      | `"stack"` | A shape or a moon from the lists above                              |
| `state`      | `"idle"`  | One of the states above                                             |
| `progress`   |           | 0 to 1. How much of the orb has its colour or its light             |
| `level`      | `0`       | Loudness from 0 to 1, or a function that is read on every frame     |
| `size`       | `48`      | Diameter in CSS pixels                                              |
| `speed`      | `1`       | How fast it moves                                                   |
| `paused`     | `false`   | Holds the current frame                                             |
| `colors`     |           | Shapes: `deep`, `bright`, `rest`. Moons: `low`, `high`, `glow`, `night` |
| `errorColor` | `#ff3b30` | The colour in the `error` state                                     |
| `flat`       | `false`   | Draws the version that browsers without a GPU get                   |
| `label`      |           | React only. What a screen reader says                               |

## How it works

- **Looks.** Each shape is a short distance function in GLSL, and each moon is a function for its ground. There are no
  models or images to load.
- **Progress.** A ball is narrow at its ends, so 10% of its area is higher up than 10% of its height. `fill.ts` finds
  the right height, and a test checks it by counting points on a disc. The gaps in a shape can move the coloured
  share a little. The colour never runs ahead of the number you pass.
- **Phase.** The edge of the light on a sphere looks like half an ellipse, so the lit share of the disc is
  `(1 + cos a) / 2` for an angle `a` between the light and the viewer. `phase.ts` turns that around. Craters and soft
  edges can move the drawn share by a point or two.
- **Drawing.** All orbs on a page share one WebGL2 context and one animation loop. The loop skips orbs that are out of
  view and stops when the tab is hidden.
- **No GPU.** The same states are drawn in flat colours on a 2D canvas.
- **Accessibility.** With `progress` the React component is a `progressbar`. With only a `label` it is an image, and
  with neither it is hidden from screen readers. Visitors who ask for less motion get a still orb that updates when
  its options change.

## Work on it

```bash
git clone https://github.com/sutharjay1/busyorb.git
cd busyorb
npm install
npm run dev
```

| Command             | What it does                                                       |
| ------------------- | ------------------------------------------------------------------ |
| `npm test`          | Tests the fill, the phase and the movement                                    |
| `npm run build:lib` | Builds the package into `packages/busyorb/dist`                   |
| `npm run build`     | Builds the install file and the site into `out/`                   |
| `npm run deploy`    | Builds and uploads the site to the Cloudflare Pages project `busyorb` |

The library is in `packages/busyorb/src`, and the page is `components/landing.tsx`. To add a shape, add an entry
to `orbs.ts` with three colours and a GLSL function that returns the distance to it. To add a moon, add an entry to
`moons.ts` with four colours and two GLSL functions, `relief` and `surface`. The site picks it up by itself.

The live site counts visits and copied commands with Kobbe. The library sends nothing.

Found a bug or drew a new orb? [Open an issue](https://github.com/sutharjay1/busyorb/issues) or a pull request.

## Credits

Made by [Jay Suthar](https://x.com/sutharjay0). The site uses
[Fluid Functionalism](https://www.fluidfunctionalism.com) components and [Keyline icons](https://keylineicons.com),
both under the MIT licence.

## Licence

[MIT](LICENSE). The components copied into the site have their own notice in
[THIRD-PARTY-LICENSES.md](THIRD-PARTY-LICENSES.md).
