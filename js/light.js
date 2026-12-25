/* The light. A white model in a dark room under one lamp: soft shadows that sharpen where things touch,
   and a second look at the picture that darkens the corners the light can't get into. */
import * as T from '../lib/three.module.js';
T.ColorManagement.enabled = false;

/** Shared by every material, so moving the lamp moves it for the whole coast. */
export const U = {
  uSun: { value: new T.Vector3(-.5, .6, .4).normalize() }, uLit: { value: new T.Color('#f3f5f9') }, uShade: { value: new T.Color('#49505d') }, uPaper: { value: new T.Color('#101216') }, uFog: { value: new T.Vector2(80, 330) }, uPool: { value: new T.Vector4(0, 0, 40, 1) }, uTime: { value: 0 },
  uShadow: { value: null }, uShadowM: { value: new T.Matrix4() }, uRight: { value: new T.Vector3() }, uUp: { value: new T.Vector3() },
  uHeadAt: { value: new T.Vector3() }, uHeadTo: { value: new T.Vector3(1, 0, 0) }, uBeamAt: { value: new T.Vector3() }, uBeamTo: { value: new T.Vector3(0, 0, 1) }, uBeam: { value: 0 },
};
/** Where the picture fades into the page: left edge from and to, then how far up from the bottom and down from the top. */
export const FADE = { value: new T.Vector4(0, 0, 0, 0) };

const WIDE = 92, DEEP = 420;       // how much of the coast the sun's shadow picture covers, across and along the light
export const VERT = /* glsl */`
in vec3 aC; in vec2 aI; out vec3 vC; out vec3 vN; out vec3 vW; out vec2 vUv; out float vGlow, vZ;
void main() {
  vec4 p = vec4(position, 1.); vec3 n = normal; vC = aC; vGlow = aI.x; vUv = uv;
  #ifdef USE_INSTANCING
    p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
    #ifdef USE_INSTANCING_COLOR
      vC = mix(aC, instanceColor, aI.y);
    #endif
  #endif
  vec4 w = modelMatrix * p; vW = w.xyz; vN = mat3(modelMatrix) * n; vec4 v = viewMatrix * w; vZ = -v.z; gl_Position = projectionMatrix * v;
}`;

export const LIGHT = /* glsl */`
precision highp float; precision highp sampler2D; out vec4 oC;
in vec3 vC; in vec3 vN; in vec3 vW; in vec2 vUv; in float vGlow, vZ;
uniform vec3 uSun, uLit, uShade, uPaper, uRight, uUp, uTint, uHeadAt, uHeadTo, uBeamAt, uBeamTo; uniform vec4 uPool; uniform vec2 uFog; uniform float uTime, uBeam; uniform sampler2D uShadow; uniform mat4 uShadowM;
float grit(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
vec2 disc(int i, float n, float turn) { float a = float(i) * 2.399963 + turn; return sqrt((float(i) + .5) / n) * vec2(cos(a), sin(a)); }
/** How much of the sun a point sees. The wider the gap to whatever is in the way, the softer the edge. */
float sunlight(vec3 w, vec3 n, float lean) {
  vec3 q = (uShadowM * vec4(w + n * .07, 1.)).xyz * .5 + .5; if (min(q.x, q.y) < .01 || max(q.x, q.y) > .99) return 1.;
  vec2 tilt = clamp(vec2(dot(n, uRight), dot(n, uUp)) / max(lean, .08), -5., 5.) * ${(WIDE / DEEP).toFixed(5)}; float turn = grit(gl_FragCoord.xy) * 6.2832, sum = 0., hits = 0., slack = .05 / ${DEEP}.;
  for (int i = 0; i < 20; i++) { vec2 o = i < 8 ? disc(i, 8., turn) * ${(.26 / WIDE).toFixed(5)} * min(1., float(i)) : disc(i - 8, 12., turn) * ${(1.3 / WIDE).toFixed(5)}; float d = texture(uShadow, q.xy + o).r; if (d < q.z + dot(o, tilt) - slack) { sum += d; hits++; } }
  if (hits < .5) return 1.;
  float r = clamp((q.z - sum / hits) * ${DEEP}. * .07, .11, 1.3) / ${WIDE}., v = 0.; for (int i = 0; i < 32; i++) { vec2 o = disc(i, 32., turn) * r; v += step(q.z + dot(o, tilt) - slack, texture(uShadow, q.xy + o).r); }
  return v / 32.;
}
/** What a lamp standing at from, shining along way, adds to a point. */
float shine(vec3 from, vec3 way, vec3 n, float inner, float outer, float reach) { vec3 to = vW - from; float far = length(to); to /= far; return smoothstep(outer, inner, dot(to, way)) * pow(max(0., 1. - far / reach), 2.) * (.3 + .7 * max(0., dot(n, -to))); }
vec3 lit(vec3 base, vec3 n, float glow) {
  float lean = dot(n, uSun), k = clamp(lean / .4, 0., 1.), off = length((vW.xz - uPool.xy) * vec2(1., 1.2)), pool = uPool.w * (1. - smoothstep(uPool.z * .25, uPool.z, off)); k *= (2. - k) * pool; float s = k > .004 ? k * sunlight(vW, n, lean) : 0.;
  vec3 dim = uShade * (.9 + .16 * n.y + .1 * n.z), c = base * mix(dim, uLit, s); float hue = max(base.r, max(base.g, base.b)) - min(base.r, min(base.g, base.b)); c = mix(c, base * mix(vec3(.5, .46, .4), uLit, s), hue * .8);      // yellow stays yellow in the shade
  c = mix(c, uPaper, smoothstep(uPool.z, uPool.z * 1.35, off));      // and past the lamp's light there is only the page
  c += base * vec3(1., .84, .5) * (shine(uHeadAt, uHeadTo, n, .985, .8, 34.) * 1.5 + uBeam * shine(uBeamAt, uBeamTo, n, .996, .975, 120.) * 2.4);
  c = mix(c, base, clamp(glow, 0., 1.)); return mix(c, uPaper, smoothstep(uFog.x, uFog.y, vZ)) + (grit(gl_FragCoord.xy + 9.) - .5) / 255.;
}`;
const FRAG = LIGHT + /* glsl */`
#ifdef PICTURE
  uniform sampler2D uPic;
#endif
void main() {
  vec3 n = normalize(gl_FrontFacing ? vN : -vN), c = vC * uTint; float whole = 1.;
  #ifdef PICTURE
    vec4 t = texture(uPic, vUv); whole = clamp((t.a - .5) / max(fwidth(t.a), .001) + .5, 0., 1.); if (whole < .03) discard; c = t.rgb / t.a;      // lettering without a board is cut out along its edge
  #endif
  oC = vec4(lit(c, n, vGlow), whole);
}`;

/** opts: tint (its own colour), picture (a canvas or texture), frag (a different painter). */
export function paint({ tint, picture, frag, uniforms = {}, side = T.FrontSide } = {}) {
  return new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: VERT, fragmentShader: frag || FRAG, defines: picture ? { PICTURE: '' } : {}, alphaToCoverage: !!picture, side, uniforms: { ...U, uTint: { value: new T.Color(tint || '#fff') }, uPic: { value: picture || null }, ...uniforms } });
}
export const flat = paint();

const QUAD = 'out vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', HEAD = /* glsl */`precision highp float; precision highp sampler2D; in vec2 vUv; out vec4 o; uniform sampler2D tD; uniform vec4 uCam; uniform vec2 uOff, uPx;
float far(vec2 uv) { float z = texture(tD, uv).r; return uCam.x * uCam.y / (uCam.y - z * (uCam.y - uCam.x)); }
float grit(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }`;
/** Corners: for every point, how much of the half ball above it is blocked by its neighbours. */
const CORNERS = HEAD + /* glsl */`
vec3 at(vec2 uv) { uv = (floor(uv / uPx) + .5) * uPx; float d = far(uv); return vec3((uv * 2. - 1. + uOff) / uCam.zw * d, -d); }
void main() {
  vec2 e = uPx, c = vUv - e * .5; vec3 p = at(c); if (p.z < -400.) { o = vec4(1.); return; }      // this picture is half as big, so its points fall between two of the other's
  vec3 r = at(c + vec2(e.x, 0.)) - p, l = p - at(c - vec2(e.x, 0.)), u = at(c + vec2(0., e.y)) - p, d = p - at(c - vec2(0., e.y)); vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(d.z) ? u : d));
  const float R = 2.1; float turn = grit(gl_FragCoord.xy) * 6.2832, sum = 0.; vec2 reach = R * uCam.zw * .5 / -p.z;
  for (int i = 0; i < 14; i++) { float k = (float(i) + .5) / 14., a = float(i) * 2.399963 + turn; vec3 v = at(c + vec2(cos(a), sin(a)) * k * reach) - p; float q = dot(v, v), f = max(0., 1. - q / (R * R)); sum += f * f * max(0., dot(v, n) - .03 - .0012 * -p.z) / (q + .06); }
  o = vec4(clamp(1. - sum * .19, 0., 1.));
}`;
const SMOOTH = HEAD + /* glsl */`
uniform sampler2D tA; uniform vec2 uWay; void main() { vec2 e = uPx * .5; float d = far(vUv - e), sum = 0., all = 0.; for (int i = -3; i < 4; i++) { vec2 uv = vUv + uWay * float(i); float w = exp(-float(i * i) * .16) * max(0., 1. - abs(far(uv - e) - d) / (.02 * d + .15)) + 1e-4; sum += texture(tA, uv).r * w; all += w; } o = vec4(sum / all); }`;
const LAST = HEAD + /* glsl */`
uniform sampler2D tC, tA; uniform vec3 uPaper; uniform vec4 uFade, uRay; uniform vec2 uReach;
void main() {
  vec3 col = texture(tC, vUv).rgb * mix(.3, 1., texture(tA, vUv).r);
  if (uRay.w > .01) { vec2 q = (vUv - uRay.xy) * vec2(uPx.y / uPx.x, 1.); float r = length(q), t = atan(q.y, q.x) - uRay.z; t = abs(atan(sin(t), cos(t))); col += vec3(1., .77, .1) * uRay.w * smoothstep(uReach.y, uReach.y * .25, t) * smoothstep(.0, .02, r) * smoothstep(uReach.x, uReach.x * .5, r) * .3 * exp(-r * 1.2); }
  float show = (uFade.y > uFade.x ? smoothstep(uFade.x, uFade.y, vUv.x) : 1.) * (uFade.z > 0. ? smoothstep(0., uFade.z, vUv.y) : 1.) * (uFade.w > 0. ? smoothstep(0., uFade.w, 1. - vUv.y) : 1.);
  o = vec4(mix(uPaper, col, show) + (grit(gl_FragCoord.xy) - .5) / 255., 1.);
}`;
/** The lighthouse's ray as it crosses the air: where it starts on the picture, its angle and how bright; then how far it goes and how wide it opens. */
export const RAY = { value: new T.Vector4(0, 0, 0, 0) }, REACH = { value: new T.Vector2(1, .1) };

export class Lens {
  constructor(canvas) {
    const g = this.gl = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); g.outputColorSpace = T.LinearSRGBColorSpace; g.autoClear = false;
    this.rt = new T.WebGLRenderTarget(8, 8, { samples: 4, depthTexture: new T.DepthTexture(8, 8), generateMipmaps: false }); const half = () => new T.WebGLRenderTarget(8, 8, { depthBuffer: false, format: T.RedFormat }); this.a = half(); this.b = half();
    const N = 2048; this.dark = new T.WebGLRenderTarget(N, N, { depthTexture: new T.DepthTexture(N, N), minFilter: T.NearestFilter, magFilter: T.NearestFilter }); U.uShadow.value = this.dark.depthTexture; this.lamp = new T.OrthographicCamera(-WIDE / 2, WIDE / 2, WIDE / 2, -WIDE / 2, 0, DEEP); this.lamp.layers.set(1);
    this.caster = new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: VERT, fragmentShader: 'precision highp float; out vec4 o; void main() { o = vec4(1.); }', side: T.DoubleSide });
    const eye = this.eyeU = { tD: { value: this.rt.depthTexture }, uCam: { value: new T.Vector4() }, uOff: { value: new T.Vector2() }, uPx: { value: new T.Vector2() } }, pass = (fragmentShader, uniforms) => new T.ShaderMaterial({ glslVersion: T.GLSL3, depthTest: false, depthWrite: false, vertexShader: QUAD, fragmentShader, uniforms: { ...eye, ...uniforms } });
    this.corners = pass(CORNERS, {}); this.smooth = pass(SMOOTH, { tA: { value: null }, uWay: { value: new T.Vector2() } }); this.last = pass(LAST, { tC: { value: this.rt.texture }, tA: { value: this.a.texture }, uPaper: U.uPaper, uFade: FADE, uRay: RAY, uReach: REACH });
    this.quad = new T.Mesh(new T.PlaneGeometry(2, 2), this.last); this.quad.frustumCulled = false; this.stage = new T.Scene(); this.stage.add(this.quad); this.eye = new T.Camera(); this.slow = 0;
  }
  /** Says true when the picture has to be drawn again, because a new size wipes it. */
  size(w, h) {
    const full = Math.min(w < 700 ? 2.5 : 2, Math.max(1, devicePixelRatio || 1)); if (full !== this.full) this.ratio = this.full = full;
    const now = `${w} ${h} ${this.ratio}`; if (!w || !h || now === this.was) return false; this.was = now; this.w = w; this.h = h; this.gl.setPixelRatio(this.ratio); this.gl.setSize(w, h, false);
    const W = Math.round(w * this.ratio), H = Math.round(h * this.ratio); this.rt.setSize(W, H); for (const t of [this.a, this.b]) t.setSize(W >> 1, H >> 1); this.eyeU.uPx.value.set(1 / W, 1 / H); return true;
  }
  /** Has every painter made ready in the background, so the words don't wait for the model and no stop stutters on arrival. Four seconds at most. */
  warm(scene, camera) {
    const g = this.gl, all = new T.Scene(); for (const m of [this.corners, this.smooth, this.last]) all.add(new T.Mesh(this.quad.geometry, m));
    g.setRenderTarget(this.rt); const ready = [g.compileAsync(scene, camera), g.compileAsync(all, this.eye)]; g.setRenderTarget(null); return Promise.race([Promise.all(ready), new Promise(r => setTimeout(r, 4000))]);
  }
  /** Drops the resolution a step when frames take too long on average. 30 a second is fine: that is all a phone gives when it saves power. */
  watch(dt) { const least = this.w < 700 ? 1.5 : 1; this.slow = this.slow * .96 + dt * .04; if (this.slow > .036 && this.ratio > least) { this.ratio = Math.max(least, this.ratio - .25); this.slow = 0; this.size(this.w, this.h); } }
  run(material, to) { this.quad.material = material; this.gl.setRenderTarget(to); this.gl.render(this.stage, this.eye); }
  draw(scene, camera, focus) {
    const g = this.gl, L = this.lamp, s = U.uSun.value, grid = WIDE / this.dark.width * 8, fx = Math.round(focus.x / grid) * grid, fz = Math.round(focus.z / grid) * grid;
    L.position.set(fx + s.x * DEEP / 2, s.y * DEEP / 2, fz + s.z * DEEP / 2); L.lookAt(fx, 0, fz); L.updateMatrixWorld(); U.uShadowM.value.multiplyMatrices(L.projectionMatrix, L.matrixWorldInverse); U.uRight.value.setFromMatrixColumn(L.matrixWorld, 0); U.uUp.value.setFromMatrixColumn(L.matrixWorld, 1);
    U.uShadow.value = null; scene.overrideMaterial = this.caster; g.setRenderTarget(this.dark); g.clear(); g.render(scene, L); scene.overrideMaterial = null; U.uShadow.value = this.dark.depthTexture;
    g.setRenderTarget(this.rt); g.setClearColor(U.uPaper.value, 1); g.clear(); g.render(scene, camera);
    const e = camera.projectionMatrix.elements, w = this.smooth.uniforms; this.eyeU.uCam.value.set(camera.near, camera.far, e[0], e[5]); this.eyeU.uOff.value.set(e[8], e[9]);
    this.run(this.corners, this.a); w.tA.value = this.a.texture; w.uWay.value.set(2 / this.rt.width, 0); this.run(this.smooth, this.b); w.tA.value = this.b.texture; w.uWay.value.set(0, 2 / this.rt.height); this.run(this.smooth, this.a); this.run(this.last, null);
  }
}
