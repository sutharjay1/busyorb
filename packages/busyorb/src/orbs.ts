import type { Family, Frame, Look } from "./look"
import { OrbMotion } from "./motion"
import { orbFragment } from "./orb-glsl"

/** Loud voices and errors need a little room. */
const REACH = 1.25

/** The same states as a flat disc, for browsers without a GPU. */
function flat(
  target: CanvasRenderingContext2D,
  { side, pose, colors, alert }: Frame
) {
  const { deep = "", bright = "", rest = "" } = colors
  const radius = (side / REACH / 2) * 0.94
  target.clearRect(0, 0, side, side)
  target.save()
  target.translate(side / 2, side / 2)
  const disc = (from = 0, to = Math.PI * 2) => {
    target.beginPath()
    target.arc(0, 0, radius, from, to)
    target.fill()
  }
  if (pose.broken > 0.5) {
    target.fillStyle = alert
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
  } else if (pose.measured > 0.5) {
    target.fillStyle = rest
    disc()
    target.beginPath()
    target.rect(-radius, -pose.fill * radius, radius * 2, radius * 3)
    target.clip()
    target.fillStyle = deep
    disc()
  } else {
    target.fillStyle = deep
    disc()
    if (pose.whole < 0.5) {
      // A smaller disc goes round inside while the work has no known end.
      const size = radius * (0.3 + 0.25 * pose.level)
      const turn = pose.time * 2
      target.fillStyle = bright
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

const family: Family = {
  reach: REACH,
  fragment: orbFragment,
  // Fine lines on a small orb need more samples, and cost little there.
  detail: (diameter) => ({
    samples: diameter < 70 ? 3 : diameter < 260 ? 2 : 1,
  }),
  start: (goal) => new OrbMotion(goal),
  flat,
}

// Each look below is GLSL for `float shape(vec3 p)`: the distance from p to an
// orb with a radius of 1. u_time moves it, u_level follows the voice, and
// u_energy goes to 1 while thinking.

const REST = "#8b8b93"

/** Discs on a pole. A wave runs up and changes how wide they are. */
const stack: Look = {
  family,
  colors: { deep: "#f0420c", bright: "#ffc05c", rest: REST },
  glsl: `
    float plate(vec3 p, float i) {
      float y = i * 0.27;
      float wave = 0.5 + 0.5 * sin(u_time * 2.2 - i * 1.05);
      float swing = 0.12 + 0.16 * u_energy;
      float wide = sqrt(max(1.0 - y * y * 1.02, 0.03)) * (1.0 - swing * wave + 0.22 * u_level * wave);
      vec2 d = vec2(length(p.xz) - wide + 0.085, abs(p.y - y) - 0.005);
      return min(max(d.x, d.y), 0.0) + length(max(d, 0.0)) - 0.085;
    }
    float shape(vec3 p) {
      p = tiltX(p, -0.42);
      float i = clamp(floor(p.y / 0.27 + 0.5), -2.0, 2.0);
      return min(plate(p, i), min(plate(p, i - 1.0), plate(p, i + 1.0)));
    }`,
}

/** One thread wound round a ball, always climbing. */
const coil: Look = {
  family,
  colors: { deep: "#1a49ff", bright: "#7fdcff", rest: REST },
  glsl: `
    float shape(vec3 p) {
      p = tiltX(p, 0.38);
      p.xy = mat2(0.94, 0.34, -0.34, 0.94) * p.xy;
      float r = max(length(p), 0.001);
      float down = acos(clamp(p.y / r, -1.0, 1.0));
      float turns = 5.0;
      float around = atan(p.z, p.x) / TAU - u_time * 0.34;
      float lane = down * turns / PI - around;
      float off = (fract(lane) - 0.5) * PI / turns * r;
      float ends = smoothstep(0.0, 0.5, sin(down));
      float swell = 0.5 + 0.5 * sin(down * 4.0 + u_time * 2.0);
      float thick = (0.088 + 0.05 * u_energy * swell + 0.09 * u_level * swell) * ends;
      float ball = 0.89 - 0.03 * u_level;
      return (length(vec2(off, r - ball)) - thick) * 0.8;
    }`,
}

/** Three hoops and a bead, each turning on its own axis. */
const gyre: Look = {
  family,
  colors: { deep: "#e08a00", bright: "#fff07a", rest: REST },
  glsl: `
    float hoop(vec3 p, float size, float wide) {
      vec2 q = vec2(length(p.xz) - size, p.y);
      vec2 d = abs(q) - vec2(0.02, wide);
      return min(max(d.x, d.y), 0.0) + length(max(d, 0.0)) - 0.035;
    }
    float shape(vec3 p) {
      float t = u_time;
      float wide = 0.1 + 0.07 * u_level;
      float d = hoop(tiltX(turnZ(p, t * 0.9), 0.95 + 0.3 * sin(t * 0.5)), 0.92, wide);
      d = min(d, hoop(tiltX(turnZ(p, -t * 1.3 + 1.0), 1.15), 0.7, wide));
      d = min(d, hoop(tiltX(turnZ(p, t * 1.8 + 2.4), 0.8), 0.48, wide));
      return min(d, length(p) - 0.2 - 0.1 * u_level - 0.05 * u_energy * sin(t * 4.0));
    }`,
}

/** A ball in eight wedges that opens and closes like a bud. */
const petal: Look = {
  family,
  colors: { deep: "#f0206a", bright: "#ffb3a0", rest: REST },
  glsl: `
    float shape(vec3 p) {
      p = tiltX(p, 0.95);
      float a = atan(p.z, p.x) + u_time * 0.35;
      float part = TAU / 8.0;
      float i = floor(a / part);
      a = (fract(a / part) - 0.5) * part;
      float open = 0.5 + 0.5 * sin(u_time * 2.0 + mod(i, 2.0) * PI);
      open = mix(0.35, 1.0, u_energy) * open + u_level * 0.7;
      vec3 q = vec3(cos(a) * length(p.xz), p.y, sin(a) * length(p.xz));
      q.x -= 0.1 * open;
      float ball = length(q) - 0.9;
      float wedge = abs(q.z) * cos(part * 0.5) - q.x * sin(part * 0.5) + 0.05;
      float hollow = 0.16 - length(q.xz);
      float d = roundMax(ball, wedge, 0.09);
      return roundMax(d, hollow, 0.07) * 0.8;
    }`,
}

/** Drops that chase each other, part and run together again. */
const merge: Look = {
  family,
  colors: { deep: "#00966b", bright: "#c3f58a", rest: REST },
  glsl: `
    float shape(vec3 p) {
      float t = u_time * 1.1;
      float d = length(p) - 0.2 - 0.16 * u_level;
      for (int i = 0; i < 5; i++) {
        float k = float(i) * 1.2566;
        float beat = sin(t * 1.7 + k * 2.0);
        // Uneven speeds bring neighbours together and let them go.
        float a = t + k + (0.26 + 0.12 * u_energy) * sin(t * 1.3 + k * 3.0);
        vec3 c = vec3(cos(a), sin(a), 0.5 * sin(t + k * 2.0)) * (0.56 + 0.05 * beat);
        float size = 0.33 + 0.05 * beat + 0.07 * u_level * sin(t * 6.0 + k * 3.0);
        d = roundMin(d, length(p - c) - size, 0.24);
      }
      return d * 0.9;
    }`,
}

/** A ball cut in three layers. One layer after another makes a quarter turn. */
const twist: Look = {
  family,
  colors: { deep: "#5a3df0", bright: "#d3b8ff", rest: REST },
  glsl: `
    float shape(vec3 p) {
      p = tiltX(turnY(p, 0.62 + u_time * 0.12), 0.0);
      float beat = u_time * 0.85;
      float step_ = floor(beat);
      float move = smoothstep(0.1, 0.9, fract(beat)) * PI * 0.5;
      float axis = mod(step_, 3.0);
      if (axis > 1.5) p = p.yzx; else if (axis > 0.5) p = p.zxy;
      float layer = mod(step_ * 2.0, 3.0) - 1.0;
      float gap = 0.028 + 0.05 * u_level;
      float size = 0.333;
      // The turning layer and the still ones are two bodies, so the cut stays clean.
      vec3 q = turnY(p, move);
      float mine = abs(p.y - layer * size * 2.0) - size;
      float edge = layer == 0.0 ? 0.0 : (p.y * layer > 0.0 ? 1.0 : 0.0);
      if (layer != 0.0) mine = size - p.y * layer;
      float a = roundMax(blocks(q, size, gap), mine, 0.02);
      float b = roundMax(blocks(p, size, gap), -mine, 0.02);
      return min(a, b) * 0.8;
    }`,
}

export const orbs = { stack, coil, gyre, petal, merge, twist }
