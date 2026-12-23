/* The pen. Everything is painted in flat colour with one shared material, then a last pass draws an ink line
   wherever the part, the angle or the distance changes from one pixel to the next. */
import * as T from '../lib/three.module.js';
T.ColorManagement.enabled = false;

/** Shared by every material, so changing the hour changes the whole world at once. */
export const U = {
  uSun: { value: new T.Vector3(.4, .8, .4) }, uLit: { value: new T.Color(1, 1, 1) }, uShade: { value: new T.Color(.6, .7, .95) }, uFog: { value: new T.Color('#cfe8ea') }, uFogAt: { value: new T.Vector2(140, 900) },
  uGlow: { value: 0 }, uTime: { value: 0 }, uWind: { value: 1 }, uShadow: { value: null }, uShadowM: { value: new T.Matrix4() },
};
/** The sky, the ink and the lighthouse beam, all drawn in the last pass. */
export const SKY = { uSkyA: { value: new T.Color() }, uSkyB: { value: new T.Color() }, uSkyC: { value: new T.Color() }, uDisc: { value: new T.Vector4(.7, .8, .05, 0) }, uDiscC: { value: new T.Color('#fff3b0') }, uInk: { value: new T.Color('#141a3c') }, uHorizon: { value: .7 }, uRain: { value: 0 }, uBeam: { value: new T.Vector4() } };

export const VERT = /* glsl */`
in vec3 aC; in vec3 aI; out vec3 vC; out vec3 vN; out vec3 vW; out vec3 vI; out vec2 vUv; out float vZ; out vec2 vE;
uniform float uTime, uWind;
void main() {
  vec4 p = vec4(position, 1.); vec3 n = normal; vI = aI; vC = aC; vUv = uv;
  #ifdef USE_INSTANCING
    float k = float(gl_InstanceID); vI.x = aI.x > 1.5 ? aI.x : fract(aI.x + k * .137);
    #ifdef SWAY
      float bend = max(0., p.y) * max(0., p.y) * .0022 * uWind; p.x += sin(uTime * 1.3 + k * 1.7) * bend; p.z += cos(uTime * 1.05 + k * 2.3) * bend * .6;
    #endif
    p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
    #ifdef USE_INSTANCING_COLOR
      vC = mix(aC, aC * instanceColor, aI.z);
    #endif
  #endif
  vec4 w = modelMatrix * p; vW = w.xyz; vN = normalize(mat3(modelMatrix) * n); vec4 v = viewMatrix * w; vZ = -v.z; vE = normalize(mat3(viewMatrix) * vN).xy; gl_Position = projectionMatrix * v;
}`;

export const LIGHT = /* glsl */`
precision highp float; precision highp sampler2D;
layout(location = 0) out vec4 oC; layout(location = 1) out vec4 oI;
in vec3 vC; in vec3 vN; in vec3 vW; in vec3 vI; in vec2 vUv; in float vZ; in vec2 vE;
uniform vec3 uSun, uLit, uShade, uFog, uTint; uniform vec2 uFogAt; uniform float uGlow, uTime, uBoost, uWind; uniform sampler2D uShadow; uniform mat4 uShadowM;
float sunlit(vec3 w, vec3 n) {
  float l = dot(n, uSun); if (l < .02) return 0.;
  vec4 s = uShadowM * vec4(w + n * .16, 1.); vec3 q = s.xyz * .5 + .5; if (min(q.x, q.y) < .002 || max(q.x, q.y) > .998) return 1.;
  float a = 0.; vec2 e = vec2(.7) / 2048.; for (int i = 0; i < 4; i++) a += step(q.z - .0011, texture(uShadow, q.xy + vec2(i & 1, i >> 1) * e - e * .5).r); return step(.5, a * .25);
}
void finish(vec3 base, vec3 n, float id, float glow) {
  float s = sunlit(vW, n); vec3 c = base * mix(uShade, uLit, s); c = mix(c, base, clamp(glow * uGlow + uBoost, 0., 1.));
  float f = smoothstep(uFogAt.x, uFogAt.y, vZ); oC = vec4(mix(c, uFog, f), s); oI = vec4(vE, id, vZ);
}`;
const FRAG = LIGHT + /* glsl */`
#ifdef PICTURE
  uniform sampler2D uPic;
#endif
void main() {
  vec3 n = normalize(gl_FrontFacing ? vN : -vN), c = vC * uTint;
  #ifdef PICTURE
    vec4 t = texture(uPic, vUv); if (t.a < .5) discard; c = t.rgb;
  #endif
  finish(c, n, vI.x, vI.y);
}`;

/** opts: tint (its own colour), sway (bends in the wind), picture (a canvas or texture), frag (a different painter). */
export function paint({ tint, sway, picture, frag, uniforms = {}, side = T.FrontSide } = {}) {
  const defines = {}; if (sway) defines.SWAY = ''; if (picture) defines.PICTURE = '';
  const m = new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: VERT, fragmentShader: frag || FRAG, defines, side, uniforms: { ...U, uTint: { value: new T.Color(tint || '#fff') }, uBoost: { value: 0 }, uPic: { value: picture || null }, ...uniforms } });
  return m;
}
export const flat = paint();

export class Pen {
  constructor(canvas) {
    const g = this.gl = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); g.outputColorSpace = T.LinearSRGBColorSpace; g.autoClear = false; g.info.autoReset = false;
    this.rt = new T.WebGLRenderTarget(8, 8, { count: 2, minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false }); this.rt.textures[1].type = T.HalfFloatType;
    const N = 2048; this.dark = new T.WebGLRenderTarget(N, N, { depthTexture: new T.DepthTexture(N, N), minFilter: T.NearestFilter, magFilter: T.NearestFilter }); U.uShadow.value = this.dark.depthTexture;
    this.lamp = new T.OrthographicCamera(-60, 60, 60, -60, 1, 400);
    this.caster = new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: VERT, fragmentShader: 'precision highp float; out vec4 o; void main() { o = vec4(1.); }', uniforms: { ...U }, side: T.DoubleSide });
    this.casterSway = this.caster.clone(); this.casterSway.defines.SWAY = ''; this.casterSway.uniforms = this.caster.uniforms;
    this.last = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ glslVersion: T.GLSL3, depthTest: false, depthWrite: false, uniforms: { ...SKY, uGlow: U.uGlow, uTime: U.uTime, tC: { value: this.rt.textures[0] }, tI: { value: this.rt.textures[1] }, uPx: { value: new T.Vector2() }, uThick: { value: 1 }, uSmall: { value: 1 }, uBoil: { value: 0 } },
      vertexShader: 'out vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: LAST }));
    this.last.frustumCulled = false; this.stage = new T.Scene(); this.stage.add(this.last); this.eye = new T.Camera(); this.ratio = 0; this.slow = 0;
  }
  size(w, h) { if (!w || !h) return; this.w = w; this.h = h; const small = Math.min(1, Math.max(.6, w / 900)); this.ratio ||= Math.min(w < 700 ? 3 : 2, Math.max(1.25, devicePixelRatio || 1));      // a phone gets finer lines on a sharper picture
    this.gl.setPixelRatio(this.ratio); this.gl.setSize(w, h, false); const W = Math.round(w * this.ratio), H = Math.round(h * this.ratio); this.rt.setSize(W, H); this.last.material.uniforms.uPx.value.set(1 / W, 1 / H); this.last.material.uniforms.uThick.value = Math.max(.75, this.ratio * .62 * small); this.last.material.uniforms.uSmall.value = small; }
  /** Drops the resolution a step when frames take too long, and never below one pixel per pixel. */
  watch(dt) { this.slow = this.slow * .96 + (dt > .024 ? 1 : 0) * .04; if (this.slow > .6 && this.ratio > 1) { this.ratio = Math.max(1, this.ratio - .25); this.slow = 0; this.size(this.w, this.h); return true; } }
  draw(scene, camera, focus) {
    const g = this.gl, L = this.lamp, s = U.uSun.value; g.info.reset();
    const step = 120 / 2048 * 4, fx = Math.round(focus.x / step) * step, fz = Math.round(focus.z / step) * step; L.position.set(fx + s.x * 180, s.y * 180, fz + s.z * 180); L.lookAt(fx, 0, fz); L.updateMatrixWorld(); U.uShadowM.value.multiplyMatrices(L.projectionMatrix, L.matrixWorldInverse);
    const kept = []; scene.traverseVisible(o => { if (o.isMesh) { kept.push(o, o.material, o.visible); if (o.userData.noShadow) o.visible = false; else o.material = o.material.defines?.SWAY !== undefined ? this.casterSway : this.caster; } });
    U.uShadow.value = null; g.setRenderTarget(this.dark); g.clear(); g.render(scene, L); U.uShadow.value = this.dark.depthTexture; for (let i = 0; i < kept.length; i += 3) { kept[i].material = kept[i + 1]; kept[i].visible = kept[i + 2]; }
    g.setRenderTarget(this.rt); g.setClearColor(0x000000, 0); g.clear(); g.render(scene, camera);
    g.setRenderTarget(null); g.render(this.stage, this.eye);
  }
}

const LAST = /* glsl */`
precision highp float; precision highp sampler2D; in vec2 vUv; out vec4 o;
uniform sampler2D tC, tI; uniform vec2 uPx; uniform float uThick, uSmall, uGlow, uTime, uBoil, uHorizon, uRain; uniform vec3 uSkyA, uSkyB, uSkyC, uInk, uDiscC; uniform vec4 uDisc, uBeam;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
vec4 info(vec2 uv) { vec4 i = texture(tI, uv); return i.w < .001 ? vec4(0., 0., -1., 1e5) : i; }
float edge(vec2 uv, float t) {
  vec2 d = uPx * t; vec4 m = info(uv), a = info(uv + vec2(d.x, 0.)), b = info(uv - vec2(d.x, 0.)), c = info(uv + vec2(0., d.y)), e = info(uv - vec2(0., d.y)); if (max(max(max(a.z, b.z), max(c.z, e.z)), m.z) > 1.5) return 0.;   // thin things that get no line
  float id = step(.0025, max(max(abs(a.z - m.z), abs(b.z - m.z)), max(abs(c.z - m.z), abs(e.z - m.z))));
  float turn = smoothstep(.32, .62, length(a.xy - b.xy) + length(c.xy - e.xy));
  float k = 1. / m.w, jump = max(abs(1. / a.w + 1. / b.w - 2. * k), abs(1. / c.w + 1. / e.w - 2. * k)) / k, deep = smoothstep(.02, .045, jump);
  float near = min(m.w, min(min(a.w, b.w), min(c.w, e.w))); return max(max(id, turn * .8), deep) * mix(1., .3, smoothstep(90., 520., near / (uSmall * uSmall)));
}
vec3 sky(vec2 uv) {
  float up = clamp((uv.y - uHorizon) / max(.12, 1.02 - uHorizon), 0., 1.), wave = (noise(vec2(uv.x * 7. + uTime * .01, 3.)) - .5) * .05, v = floor((up + wave) * 6.) / 5.; vec3 c = v < .5 ? mix(uSkyC, uSkyB, clamp(v * 2., 0., 1.)) : mix(uSkyB, uSkyA, clamp(v * 2. - 1., 0., 1.));
  vec2 asp = vec2(uPx.y / uPx.x, 1.), q = (uv - uDisc.xy) * asp; float r = length(q), w = uPx.y * 1.6;
  vec2 cell = uv * asp * 26., id = floor(cell), f = fract(cell) - .5 - (vec2(hash(id), hash(id + 7.)) - .5) * .7; float star = step(.86, hash(id + 3.)) * step(min(abs(f.x) + abs(f.y) * 6., abs(f.y) + abs(f.x) * 6.), .07 + .04 * sin(uTime * 2. + hash(id) * 40.)); c = mix(c, vec3(1., .97, .8), star * uGlow);
  if (uDisc.z > 0.) { float moon = uDisc.w; c = mix(c, uDiscC, 1. - smoothstep(uDisc.z - w, uDisc.z, r)); float bite = length(q - vec2(uDisc.z * .42, uDisc.z * .2)) - uDisc.z * .8; if (moon > .5 && r < uDisc.z) c = mix(c, mix(uSkyA, uDiscC, .18), 1. - smoothstep(-w, w, bite)); c = mix(c, uInk, (1. - smoothstep(w, w * 1.8, abs(r - uDisc.z))) * .85); }
  return c;
}
void main() {
  vec2 p = vUv / uPx; float beat = floor(uTime * 5.) * uBoil; vec2 shake = (vec2(noise(p * .018 / uThick + beat * 3.1), noise(p * .018 / uThick + 40. + beat * 2.3)) - .5) * uPx * uThick * 3.2;
  vec4 c = texture(tC, vUv), m = info(vUv); vec3 col = m.w > 9e4 ? sky(vUv) : c.rgb;
  if (m.w < 9e4 && m.z < 1.5) { float line = abs(fract((p.x + p.y) / (uThick * 11.)) - .5), h = (1. - smoothstep(.055, .1, line)) * (1. - c.a) * (1. - smoothstep(70., 150., m.w)); col = mix(col, mix(col, uInk, .55), h * .55); }
  if (uBeam.w > .01) { vec2 q = (vUv - uBeam.xy) * vec2(uPx.y / uPx.x, 1.); float r = length(q), a = atan(q.y, q.x) - uBeam.z; a = abs(atan(sin(a), cos(a))); float w = step(a, .085) * step(.03, r) * uBeam.w; col = mix(col, vec3(1., .95, .66), w * (.62 - .34 * smoothstep(.0, 1.3, r)) * step(.18, fract((p.x - p.y) / (uThick * 7.)))); }
  float e = (edge(vUv + shake, uThick) + edge(vUv + shake + uPx * .5, uThick * 1.25)) * .5; col = mix(col, uInk, clamp(e, 0., 1.));
  if (uRain > 0.) { vec2 r = vec2(p.x + p.y * .16, p.y) / (uThick * 1.); r.x /= 13.; float row = floor(r.x), v = fract(r.y / 210. + uTime * (1.6 + hash(vec2(row, 1.))) + hash(vec2(row, 5.))); float drop = step(abs(fract(r.x) - .5), .055) * step(v, .1) * step(hash(vec2(row, 9.)), uRain); col = mix(col, mix(vec3(1.), uInk, .1), drop * .75); }
  o = vec4(col, 1.);
}`;
