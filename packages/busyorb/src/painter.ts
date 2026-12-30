import { rgb } from "./color"
import { fragment, UNIFORMS, VERTEX } from "./glsl"
import type { Pose } from "./motion"
import { shapes, type Palette, type ShapeName } from "./shapes"

/** Half the canvas in orb radii. Loud voices and errors need the extra room. */
export const REACH = 1.25

export interface Scene extends Pose {
  shape: ShapeName
  palette: Palette
  alert: string
  /** Side of the square canvas in device pixels. */
  side: number
}

type Program = {
  program: WebGLProgram
  at: Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null>
}

/** One WebGL context for the whole page. Browsers drop the oldest context after
 *  about sixteen, so every orb is drawn here and copied to its own canvas. */
class Painter {
  private canvas = document.createElement("canvas")
  private gl: WebGL2RenderingContext | null
  private programs = new Map<ShapeName, Program | null>()

  constructor() {
    this.canvas.addEventListener("webglcontextlost", (event) => {
      event.preventDefault()
      this.gl = null
      this.programs.clear()
    })
    this.canvas.addEventListener("webglcontextrestored", () => {
      this.gl = this.open()
    })
    this.gl = this.open()
  }

  private open() {
    return this.canvas.getContext("webgl2", {
      antialias: false,
      depth: false,
      stencil: false,
      // Without a GPU the flat orb below is faster and looks right.
      failIfMajorPerformanceCaveat: true,
    })
  }

  private load(gl: WebGL2RenderingContext, shape: ShapeName): Program | null {
    const known = this.programs.get(shape)
    if (known !== undefined) return known
    const program = gl.createProgram()
    const sources = [
      [gl.VERTEX_SHADER, VERTEX],
      [gl.FRAGMENT_SHADER, fragment(shapes[shape].glsl)],
    ] as const
    for (const [type, source] of sources) {
      const shader = gl.createShader(type)
      if (!shader) return null
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      gl.attachShader(program, shader)
      gl.deleteShader(shader)
    }
    gl.linkProgram(program)
    let loaded: Program | null = null
    if (gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const at = {} as Program["at"]
      for (const name of UNIFORMS)
        at[name] = gl.getUniformLocation(program, name)
      loaded = { program, at }
    } else if (!gl.isContextLost()) {
      const [, shader] = gl.getAttachedShaders(program) ?? []
      console.error(
        `Busyorb could not draw "${shape}".`,
        gl.getProgramInfoLog(program),
        shader && gl.getShaderInfoLog(shader)
      )
    }
    this.programs.set(shape, loaded)
    return loaded
  }

  /** Draws one orb. Returns false when there is no GPU to draw it with. */
  paint(target: CanvasRenderingContext2D, scene: Scene): boolean {
    const { gl, canvas } = this
    if (!gl) return false
    const loaded = this.load(gl, scene.shape)
    if (!loaded) return false
    const { side } = scene
    // A new canvas is 300 by 150, so look at the shorter side.
    if (canvas.height < side) canvas.width = canvas.height = side

    const { program, at } = loaded
    const diameter = side / REACH
    gl.viewport(0, 0, side, side)
    gl.useProgram(program)
    gl.uniform1f(at.u_size, side)
    gl.uniform1f(at.u_reach, REACH)
    gl.uniform1f(at.u_px, 2 / diameter)
    gl.uniform1f(at.u_time, scene.time)
    gl.uniform1f(at.u_energy, scene.energy)
    gl.uniform1f(at.u_level, scene.level)
    gl.uniform1f(at.u_whole, scene.whole)
    gl.uniform1f(at.u_broken, scene.broken)
    gl.uniform1f(at.u_measured, scene.measured)
    gl.uniform1f(at.u_fill, scene.fill)
    // Fine lines on a small orb need more samples, and cost little there.
    gl.uniform1i(at.u_samples, diameter < 70 ? 3 : diameter < 260 ? 2 : 1)
    gl.uniform3fv(at.u_deep, rgb(scene.palette.deep))
    gl.uniform3fv(at.u_bright, rgb(scene.palette.bright))
    gl.uniform3fv(at.u_rest, rgb(scene.palette.rest))
    gl.uniform3fv(at.u_alert, rgb(scene.alert))
    gl.drawArrays(gl.TRIANGLES, 0, 3)

    // WebGL counts rows from the bottom and the 2D canvas from the top.
    target.clearRect(0, 0, side, side)
    target.drawImage(
      canvas,
      0,
      canvas.height - side,
      side,
      side,
      0,
      0,
      side,
      side
    )
    return true
  }
}

/** The same states as a flat disc, for browsers without a GPU. */
export function paintFlat(target: CanvasRenderingContext2D, scene: Scene) {
  const { side, palette } = scene
  const radius = (side / REACH / 2) * 0.94
  target.clearRect(0, 0, side, side)
  target.save()
  target.translate(side / 2, side / 2)
  const disc = (from = 0, to = Math.PI * 2) => {
    target.beginPath()
    target.arc(0, 0, radius, from, to)
    target.fill()
  }
  if (scene.broken > 0.5) {
    target.fillStyle = scene.alert
    target.rotate(-0.53)
    for (const way of [-1, 1]) {
      target.save()
      target.translate(way * radius * 0.1, way * radius * -0.13)
      disc(
        way > 0 ? -Math.PI / 2 : Math.PI / 2,
        way > 0 ? Math.PI / 2 : Math.PI * 1.5
      )
      target.restore()
    }
  } else if (scene.measured > 0.5) {
    target.fillStyle = palette.rest
    disc()
    target.beginPath()
    target.rect(-radius, -scene.fill * radius, radius * 2, radius * 3)
    target.clip()
    target.fillStyle = palette.deep
    disc()
  } else {
    target.fillStyle = palette.deep
    disc()
    if (scene.whole < 0.5) {
      // A smaller disc goes round inside while the work has no known end.
      const size = radius * (0.3 + 0.25 * scene.level)
      const turn = scene.time * 2
      target.fillStyle = palette.bright
      target.beginPath()
      target.arc(
        Math.cos(turn) * radius * 0.45,
        Math.sin(turn) * radius * 0.45,
        size,
        0,
        Math.PI * 2
      )
      target.fill()
    }
  }
  target.restore()
}

let shared: Painter | null = null

export const painter = () => (shared ??= new Painter())
