/* Tunis 2050 — story, notifications and controls. */
(function () {
'use strict';
const $ = id => document.getElementById(id), D = window.CONTENT, W3 = window.WORLD, body = document.body;
if (!W3) { body.classList.remove('intro'); $('fail').hidden = false; return; }
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches; W3.calm = calm;
const make = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const small = () => innerWidth <= 820;
const PLAY = '<svg viewBox="0 0 20 20"><path d="M5 3l12 7-12 7z"/></svg>', PAUSE = '<svg viewBox="0 0 20 20"><path d="M4 3h4v14H4zM12 3h4v14h-4z"/></svg>';
const ICON = { news: '<svg viewBox="0 0 24 24"><path d="M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M7.500 9h6M7.500 12.500h6M7.500 16h3.500"/></svg>', city: '<svg viewBox="0 0 24 24"><path d="M12 3.500c4 4.800 6 7.700 6 10.500a6 6 0 0 1-12 0c0-2.800 2-5.700 6-10.500z"/></svg>' };

let ch = -1, noteI = 0, wait = 0, elapsed = 0, playing = !calm, points = [], pointOn = -1, stepOn = -1, stepT = 0, viewI = 0, vote = -1, started = false, hover = false, note = null;
const changed = () => window.STORY && STORY.onChange && STORY.onChange();   /* refreshes the headset panel */

/* ---------- notifications ---------- */
const read = n => 2.6 + n.text.length * .055;            /* seconds to read one note */
const STEP = 13;                                          /* seconds per workflow step */
const total = c => c.steps ? 2.6 + D.steps.length * STEP : 4.5 + c.notes.reduce((s, n) => s + read(n), 0) + (c.notes.length ? 4 : 9);
function drop(e) { if (e.dataset.gone) return; e.dataset.gone = 1; e.classList.add('out'); setTimeout(() => e.remove(), calm ? 0 : 450); }
/* Yasmine speaks from the bottom right corner; in a headset, and in the step where she stands next to the plan, she speaks in the city instead */
const guide = $('guide'); guide.append(W3.yasmine);
const hush = () => guide.classList.remove('on');
function place() { guide.style.bottom = small() ? innerHeight - $('story').getBoundingClientRect().top + 4 + 'px' : ''; }
if (window.ResizeObserver) new ResizeObserver(place).observe($('story'));
function notify(n) {
  if (n.from === 'yasmine' && stepOn !== 2 && !(window.STORY && STORY.onChange)) {
    [...$('notes').children].forEach(drop); guide.firstElementChild.textContent = n.text; place(); guide.classList.add('on'); ping(); W3.speak(read(n) * .8, n.wave); note = n; if (n.view && pointOn < 0) W3.flyTo(n.view === 'hello' ? 'yasmine' : n.view); return changed();
  }
  hush();
  const [name, role] = D.from[n.from], e = make('article', 'note new ' + n.from);
  if (W3.portraits[n.from]) { const i = make('img'); i.src = W3.portraits[n.from]; i.alt = ''; e.append(i); } else { const i = make('span', 'ic'); i.innerHTML = ICON[n.from]; e.append(i); }
  const b = make('div'); b.append(make('b', '', name), make('small', '', role), make('p', '', n.text));
  if (n.src != null) { const a = make('a', '', D.sources[n.src][0]); a.href = D.sources[n.src][2]; a.target = '_blank'; a.rel = 'noopener'; b.append(a); }
  e.append(b); const box = $('notes'); [...box.children].forEach(c => c.classList.add('old')); box.prepend(e);
  [...box.children].filter(c => !c.dataset.gone).slice(small() ? 1 : 3).forEach(drop); void e.offsetWidth; e.classList.remove('new'); ping();
  if (n.from === 'yasmine') W3.speak(read(n) * .8, n.wave); note = n; if (n.view && pointOn < 0) W3.flyTo(n.view); changed();
}
[$('notes'), guide].forEach(b => { b.addEventListener('pointerenter', () => hover = true); b.addEventListener('pointerleave', () => hover = false); });

/* ---------- chapters ---------- */
D.chapters.forEach((c, i) => { const li = make('li'), b = make('button', '', c.nav); b.setAttribute('aria-label', c.title); b.onclick = () => go(i, true); li.append(b); $('chapters').append(li); });
const tabs = [...$('chapters').querySelectorAll('button')];
function go(i, focus) {
  if (i < 0 || i >= D.chapters.length) return; ch = i; const c = D.chapters[i]; note = null; noteI = 0; elapsed = 0; wait = i === 0 ? 3.2 : 2.6; pointOn = -1;
  [...$('notes').children].forEach(drop); hush(); tabs.forEach((b, k) => { b.style.setProperty('--p', k < i ? 1 : 0); k === i ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'); });
  body.classList.toggle('y50', c.year === 50); $('when').textContent = c.compare ? '2026 and 2050' : c.year === 26 ? 'Tunis, 2026' : 'Tunis, 2050'; $('title').textContent = c.title; $('text').textContent = c.text;
  W3.setMaint(true); W3.setYear(c.year); W3.setRain(c.rain); W3.compare(!!c.compare); stepOn = -1; W3.setStep(0); body.classList.toggle('wf', !!c.steps); layout(); if (c.id === 'meet') W3.dry(); if (c.compare) W3.soak(.42); W3.flyTo(c.view); $('split').hidden = !c.compare; rainSound();
  makePoints(c); extra(); if (c.steps) showStep(0); $('next').textContent = i === D.chapters.length - 1 ? 'Start again' : 'Next'; if (focus) $('title').focus({ preventScroll: true });
}
/* rows of label and text, used by the five ideas and by the workflow */
const spec = rows => { const d = make('dl'); rows.forEach(r => { const w = make('div'); w.append(make('dt', '', r[0]), make('dd', '', r[1])); d.append(w); }); return d; };
function showStep(k) {
  stepOn = clampStep(k); stepT = 0; viewI = 0; const s = D.steps[stepOn]; W3.setStep(stepOn + 1); W3.setRain(!!s.rain); rainSound(); [...$('notes').children].forEach(drop); note = null; W3.flyTo(s.views[0]); extra(); gauges(); notify({ ...s.note, view: null });
}
const clampStep = k => Math.max(0, Math.min(D.steps.length - 1, k));
function gauges() { const g = $('gauge'); if (g) g.textContent = `Tank ${Math.round(W3.tank() * 100)}% full. Water in the street: ${Math.round(W3.street() * 100)} cm.`; }
const goStep = k => { setPlaying(false); showStep(k); };
function stepCard(x) {
  const s = D.steps[stepOn], n = make('ol', 'steps'); D.steps.forEach((q, k) => { const li = make('li'), b = make('button', k === stepOn ? 'on' : k < stepOn ? 'done' : '', k + 1); b.setAttribute('aria-label', `Step ${k + 1}: ${q.name}`); if (k === stepOn) b.setAttribute('aria-current', 'step'); b.onclick = () => { goStep(k); $('extra').querySelectorAll('.steps button')[k].focus(); }; li.append(b); n.append(li); });
  const c = make('div', 'step'), h = make('h3', '', s.name); h.prepend(make('time', '', s.time)); const g = make('p', 'gauge'); g.id = 'gauge'; c.append(h, make('p', '', s.text), spec(s.rows), g); x.append(n, c);
}
function extra() {
  const c = D.chapters[ch], x = $('extra'); x.textContent = '';
  if (c.steps && stepOn >= 0) stepCard(x);
  const list = c.points === 'hot' ? D.hot : c.points === 'cut' ? D.cut : null;
  if (list && pointOn >= 0) { const q = list[pointOn], p = make('div', 'step'); p.append(make('h3', '', q[0]), make('p', '', q[1])); if (q[4]) p.append(spec(q[4])); x.append(p); const b = make('button', '', 'Back to the full view'); b.onclick = () => pick(-1); x.append(b); }
  if (c.maint) { const on = W3.getMaint(), b = make('button', on ? '' : 'on', on ? 'Stop the maintenance' : 'Restart the maintenance'); b.onclick = () => { W3.setMaint(!on); setPlaying(false); W3.flyTo('limits'); extra(); notify({ from: 'yasmine', text: on ? D.worried : D.relieved }); $('extra').querySelector('button').focus(); }; x.append(b); if (!on) x.append(make('p', '', 'Sensors fail one after another, drains block, and the water comes back.')); }
  if (c.vote) { D.votes.forEach((v, k) => { const b = make('button', vote === k ? 'on' : '', v[0]); b.setAttribute('aria-pressed', vote === k); b.onclick = () => { vote = k; setPlaying(false); extra(); $('extra').querySelectorAll('button')[k].focus(); }; x.append(b); }); if (vote >= 0) x.append(make('p', '', D.votes[vote][1]), make('p', 'end', D.ending)); }
  changed();
}
function makePoints(c) {
  points.forEach(p => p.e.remove()); points = []; const list = c.points === 'hot' ? D.hot : c.points === 'cut' ? D.cut : null; if (!list) return;
  list.forEach((h, k) => { const e = make('button', 'pt', k + 1); e.setAttribute('aria-label', h[0]); e.style.display = 'none'; e.onclick = () => pick(k); $('points').append(e); points.push({ e, at: c.points === 'hot' ? W3.hot[h[2]] : W3.cutPoints[k] }); });
}
function pick(k) {
  const c = D.chapters[ch]; if (!c.points) return; pointOn = k; setPlaying(false); points.forEach((p, i) => p.e.classList.toggle('on', i === k)); extra();
  if (k < 0) return W3.flyTo(c.view); if (c.points === 'hot') return W3.flyTo(D.hot[k][3]); const p = W3.cutPoints[k]; W3.flyTo({ x: p.x, y: p.y - .6, z: 0, th: .3, ph: 1.25, r: 17 });
}
function setPlaying(v) { playing = v; $('play').innerHTML = v ? PAUSE : PLAY; $('play').setAttribute('aria-label', v ? 'Pause the tour' : 'Play the tour'); changed(); }
const next = () => go((ch + 1) % D.chapters.length, true);
$('play').onclick = () => { setPlaying(!playing); if (playing && stepOn >= 0) elapsed = 2.6 + stepOn * STEP + stepT; if (playing && pointOn >= 0) { pointOn = -1; extra(); points.forEach(p => p.e.classList.remove('on')); W3.flyTo(D.chapters[ch].view); } }; $('next').onclick = next;

/* the clock: sends the notes one by one, then moves to the next chapter */
W3.onFrame = raw => {
  const dt = Math.min(.1, raw); if (!started) return;
  points.forEach(p => { const s = W3.project(p.at); p.e.style.display = s ? '' : 'none'; if (s) p.e.style.transform = `translate(${s[0]}px,${s[1]}px)`; });
  if (stepOn >= 0) { const v = D.steps[stepOn].views; stepT += dt; if (viewI + 1 < v.length && stepT > STEP * .5) { W3.flyTo(v[++viewI]); } if (stepT % .3 < dt) gauges(); }
  if (!playing || hover || $('sources').open) return; const c = D.chapters[ch]; elapsed += dt; tabs[ch].style.setProperty('--p', Math.min(1, elapsed / total(c)));
  if (c.steps) { const k = Math.floor((elapsed - 2.6) / STEP); if (elapsed >= total(c)) go(ch + 1); else if (k > stepOn) showStep(k); return; }
  wait -= dt; if (wait > 0) return;
  if (noteI < c.notes.length) { const n = c.notes[noteI++]; notify(n); wait = read(n) + (noteI === c.notes.length ? 4 : 0); }
  else if (elapsed >= total(c)) { if (ch < D.chapters.length - 1) go(ch + 1); else setPlaying(false); }
};

/* ---------- compare slider ---------- */
$('range').oninput = e => { const v = +e.target.value; W3.setSplit(v / 100); $('line').style.left = v + '%'; setPlaying(false); };

/* ---------- sound, generated in the browser ---------- */
let AC = null, rainGain = null, sound = false;
function noise(sec) { const b = AC.createBuffer(1, AC.sampleRate * sec, AC.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; l = (l + .04 * w) / 1.04; d[i] = w * .25 + l * 2.4; } return b; }
function rainSound() { if (rainGain) rainGain.gain.setTargetAtTime(sound && D.chapters[ch].rain ? .16 : 0, AC.currentTime, 1.2); }
function ping() { if (!sound) return; [880, 1320].forEach((f, i) => { const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + i * .09; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + .5); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + .55); }); }
W3.onThunder = () => { if (!sound) return; const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(), t = AC.currentTime + .5; s.buffer = noise(4); f.type = 'lowpass'; f.frequency.value = 170; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.9, t + .08); g.gain.exponentialRampToValueAtTime(.001, t + 3.8); s.connect(f).connect(g).connect(AC.destination); s.start(t); };
$('bSound').onclick = () => {
  sound = !sound; if (!AC) { AC = new (window.AudioContext || window.webkitAudioContext)(); const s = AC.createBufferSource(), f = AC.createBiquadFilter(); s.buffer = noise(5); s.loop = true; f.type = 'highpass'; f.frequency.value = 500; rainGain = AC.createGain(); rainGain.gain.value = 0; s.connect(f).connect(rainGain).connect(AC.destination); s.start(); } AC.resume();
  $('bSound').textContent = sound ? 'Sound on' : 'Sound off'; $('bSound').setAttribute('aria-pressed', sound); rainSound(); changed();
};

/* ---------- other controls ---------- */
D.sources.forEach(s => { const li = make('li'), a = make('a', '', s[1]); a.href = s[2]; a.target = '_blank'; a.rel = 'noopener'; li.append(a, make('span', '', s[0])); $('sources').querySelector('ul').append(li); });
$('bSrc').onclick = () => $('sources').showModal(); $('srcClose').onclick = () => $('sources').close();
if (document.documentElement.requestFullscreen) $('bFull').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); else $('bFull').hidden = true;
document.addEventListener('fullscreenchange', () => $('bFull').textContent = document.fullscreenElement ? 'Exit full screen' : 'Full screen');
function layout() { small() ? W3.setShift(0, body.classList.contains('wf') ? innerHeight * .2 : 0) : W3.setShift(innerWidth * (body.classList.contains('wf') ? -.13 : -.05)); }
addEventListener('resize', layout); layout();
function start() { if (started) return; started = true; body.classList.remove('intro'); go(0, true); }
$('start').onclick = start; $('start').focus();
addEventListener('keydown', e => {
  if (!started || $('sources').open || e.ctrlKey || e.metaKey || e.altKey || e.target.id === 'range') return; const k = e.key;
  if (k === 'ArrowRight' || k === 'PageDown') { e.preventDefault(); next(); } else if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); go(ch - 1, true); }
  else if (k === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); $('play').click(); } else if (k === 'Escape' && pointOn >= 0) pick(-1); else if (/^[1-8]$/.test(k)) { if (stepOn >= 0) goStep(k - 1); else if (points[k - 1]) pick(k - 1); }
});
/* what the headset panel shows; its buttons press the same buttons as the page */
window.STORY = {
  onChange: null, start, ping, look() { const c = D.chapters[ch]; W3.flyTo(stepOn >= 0 ? D.steps[stepOn].views[viewI] : note && note.view || c.view); },
  state() {
    const c = D.chapters[ch], list = c.points === 'hot' ? D.hot : c.points === 'cut' ? D.cut : [], press = b => ({ label: b.textContent, on: b.classList.contains('on'), act: () => b.click() }), f = note && D.from[note.from];
    return {
      y50: c.year === 50, when: $('when').textContent, title: c.title, text: c.compare ? 'Choose a year and look around.' : c.points ? c.text.replace(' Drag to look around.', '') : c.text,
      note: f && { name: f[0], role: f[1], text: note.text, img: W3.portraits[note.from] }, more: [...$('extra').querySelectorAll('h3,p:not(.gauge),dl div')].map(p => p.tagName === 'DIV' ? p.firstChild.textContent + ': ' + p.lastChild.textContent : p.tagName === 'H3' && p.firstChild.tagName === 'TIME' ? p.firstChild.textContent + '  ' + p.lastChild.textContent : p.textContent),
      buttons: [...list.map((h, k) => ({ label: k + 1 + '. ' + h[0], on: k === pointOn, act: () => pick(k) })), ...(c.compare ? [26, 50].map(y => ({ label: '20' + y, on: W3.getYear() === y, act: () => { W3.setYear(y); setPlaying(false); } })) : []), ...[...$('extra').querySelectorAll('button')].map(press)],
      nav: [...(ch ? [{ label: 'Back', act: () => go(ch - 1) }] : []), { label: playing ? 'Pause' : 'Play', act: () => $('play').click() }, press($('next')), press($('bSound'))],
      points: list.map((h, k) => ({ at: points[k].at, on: k === pointOn }))
    };
  }
};
setPlaying(playing); if (calm) $('play').hidden = false;
/* without motion preferences the tour runs itself; with reduced motion, "Next" shows every note at once */
if (calm) { const g0 = go; go = (i, f) => { g0(i, f); if (D.chapters[ch]) D.chapters[ch].notes.slice(0, 3).forEach(n => notify({ ...n, view: null })); }; }
})();
