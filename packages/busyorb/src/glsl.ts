export const VERTEX = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`

const HEAD = `#version 300 es
precision highp float;
#define PI 3.14159265
#define TAU 6.2831853
uniform float u_size;     // canvas side in pixels
uniform float u_reach;    // half the canvas, in orb radii
uniform float u_px;       // one pixel, in orb radii
uniform float u_time;
uniform float u_energy;
uniform float u_level;
uniform float u_whole;    // 1 when done: every shape closes into a ball
uniform float u_broken;   // 1 on an error: the ball splits in two
uniform float u_measured; // 1 while it shows progress
uniform float u_fill;     // the height that progress has reached
uniform int u_samples;
uniform vec3 u_deep, u_bright, u_rest, u_alert;
out vec4 color;

vec3 tiltX(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(p.x, c * p.y - s * p.z, s * p.y + c * p.z); }
vec3 turnY(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(c * p.x + s * p.z, p.y, c * p.z - s * p.x); }
vec3 turnZ(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(c * p.x - s * p.y, s * p.x + c * p.y, p.z); }
float roundMax(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return max(a, b) + h * h * k * 0.25;
}
float roundMin(float a, float b, float k) { return -roundMax(-a, -b, k); }
float blocks(vec3 p, float size, float gap) {
  vec3 q = abs(p) - size;             // two cuts on every axis
  vec3 cut = gap - abs(q);
  float d = length(p) - 0.95;
  d = roundMax(d, cut.x, 0.07);
  d = roundMax(d, cut.y, 0.07);
  return roundMax(d, cut.z, 0.07);
}
`

const MAIN = `
float orb(vec3 p) {
  float d = 1e3;
  if (u_whole < 0.999 && u_broken < 0.999) d = shape(p);
  float ball = length(p) - 0.94;
  d = mix(d > 1e2 ? ball : d, ball, max(u_whole, u_broken));
  if (u_broken > 0.001) {
    // Two halves that slide apart along a slanted cut.
    vec2 across = vec2(0.86, 0.51), along = vec2(-0.51, 0.86);
    float side = dot(p.xy, across) > 0.0 ? 1.0 : -1.0;
    vec3 q = p - vec3(side * (across * 0.09 + along * 0.13) * u_broken, 0.0);
    float half_ = length(q) - 0.86;
    float cut = 0.075 * u_broken - side * dot(p.xy, across);
    d = mix(d, roundMax(half_, cut, 0.08), u_broken);
  }
  return d;
}
vec3 normalAt(vec3 p) {
  vec2 e = vec2(1.0, -1.0) * max(u_px * 0.6, 0.0015);
  return normalize(e.xyy * orb(p + e.xyy) + e.yyx * orb(p + e.yyx) + e.yxy * orb(p + e.yxy) + e.xxx * orb(p + e.xxx));
}
vec4 look(vec2 at) {
  float room = 1.32 - dot(at, at);  // nothing reaches past a radius of 1.15
  if (room < 0.0) return vec4(0.0);
  float back = -sqrt(room), z = -back, nearest = 1e3, nearestZ = 0.0;
  bool hit = false;
  for (int i = 0; i < 72; i++) {
    float d = orb(vec3(at, z));
    if (d < nearest) { nearest = d; nearestZ = z; }
    if (d < u_px * 0.25) { hit = true; break; }
    z -= d * 0.9;
    if (z < back) break;
  }
  float alpha = hit ? 1.0 : clamp(1.0 - nearest / u_px, 0.0, 1.0);
  if (alpha <= 0.0) return vec4(0.0);
  vec3 p = vec3(at, hit ? z : nearestZ);
  vec3 n = normalAt(p);

  vec3 key = normalize(vec3(-0.5, 0.85, 0.6));
  float light = dot(n, key) * 0.5 + 0.5;
  float open = clamp(orb(p + n * 0.1) / 0.1, 0.0, 1.0) * 0.5 + clamp(orb(p + n * 0.28) / 0.28, 0.0, 1.0) * 0.5;
  float up = p.y * 0.5 + 0.5;

  // Shade slides from one colour to the other, so the dark side stays rich.
  float ramp = clamp(light * 0.95 + (up - 0.5) * 0.35, 0.0, 1.0);
  vec3 full = mix(u_deep, u_bright, smoothstep(0.25, 1.0, ramp));
  full = mix(full, u_alert * (0.55 + 0.55 * light), u_broken);
  vec3 rest = u_rest * (0.45 + 0.7 * light);
  float done = 1.0 - smoothstep(-max(u_px, 0.012), max(u_px, 0.012), at.y - u_fill);
  float paint = mix(1.0, done, u_measured);
  vec3 c = mix(rest, full, paint);
  // Gaps fall back to the deep colour, not to grey.
  vec3 gap = mix(u_rest, mix(u_deep, u_alert, u_broken), paint) * 0.42;
  c = mix(gap, c, open);
  c *= mix(0.8, 1.06, smoothstep(0.1, 0.75, light));

  vec3 h = normalize(key + vec3(0.0, 0.0, 1.0));
  c += pow(max(dot(n, h), 0.0), 42.0) * 0.38 * open;
  c += pow(1.0 - max(n.z, 0.0), 3.0) * 0.16 * mix(vec3(0.6), u_bright, paint) * open * open * open;
  return vec4(clamp(c, 0.0, 1.0) * alpha, alpha);
}
void main() {
  vec4 sum = vec4(0.0);
  for (int j = 0; j < u_samples; j++) for (int i = 0; i < u_samples; i++) {
    vec2 o = (vec2(i, j) + 0.5) / float(u_samples);
    sum += look(((gl_FragCoord.xy - 0.5 + o) / u_size * 2.0 - 1.0) * u_reach);
  }
  color = sum / float(u_samples * u_samples);
}`

export const fragment = (shape: string) => HEAD + shape + MAIN

export const UNIFORMS = [
  "u_size",
  "u_reach",
  "u_px",
  "u_time",
  "u_energy",
  "u_level",
  "u_whole",
  "u_broken",
  "u_measured",
  "u_fill",
  "u_samples",
  "u_deep",
  "u_bright",
  "u_rest",
  "u_alert",
] as const
