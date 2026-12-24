/* Tunis 2050 — the 3D city. Everything is generated in code, except the characters (js/people.js). */
(function () {
'use strict';
const T = window.THREE;
if (!T) return;

/* ---------- helpers ---------- */
const PI = Math.PI, C = h => new T.Color(h).convertSRGBToLinear(), V = (x, y, z) => new T.Vector3(x, y, z);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, f) => a + (b - a) * f;
let seed = 11;
const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, pick = a => a[Math.floor(rnd() * a.length)];
const mat = (hex, o) => new T.MeshStandardMaterial(Object.assign({ color: C(hex), roughness: .85 }, o));
function canvas(w, h, draw, srgb) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8;
  if (srgb !== false) t.encoding = T.sRGBEncoding; return t;
}
function speckle(x, w, h, n, dark, light) {
  for (let i = 0; i < n; i++) { x.fillStyle = Math.random() < .5 ? `rgba(0,0,0,${Math.random() * dark})` : `rgba(255,255,255,${Math.random() * light})`; const s = 1 + Math.random() * 2; x.fillRect(Math.random() * w, Math.random() * h, s, s); }
}
/* Merges many small shapes into one mesh per material, which keeps the frame rate high. */
class Batch {
  constructor(parent) { this.p = parent; this.m = new Map(); this.o = new T.Object3D(); }
  add(geo, m, x, y, z, ry, rx, rz, s) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(), o = this.o, tile = m.userData && m.userData.tile;
    o.position.set(x || 0, y || 0, z || 0); o.rotation.set(rx || 0, ry || 0, rz || 0, 'YXZ'); s ? o.scale.set(s[0], s[1], s[2]) : o.scale.set(1, 1, 1);
    o.updateMatrix(); g.applyMatrix4(o.matrix);
    if (tile) { const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; for (let i = 0; i < p.count; i += 3) { const a = [0, 0, 0]; for (let k = 0; k < 3; k++) { a[0] += Math.abs(n.getX(i + k)); a[1] += Math.abs(n.getY(i + k)); a[2] += Math.abs(n.getZ(i + k)); } const d = a.indexOf(Math.max(...a)); for (let k = i; k < i + 3; k++) u.setXY(k, (d === 0 ? p.getZ(k) : p.getX(k)) / tile, (d === 1 ? p.getZ(k) : p.getY(k)) / tile); } }
    if (!this.m.has(m)) this.m.set(m, []); this.m.get(m).push(g); return this;
  }
  box(w, h, d, m, x, y, z, ry, rx, rz) { return this.add(new T.BoxGeometry(w, h, d), m, x, y, z, ry, rx, rz); }
  cyl(r1, r2, h, m, x, y, z, n, rx, rz) { return this.add(new T.CylinderGeometry(r1, r2, h, n || 16), m, x, y, z, 0, rx, rz); }
  build(shadow) {
    this.m.forEach((gs, m) => {
      const g = new T.BufferGeometry();
      [['position', 3], ['normal', 3], ['uv', 2]].forEach(([k, n]) => {
        const a = new Float32Array(gs.reduce((s, q) => s + q.attributes.position.count, 0) * n); let i = 0;
        gs.forEach(q => { a.set(q.attributes[k].array, i); i += q.attributes[k].array.length; });
        g.setAttribute(k, new T.BufferAttribute(a, n));
      });
      const me = new T.Mesh(g, m); me.receiveShadow = true; me.castShadow = shadow !== false && !m.transparent; this.p.add(me);
    });
    return this.p;
  }
}

/* ---------- renderer ---------- */
let ren;
try { ren = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); } catch (e) { return; }
const scene = new T.Scene(), cam = new T.PerspectiveCamera(36, 1, .3, 1200);
ren.outputEncoding = T.sRGBEncoding; ren.toneMapping = T.ACESFilmicToneMapping;
ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFShadowMap; ren.shadowMap.autoUpdate = false;
ren.xr.enabled = true; const rig = new T.Group(), eye = new T.Vector3(); rig.add(cam); scene.add(rig); let vr = null;   /* rig: carries the camera in a headset */
/* Intel graphics chips start at standard definition; the check in advance() lowers it further if needed */
const chip = (() => { const g = ren.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); return e ? String(g.getParameter(e.UNMASKED_RENDERER_WEBGL)) : ''; })(), modest = /Intel|SwiftShader|llvmpipe|Basic Render/i.test(chip) && !/Arc/i.test(chip);
let quality = Math.min(window.devicePixelRatio || 1, modest ? 1 : 1.75);
ren.setPixelRatio(quality);
document.getElementById('stage').appendChild(ren.domElement);

const g26 = new T.Group(), g50 = new T.Group(), city = new T.Group(), cut = new T.Group();
city.add(g26, g50); scene.add(city, cut); cut.visible = false;
const U = { time: { value: 0 }, wind: { value: .3 } };

/* ---------- sky and light ---------- */
const sky = { top: { value: C(0x3f7fc4) }, bot: { value: C(0xe6ddcc) }, cloud: { value: .3 }, dark: { value: 0 }, flash: { value: 0 }, time: U.time };
const skyMat = new T.ShaderMaterial({
  uniforms: sky, side: T.BackSide, depthWrite: false, fog: false,
  vertexShader: 'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform vec3 top,bot;uniform float cloud,dark,flash,time;varying vec3 vP;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
  float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p*=2.03;a*=.5;}return v;}
  void main(){vec3 d=normalize(vP);float y=d.y;vec3 c=mix(bot,top,pow(clamp(y,0.,1.),.55));
  float s=max(dot(d,normalize(vec3(.8,.55,.22))),0.);c+=(1.-dark)*vec3(1.,.72,.42)*(pow(s,60.)*.9+pow(s,6.)*.16);
  vec2 uv=d.xz/max(y+.16,.13)*1.1+vec2(time*.012,time*.007);float cl=smoothstep(.62-cloud*.42,.98,fbm(uv));
  vec3 cc=mix(vec3(1.,.97,.93),vec3(.13,.15,.18),dark);c=mix(c,cc,cl*smoothstep(-.02,.3,y)*(.35+cloud*.6));
  c+=flash*vec3(.7,.78,1.)*(.3+.7*cl);gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <encodings_fragment>
  }`
});
const skyMesh = new T.Mesh(new T.SphereGeometry(800, 32, 18), skyMat); skyMesh.renderOrder = -10; scene.add(skyMesh);
const LOOK = { dry26: [0x5c86ad, 0xe3dccb, .5, .2], wet26: [0x2c3640, 0x6f7a80, 1, .9], dry50: [0x3f7fc4, 0xe9dfcd, .28, 0], wet50: [0x54748f, 0xb4c3ca, .8, .42] };
for (const k in LOOK) { LOOK[k][0] = C(LOOK[k][0]); LOOK[k][1] = C(LOOK[k][1]); }
const setSky = l => { sky.top.value.copy(l[0]); sky.bot.value.copy(l[1]); sky.cloud.value = l[2]; sky.dark.value = l[3]; };
const env = {}; {
  const pm = new T.PMREMGenerator(ren), es = new T.Scene(); es.add(new T.Mesh(new T.SphereGeometry(50, 24, 14), skyMat));
  const tm = ren.toneMapping; ren.toneMapping = T.NoToneMapping;
  setSky(LOOK.dry50); env.dry = pm.fromScene(es, .03).texture; setSky(LOOK.wet26); env.wet = pm.fromScene(es, .03).texture; ren.toneMapping = tm;
}
const sun = new T.DirectionalLight(0xffe2b8, 2.8), hemi = new T.HemisphereLight(0xcfe0f2, 0x6a5640, .35);
sun.position.set(66, 46, 18); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -52, right: 52, top: 52, bottom: -52, near: 10, far: 200 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .04;
scene.add(sun, sun.target, hemi);

/* ---------- textures ---------- */
/* photographed-looking surfaces: images stored in js/textures.js */
const photo = (k, srgb) => { const x = new T.Texture(), i = new Image(); i.onload = () => { x.image = i; x.needsUpdate = true; }; i.src = window.TEXTURES[k]; x.wrapS = x.wrapT = T.RepeatWrapping; x.anisotropy = Math.min(8, ren.capabilities.getMaxAnisotropy()); if (srgb !== false) x.encoding = T.sRGBEncoding; return x; };
const surface = (k, hex, tile, bump, o) => { const m = mat(hex, Object.assign({ map: photo(k), bumpScale: bump }, o)); m.bumpMap = m.map; m.userData.tile = tile; return m; };
const B = 256;
const winStyle = [...Array(16)].map((_, i) => ({ shut: [0, 1, 0, 2, 1, 0, 2, 0, 0, 2, 1, 0, 1, 0, 0, 2][i], balcony: [1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0, 1, 1, 0, 1, 0][i], ac: i % 5 === 3, lit: [1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 0, 0, 1, 0][i] }));
const eachBay = f => winStyle.forEach((s, i) => f(s, (i % 4) * B, Math.floor(i / 4) * B));
const facadeOn = key => { const im = new Image(), draw = (x, w, h) => {
  x.fillStyle = im.width ? x.createPattern(im, 'repeat') : '#e6e0d4'; x.fillRect(0, 0, w, h);
  eachBay((s, a, b) => {
    const st = x.createLinearGradient(0, b + 196, 0, b + 256); st.addColorStop(0, 'rgba(90,75,55,.20)'); st.addColorStop(1, 'rgba(90,75,55,0)'); x.fillStyle = st; x.fillRect(a + 74, b + 196, 108, 60);
    x.fillStyle = '#e4ddcf'; x.fillRect(a + 76, b + 46, 104, 154); const g = x.createLinearGradient(a, b + 54, a + 90, b + 190); g.addColorStop(0, '#6d8799'); g.addColorStop(.45, '#2c3d4b'); g.addColorStop(1, '#17222b'); x.fillStyle = g; x.fillRect(a + 86, b + 56, 84, 134);
    x.fillStyle = '#f1ece1'; x.fillRect(a + 125, b + 56, 6, 134); x.fillRect(a + 86, b + 98, 84, 5);
    const sh = (p, q) => { x.fillStyle = '#1f5fa8'; x.fillRect(a + p, b + 52, q, 142); for (let k = 0; k < 17; k++) { x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(a + p + 5, b + 59 + k * 8, q - 10, 3); } };
    if (s.shut === 1) { sh(86, 41); sh(129, 41); } else if (s.shut === 0) { sh(38, 38); sh(180, 38); } else { sh(38, 38); sh(129, 41); }
    x.fillStyle = 'rgba(0,0,0,.22)'; x.fillRect(a + 76, b + 200, 104, 7);
    x.fillStyle = 'rgba(70,60,45,.16)'; x.fillRect(a, b + 248, B, 8);
  });
}; const c = canvas(1024, 1024, draw); im.onload = () => { draw(c.image.getContext('2d'), 1024, 1024); c.needsUpdate = true; }; im.src = window.TEXTURES[key]; return c; };
const facades = [facadeOn('plain'), facadeOn('ochre')];
const facadeBump = canvas(1024, 1024, (x, w, h) => { x.fillStyle = '#999'; x.fillRect(0, 0, w, h); speckle(x, w, h, 20000, .12, .12); eachBay((s, a, b) => { x.fillStyle = '#ddd'; x.fillRect(a + 76, b + 46, 104, 154); x.fillStyle = '#222'; x.fillRect(a + 86, b + 56, 84, 134); x.fillStyle = '#eee'; if (s.shut !== 1) x.fillRect(a + 38, b + 52, 38, 142); if (s.shut === 0) x.fillRect(a + 180, b + 52, 38, 142); else x.fillRect(a + 129, b + 52, 41, 142); x.fillStyle = '#fff'; x.fillRect(a, b + 248, B, 8); }); }, false);
const facadeLit = canvas(1024, 1024, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); eachBay((s, a, b) => { if (s.lit && s.shut !== 1) { const g = x.createLinearGradient(0, b + 56, 0, b + 190); g.addColorStop(0, '#ffd9a0'); g.addColorStop(1, '#b8763a'); x.fillStyle = g; x.fillRect(a + 86, b + 56, s.shut === 2 ? 40 : 84, 134); } }); });
const pavers = canvas(512, 512, (x, w, h) => { x.fillStyle = '#8f8a7e'; x.fillRect(0, 0, w, h); for (let j = 0; j < 16; j++) for (let i = -1; i < 9; i++) { const l = 176 + Math.random() * 34; x.fillStyle = `rgb(${l},${l - 5},${l - 17})`; x.fillRect(i * 64 + (j % 2) * 32 + 2, j * 32 + 2, 60, 28); } speckle(x, w, h, 12000, .14, .14); });
const lattice = canvas(512, 512, (x, w, h) => { x.fillStyle = '#d9c39a'; x.fillRect(0, 0, w, h); speckle(x, w, h, 9000, .1, .1); x.strokeStyle = '#a5875a'; x.lineWidth = 9; for (let i = -8; i < 17; i++) { x.beginPath(); x.moveTo(i * 64, 0); x.quadraticCurveTo(i * 64 + 128, h / 4, i * 64, h / 2); x.quadraticCurveTo(i * 64 - 128, h * .75, i * 64, h); x.stroke(); x.beginPath(); x.moveTo(i * 64, 0); x.quadraticCurveTo(i * 64 - 128, h / 4, i * 64, h / 2); x.quadraticCurveTo(i * 64 + 128, h * .75, i * 64, h); x.stroke(); } x.strokeStyle = '#efe0bd'; x.lineWidth = 26; x.strokeRect(0, 0, w, h); });
const normalWater = canvas(256, 256, (x, w, h) => {
  const im = x.createImageData(w, h), W = [[1, 2, .9], [3, 1, .6], [2, -3, .6], [5, 4, .32], [-4, 6, .3], [8, -3, .18], [7, 9, .14]], f = 2 * PI / w;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let a = 0, b = 0; W.forEach(([p, q, s], k) => { const c = Math.cos((p * i + q * j) * f + k * 1.7) * s * .3; a += c * Math.sign(p) * Math.sqrt(Math.abs(p)); b += c * Math.sign(q) * Math.sqrt(Math.abs(q)); }); const l = Math.hypot(a, b, 1), o = (j * w + i) * 4; im.data[o] = (a / l * .5 + .5) * 255; im.data[o + 1] = (b / l * .5 + .5) * 255; im.data[o + 2] = (1 / l * .5 + .5) * 255; im.data[o + 3] = 255; }
  x.putImageData(im, 0, 0);
}, false);
const frondTex = canvas(128, 512, (x, w, h) => { x.clearRect(0, 0, w, h); x.lineWidth = 5; for (let i = 0; i < 54; i++) { const y = 12 + i * 9, r = Math.sin(Math.min(1, (h - y) / h + .12) * PI * .8) * 60 + 4; x.strokeStyle = ['#567a35', '#6a8c3f', '#466a2f'][i % 3]; [-1, 1].forEach(s => { x.beginPath(); x.moveTo(64, y + 10); x.quadraticCurveTo(64 + s * r * .5, y - 4, 64 + s * r, y - 22); x.stroke(); }); } x.fillStyle = '#8c8a4e'; x.fillRect(61, 0, 6, h); });

/* ---------- shared materials ---------- */
const M = {
  white: surface('white', 0xe0dacd, 2.6, .012), trim: surface('white', 0xd6ccb8, 1.8, .008), roof26: surface('plain', 0xc4b9a6, 4, .01, { roughness: .95 }), blue: mat(0x1f5fa8, { roughness: .5 }),
  dark: mat(0x20262b, { roughness: .5 }), steel: mat(0x9aa3a8, { metalness: .75, roughness: .35 }), glass: mat(0x24343f, { roughness: .08, metalness: .5 }),
  soil: mat(0x6b4d33, { roughness: 1 }), grass: mat(0x5f8042, { roughness: 1 }), wood: mat(0x6f5136), tank: mat(0xd6d6d0, { roughness: .5 }),
  solar: mat(0x14294a, { roughness: .16, metalness: .6 }), gold: mat(0xd9a93c, { metalness: .85, roughness: .3 }), terracotta: mat(0xb4603a), red: mat(0xa8242c),
  asphalt: surface('road', 0xc9c9cc, 3.6, .008, { roughness: .92 }), paver: mat(0xffffff, { map: pavers, roughness: .9 }), stone: surface('paving', 0xf2eee6, 2.8, .014, { roughness: .9 }), door: mat(0xb9c2d6, { map: photo('door'), roughness: .5 }), basket: mat(0xb08a55),
  kerb: mat(0xbdb6a8), line: mat(0xe8e4d8, { roughness: .7 }), lattice: mat(0xffffff, { map: lattice }), green: mat(0x2c6b4a, { roughness: .45 }),
  shop: new T.MeshStandardMaterial({ roughness: .3, map: photo('shop'), color: C(0xe8e2da) }),
  clear: new T.MeshStandardMaterial({ color: C(0xa8c4cc), transparent: true, opacity: .28, roughness: .05, metalness: .2 }),
  led: new T.MeshStandardMaterial({ color: C(0x0b2a3a), emissive: C(0x4cc3ff), emissiveIntensity: 1.6 }), rubbish: mat(0x4a6e8a), rubbish2: mat(0xc9b58b)
};
const wallMats = [[0xe9dcc2, 0], [0xe6dccb, 1], [0xeae6dc, 0], [0xe0ab88, 0]].map(([h, k]) => mat(h, { map: facades[k], bumpMap: facadeBump, bumpScale: .05, emissive: new T.Color(1, 1, 1), emissiveMap: facadeLit, emissiveIntensity: .1 }));

/* ---------- ground, roads ---------- */
const HALF = 35, RD = 12, base = new Batch(city), b26 = new Batch(g26), b50 = new Batch(g50);
base.box(70, 5, 69.4, M.soil, 0, -2.52, -.3);
base.box(72, 1.6, 72, mat(0x171c20, { roughness: .3, metalness: .5 }), 0, -5.8, 0);
const flat = (w, d, r) => { const g = new T.PlaneGeometry(w, d); g.rotateX(-PI / 2); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w / r, u.getY(i) * d / r); return g; };
base.add(flat(70, 70, 6), M.stone, 0, .0, 0);
[-RD, RD].forEach((p, k) => {
  [[b26, M.asphalt, 7], [b50, M.paver, 3.4]].forEach(([b, m, r]) => { b.add(flat(5.4, 70, r), m, p, .02, 0); b.add(flat(70, 5.4, r), m, 0, .03, p); });
  for (let s = -34; s < 35; s += 2.6) if (Math.abs(Math.abs(s) - RD) > 4) { b26.box(.12, .01, 1.3, M.line, p, .035, s); b26.box(1.3, .01, .12, M.line, s, .04, p); }
  [-1, 1].forEach(e => {
    [[-HALF, -14.7], [-9.3, 9.3], [14.7, HALF]].forEach(([a, b]) => { const c = (a + b) / 2, l = b - a; base.box(.22, .16, l, M.kerb, p + e * 2.8, .06, c); base.box(l, .16, .22, M.kerb, c, .06, p + e * 2.8); b50.box(.05, .03, l, M.led, p + e * 2.62, .05, c); b50.box(l, .03, .05, M.led, c, .05, p + e * 2.62); });
    [-RD, RD].forEach(q => { for (let i = -4; i <= 4; i++) { base.box(.3, .012, 1.3, M.line, q + i * .56, .045, p + e * 3.6 - e * .3); base.box(1.3, .012, .3, M.line, q + e * 3.3, .045, p + i * .56); } });
  });
});

/* ---------- vegetation (instanced) ---------- */
const sway = m => { m.onBeforeCompile = s => { s.uniforms.uT = U.time; s.uniforms.uW = U.wind; s.vertexShader = 'uniform float uT,uW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\ntransformed.y+=sin(uT*1.7+instanceMatrix[3].x*.35+instanceMatrix[3].z*.2+transformed.x)*uW*.12*(.3+abs(transformed.z));\n#endif'); }; return m; };
const leafTex = canvas(256, 256, (x, w, h) => { x.clearRect(0, 0, w, h); for (let i = 0; i < 46; i++) { const a = Math.random() * 6.28, d = Math.sqrt(Math.random()) * 92, l = 165 + Math.random() * 90; x.save(); x.translate(128 + Math.cos(a) * d, 128 + Math.sin(a) * d); x.rotate(a + Math.random() - .5); x.fillStyle = `rgb(${l},${l},${l * .92})`; x.beginPath(); x.ellipse(0, 0, 22, 9, 0, 0, 7); x.fill(); x.strokeStyle = 'rgba(0,0,0,.16)'; x.beginPath(); x.moveTo(-20, 0); x.lineTo(20, 0); x.stroke(); x.restore(); } x.fillStyle = '#8a8a80'; x.fillRect(0, 0, 14, 14); });
/* one clump = a dark core plus leaf cards facing outwards */
const leaf = (() => {
  const g = new T.Group(), b = new Batch(g), m = {}, core = new T.SphereGeometry(.74, 12, 8), u = core.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, .02, .98); b.add(core, m);
  for (let i = 0; i < 64; i++) { const y = 1 - (i + .5) / 32, q = Math.sqrt(1 - y * y), a = i * 2.39996, d = .84 + rnd() * .14, c = new T.PlaneGeometry(.78, .78), o = new T.Object3D(); o.lookAt(Math.cos(a) * q, y, Math.sin(a) * q); o.rotateZ(rnd() * 6); o.rotateX((rnd() - .5) * 1.1); o.rotateY((rnd() - .5) * 1.1); o.position.set(Math.cos(a) * q * d, y * d, Math.sin(a) * q * d); o.updateMatrix(); c.applyMatrix4(o.matrix); const n = c.attributes.normal; for (let k = 0; k < n.count; k++) n.setXYZ(k, Math.cos(a) * q, y, Math.sin(a) * q); b.add(c, m); }
  b.build(); return g.children[0].geometry;
})();
const leafMat = sway(new T.MeshStandardMaterial({ map: leafTex, alphaTest: .4, side: T.DoubleSide, roughness: .85, envMapIntensity: 1.9 }));
const clumps = { city: [], g26: [], g50: [] }, GREENS = [0x6f8f45, 0x82a052, 0x5c7f40, 0x91a95c], PINK = [0xc23a72, 0xd4588a, 0xa82c62];
const clump = (k, x, y, z, s, col) => clumps[k].push([x, y, z, s, col || pick(GREENS)]);
function tree(k, b, x, z, s) { b.cyl(.09 * s, .16 * s, 1.7 * s, M.wood, x, .85 * s, z, 8); for (let i = 0; i < 6; i++) { const a = i * 1.05 + rnd(), r = i ? .62 * s : 0; clump(k, x + Math.cos(a) * r, (i ? 1.9 : 2.5) * s + rnd() * .3, z + Math.sin(a) * r, (.62 + rnd() * .22) * s); } }
const palms = []; for (let k = -31; k <= 31; k += 7.75) if (Math.abs(Math.abs(k) - RD) > 3.6) palms.push([k, 9.1 + 5.9], [k, -9.1 - 5.9 + .2]);
{
  const trunk = new T.CylinderGeometry(.13, .22, 5, 9, 8); { const p = trunk.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + 2.5; p.setXYZ(i, p.getX(i) * (1 + .12 * Math.sin(y * 9)) + .05 * y * y * .18, y, p.getZ(i)); } trunk.computeVertexNormals(); }
  const fr = new T.PlaneGeometry(.95, 2.7, 4, 10); { const p = fr.attributes.position; for (let i = 0; i < p.count; i++) { const l = p.getY(i) + 1.35, x = p.getX(i); p.setXYZ(i, x, .75 * l - .36 * l * l - Math.abs(x) * .55, l); } fr.computeVertexNormals(); }
  const N = 15, ti = new T.InstancedMesh(trunk, mat(0x8b7355, { roughness: 1 }), palms.length), fi = new T.InstancedMesh(fr, sway(new T.MeshStandardMaterial({ map: frondTex, alphaTest: .45, side: T.DoubleSide, roughness: .8 })), palms.length * N), o = new T.Object3D();
  palms.forEach((p, i) => { const s = .92 + rnd() * .3, a = rnd() * 6; o.position.set(p[0], 0, p[1]); o.rotation.set(0, a, 0); o.scale.setScalar(s); o.updateMatrix(); ti.setMatrixAt(i, o.matrix); const top = V(.225, 4.95, 0).applyMatrix4(o.matrix); for (let j = 0; j < N; j++) { o.position.copy(top); o.rotation.set(-(j % 3) * .36 + .3, j * 2.4, 0, 'YXZ'); o.scale.setScalar(s * (.9 + rnd() * .25)); o.updateMatrix(); fi.setMatrixAt(i * N + j, o.matrix); } });
  [ti, fi].forEach(m => { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; city.add(m); });
}

/* ---------- buildings ---------- */
const AWN = ['#a8472a', '#1f5fa8', '#2c6b4a', '#93202a'].map(c => new T.MeshStandardMaterial({ roughness: .9, map: canvas(256, 32, (x, w, h) => { for (let i = 0; i < 12; i++) { x.fillStyle = i % 2 ? '#d9d0bd' : c; x.fillRect(i * w / 12, 0, w / 12 + 1, h); } }) }));
const roofs = [];
function block(x, z, w, d, fl, m, shopSide) {
  const F = 2.2, h = fl * F, g = new T.BoxGeometry(w, h, d), u = g.attributes.uv, n = g.attributes.normal, ox = Math.floor(rnd() * 4) / 4, oy = Math.floor(rnd() * 4) / 4;
  for (let i = 0; i < u.count; i++) { const side = Math.abs(n.getX(i)) > .5 ? d : w; Math.abs(n.getY(i)) > .5 ? u.setXY(i, .01, .01) : u.setXY(i, u.getX(i) * Math.round(side / 2) / 4 + ox, u.getY(i) * fl / 4 + oy); }
  base.add(g, m, x, h / 2, z); base.box(w + .24, .16, d + .24, M.trim, x, F + .02, z); base.box(w + .3, .2, d + .3, M.trim, x, h, z);
  [[w + .3, .18, 0, d / 2 + .06], [w + .3, .18, 0, -d / 2 - .06], [.18, d + .3, w / 2 + .06, 0], [.18, d + .3, -w / 2 - .06, 0]].forEach(q => base.box(q[0], .62, q[1], m === wallMats[2] ? M.white : M.trim, x + q[2], h + .35, z + q[3]));
  for (let f = 1; f < fl; f++) for (let i = 0; i < Math.round(w / 2); i++) if (rnd() < .42) [-1, 1].forEach(s => { const bx = x - w / 2 + (i + .5) * w / Math.round(w / 2), bz = z + s * (d / 2 + .3); base.box(1.35, .09, .6, M.trim, bx, f * F + .32, bz); base.box(1.35, .04, .04, M.dark, bx, f * F + .92, bz + s * .28); for (let k = 0; k < 8; k++) base.box(.025, .56, .025, M.dark, bx - .65 + k * .185, f * F + .64, bz + s * .28); });
  /* ground-floor shops */
  const s = shopSide; for (let i = 0; i < 3; i++) { const bx = x - w / 2 + (i + .5) * w / 3; base.box(w / 3 - .4, 1.55, .12, M.shop, bx, .85, z + s * (d / 2 + .02)); base.box(w / 3 - .3, .07, 1.05, AWN[(i + fl) % 4], bx, 1.86, z + s * (d / 2 + .5), 0, s * .28); }
  b26.box(w, .06, d, M.roof26, x, h + .12, z);
  for (let i = 0; i < 2; i++) { const a = x + (rnd() - .5) * w * .6, c = z + (rnd() - .5) * d * .6; b26.cyl(.48, .48, .95, M.tank, a, h + .75, c, 20); b26.cyl(.2, .5, .16, M.tank, a, h + 1.3, c, 20); b26.box(.7, .5, .45, M.steel, x + (rnd() - .5) * w * .7, h + .4, z + (rnd() - .5) * d * .7); b26.add(new T.SphereGeometry(.42, 16, 6, 0, 7, 0, 1), M.tank, x - w * .35 + i * w * .6, h + .9, z + d * .34, .6, 1.2); }
  b50.box(w, .3, d, M.grass, x, h + .24, z); for (let i = 0; i < 11; i++) clump('g50', x + (rnd() - .5) * w * .86, h + .5, z + d * (.02 + rnd() * .4), .24 + rnd() * .34, rnd() < .16 ? pick(PINK) : null);
  for (let i = 0; i < 3; i++) { const a = x + (i - 1) * w * .3; b50.box(w * .27, .06, d * .3, M.solar, a, h + 1.02, z - d * .26, 0, .42); b50.cyl(.03, .03, .8, M.steel, a, h + .6, z - d * .26, 6); }
  roofs.push(V(x, h + 1, z));
}
function house(x, z, dir) {
  const w = 4.2 + rnd() * .5, h = 2.5 + rnd() * .5, s = dir; base.box(w, h, w, M.white, x, h / 2, z); base.box(w + .14, .34, w + .14, M.white, x, h + .1, z);
  const two = rnd() < .6, hx = x + (rnd() < .5 ? -.8 : .8); if (two) { base.box(2.5, 2.1, 2.9, M.white, hx, h + 1.1, z - s * .5); base.box(2.62, .24, 3.02, M.white, hx, h + 2.2, z - s * .5); base.box(.75, .95, .1, M.blue, hx, h + 1.15, z + s * .98); }
  else if (rnd() < .5) base.add(new T.SphereGeometry(1.25, 28, 14, 0, 7, 0, PI / 2), M.white, x, h + .2, z);
  const f = z + s * (w / 2 + .03); base.box(1.44, 1.62, .1, M.trim, x - .75, .81, f); base.add(new T.CylinderGeometry(.72, .72, .1, 28), M.trim, x - .75, 1.6, f, 0, PI / 2); base.box(1.14, 1.6, .14, M.door, x - .75, .8, f); base.add(new T.CylinderGeometry(.57, .57, .14, 28), M.blue, x - .75, 1.6, f, 0, PI / 2); base.box(1.14, .05, .18, M.dark, x - .75, 1.61, f); for (let i = 1; i < 6; i++) base.box(.025, .5, .17, M.dark, x - .75 - Math.cos(i * PI / 6) * .27, 1.62 + Math.sin(i * PI / 6) * .27, f, 0, 0, PI / 2 - i * PI / 6 + PI); base.box(1.5, .1, .5, M.trim, x - .75, .05, f + s * .2);
  base.box(.86, 1, .32, M.blue, x + 1.15, 1.5, f + s * .1); for (let i = 0; i < 6; i++) base.box(.03, .9, .36, M.trim, x + .82 + i * .132, 1.5, f + s * .1);
  [[0, -s, 0], [1, 0, PI / 2], [-1, 0, PI / 2]].forEach(q => [-.95, .95].forEach(e => { const a = x + (q[0] ? q[0] * (w / 2 + .02) : e), c = z + (q[0] ? e : q[1] * (w / 2 + .02)); base.box(.98, 1.16, .06, M.trim, a, 1.5, c, q[2]); base.box(.74, .92, .12, M.blue, a, 1.5, c, q[2]); base.box(.03, .9, .16, M.dark, a, 1.5, c, q[2]); }));
  if (rnd() < .5) for (let i = 0; i < 6; i++) clump('city', x + 1.9 + (rnd() - .5) * .5, 1 + i * .32, f + (rnd() - .5) * .3, .26 + rnd() * .16, pick(PINK));
  b26.cyl(.36, .36, .7, M.tank, x + 1.2, h + .6, z - s * 1.2, 18); b50.box(1.5, .05, 1, M.solar, x + 1.1, h + .75, z + s * 1.1, 0, .35); b50.box(w - .3, .12, 1.5, M.grass, x, h + .3, z + s * 1.2);
  for (let i = 0; i < 5; i++) clump('g50', x - 1.6 + i * .7, h + .5, z + s * 1.5, .22 + rnd() * .14);
}
for (const bx of [-24.75, 0, 24.75]) for (const bz of [-24.75, 0, 24.75]) {
  if (!bx && !bz) continue;
  if (bz > 0) { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) house(bx + i * 6, bz + j * 6 + .4, j > 0 ? 1 : -1); }
  else for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) block(bx - 4.5 + i * 9, bz - 4.5 + j * 9, 7.2 + rnd(), 7.4, 3 + Math.floor(rnd() * 4), pick(wallMats), bz < 0 ? 1 : (j ? 1 : -1));
}

/* ---------- mosque and square ---------- */
{
  const x = -3.4, z = -3; base.box(8.6, 3, 7.6, M.white, x, 1.5, z); base.box(8.8, .3, 7.8, M.trim, x, 3.05, z);
  for (let i = 0; i < 14; i++) [-1, 1].forEach(s => base.box(.34, .36, .2, M.white, x - 4.1 + i * .63, 3.36, z + s * 3.8));
  for (let i = 0; i < 6; i++) { const a = x - 3.5 + i * 1.4; base.cyl(.11, .13, 1.7, M.trim, a, .95, z + 4.7, 14); if (i < 5) { const ar = new T.TorusGeometry(.6, .1, 8, 20, PI); base.add(ar, M.white, a + .7, 1.8, z + 4.7); base.box(.9, 1.7, .08, M.green, a + .7, .85, z + 3.82); } } base.box(7.6, .3, 1.5, M.white, x, 2.62, z + 4.3);
  const rib = new T.SphereGeometry(1.7, 72, 24, 0, 2 * PI, 0, PI / 2), p = rib.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + .045 * Math.abs(Math.sin(a * 12)); p.setXYZ(i, p.getX(i) * k, p.getY(i) * 1.12, p.getZ(i) * k); } rib.computeVertexNormals();
  base.cyl(1.72, 1.78, .8, M.white, x + 1.3, 3.5, z, 32); base.add(rib, M.trim, x + 1.3, 3.9, z); base.cyl(.02, .1, .9, M.gold, x + 1.3, 6.1, z, 10);
  const mx = x - 3, mz = z - 1.6; base.box(2.5, 11, 2.5, M.lattice, mx, 5.5, mz); base.box(2.9, .3, 2.9, M.trim, mx, 11, mz); for (let i = 0; i < 5; i++) [-1, 1].forEach(s => { base.box(.3, .5, .2, M.trim, mx - 1.2 + i * .6, 11.4, mz + s * 1.3); base.box(.2, .5, .3, M.trim, mx + s * 1.3, 11.4, mz - 1.2 + i * .6); });
  base.box(1.3, 2.3, 1.3, M.lattice, mx, 12.3, mz); base.add(new T.ConeGeometry(1.1, 1.3, 4), M.green, mx, 14.1, mz, PI / 4); [.22, .16, .1].forEach((r, i) => base.add(new T.SphereGeometry(r, 14, 10), M.gold, mx, 14.9 + i * .34, mz));
  /* square: fountain, benches, trees */
  base.cyl(1.5, 1.6, .45, M.trim, 4.2, .22, 4, 32); base.cyl(1.32, 1.32, .06, M.glass, 4.2, .46, 4, 32); base.cyl(.12, .2, 1.1, M.trim, 4.2, .6, 4, 14); base.cyl(.6, .15, .18, M.trim, 4.2, 1.2, 4, 24);
  [[1, 6.6], [6, -4.2], [7, 6.8], [-7, 6.8], [-4, 7], [6.6, -6.8], [3.4, -7.2]].forEach(q => tree('city', base, q[0], q[1], 1 + rnd() * .2));
  [[3, 6.6], [6.8, 3.4]].forEach((q, i) => { base.box(i ? .5 : 1.6, .08, i ? 1.6 : .5, M.wood, q[0], .45, q[1]); base.box(.4, .4, .4, M.trim, q[0], .2, q[1]); });
}
/* bus stop where Amira waits */
base.box(3, .08, 1.1, M.steel, 1.4, 2.25, 8.1); base.box(3, 1.7, .05, M.clear, 1.4, 1.2, 7.65); [-1.4, 1.4].forEach(d => base.cyl(.04, .04, 2.2, M.steel, 1.4 + d, 1.1, 7.7, 8)); base.box(1.9, .07, .4, M.wood, 1.1, .5, 7.95);
/* 2050 rain gardens and extra trees */
for (let k = -32; k <= 32; k += 3.2) if (Math.abs(Math.abs(k) - RD) > 4.6 && Math.abs(k) > 9.5) [-1, 1].forEach(e => { b50.box(2.3, .14, .7, M.grass, k, .1, e * 8.9); for (let i = 0; i < 4; i++) clump('g50', k - .9 + i * .6, .28, e * 8.9, .17 + rnd() * .13, rnd() < .2 ? 0xd9b64a : null); });
[-30, -26, -19, 19, 26, 30, -5, 5].forEach(k => { if (Math.abs(k) > 9.5) { tree('g50', b50, 15.3 * Math.sign(k), k, .85); tree('g50', b50, -8.8 * Math.sign(k), k, .85); } });

/* street lamps */
const lampMat = new T.MeshStandardMaterial({ color: C(0xfff0d0), emissive: C(0xffb765), emissiveIntensity: .3 });
[-30, -22, -6, 6, 22, 30].forEach(k => [-1, 1].forEach(e => { [[e * 9 + 0, k, 1], [k, e * 9, 0]].forEach(([x, z, r]) => { base.cyl(.045, .075, 4, M.dark, x, 2, z, 8); const o = e; base.box(r ? 1.3 : .06, .06, r ? .06 : 1.3, M.dark, x + (r ? o * .6 : 0), 4, z + (r ? 0 : o * .6)); base.box(r ? .5 : .2, .07, r ? .2 : .5, lampMat, x + (r ? o * 1.1 : 0), 3.95, z + (r ? 0 : o * 1.1)); }); }));

/* blocked drain (2026) */
const DRAIN = V(-15.6, .1, 9.75); b26.box(1.3, .05, .75, M.dark, DRAIN.x, .06, DRAIN.z); for (let i = 0; i < 7; i++) b26.box(.06, .05, .7, M.steel, DRAIN.x - .54 + i * .18, .1, DRAIN.z);
for (let i = 0; i < 46; i++) { const c = i % 2 ? DRAIN : V((rnd() - .5) * 60, 0, (rnd() < .5 ? -1 : 1) * 14.4), r = i % 2 ? 1 : .8; b26.box(.1 + rnd() * .24, .06 + rnd() * .16, .1 + rnd() * .18, pick([M.rubbish, M.rubbish2, M.trim, M.dark, M.terracotta]), c.x + (rnd() - .5) * r * 1.6, .15, c.z + (rnd() - .5) * r * .8, rnd() * 3, rnd()); }

/* tank visible in the front of the block (2050) */
const tankWater = new T.Mesh(new T.BoxGeometry(40, 1, .5).translate(0, .5, 0), new T.MeshStandardMaterial({ color: C(0x2f86c4), roughness: .1, metalness: .1, emissive: C(0x0f4a78), emissiveIntensity: .5 }));
tankWater.position.set(0, -3.9, 34.6); g50.add(tankWater); b50.box(41, .16, .9, M.trim, 0, -4, 34.7); b50.box(41, .16, .9, M.trim, 0, -1, 34.7); for (let i = 0; i < 9; i++) b50.box(.16, 3, .9, M.trim, -20.4 + i * 5.1, -2.5, 34.7);

/* ---------- vehicles ---------- */
function carParts() {
  const sh = new T.Shape(); sh.moveTo(-1.55, .3); sh.lineTo(-1.58, .62); sh.quadraticCurveTo(-1.5, .78, -1.1, .8); sh.lineTo(.62, .8); sh.quadraticCurveTo(1.45, .74, 1.55, .52); sh.lineTo(1.55, .3); sh.lineTo(-1.55, .3);
  const gl = new T.Shape(); gl.moveTo(-1.2, .78); gl.quadraticCurveTo(-.95, 1.22, -.6, 1.25); gl.lineTo(.12, 1.25); gl.quadraticCurveTo(.4, 1.2, .82, .78); gl.lineTo(-1.2, .78);
  const ex = (s, d, b) => new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 4, curveSegments: 10 }).translate(0, 0, -d / 2);
  const g1 = new T.Group(), g2 = new T.Group(), g3 = new T.Group(); const body = new Batch(g1); body.add(ex(sh, 1.16, .07), M.white); body.add(new T.BoxGeometry(.78, .05, 1.04), M.white, -.24, 1.32, 0);
  const rest = new Batch(g2); rest.add(ex(gl, .98, .05), M.glass); [[-.95, 1], [-.95, -1], [.98, 1], [.98, -1]].forEach(([a, s]) => { rest.cyl(.29, .29, .2, M.dark, a, .29, s * .6, 22, PI / 2); rest.cyl(.16, .16, .22, M.steel, a, .29, s * .6, 14, PI / 2); }); rest.box(.05, .1, 1, M.dark, 1.63, .4, 0);
  rest.box(.06, .5, 1.1, M.dark, -.24, 1, 0); [-.62, .1, .74].forEach(a => rest.box(.014, .4, 1.312, M.dark, a, .55, 0)); rest.box(2.9, .07, 1.33, M.dark, 0, .32, 0); [-.5, .24].forEach(a => rest.box(.13, .025, 1.33, M.steel, a, .68, 0)); [-1, 1].forEach(s => rest.box(.09, .1, .16, M.dark, .66, .9, s * .72)); [-1.65, 1.655].forEach(a => rest.box(.02, .09, .32, M.trim, a, .43, 0));
  const li = new Batch(g3); [-1, 1].forEach(s => { li.box(.06, .11, .28, M.tank, 1.58, .62, s * .43); li.box(.06, .11, .26, M.red, -1.64, .64, s * .44); });
  return [body.build().children[0].geometry, rest.build().children.concat(li.build().children)];
}
const [carBody, carRest] = carParts(), carMats = [0xe9e6df, 0xd8d8d6, 0x7c1f24, 0x1f4c80, 0x2b3035, 0xd9a62e].map(h => mat(h, { roughness: .28, metalness: .35 }));
function car(p, m) { const g = new T.Group(), b = new T.Mesh(carBody, m); b.castShadow = b.receiveShadow = true; g.add(b); carRest.forEach(r => { const q = r.clone(); g.add(q); }); p.add(g); return g; }
const parked = [], moving = [];
for (let i = 0; i < 17; i++) { const ns = i % 2, l = -31 + i * 3.8, s = i % 4 < 2 ? 1 : -1; if (Math.abs(Math.abs(l) - RD) < 3) continue; const c = car(g26, pick(carMats)), x = ns ? s * (RD + 1.35) : l, z = ns ? l : s * (RD + 1.35); if (Math.hypot(x - 1, z - 13) < 5 || Math.hypot(x - 13, z + 1) < 7) { g26.remove(c); continue; } c.position.set(x, 0, z); c.rotation.y = ns ? PI / 2 : 0; parked.push({ o: c, x, z, r: c.rotation.y, ph: rnd() * 6 }); }
for (let i = 0; i < 8; i++) { const c = car(g50, carMats[[0, 1, 3, 0, 1, 0, 3, 1][i]]); moving.push({ o: c, axis: i % 2, lane: (i % 4 < 2 ? 1 : -1) * RD, dir: i % 3 ? 1 : -1, s: -30 + i * 8.3, v: 3.4 }); }
function bus(p, col, len) { const g = new T.Group(), b = new Batch(g), s = new T.Shape(), w = .82, h = 1.95, r = .22; s.moveTo(-w + r, 0); s.lineTo(w - r, 0); s.quadraticCurveTo(w, 0, w, r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, r); s.quadraticCurveTo(-w, 0, -w + r, 0); b.add(new T.ExtrudeGeometry(s, { depth: len, bevelEnabled: true, bevelSize: .05, bevelThickness: .08, bevelSegments: 3 }).translate(0, 0, -len / 2), col, 0, .35, 0); const n = Math.floor(len / 1.15); for (let i = 0; i < n; i++) b.box(1.8, .78, .98, M.glass, 0, 1.55, -len / 2 + .62 + i * (len - .1) / n); b.box(1.45, .95, .1, M.glass, 0, 1.55, len / 2 + .06); b.box(1.45, .95, .1, M.glass, 0, 1.55, -len / 2 - .06); b.box(1.78, .16, len, M.blue, 0, .78, 0); for (const q of [-.32, .32]) [-1, 1].forEach(e => b.cyl(.38, .38, .22, M.dark, e * .74, .38, q * len, 22, 0, PI / 2)); [-1, 1].forEach(e => { b.box(.3, .16, .06, M.tank, e * .5, .7, len / 2 + .1); b.box(.2, .16, .06, M.red, e * .58, .72, -len / 2 - .1); b.box(.1, .36, .2, M.dark, e * .98, 1.65, len / 2 + .02); });
  for (const q of [-.32, .32]) [-1, 1].forEach(e => { b.cyl(.2, .2, .05, M.steel, e * .85, .38, q * len, 16, 0, PI / 2); b.add(new T.TorusGeometry(.43, .05, 6, 20, PI), M.dark, e * .87, .38, q * len, PI / 2); });
  [[1.98, .05], [1.13, .05]].forEach(([y, h]) => b.box(1.83, h, len - .1, M.steel, 0, y, 0)); for (let i = 0; i <= n; i++) b.box(1.82, .8, .07, M.dark, 0, 1.55, -len / 2 + .08 + i * (len - .16) / n);
  [-.12, .4].forEach(q => { b.box(1.84, 1.5, .98, M.dark, 0, 1.22, q * len); [-1, 1].forEach(o => b.box(1.86, 1.3, .4, M.glass, 0, 1.24, q * len + o * .23)); });
  b.box(1.1, .2, .06, M.dark, 0, 2.12, len / 2 + .1); b.box(.8, .1, .07, lampMat, 0, 2.12, len / 2 + .11); b.box(1.5, .14, .12, M.dark, 0, .42, len / 2 + .08); b.box(1.1, .18, 1.6, M.trim, 0, 2.42, -len * .2); b.box(.9, .14, 1, M.trim, 0, 2.4, len * .22); b.build(); p.add(g); return g; }
const bus26 = bus(g26, mat(0xe2b23a, { roughness: .4 }), 6.4); bus26.position.set(12.9, 0, -1.5);
const tram = bus(g50, mat(0xf3f1ea, { roughness: .25, metalness: .2 }), 9); tram.position.set(13.2, 0, 0);

/* ---------- characters ---------- */
const fabric = canvas(128, 128, (x, w, h) => { x.fillStyle = '#808080'; x.fillRect(0, 0, w, h); for (let i = 0; i < 128; i += 2) { x.fillStyle = `rgba(0,0,0,${.12 + Math.random() * .1})`; x.fillRect(i, 0, 1, h); x.fillRect(0, i, w, 1); } }, false); fabric.repeat.set(6, 6);
/* The four characters: each image is wrapped on a front and a back relief built from its outline (js/people.js). */
const people = {};
const bytes = b => Uint8Array.from(atob(b), c => c.charCodeAt(0));
const picture = (src, srgb) => { const x = new T.Texture(), i = new Image(); i.onload = () => { x.image = i; x.needsUpdate = true; ren.shadowMap.needsUpdate = true; }; i.src = src; if (srgb) x.encoding = T.sRGBEncoding; x.anisotropy = Math.min(8, ren.capabilities.getMaxAnisotropy()); return x; };
/* one relief; `show` dissolves one pose (js/poses.js) into another: 0 to 1 when it arrives, -1 to 0 when it leaves, with the opposite grain so that there is no hole */
function figure(D, arms, move, show) {
  const z = bytes(D.z), a = D.a ? bytes(D.a) : new Uint8Array(z.length).fill(128), m = bytes(D.m), gw = D.gw, gh = D.gh, u = D.H / (D.h - 10), cx = (D.p[0][0] + D.p[1][0]) / 2, n = gw * gh;
  const P = new Float32Array(n * 3), B = new Float32Array(n * 3), uv = new Float32Array(n * 2), arm = new Float32Array(n), F = [], K = [];
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
    const k = j * gw + i, px = i / (gw - 1) * D.w, py = j / (gh - 1) * D.h, w = (a[k] - 128) / 127, q = D.p[w > 0 ? 0 : 1], r = w * arms, c = Math.cos(r), e = Math.sin(r), dx = px - q[0], dy = q[1] - py;
    const x = (q[0] + dx * c - dy * e - cx) * u, y = (D.h - 4 - q[1] + dx * e + dy * c) * u, d = z[k] / 1.8 * u * .85, f = Math.abs(w) * .05;
    P.set([x, y, d + f], k * 3); B.set([x, y, -d + f], k * 3); uv.set([i / (gw - 1), 1 - j / (gh - 1)], k * 2); arm[k] = w;
    if (i < gw - 1 && j < gh - 1 && m[k] && m[k + 1] && m[k + gw] && m[k + gw + 1]) { F.push(k, k + gw, k + 1, k + 1, k + gw, k + gw + 1); K.push(k, k + 1, k + gw, k + 1, k + gw + 1, k + gw); }
  }
  const g = new T.Group(), alpha = picture(D.alpha), neck = (D.h - 4 - D.neck) * u, sh = (D.h - 4 - D.p[0][1]) * u;
  [[P, F, D.map], [B, K, D.back]].forEach(([pos, ix, src]) => {
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.BufferAttribute(uv, 2)); geo.setAttribute('arm', new T.BufferAttribute(arm, 1)); geo.setIndex(ix); geo.computeVertexNormals();
    const mt = new T.MeshStandardMaterial({ map: picture(src, true), alphaMap: alpha, alphaTest: .25, alphaToCoverage: true, side: T.DoubleSide, roughness: .85, envMapIntensity: .8 });
    /* x: head turn, y: arm swing, z: breathing */
    mt.onBeforeCompile = s => { s.uniforms.move = move; if (show) { s.uniforms.show = show; s.fragmentShader = 'uniform float show;\n' + s.fragmentShader.replace('#include <alphatest_fragment>', `#include <alphatest_fragment>
      float gr = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))); if (show >= 0. ? gr >= show : gr < 1. + show) discard;`); } s.vertexShader = 'attribute float arm;uniform vec3 move;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float hd = smoothstep(${(neck - .06).toFixed(3)}, ${(neck + .06).toFixed(3)}, position.y) * move.x; transformed.xz = mat2(cos(hd), -sin(hd), sin(hd), cos(hd)) * transformed.xz;
      transformed.z += (position.y - ${sh.toFixed(3)}) * arm * move.y; transformed.z += smoothstep(.95, 1.2, position.y) * (1. - smoothstep(1.2, 1.4, position.y)) * move.z;`); };
    const q = new T.Mesh(geo, mt); q.castShadow = q.receiveShadow = true; q.customDepthMaterial = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, alphaMap: alpha, alphaTest: .4 }); g.add(q);
  });
  return g;
}
function person(id, o) {
  const D = window.PEOPLE[id], move = { value: new T.Vector3() }, g = new T.Group(), looks = {};
  const add = (k, d, arms) => { const show = { value: k ? 0 : 1 }, m = figure(d, arms, move, show); m.visible = !k; g.add(m); looks[k || 'stand'] = { m, show }; };
  add('', D, o.arms); for (const k in window.POSES[id]) add(k, window.POSES[id][k], 0);
  g.position.set(o.x, .02, o.z); g.rotation.y = o.ry; city.add(g);
  people[id] = { g, looks, now: 'stand', move, ry: o.ry, ph: rnd() * 9, pos: V(o.x, D.H + .2, o.z), view: o.view };
}
person('amira', { x: 2.7, z: 8.75, ry: .1, arms: .26, view: [2.3, 1.18, 8.7, .32, 1.42, 4.2] });
person('fatma', { x: -18.2, z: 15.3, ry: PI, arms: .16, view: [-18.2, 1.12, 15.2, PI + .35, 1.42, 4.2] });
person('hedi', { x: 9.0, z: .6, ry: -PI / 2, arms: .26, view: [9.0, 1.25, .6, -PI / 2 - .3, 1.42, 4.2] });
person('sami', { x: 3.4, z: -15.2, ry: 0, arms: .24, view: [3.4, 1.2, -15.2, .32, 1.42, 4.2] });
/* Sami's stall */
const FRUIT = [0xd9772a, 0xd8b53a, 0x7d9a3f].map(h => mat(h, { roughness: .5 }));
[0, 1, 2].forEach(i => {
  const cx = .4 + i * .85; base.box(.78, .3, .52, M.soil, cx, .3, -15.5); for (let k = 0; k < 4; k++) [-1, 1].forEach(e => { base.box(.8, .085, .025, M.basket, cx, .14 + k * .11, -15.5 + e * .275); base.box(.025, .085, .55, M.basket, cx + e * .4, .14 + k * .11, -15.5); }); [-1, 1].forEach(e => [-1, 1].forEach(o => base.box(.05, .5, .05, M.wood, cx + e * .39, .27, -15.5 + o * .265)));
  for (let l = 0; l < 3; l++) for (let a = 0; a < 7 - l; a++) for (let c = 0; c < 4 - l; c++) base.add(new T.SphereGeometry(.058, 10, 7), FRUIT[i], cx - .32 + l * .053 + a * .107 + (rnd() - .5) * .012, .5 + l * .085, -15.68 + l * .06 + c * .12 + (rnd() - .5) * .012, rnd() * 6, rnd());
});

/* ---------- Yasmine: the city AI, a jasmine flower with a face, on a machmoum (Tunisian jasmine bouquet tied with red thread) ---------- */
const yas = new T.Group(); yas.position.set(4.2, 5.4, 4); g50.add(yas);
let talk = 0, greet = 0, mood = 0;                           /* mood 1 = worried, when the maintenance stops */
/* Her four expressions (js/yasmine.js) are painted on one canvas, with a moving mouth and blinking eyes. The page shows this canvas in the corner; the city wraps it on a relief. */
const YAS = window.YASMINE, yasCanvas = document.createElement('canvas'), yx = yasCanvas.getContext('2d'), yasTex = new T.CanvasTexture(yasCanvas); yasCanvas.width = YAS.w; yasCanvas.height = YAS.h; yasTex.encoding = T.sRGBEncoding; yasTex.anisotropy = 4;
let yasKey = '', yasPose = 0, yasPop = 0; const yasImg = YAS.poses.map(p => { const i = new Image(); i.onload = () => { yasKey = ''; ren.shadowMap.needsUpdate = true; }; i.src = p.src; return i; });
function yasPaint(q) {
  const pose = mood > .5 ? 3 : greet > 0 ? 1 : talk > 0 || step === 3 ? 2 : 0, open = talk > 0 ? 1 + Math.round(Math.abs(Math.sin(q * 8.5) * Math.sin(q * 5.1 + 1)) * 3) : 0, shut = q % 4.1 < .13; if (pose !== yasPose) { yasPose = pose; yasPop = 1; }
  const key = pose + '.' + open + shut; if (key === yasKey || !yasImg[pose].complete || !yasImg[pose].naturalWidth) return; yasKey = key; const p = YAS.poses[pose], im = yasImg[pose], oval = (x, y, a, b) => { yx.beginPath(); yx.ellipse(x, y, a, b, 0, 0, 7); };
  yx.clearRect(0, 0, YAS.w, YAS.h); yx.drawImage(im, 0, 0);
  if (open) { const [x, y, a, b] = p.mouth, k = [0, .3, .62, .95, 1.25][open]; yx.save(); oval(x, y, a + 2, b + 2); yx.clip(); yx.fillStyle = '#080c24'; yx.fillRect(x - 40, y - 40, 80, 80); yx.drawImage(im, x - a, y - b, a * 2, b * 2, x - a, y - b * k, a * 2, b * 2 * k); yx.restore(); }
  if (shut) p.eyes.forEach(([x, y]) => { yx.fillStyle = '#080c24'; oval(x, y, 27, 27); yx.fill(); yx.strokeStyle = pose === 3 ? '#ffb43c' : '#5fe0ff'; yx.lineWidth = 5; yx.lineCap = 'round'; yx.beginPath(); yx.arc(x, y - 9, 20, .5, Math.PI - .5); yx.stroke(); });
  yasTex.needsUpdate = true;
}
const yasMat = new T.MeshStandardMaterial({ map: yasTex, emissiveMap: yasTex, emissive: C(0xffffff), emissiveIntensity: .42, color: C(0xc8c8c8), alphaTest: .4, alphaToCoverage: true, side: T.DoubleSide, roughness: .6, envMapIntensity: .7 }), yasDepth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map: yasTex, alphaTest: .5 });
const yasGeo = new T.PlaneGeometry(YAS.w / 170, YAS.h / 170, 50, 61).translate(0, -(YAS.h / 2 - 230) / 170, 0); { const p = yasGeo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) * 170, y = -p.getY(i) * 170, r = (x / 122) ** 2 + (y / 96) ** 2, hw = y < 180 ? 74 : 52 + (y - 180) * .06, c = 1 - (x / hw) ** 2; p.setZ(i, Math.max(r < 1 ? 8 + 58 * Math.sqrt(1 - r) : 0, y > 84 && c > 0 ? 40 * Math.sqrt(c) : 0, 8 - (x * x + y * y) * .0006) / 170); } yasGeo.computeVertexNormals(); }
function mascot(size) {
  const g = new T.Group(), b = new T.Mesh(yasGeo, yasMat); b.castShadow = true; b.customDepthMaterial = yasDepth; g.add(b);
  return { g, live(q) { const w = greet > 0 ? Math.sin(q * 6) * .07 : 0; b.rotation.set(Math.sin(q * .9) * .03 + mood * .08, Math.sin(q * .5) * .16, Math.sin(q * .7) * .035 + w); const k = size * (1 - Math.sin(yasPop * PI) * .07); b.scale.set(size * 2 - k, k, size); } };
}
const jas = mascot(.98); yas.add(jas.g);
const halo = [0, 1].map(i => { const m = new T.Mesh(new T.TorusGeometry(1.95 + i * .35, .018, 8, 96), new T.MeshBasicMaterial({ color: C(i ? 0xffd68a : 0x8fdcff), transparent: true, opacity: .8 })); m.position.y = -1.3; yas.add(m); return m; });
/* sensors and data links */
const SENS = [[-8.9, -9.3], [9, -9.3], [-9, 9.3], [9.1, 9.3], [-15, -14.9], [15, -15], [15, 14.9], [-15, 15]], CSEN = C(0x4cc3ff), CBAD = C(0xff3a22);
const sensMat = [0, 1].map(() => new T.MeshStandardMaterial({ color: C(0x0b2a3a), emissive: CSEN.clone(), emissiveIntensity: 2 }));
const pulses = SENS.map((p, i) => { b50.cyl(.05, .07, 2.6, M.steel, p[0], 1.3, p[1], 10); b50.cyl(.17, .17, .1, M.dark, p[0], 2.62, p[1], 18); const s = new T.Mesh(new T.SphereGeometry(.15, 18, 14), sensMat[i % 3 === 0 ? 0 : 1]); s.position.set(p[0], 2.78, p[1]); g50.add(s); const cv = new T.QuadraticBezierCurve3(s.position, V((p[0] + 4.2) / 2, 8.5, (p[1] + 4) / 2), yas.position); g50.add(new T.Line(new T.BufferGeometry().setFromPoints(cv.getPoints(40)), new T.LineBasicMaterial({ color: CSEN, transparent: true, opacity: .32 }))); const d = new T.Mesh(new T.SphereGeometry(.09, 10, 8), new T.MeshBasicMaterial({ color: C(0xc9efff) })); g50.add(d); return { d, cv, s, ph: i * .13 }; });
/* drones */
const drones = [0, 1, 2].map(i => { const g = new T.Group(), b = new Batch(g); b.add(new T.SphereGeometry(.3, 20, 14), M.tank, 0, 0, 0, 0, 0, 0, [1, .5, 1.2]); [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(q => { b.box(.62, .05, .06, M.dark, q[0] * .3, .03, q[1] * .3, -q[0] * q[1] * PI / 4); b.add(new T.TorusGeometry(.27, .02, 6, 24), M.dark, q[0] * .52, .06, q[1] * .52, 0, PI / 2); }); b.add(new T.SphereGeometry(.1, 12, 10), M.led, 0, -.13, .2); b.build(); g50.add(g); return g; });
/* alert beacon (siren) on the minaret side */
b50.cyl(.05, .05, 1.2, M.steel, 7.6, 7.3, -20.1, 8);

/* build merged geometry */
Object.entries(clumps).forEach(([k, a]) => { if (!a.length) return; const m = new T.InstancedMesh(leaf, leafMat, a.length), o = new T.Object3D(); a.forEach((c, i) => { o.position.set(c[0], c[1], c[2]); o.rotation.set(i, i * 2.1, i * .7); o.scale.set(c[3], c[3] * .86, c[3]); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, C(c[4])); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; ({ city, g26, g50 })[k].add(m); });
base.build(); b26.build(); b50.build();
const table = new T.Mesh(new T.CircleGeometry(600, 64).rotateX(-PI / 2), mat(0x59676d, { roughness: .32, metalness: .35, transparent: true, alphaMap: canvas(256, 256, (x, w) => { const g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, '#fff'); g.addColorStop(.16, '#ddd'); g.addColorStop(.42, '#333'); g.addColorStop(.7, '#000'); x.fillStyle = g; x.fillRect(0, 0, w, w); }, false) })); table.position.y = -6.6; table.receiveShadow = true; scene.add(table);

/* ---------- water ---------- */
normalWater.repeat.set(11, 11);
const waterMat = new T.MeshStandardMaterial({ color: C(0x6d5338), roughness: .07, metalness: .15, transparent: true, opacity: .86, normalMap: normalWater, normalScale: new T.Vector2(.35, .35) });
const water = new T.Mesh(new T.PlaneGeometry(69.8, 69.8).rotateX(-PI / 2), waterMat); water.receiveShadow = true; city.add(water);

/* ---------- rain, splashes, lightning ---------- */
const RN = 5200, rp = new Float32Array(RN * 6), re = new Float32Array(RN * 2); for (let i = 0; i < RN; i++) { const x = Math.random() * 84 - 42, y = Math.random() * 44, z = Math.random() * 84 - 42; rp.set([x, y, z, x, y, z], i * 6); re[i * 2 + 1] = 1; }
const rg = new T.BufferGeometry(); rg.setAttribute('position', new T.BufferAttribute(rp, 3)); rg.setAttribute('end', new T.BufferAttribute(re, 1));
const rainU = { time: U.time, amt: { value: 0 }, off: { value: V(0, 0, 0) } };
const rain = new T.LineSegments(rg, new T.ShaderMaterial({ uniforms: rainU, transparent: true, depthWrite: false, vertexShader: 'uniform float time;uniform vec3 off;attribute float end;varying float a;void main(){vec3 p=position;float s=30.+mod(p.x*7.,9.);p.y=mod(p.y-time*s,44.);p.x+=(44.-p.y)*.12;p+=end*vec3(-.12,.95,0.);a=(1.-end)*.55+.05;vec4 m=viewMatrix*vec4(p+off,1.);a*=smoothstep(2.,9.,-m.z);gl_Position=projectionMatrix*m;}', fragmentShader: 'uniform float amt;varying float a;void main(){gl_FragColor=vec4(.82,.88,.94,a*amt);}' })); rain.frustumCulled = false; scene.add(rain);
const SP = 260, splash = new T.InstancedMesh(new T.RingGeometry(.7, 1, 20).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: 0xdfe8ee, transparent: true, opacity: .32, depthWrite: false }), SP), spd = [...Array(SP)].map(() => ({ x: Math.random() * 68 - 34, z: Math.random() * 68 - 34, o: Math.random(), p: 0 })); splash.frustumCulled = false; city.add(splash);
let flash = 0, bolt = null, boltT = 0, nextBolt = 5;
const boltMat = new T.MeshBasicMaterial({ color: 0xeaf2ff, fog: false });
function strike() { const x = -30 - Math.random() * 60, z = -70 - Math.random() * 30, pts = []; for (let i = 0; i <= 14; i++) { const f = i / 14; pts.push(V(x + (Math.random() - .5) * 9 * (1 - f) + (1 - f) * 14, 80 * (1 - f) - 5, z + (Math.random() - .5) * 6)); } if (bolt) { scene.remove(bolt); bolt.geometry.dispose(); } bolt = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts, false, 'catmullrom', .05), 60, .16, 5), boltMat); scene.add(bolt); boltT = .2; flash = 1; api.onThunder && api.onThunder(); }

/* ---------- cutaway: one street, from roof to tank ---------- */
const OX = 300, flows = []; {
  const b = new Batch(cut), glassM = new T.MeshPhysicalMaterial({ color: C(0xbfd8e4), transparent: true, opacity: .16, roughness: .05, side: T.DoubleSide }), sand = mat(0xc9ad7c, { roughness: 1 }), gravel = mat(0x8b8880, { roughness: 1, bumpMap: M.asphalt.map, bumpScale: .1 });
  const fac = new T.BoxGeometry(5.4, 6.6, 6), u = fac.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * .75, u.getY(i) * .75); b.add(fac, wallMats[1], OX - 7, 3.3, 0); b.box(5.8, .3, 6.4, M.trim, OX - 7, 6.6, 0); b.box(5.3, .35, 5.9, M.soil, OX - 7, 6.8, 0); b.box(5.3, .08, 5.9, M.grass, OX - 7, 7, 0);
  b.box(8, 4.8, 7, M.soil, OX - 8, -2.4, 0); b.add(flat(8, 7, 5), M.stone, OX - 8, .02, 0); b.box(5, 4.8, 7, M.soil, OX + 9.5, -2.4, 0); b.box(5, .1, 7, M.grass, OX + 9.5, .04, 0); b.box(11, .4, 7, M.soil, OX + 1.5, -4.6, 0);
  const pv = new T.BoxGeometry(11, .24, 7), pu = pv.attributes.uv; for (let i = 0; i < pu.count; i++) pu.setXY(i, pu.getX(i) * 3, pu.getY(i) * 2); b.add(pv, M.paver, OX + 1.5, -.1, 0); b.box(11, .5, 7, sand, OX + 1.5, -.47, 0); b.box(11, .6, 7, gravel, OX + 1.5, -1.02, 0);
  b.cyl(.13, .13, 4.2, M.steel, OX + 7.6, -1.6, 2.6, 16); b.box(.5, .5, .5, M.blue, OX + 7.6, -3.9, 2.6); b.cyl(.05, .07, 3.4, M.steel, OX - 1, 1.7, 2.4, 12); b.box(24, .5, 8, M.dark, OX, -5.1, 0);
  for (let i = 0; i < 2; i++) b.cyl(.12, .2, 1.8, M.wood, OX + 9 + i * 1.8, .9, i * 2.6 - 1.6, 10); b.build();
  const tank = new T.Mesh(new T.BoxGeometry(10.8, 2.9, 6.8), glassM); tank.position.set(OX + 1.5, -2.85, 0); cut.add(tank);
  const cl = new T.InstancedMesh(leaf, leafMat, 34), o = new T.Object3D(); for (let i = 0; i < 34; i++) { const t = i < 20; o.position.set(t ? OX - 9.2 + rnd() * 4.5 : OX + 9 + (i % 2) * 1.8 + (rnd() - .5), t ? 7.2 : 2 + rnd() * .9, t ? rnd() * 5 - 2.5 : (i % 2) * 2.6 - 1.6 + (rnd() - .5)); o.scale.setScalar(t ? .25 + rnd() * .25 : .65); o.rotation.set(i, i, 0); o.updateMatrix(); cl.setMatrixAt(i, o.matrix); cl.setColorAt(i, C(t && i % 6 === 0 ? 0xd4588a : pick(GREENS))); } cl.castShadow = cl.receiveShadow = true; cut.add(cl);
  const s = new T.Mesh(new T.SphereGeometry(.17, 18, 14), sensMat[1]); s.position.set(OX - 1, 3.5, 2.4); cut.add(s);
  const dm = new T.MeshStandardMaterial({ color: C(0x6fc0f0), emissive: C(0x1f7fc0), emissiveIntensity: .6, roughness: .1 }), dg = new T.SphereGeometry(.09, 12, 10);
  const flow = (pts, n, sp) => { const c = new T.CatmullRomCurve3(pts, false, 'catmullrom', .05); for (let i = 0; i < n; i++) { const m = new T.Mesh(dg, dm); cut.add(m); flows.push({ m, c, sp, o: i / n }); } };
  [-2.4, .4, 3.2, 5.8].forEach((x, i) => flow([V(OX + x, .2, 3.56), V(OX + x + .1, -.7, 3.56), V(OX + x - .1, -1.4, 3.5), V(OX + x, -2.6, 3.2)], 5, .22 + i * .02)); flow([V(OX + 7.6, -3.6, 2.9), V(OX + 7.6, .5, 2.9), V(OX + 8.4, 1.4, 2.7), V(OX + 9, .3, 2.2)], 7, .26);
}
const cutWater = new T.Mesh(new T.BoxGeometry(10.6, 1, 6.6).translate(0, .5, 0), new T.MeshStandardMaterial({ color: C(0x2f86c4), transparent: true, opacity: .82, roughness: .06, normalMap: normalWater, normalScale: new T.Vector2(.1, .1) })); cutWater.position.set(OX + 1.5, -4.25, 0); cut.add(cutWater);
const cutYas = mascot(.95); cutYas.g.position.set(OX + 2.5, 4.9, 0); cut.add(cutYas.g);

/* ---------- the prototype at work: what each of the eight steps adds to the scene ---------- */
const wf = [...Array(9)].map(() => { const g = new T.Group(); g.visible = false; g50.add(g); return g; }), wfDots = [], boards = []; let step = 0, stepT = 0;
const flatM = (c, o, more) => new T.MeshBasicMaterial(Object.assign({ color: C(c), transparent: true, opacity: o, depthWrite: false, side: T.DoubleSide }, more));
const board = (p, w, h, x, y, z, draw) => { const tx = canvas(Math.round(w * 460), Math.round(h * 460), draw), m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tx, transparent: true, toneMapped: false, side: T.DoubleSide })); m.position.set(x, y, z); p.add(m); boards.push(m); return { m, tx, redraw: d => { const c = tx.image; c.getContext('2d').clearRect(0, 0, c.width, c.height); d(c.getContext('2d'), c.width, c.height); tx.needsUpdate = true; } }; };
const card = (x, w, h, r, c) => { x.fillStyle = c; x.beginPath(); x.moveTo(r, 0); x.arcTo(w, 0, w, h, r); x.arcTo(w, h, 0, h, r); x.arcTo(0, h, 0, 0, r); x.arcTo(0, 0, w, 0, r); x.fill(); }, ink = (x, t, px, py, s, c, wt) => { x.font = `${wt || 600} ${s}px "Familjen Grotesk","Segoe UI",sans-serif`; x.fillStyle = c; x.fillText(t, px, py); };
const track = (p, pts, col, n, sp, r) => { const c = new T.CatmullRomCurve3(pts, false, 'catmullrom', .02); p.add(new T.Mesh(new T.TubeGeometry(c, 160, r, 8), flatM(col, .85, { depthTest: false }))); for (let i = 0; i < n; i++) { const d = new T.Mesh(new T.SphereGeometry(r * 2.1, 14, 10), flatM(0xffffff, 1, { depthTest: false })); d.renderOrder = 6; p.add(d); wfDots.push({ d, c, sp, o: i / n, p }); } };
/* 1 detect: a pulse at every sensor, one of them red over a drain full of leaves */
const LOW = SENS[3], waves = SENS.map((p, i) => [0, .5].map(o => { const m = new T.Mesh(new T.RingGeometry(.93, 1, 48).rotateX(-PI / 2), flatM(i === 3 ? 0xff4a2a : 0x4cc3ff, .8)); m.position.set(p[0], .16, p[1]); wf[1].add(m); return { m, o, bad: i === 3 }; })).flat();
const litter = new T.Group(), grate = new Batch(g50); grate.box(1.1, .04, .6, M.dark, LOW[0] - 1.1, .07, LOW[1]); for (let i = 0; i < 7; i++) grate.box(.05, .05, .56, M.steel, LOW[0] - 1.55 + i * .15, .09, LOW[1]); grate.build();
{ const b = new Batch(litter), kinds = [mat(0x8a6a2f), mat(0xa8582a), M.grass, M.rubbish, M.rubbish2]; for (let i = 0; i < 44; i++) b.add(new T.SphereGeometry(1, 7, 5), pick(kinds), LOW[0] - 1.1 + (rnd() - .5) * 1.2, .13 + rnd() * .1, LOW[1] + (rnd() - .5) * .66, rnd() * 6, rnd() * .6, 0, [.05 + rnd() * .08, .018, .04 + rnd() * .05]); b.build(); g50.add(litter); litter.visible = false; }
/* 2 predict: radar sweep and one risk colour per district */
const sweep = new T.Mesh(new T.CircleGeometry(36, 48, 0, .7).rotateX(-PI / 2), flatM(0x4cc3ff, .3)); sweep.position.y = 17; wf[2].add(sweep); { const r = new T.Mesh(new T.RingGeometry(35.7, 36, 96).rotateX(-PI / 2), flatM(0x8fdcff, .8)); r.position.y = 17; wf[2].add(r); }
const RISK = [[0, 1, 1], [0, 1, 2], [0, 1, 2]], zones = []; [-1, 0, 1].forEach((x, i) => [-1, 0, 1].forEach((z, j) => { const k = RISK[i][j], m = new T.Mesh(new T.BoxGeometry(18.6, 4 + k * 3, 18.6), flatM([0x43c07a, 0xffb02e, 0xff3f25][k], .2)); m.position.set(x * 24.75, 2.2 + k * 1.5, z * 24.75); wf[2].add(m); zones.push({ m, k }); }));
/* 3 decide: the plan waits for a person */
const PLAN = ['Warn every resident', 'Clean drain no. 4', 'Empty the tanks', 'Change the bus route'], planCard = ok => (x, w, h) => { card(x, w, h, 40, '#f6f1e6'); ink(x, 'Plan for 3 p.m.', 46, 84, 52, '#14262e', 700); PLAN.forEach((q, i) => { x.fillStyle = ok ? '#2c8a5a' : '#c9c6bb'; x.beginPath(); x.arc(70, 152 + i * 72, 21, 0, 7); x.fill(); if (ok) { x.strokeStyle = '#fff'; x.lineWidth = 6; x.beginPath(); x.moveTo(60, 153 + i * 72); x.lineTo(68, 161 + i * 72); x.lineTo(81, 144 + i * 72); x.stroke(); } ink(x, q, 110, 165 + i * 72, 40, '#14262e', 500); }); x.fillStyle = ok ? '#2c8a5a' : '#e0912f'; x.fillRect(0, h - 104, w, 64); ink(x, ok ? 'Approved by the duty officer' : 'Waiting for a person', 46, h - 59, 38, '#fff', 700); };
const plan = board(wf[3], 1.9, 1.12, 6.55, 5.35, 2.72, planCard(false)); let planOk = false;
/* 4 warn: the same alert on a phone, and by siren, radio and text message */
const phone = board(wf[4], .44, .84, 3.55, 1.42, 9.1, (x, w, h) => { card(x, w, h, 34, '#10191e'); x.save(); x.translate(10, 10); card(x, w - 20, h - 20, 26, '#1f5fa8'); x.restore(); ink(x, '9:10', 30, 62, 32, '#fff', 700); x.save(); x.translate(20, 92); card(x, w - 40, 236, 18, '#f6f1e6'); x.restore(); ink(x, 'Yasmine', 34, 126, 22, '#1f5fa8', 700); ink(x, 'Storm at', 34, 168, 32, '#14262e', 700); ink(x, '3 p.m.', 34, 202, 32, '#14262e', 700); ink(x, 'Take Metro', 34, 252, 26, '#14262e', 500); ink(x, 'line 4', 34, 282, 26, '#14262e', 500); });
const ways = board(wf[4], 1.02, .74, -19.45, 1.72, 14.8, (x, w, h) => { card(x, w, h, 30, '#f6f1e6'); ink(x, 'No smartphone?', 30, 62, 42, '#14262e', 700); [['Siren', '#c0392b'], ['Radio', '#e0912f'], ['Text message', '#1f5fa8'], ['A neighbour knocks', '#2c8a5a']].forEach(([q, c], i) => { x.fillStyle = c; x.beginPath(); x.arc(48, 112 + i * 58, 15, 0, 7); x.fill(); ink(x, q, 80, 124 + i * 58, 36, '#14262e', 500); }); });
/* 5 prepare: a maintenance van, and water leaving the tanks for the parks */
const redLed = new T.MeshStandardMaterial({ color: C(0x3a0b0b), emissive: CBAD.clone(), emissiveIntensity: 2.4 }), blocked = v => { litter.visible = v; pulses[3].s.material = v ? redLed : sensMat[0]; };
const van = car(wf[5], mat(0xe07a1f, { roughness: .35 })); van.position.set(7.35, 0, 6.7); van.rotation.y = PI / 2; const beacon = new T.Mesh(new T.SphereGeometry(.1, 14, 10), new T.MeshBasicMaterial({ color: C(0xffa520), toneMapped: false })); beacon.position.set(7.35, 1.46, 6.95); wf[5].add(beacon); { const b = new Batch(wf[5]); [[7.1, 8.95], [7.1, 9.85], [8.6, 9.95]].forEach(q => { b.add(new T.ConeGeometry(.12, .42, 16), mat(0xe8622a), q[0], .3, q[1]); b.box(.3, .04, .3, M.dark, q[0], .1, q[1]); b.cyl(.075, .09, .08, M.trim, q[0], .32, q[1], 14); }); b.build(); }
track(wf[5], [V(-18, -2.6, 35.4), V(10, -2.6, 35.4), V(21.5, -2.6, 35.4), V(22, .8, 35.4), V(27, .8, 34)], 0x4cc3ff, 14, .16, .1);
/* 6 reroute: old line in red, new line in blue */
track(wf[6], [V(12, .4, -32), V(12, .4, 0), V(12, .4, 32)], 0xff4a2a, 0, 0, .13); track(wf[6], [V(11, .5, -32), V(11, .5, -13), V(10, .5, -12), V(-11, .5, -12), V(-12, .5, -11), V(-12, .5, 32)], 0x4cc3ff, 9, .09, .2);
[[12, 12], [12, 4]].forEach(q => { const m = new T.Mesh(new T.BoxGeometry(2.4, .3, .5), flatM(0xff4a2a, .95, { depthTest: false })), n = m.clone(); m.position.set(q[0], .6, q[1]); m.rotation.y = PI / 4; n.position.copy(m.position); n.rotation.y = -PI / 4; wf[6].add(m, n); });
/* 7 absorb: arrows in the cutaway are the falling drops; 8 reuse: the drain is clean again */
function setStep(n) { step = n; stepT = 0; wf.forEach((g, i) => { g.visible = i === n; }); blocked(n >= 1 && n < 6); if (n) fill = [0, .72, .72, .72, .72, .72, .2, .2, .86][n]; planOk = false; plan.redraw(planCard(false)); const tall = !vr && innerWidth / innerHeight < .8;   /* on a phone held upright, the boards sit closer to the subject */
  tall ? plan.m.position.set(4.9, 3.75, 5.2) : plan.m.position.set(6.25, 5.35, 2.88); phone.m.position.x = tall ? 1.95 : 3.55; tall ? ways.m.position.set(-18.2, 1.06, 14.75) : ways.m.position.set(-19.3, 1.72, 14.8); }
function workflow(dt) {
  if (!step) return; stepT += dt; const g = wf[step]; if (g.visible) boards.forEach(m => { if (m.parent === g) m.rotation.y = Math.atan2(eye.x - m.position.x, eye.z - m.position.z); });
  if (step === 1) waves.forEach(w => { const p = (t * (w.bad ? .9 : .45) + w.o) % 1; w.m.scale.setScalar(.2 + p * (w.bad ? 2.6 : 3.4)); w.m.material.opacity = (1 - p) * .9; });
  if (step === 2) { sweep.rotation.y = -t * 1.1; zones.forEach(z => { z.m.material.opacity = clamp(stepT * .12, 0, 1) * (z.k === 2 ? .3 + Math.sin(t * 3) * .08 : z.k ? .3 : .26); }); }
  if (step === 3 && !planOk && stepT > 4) { planOk = true; plan.redraw(planCard(true)); }
  if (step === 6) g.visible = eye.y > 12;                    /* the route lines are for the map view, not for Hedi's close-up */
  if (step === 5) { beacon.visible = t * 3 % 1 < .5; if (litter.visible !== stepT < 7) blocked(stepT < 7); }
  wfDots.forEach(q => { if (q.p === g) q.d.position.copy(q.c.getPoint((t * q.sp + q.o) % 1)); });
}

/* ---------- portraits for the notifications ---------- */
const portraits = {};
function takePortraits() {
  const pc = new T.PerspectiveCamera(24, 1, .1, 50), sc = new T.Scene(), size = 192; sc.background = C(0x9fb4bd); sc.environment = env.dry;
  const k = new T.DirectionalLight(0xffe6c8, 2.3); k.position.set(3, 3, 2.5); sc.add(k); ren.setPixelRatio(1); ren.setSize(size, size, false);
  portraits.yasmine = YAS.face;
  for (const id in people) portraits[id] = window.PEOPLE[id].face;
  ren.setPixelRatio(quality);
}

/* ---------- post-processing ---------- */
let composer = null, bloom = null, W = 1, H = 1;
function makeComposer() {
  if (!T.EffectComposer || !T.UnrealBloomPass || !T.ShaderPass) return;
  const RT = ren.capabilities.isWebGL2 && T.WebGLMultisampleRenderTarget ? T.WebGLMultisampleRenderTarget : T.WebGLRenderTarget, rt = new RT(4, 4, { format: T.RGBAFormat }); rt.texture.encoding = T.sRGBEncoding; if ('samples' in rt) rt.samples = modest ? 2 : 4;
  composer = new T.EffectComposer(ren, rt); composer.setPixelRatio(quality);
  composer.addPass({ enabled: true, needsSwap: false, clear: false, renderToScreen: false, setSize() { }, render(r, w, read) { draw(read); } });
  bloom = new T.UnrealBloomPass(new T.Vector2(256, 256), .22, .55, .93); const bs = bloom.setSize; bloom.setSize = (w, h) => bs.call(bloom, w / 2, h / 2); composer.addPass(bloom);
  composer.addPass(new T.ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform sampler2D tDiffuse;varying vec2 u;void main(){vec3 c=texture2D(tDiffuse,u).rgb;float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.08);c=mix(c,c*c*(3.-2.*c),.22);vec2 d=u-.5;c*=1.-dot(d,d)*.42;gl_FragColor=vec4(c,1.);}' }));
}

/* ---------- state ---------- */
const lv = { 26: 0, 50: 0 };
let mode = 26, raining = false, wet = 0, maint = true, fill = .55, comparing = false, split = .5, shift = 0, shiftY = 0, t = 0, frame = 0, drag = null, idle = 0, fly = null;
const cur = { x: 0, y: 2, z: 0, th: .6, ph: 1.05, r: 120 }, goal = Object.assign({}, cur);
const mk = (x, y, z, th, ph, r) => ({ x, y, z, th, ph, r });
const VIEWS = { intro: mk(0, 4, 0, .5, 1.28, 96), city: mk(0, 2, 2, .62, 1.05, 92), flood: mk(-12, 1, 11, -.55, 1.2, 34), drain: mk(-15.6, .3, 9.9, -.35, 1.05, 9), yasmine: mk(3, 4.6, 3, .5, 1.27, 27), hello: mk(4.6, 5.0, 4, .5, 1.5, 7.6), w_detect: mk(8.6, 1.2, 9.3, .55, 1.12, 9.5), w_predict: mk(0, 3, 2, .62, .95, 100), w_decide: mk(4.5, 5.0, 3.85, .5, 1.5, 7.8), w_clean: mk(7.2, .7, 9.2, .5, 1.16, 7.5), w_route: mk(0, 0, 2, .3, .66, 92), w_absorb: mk(OX + 1.4, .4, 0, .3, 1.27, 32), w_reuse: mk(OX + 6.6, -.4, 0, .34, 1.25, 23), cut: mk(OX + .4, .6, 0, .3, 1.27, 36), proto: mk(2, 2, 8, .32, 1.02, 56), limits: mk(2, 2, 4, .95, 1.12, 66), compare: mk(0, 2, 4, .02, 1.12, 74), mayor: mk(0, 3, 0, -.55, 1.16, 86) };
for (const id in people) VIEWS[id] = mk(...people[id].view);
const HOT = { sensors: V(9.1, 3.1, 9.3), roads: V(0, .3, 12.6), roofs: roofs[1].clone(), tanks: V(4, -2.4, 35), app: V(2.7, 2.1, 8.75), drain: V(DRAIN.x, .5, DRAIN.z) };
roofs.forEach(r => { if (r.z < 0 && Math.abs(r.x) < 9 && r.z > HOT.roofs.z) HOT.roofs.copy(r); });
Object.assign(VIEWS, { h_sensors: mk(9, 2.4, 9.3, .7, 1.25, 9), h_roads: mk(0, .2, 12, .5, .95, 15), h_roofs: mk(HOT.roofs.x, HOT.roofs.y, HOT.roofs.z, .5, 1.0, 17), h_tanks: mk(4, -1.8, 34, .22, 1.36, 24), h_app: VIEWS.amira });
const CUTPTS = [V(OX - 7, 7.6, 1), V(OX + 3.6, .15, 1.6), V(OX + 1.5, -2.6, 3.5), V(OX + 9.8, 3.2, 0), V(OX - 1, 3.9, 2.4), V(OX + 2.5, 6.3, 0)];

function flyTo(name, dur) {
  const v = typeof name === 'string' ? VIEWS[name] : name; if (!v) return; if (vr) { Object.assign(goal, v); Object.assign(cur, v); fly = null; return vr.move(name, v, () => { cut.visible = v.x > 150; city.visible = !cut.visible; }); } const jump = Math.abs(v.x - cur.x) > 150; cut.visible = v.x > 150; city.visible = !cut.visible;
  const to = Object.assign({}, v); to.r *= W / H < .8 ? (v.r < 6 ? 1.25 : v.r < 10 ? 1.3 : 1.7) : 1; let d = (to.th - cur.th) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; to.th = cur.th + d; Object.assign(goal, to);
  if (jump) { Object.assign(cur, to, { r: to.r * 1.35, ph: to.ph - .15 }); }
  const dist = Math.hypot(to.x - cur.x, to.z - cur.z) + Math.abs(to.r - cur.r) * .5; fly = { f: Object.assign({}, cur), p: 0, d: api.calm ? .01 : dur || clamp(1.6 + dist * .025, 1.8, 3.6), arc: jump ? 0 : Math.min(14, dist * .12) }; idle = 0;
}
/* applies the look of one year; called twice per frame while comparing */
function applyYear(m) {
  g26.visible = m === 26; g50.visible = m === 50; const l = lv[m]; water.visible = l > .03; water.position.y = l + .02; waterMat.color.copy(m === 26 ? BROWN : CLEAR);
  const a = LOOK['dry' + m], b = LOOK['wet' + m], f = clamp(wet * 1.1, 0, 1); sky.top.value.copy(a[0]).lerp(b[0], f); sky.bot.value.copy(a[1]).lerp(b[1], f); sky.cloud.value = mix(a[2], b[2], f); sky.dark.value = mix(a[3], b[3], f); sky.flash.value = flash;
  const dk = sky.dark.value; sun.intensity = mix(3.1, .25, dk) + flash * 1.2; hemi.intensity = .12 + flash * 1.3; scene.environment = dk > .35 ? env.wet : env.dry; ren.toneMappingExposure = mix(.74, 1.02, dk);
  wallMats.forEach(w => w.emissiveIntensity = .04 + dk * .85); lampMat.emissiveIntensity = .2 + dk * 2.4; [M.asphalt, M.paver, M.stone].forEach((q, i) => { q.roughness = mix(.92, i ? .5 : .2, f); q.metalness = i ? 0 : f * .15; });
}
const BROWN = C(0x6d5338), CLEAR = C(0x4c7f99);
function draw(target) {
  const pr = target ? quality : 1, sc = (x, w) => { if (target) { target.scissor.set(x * pr, 0, w * pr, H * pr); target.scissorTest = true; } else { ren.setScissorTest(true); ren.setScissor(x, 0, w, H); } ren.setRenderTarget(target || null); };
  if (comparing && !vr) { const s = Math.round(W * split); sc(0, s); applyYear(26); ren.render(scene, cam); sc(s, W - s); applyYear(50); ren.render(scene, cam); if (target) target.scissorTest = false; else ren.setScissorTest(false); }
  else { ren.setRenderTarget(target || null); applyYear(mode); ren.render(scene, cam); }
}
function size() { if (vr) return; W = innerWidth; H = innerHeight; ren.setSize(W, H); composer && composer.setSize(W, H); cam.aspect = W / H; shift || shiftY ? cam.setViewOffset(W, H, shift, shiftY, W, H) : cam.clearViewOffset(); cam.updateProjectionMatrix(); }

/* ---------- pointer: orbit and zoom ---------- */
const el = ren.domElement, ptr = new Map(); let pinch = 0;
const grab = () => { if (fly) { fly = null; Object.assign(goal, cur); } idle = 0; };
el.addEventListener('pointerdown', e => { ptr.set(e.pointerId, [e.clientX, e.clientY]); el.setPointerCapture(e.pointerId); grab(); });
el.addEventListener('pointermove', e => { const o = ptr.get(e.pointerId); if (!o) return; if (ptr.size === 1) { goal.th -= (e.clientX - o[0]) * .005; goal.ph = clamp(goal.ph - (e.clientY - o[1]) * .004, .25, 1.47); } ptr.set(e.pointerId, [e.clientX, e.clientY]); if (ptr.size === 2) { const v = [...ptr.values()], d = Math.hypot(v[0][0] - v[1][0], v[0][1] - v[1][1]); if (pinch) goal.r = clamp(goal.r * pinch / d, 2.6, 150); pinch = d; } });
['pointerup', 'pointercancel'].forEach(k => el.addEventListener(k, e => { ptr.delete(e.pointerId); pinch = 0; }));
el.addEventListener('wheel', e => { e.preventDefault(); grab(); goal.r = clamp(goal.r * (1 + e.deltaY * .001), 2.6, 150); }, { passive: false });

/* ---------- loop ---------- */
const clock = new T.Clock(), _o = new T.Object3D(), _v = V(0, 0, 0); let slow = 0, slowN = 0, checks = 0;
function tick() { const raw = clock.getDelta(); advance(raw); cam.updateMatrixWorld(); composer && !vr ? composer.render(raw) : draw(null); }
function advance(raw) {
  const dt = Math.min(raw, .05), k = Math.min(1, dt * 4); t += dt; frame++; U.time.value = t;
  /* camera */
  if (vr) vr.update(dt);
  else if (fly) { fly.p = Math.min(1, fly.p + dt / fly.d); const p = fly.p, e = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; for (const q in cur) cur[q] = mix(fly.f[q], goal[q], e); cur.r += Math.sin(PI * e) * fly.arc; if (p >= 1) fly = null; }
  else { idle += dt; if (idle > 3 && !ptr.size && !api.calm && !comparing) goal.th += dt * (goal.r < 6 ? .012 : .022); for (const q in cur) cur[q] += (goal[q] - cur[q]) * k; }
  if (!vr) { cam.position.set(cur.x + Math.sin(cur.th) * Math.sin(cur.ph) * cur.r, Math.max(.4 - (cut.visible ? 4 : cur.y < 0 ? 5 : 0), cur.y + Math.cos(cur.ph) * cur.r), cur.z + Math.cos(cur.th) * Math.sin(cur.ph) * cur.r); cam.lookAt(cur.x, cur.y, cur.z); }
  cam.updateMatrixWorld(); eye.setFromMatrixPosition(cam.matrixWorld); skyMesh.position.copy(eye);
  /* storm */
  wet += ((raining ? 1 : 0) - wet) * Math.min(1, dt * 1.2); U.wind.value = .25 + wet; lv[26] = clamp(lv[26] + (raining ? .06 : -.03) * dt, 0, .56); lv[50] = clamp(lv[50] + (raining && !maint ? .045 : -.06) * dt, 0, .34); fill = clamp(fill + (step ? [0, 0, 0, 0, 0, -.055, 0, .055, -.02][step] : raining ? (maint ? .035 : -.01) : -.012) * dt, .18, .92);
  flash = Math.max(0, flash - dt * 3.4); boltT -= dt; if (bolt) bolt.visible = boltT > 0; if (raining && (mode === 26 || comparing) && !cut.visible && t > nextBolt && !api.calm) { strike(); nextBolt = t + 7 + Math.random() * 9; }
  rain.visible = wet > .02; rainU.amt.value = wet; rainU.off.value.set(cut.visible ? OX : 0, 0, 0);
  splash.visible = wet > .1 && city.visible; if (splash.visible) { const y = Math.max(.07, comparing ? .07 : lv[mode] + .04); spd.forEach((d, i) => { const p = (t * 1.5 + d.o) % 1; if (p < d.p) { d.x = Math.random() * 68 - 34; d.z = Math.random() * 68 - 34; } d.p = p; const s = (.05 + p * .4) * (1 - p) * 2; _o.position.set(d.x, y, d.z); _o.rotation.set(0, 0, 0); _o.scale.set(s, 1, s); _o.updateMatrix(); splash.setMatrixAt(i, _o.matrix); }); splash.instanceMatrix.needsUpdate = true; }
  normalWater.offset.set(t * .012, t * .02); tankWater.scale.y = 2.7 * fill; cutWater.scale.y = 2.7 * fill;
  /* cars */
  parked.forEach(c => { const u = Math.max(0, lv[26] - .24); c.o.position.set(c.x + Math.sin(t * .18 + c.ph) * u * 2.4, u ? u + Math.sin(t * 1.4 + c.ph) * .03 : 0, c.z + Math.cos(t * .15 + c.ph) * u * 2); c.o.rotation.set(Math.sin(t * 1.1 + c.ph) * u * .14, c.r + Math.sin(t * .12 + c.ph) * u * 1.3, Math.sin(t * .9 + c.ph) * u * .2); });
  const slowCity = clamp(1 - lv[50] * 5, 0, 1); moving.forEach(c => { c.s += c.dir * c.v * dt * slowCity; if (c.s > 33) c.s = -33; if (c.s < -33) c.s = 33; const lane = c.lane + c.dir * (c.axis ? 1.25 : -1.25) * -1; c.axis ? c.o.position.set(lane, 0, c.s) : c.o.position.set(c.s, 0, lane); c.o.rotation.y = c.axis ? (c.dir > 0 ? -PI / 2 : PI / 2) : (c.dir > 0 ? 0 : PI); c.o.visible = !(c.axis && c.lane > 0 && Math.abs(c.s - tram.position.z) < 7) && !((step === 1 || step === 4 || step === 5) && !c.axis && c.lane > 0); });
  tram.position.z = ((t * 2.6 * 1 + 29) % 58) - 29;
  /* people */
  for (const id in people) { const p = people[id], q = t + p.ph; let d = Math.atan2(eye.x - p.g.position.x, eye.z - p.g.position.z) - p.ry; d = Math.atan2(Math.sin(d), Math.cos(d)); const near = Math.abs(d) < 1.9 && eye.distanceTo(p.g.position) < 16 ? clamp(d, -.75, .75) : 0; p.g.rotation.y += (p.ry + near - p.g.rotation.y) * Math.min(1, dt * 2.5); p.move.value.set(Math.sin(q * .43) * .1, Math.sin(q * .9) * .045, Math.sin(q * 1.7) * .005); }
  /* everyone lives the day: they wait, the rain starts, the flood soaks them; in 2050 they get the alert and smile */
  const want = api.pose || (mode === 26 && !comparing ? (!raining && lv[26] < .04 ? 'stand' : lv[26] < .2 && raining ? 'before' : 'rain') : step === 4 ? 'phone' : 'happy');
  for (const id in people) { const p = people[id]; if (want !== p.now) { p.now = want; ren.shadowMap.needsUpdate = true; }
    for (const k in p.looks) { const q = p.looks[k], s = q.show, v = clamp(Math.abs(s.value) + (k === want ? 1 : -1) * dt * 5, 0, 1); s.value = k === want ? v : -v; q.m.visible = v > 0; } }
  /* Yasmine */
  talk = Math.max(0, talk - dt); greet = Math.max(0, greet - dt); mood += ((maint ? 0 : 1) - mood) * k; [[jas, yas.position], [cutYas, cutYas.g.position]].forEach(([m, p]) => { m.live(t); m.g.rotation.set(clamp(-(eye.y - p.y) * .05, -.4, .2), Math.atan2(eye.x - p.x, eye.z - p.z), 0, 'YXZ'); }); workflow(dt); yasPop = Math.max(0, yasPop - dt * 4); yasPaint(t);
  yas.position.y = 5.4 + Math.sin(t) * .12; halo.forEach((h, i) => { h.visible = step !== 3; h.rotation.set(PI / 2 + Math.sin(t * .5 + i) * .16, Math.sin(t * .4 + i * 2) * .16, 0); h.material.opacity = maint ? .8 : .15; });
  pulses.forEach((p, i) => { const f = (t * .3 + p.ph) % 1; p.d.visible = (maint || i % 3 === 0) && f < .86; p.d.position.copy(p.cv.getPoint(f)); }); sensMat[1].emissive.copy(maint ? CSEN : CBAD); sensMat[1].emissiveIntensity = maint ? 2 : 1 + Math.sin(t * 7) * .8; drones.forEach((d, i) => { const a = t * .16 + i * 2.1, r = 17 + i * 4; d.position.set(Math.cos(a) * r, 15.5 + i + Math.sin(t + i) * .3, Math.sin(a) * r); d.rotation.y = -a; });
  if (cut.visible) flows.forEach(f => { f.m.position.copy(f.c.getPoint((t * f.sp + f.o) % 1)); });
  const tx = cut.visible ? OX : 0; if (sun.target.position.x !== tx) { sun.target.position.x = tx; sun.position.x = 66 + tx; }
  if (frame % (vr ? 12 : quality > 1 ? 3 : 6) === 0) { g26.visible = mode === 26 && !comparing; g50.visible = !g26.visible; ren.shadowMap.needsUpdate = true; }
  cam.updateMatrixWorld(); api.onFrame && api.onFrame(raw);
  /* lower the quality on slow machines */
  if (!vr && !document.hidden && raw < .5 && checks < 3 && t > 3) { slow += raw; if (++slowN === 70) { if (slow / 70 > 1 / 30) { checks++; if (checks === 1 && quality <= 1) checks = 2; if (checks === 1) { quality = Math.min(quality, 1); } else if (checks === 2) { composer = null; } else { quality = .75; sun.shadow.mapSize.set(1024, 1024); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } } ren.setPixelRatio(quality); composer && composer.setPixelRatio(quality); size(); } slow = slowN = 0; } }
}

/* ---------- public interface ---------- */
const api = window.WORLD = {
  calm: false, pose: null, yasmine: yasCanvas, onFrame: null, onThunder: null, portraits, hot: HOT, cutPoints: CUTPTS, people, setStep, street: () => lv[50], speak(sec, wave) { talk = sec; if (wave) greet = 4; },
  engine: { ren, scene, cam, rig, eye: v => v.copy(eye), setVR(m) { vr = m; if (!m) size(); } },
  flyTo, strike, setYear(m) { mode = m; }, getYear: () => mode, setRain(v) { raining = v; nextBolt = Math.max(nextBolt, t + 2.5); }, isRaining: () => raining, setMaint(v) { maint = v; }, getMaint: () => maint,
  compare(v) { comparing = v; }, setSplit(v) { split = clamp(v, .04, .96); }, setShift(px, py) { shift = Math.round(px); shiftY = Math.round(py || 0); size(); },
  flood: m => lv[m] / .56, tank: () => fill, dry() { lv[26] = lv[50] = 0; }, soak(v) { lv[26] = v; },
  project(p) { _v.copy(p).project(cam); return _v.z < 1 && Math.abs(_v.x) < 1.02 && Math.abs(_v.y) < 1.02 ? [(_v.x * .5 + .5) * W, (-_v.y * .5 + .5) * H] : null; }
};
takePortraits(); makeComposer(); addEventListener('resize', size); size(); Object.assign(cur, VIEWS.intro, { r: 120 }); Object.assign(goal, VIEWS.intro); ren.setAnimationLoop(tick);
})();
