import { rgb } from "./color"
import type { Frame } from "./look"
import { shapes, type ShapeName } from "./shapes"

const VERTEX = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`

type Program = {
  program: WebGLProgram
  uniforms: Map<string, { at: WebGLUniformLocation; whole: boolean }>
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
    const look = shapes[shape]
    const program = gl.createProgram()
    const sources = [
      [gl.VERTEX_SHADER, VERTEX],
      [gl.FRAGMENT_SHADER, look.family.fragment(look.glsl)],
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
      loaded = { program, uniforms: new Map() }
      const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS)
      for (let i = 0; i < count; i++) {
        const info = gl.getActiveUniform(program, i)
        const at = info && gl.getUniformLocation(program, info.name)
        if (at)
          loaded.uniforms.set(info.name, { at, whole: info.type === gl.INT })
      }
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
  paint(target: CanvasRenderingContext2D, shape: ShapeName, frame: Frame) {
    const { gl, canvas } = this
    if (!gl) return false
    const loaded = this.load(gl, shape)
    if (!loaded) return false
    const { side } = frame
    // A new canvas is 300 by 150, so look at the shorter side.
    if (canvas.height < side) canvas.width = canvas.height = side

    const { family, values } = shapes[shape]
    const diameter = side / family.reach
    gl.viewport(0, 0, side, side)
    gl.useProgram(loaded.program)
    const numbers = {
      ...frame.pose,
      ...values,
      ...family.detail(diameter),
      size: side,
      reach: family.reach,
      px: 2 / diameter,
    }
    for (const [name, value] of Object.entries(numbers)) {
      const uniform = loaded.uniforms.get(`u_${name}`)
      if (uniform?.whole) gl.uniform1i(uniform.at, value)
      else if (uniform) gl.uniform1f(uniform.at, value)
    }
    const colors = { ...frame.colors, alert: frame.alert }
    for (const [name, value] of Object.entries(colors)) {
      const uniform = loaded.uniforms.get(`u_${name}`)
      if (uniform) gl.uniform3fv(uniform.at, rgb(value))
    }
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

let shared: Painter | null = null

export const painter = () => (shared ??= new Painter())
