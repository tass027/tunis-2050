/* Tunis 2050 — headset mode (WebXR). Close views are life-size; wide views show the city as a model in front of you. */
(function () {
'use strict';
const T = window.THREE, W3 = window.WORLD, S = window.STORY; if (!T || !W3 || !S) return;
const $ = id => document.getElementById(id), { ren, scene, cam, rig } = W3.engine, V = (x, y, z) => new T.Vector3(x, y, z);
const GROUND = { flood: { x: -9, y: 0, z: 14.4, th: Math.PI / 2 + .35, r: 4 }, drain: { x: -15.6, y: 0, z: 9.9, th: -.35, r: 4 } };
const over = m => Object.assign(m, { depthTest: false, depthWrite: false, transparent: true, toneMapped: false });

/* ---------- panel: story text, current notification and buttons, drawn on a canvas ---------- */
const CW = 1024, CH = 1400, cv = document.createElement('canvas'), x = cv.getContext('2d'); cv.width = CW; cv.height = CH;
const tex = new T.CanvasTexture(cv); tex.encoding = T.sRGBEncoding; tex.anisotropy = 4;
const layer = (geo, mt, order, parent) => { const m = new T.Mesh(geo, over(mt)); m.renderOrder = order; m.frustumCulled = false; parent.add(m); return m; };
const ui = new T.Group(); ui.visible = false; rig.add(ui);
const panel = layer(new T.PlaneGeometry(1, CH / CW), new T.MeshBasicMaterial({ map: tex }), 1001, ui), dot = layer(new T.CircleGeometry(.009, 20), new T.MeshBasicMaterial({ color: 0xffb454 }), 1003, ui);
const black = layer(new T.SphereGeometry(.5, 16, 12), new T.MeshBasicMaterial({ color: 0x05090c, side: T.BackSide }), 1000, cam); black.visible = false;
const faces = {}, face = src => { if (!faces[src]) { const i = faces[src] = new Image(); i.onload = paint; i.src = src; } return faces[src]; };
let hits = [], hot = -1;
const font = (s, w) => x.font = `${w || 400} ${s}px "Familjen Grotesk","Segoe UI",sans-serif`;
function round(a, b, w, h, r, c) { x.fillStyle = c; x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.fill(); }
function lines(txt, w) { const out = []; let l = ''; txt.split(' ').forEach(q => { if (l && x.measureText(l + ' ' + q).width > w) { out.push(l); l = q; } else l = l ? l + ' ' + q : q; }); out.push(l); return out; }
function flow(s, y, real) {
  const P = 52, w = CW - P * 2, text = (t, size, weight, c, lh, px, pw) => { font(size, weight); x.fillStyle = c; lines(t, pw || w).forEach(l => { y += lh; if (real) x.fillText(l, px || P, y - lh * .26); }); };
  y += 40; text(s.when, 32, 600, s.y50 ? '#a9dcff' : '#ffc987', 42); text(s.title, 62, 700, '#f6f1e6', 68); y += 6; text(s.text, 36, 400, '#f6f1e6', 48);
  if (s.note) {
    y += 26; font(36); const n = lines(s.note.text, w - 176).length, h = Math.max(136, 86 + n * 46); if (real) { round(P, y, w, h, 28, '#f6f1e6'); if (s.note.img) { const i = face(s.note.img); if (i.complete && i.width) { x.save(); x.beginPath(); x.rect(P + 20, y + 20, 96, 96); x.clip(); x.drawImage(i, P + 20, y + 20, 96, 96); x.restore(); } } else round(P + 20, y + 20, 96, 96, 22, '#14262e'); }
    const y0 = y; y += 16; font(36, 700); const nw = x.measureText(s.note.name).width; text(s.note.name, 36, 700, '#14262e', 46, P + 138); if (real) { font(28); x.fillStyle = '#5b6a70'; x.fillText(s.note.role, P + 152 + nw, y - 12); } text(s.note.text, 36, 400, '#14262e', 46, P + 138, w - 176); y = y0 + h;
  }
  s.more.forEach(m => { y += 18; text(m, 34, 500, '#f6f1e6', 45); });
  const row = (list, fill) => { let px = P; y += 24; list.forEach(b => { font(34, 600); const bw = x.measureText(b.label).width + 52; if (px + bw > CW - P) { px = P; y += 90; } if (real) { const k = hits.push({ x: px, y, w: bw, h: 76, act: b.act }) - 1; round(px, y, bw, 76, 18, k === hot ? '#ffb454' : b.on ? '#1f5fa8' : fill); x.fillStyle = b.on && k !== hot ? '#fff' : '#14262e'; font(34, 600); x.fillText(b.label, px + 26, y + 50); } px += bw + 14; }); y += 76; };
  if (s.buttons.length) row(s.buttons, '#f6f1e6'); row(s.nav, '#cfd8d8'); return y + 44;
}
function paint() {
  if (!ui.visible) return; const s = S.state(); s.nav.push({ label: 'Exit VR', act: () => ren.xr.getSession().end() });
  x.clearRect(0, 0, CW, CH); hits = []; const h = Math.min(CH, flow(s, 0, false)); round(0, CH - h, CW, h, 48, 'rgba(16,32,40,.93)'); flow(s, CH - h, true); tex.needsUpdate = true; marks(s.points);
}
/* numbered markers for the points of interest */
const pins = new T.Group(); scene.add(pins); const nums = {};
function marks(list) {
  while (pins.children.length) pins.remove(pins.children[0]);
  list.forEach((p, k) => { const id = k + (p.on ? 'b' : ''); if (!nums[id]) { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 96; g.fillStyle = p.on ? '#1f5fa8' : '#f6f1e6'; g.arc(48, 48, 46, 0, 7); g.fill(); g.fillStyle = p.on ? '#fff' : '#14262e'; g.font = '700 54px "Familjen Grotesk",sans-serif'; g.textAlign = 'center'; g.fillText(k + 1, 48, 67); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; nums[id] = over(new T.SpriteMaterial({ map: t })); } const sp = new T.Sprite(nums[id]); sp.position.copy(p.at); sp.renderOrder = 999; pins.add(sp); });
}

/* ---------- pointing: controller ray, or the centre of the view when there is no controller ---------- */
const ray = new T.Raycaster(), rot = new T.Matrix4(), tmp = V(0, 0, 0);
const hands = [0, 1].map(i => {
  const c = ren.xr.getController(i), l = new T.Line(new T.BufferGeometry().setFromPoints([V(0, 0, 0), V(0, 0, -1)]), over(new T.LineBasicMaterial({ color: 0xf6f1e6, opacity: .8 }))); l.renderOrder = 1002; l.frustumCulled = false; l.visible = false; c.add(l); rig.add(c);
  c.addEventListener('connected', e => { l.visible = e.data.targetRayMode === 'tracked-pointer'; }); c.addEventListener('disconnected', () => { l.visible = false; });
  c.addEventListener('select', () => { const h = aim(l.visible ? c : cam); if (h && h.k >= 0) { S.ping(); hits[h.k].act(); } }); c.addEventListener('squeeze', () => { if (last) pending = last; });
  return { c, l };
});
function aim(o) {
  rot.extractRotation(o.matrixWorld); ray.ray.origin.setFromMatrixPosition(o.matrixWorld); ray.ray.direction.set(0, 0, -1).applyMatrix4(rot).normalize(); const r = ray.intersectObject(panel)[0]; if (!r) return null;
  const u = r.uv.x * CW, v = (1 - r.uv.y) * CH; return { d: r.distance / rig.scale.x, p: r.point, k: hits.findIndex(b => u >= b.x && u <= b.x + b.w && v >= b.y && v <= b.y + b.h) };
}

/* ---------- moving: fade to black, change place, fade in (no camera flight, which causes motion sickness) ---------- */
let fade = 1, frames = 0, pending = null, last = null;
function place(name, v) {
  const g = GROUND[name] || (v.r < 6 ? v : null), s = g ? 1 : v.r * .25, d = g ? 2.2 : v.r * .6, q = g || v, ph = g ? Math.PI / 2 : v.ph;
  const head = cam.position.clone(), yaw = new T.Euler().setFromQuaternion(cam.quaternion, 'YXZ').y, turn = q.th - yaw;
  tmp.copy(head).applyAxisAngle(V(0, 1, 0), turn).multiplyScalar(s); rig.scale.setScalar(s); rig.rotation.y = turn;
  rig.position.set(q.x + Math.sin(q.th) * Math.sin(ph) * d - tmp.x, g ? Math.max(.02, 1.5 - head.y) : q.y + Math.cos(ph) * d - tmp.y, q.z + Math.cos(q.th) * Math.sin(ph) * d - tmp.z);
  const a = yaw - .52; ui.position.set(head.x - Math.sin(a) * 1.7, head.y - .12, head.z - Math.cos(a) * 1.7); ui.rotation.y = a; rig.updateMatrixWorld(true);
}
const mode = {
  move(name, v, swap) { last = { name, v, swap }; pending = last; },
  update(dt) {
    if (++frames < 4) return;                                /* the first frames have no head position yet */
    fade = Math.max(0, Math.min(1, fade + (pending ? 1 : -1) * dt * 4)); if (pending && fade === 1) { pending.swap(); place(pending.name, pending.v); pending = null; if (!ui.visible) { ui.visible = true; paint(); } }
    black.visible = fade > 0; black.material.opacity = fade;
    const active = hands.filter(h => h.l.visible); let best = null; (active.length ? active.map(h => h.c) : [cam]).forEach((o, i) => { const h = aim(o); if (active.length) active[i].l.scale.z = h ? h.d : 2.5; if (h && (!best || h.k >= 0)) best = h; });
    dot.visible = !!best; if (best) { ui.worldToLocal(dot.position.copy(best.p)); dot.position.z += .002; } const k = best ? best.k : -1; if (k !== hot) { hot = k; paint(); }
    W3.engine.eye(tmp); pins.children.forEach(p => p.scale.setScalar(tmp.distanceTo(p.position) / rig.scale.x * .05));
  }
};

/* ---------- entering and leaving ---------- */
let ok = false;
async function enter() {
  if (!ok) return $('vrInfo').showModal();
  let session; try { session = await navigator.xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'] }); } catch (e) { return $('vrInfo').showModal(); }
  frames = 0; fade = 1; hot = -1; W3.engine.setVR(mode); cam.near = .1; S.start(); S.onChange = paint; S.look();
  session.addEventListener('end', () => { S.onChange = null; ui.visible = black.visible = false; pending = last = null; marks([]); rig.position.set(0, 0, 0); rig.rotation.set(0, 0, 0); rig.scale.setScalar(1); cam.near = .3; W3.engine.setVR(null); });
  try { await ren.xr.setSession(session); } catch (e) { session.end(); }
}
$('bVR').onclick = $('startVR').onclick = enter; $('vrClose').onclick = () => $('vrInfo').close();
if (navigator.xr) navigator.xr.isSessionSupported('immersive-vr').then(v => { ok = v; $('startVR').hidden = !v; }).catch(() => { });
})();
