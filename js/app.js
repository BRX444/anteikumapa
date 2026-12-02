/* ============================================================
   ANTEIKU · lógica do site
   Depende de data.js (DEFAULT_MODES)
   ============================================================ */
(() => {
  'use strict';

  /* ---------- utilidades ---------- */
  const $  = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const rand  = n => Math.floor(Math.random() * n);
  const pick  = a => a[rand(a.length)];
  const shuffle = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = rand(i + 1); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const wait  = ms => new Promise(r => setTimeout(r, ms));
  const pad2  = n => String(n).padStart(2, '0');
  const esc   = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- estado salvo no navegador ---------- */
  const KEY = 'anteiku-mapas-v1';
  const MAX_SEL = 3;                         // no máximo 3 modos escolhidos; o 4º tira o mais antigo

  function defaultState() {
    return {
      modes: DEFAULT_MODES.map(m => ({ id: m.id, on: true, maps: m.mapas.map(n => ({ n, on: true })) })),
      opts: { noRepeatMap: true, noRepeatMode: true, diffModes: true, sound: true },
      sel: DEFAULT_MODES.slice(0, MAX_SEL).map(m => m.id), history: [], used: [], count: 0, v: 3
    };
  }
  // versão 3: nomes dos mapas em português (iguais aos do jogo). Converte o que já estava salvo,
  // preservando ligados/desligados e os mapas que você mesma criou
  function migrate(s) {
    s.modes.forEach(m => {
      const seen = new Map();
      m.maps.filter(x => !LEGACY_REMOVED.includes(x.n)).forEach(x => {
        const n = LEGACY_RENAMES[x.n] || x.n, prev = seen.get(n);
        if (prev) prev.on = prev.on || x.on;                       // nome repetido depois da tradução: junta em um só
        else seen.set(n, { ...x, n });
      });
      m.maps = [...seen.values()];
      const def = DEFAULT_MODES.find(d => d.id === m.id);
      if (def) def.mapas.forEach(n => { if (!m.maps.some(x => x.n === n)) m.maps.push({ n, on: true }); });
    });
    (s.history || []).forEach(h => { h.map = LEGACY_RENAMES[h.map] || h.map; });
    s.used = [];
    s.v = 3;
  }
  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      if (s && Array.isArray(s.modes)) {
        const d = defaultState();
        d.modes.forEach(dm => { if (!s.modes.find(m => m.id === dm.id)) s.modes.push(dm); });
        s.opts = { ...d.opts, ...(s.opts || {}) };
        s.sel = (Array.isArray(s.sel) ? s.sel : s.modes.map(m => m.id)).slice(0, MAX_SEL); s.history = s.history || []; s.used = s.used || []; s.count = s.count || 0;
        if (!s.v || s.v < 3) { migrate(s); try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* ignora */ } }
        return s;
      }
    } catch (e) { /* sem acesso ao armazenamento: segue com o padrão */ }
    return defaultState();
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignora */ } }

  const state = load();
  const meta = id => DEFAULT_MODES.find(m => m.id === id) || { nome: id, icone: '❖', desc: '', en: '' };
  const modeObj = id => state.modes.find(m => m.id === id);
  const activeMaps = m => m.maps.filter(x => x.on);
  const availModes = () => state.modes.filter(m => m.on && activeMaps(m).length);
  /* ---------- toast ---------- */
  let toastT;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2600);
  }

  /* ---------- som (gerado no navegador, sem arquivos) ---------- */
  let ac;
  function audio() {
    if (!state.opts.sound) return null;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
      return ac;
    } catch (e) { return null; }
  }
  function tone(freq, dur, type = 'sine', vol = .08, slide = 0) {
    const a = audio(); if (!a) return;
    const o = a.createOscillator(), g = a.createGain(), t = a.currentTime;
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur);
  }
  const sndTick  = () => tone(170 + rand(90), .05, 'square', .02);
  const sndThump = () => { tone(95, .55, 'sine', .28, -60); tone(52, .9, 'sawtooth', .05, -20); setTimeout(() => tone(440, .4, 'triangle', .035, -220), 130); };
  // corte de katana ("chiiin"): sopro de ruído que sobe de agudo + brilho metálico que vai sumindo
  function sndSlash() {
    const a = audio(); if (!a) return;
    const t = a.currentTime, len = Math.floor(a.sampleRate * .35);
    const buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = a.createBufferSource(); src.buffer = buf;
    const bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 2.5;
    bp.frequency.setValueAtTime(1800, t); bp.frequency.exponentialRampToValueAtTime(9000, t + .28);
    const ng = a.createGain();
    ng.gain.setValueAtTime(.0001, t); ng.gain.exponentialRampToValueAtTime(.35, t + .05); ng.gain.exponentialRampToValueAtTime(.0001, t + .32);
    src.connect(bp); bp.connect(ng); ng.connect(a.destination); src.start(t);
    [[3150, .05, .9], [4720, .035, .75], [6380, .025, .6], [8100, .015, .45]].forEach(([f, v, dur]) => {
      const o = a.createOscillator(), g = a.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(f * .97, t + .04); o.frequency.exponentialRampToValueAtTime(f, t + .12);
      g.gain.setValueAtTime(.0001, t + .04); g.gain.exponentialRampToValueAtTime(v, t + .09); g.gain.exponentialRampToValueAtTime(.0001, t + .04 + dur);
      o.connect(g); g.connect(a.destination); o.start(t + .04); o.stop(t + .05 + dur);
    });
  }

  /* ============================================================
     OLHO (SVG)
     ============================================================ */
  function eyeSVG(id) {
    const almond = 'M20 130 Q220 -40 420 130 Q220 300 20 130Z';
    const veins = [
      'M30 130 Q90 122 126 100', 'M410 130 Q350 120 314 98', 'M62 160 Q112 152 142 164',
      'M378 166 Q330 152 300 164', 'M120 62 Q152 92 162 112', 'M320 64 Q290 92 280 110',
      'M150 196 Q172 162 182 150', 'M290 198 Q268 162 260 150'
    ].map((d, i) => `<path class="vein" d="${d}" style="animation-delay:${i * .12}s" fill="none" stroke="#ff2a3a" stroke-width="1.6" stroke-linecap="round" opacity=".85"/>`).join('');
    return `
    <svg class="eye" viewBox="0 0 440 260" role="img" aria-label="Olho vermelho">
      <defs>
        <radialGradient id="ir${id}" cx="50%" cy="50%" r="50%">
          <stop offset="0" stop-color="#ff4a4a"/><stop offset=".5" stop-color="#d90f1f"/><stop offset="1" stop-color="#4a0508"/>
        </radialGradient>
        <clipPath id="cl${id}"><path d="${almond}"/></clipPath>
      </defs>
      <g class="lid">
        <path d="${almond}" fill="#040304" stroke="#f4f0ea" stroke-width="3" stroke-linejoin="round"/>
        <g clip-path="url(#cl${id})">
          ${veins}
          <g class="pupil" style="transition:transform .12s ease-out">
            <circle class="iris" cx="220" cy="130" r="76" fill="url(#ir${id})"/>
            <circle cx="220" cy="130" r="76" fill="none" stroke="#ff2a3a" stroke-width="2" opacity=".7"/>
            <circle cx="220" cy="130" r="22" fill="#030203"/>
            <circle cx="196" cy="106" r="9" fill="#f4f0ea" opacity=".9"/>
            <circle cx="244" cy="152" r="4" fill="#f4f0ea" opacity=".5"/>
          </g>
        </g>
        <path d="${almond}" fill="none" stroke="#f4f0ea" stroke-width="3" stroke-linejoin="round"/>
      </g>
    </svg>`;
  }
  $$('.eye-host').forEach((h, i) => { h.innerHTML = eyeSVG(i); });

  // os olhos se movem sozinhos (nada acompanha o cursor)
  function updateEyes(ts = 0) {
    $$('.eye-host').forEach((h, i) => {
      const r = h.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      const px = reduceMotion ? 0 : Math.sin(ts * .7 + i * 2.1) * 34 + Math.sin(ts * 1.9 + i) * 14;
      const py = reduceMotion ? 0 : Math.cos(ts * .9 + i * 1.3) * 9;
      h.querySelector('.pupil').style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px)`;
    });
  }
  const setAwake = on => $$('.eye-host').forEach(h => h.classList.toggle('awake', on));

  /* ============================================================
     FUNDO: vinhas e lírios-aranha que crescem e balançam sozinhos,
     mais cinzas caindo e faíscas. Nada aqui segue o cursor.
     ============================================================ */
  const cv = $('#fx');
  let g = cv.getContext('2d');
  let W = 0, H = 0, DPR = 1;
  const ash = [], sparks = [];
  let vines = [], flowers = [], t0 = 0, builtW = 0, builtH = 0, firstBuild = true;

  // sorteio com semente: o jardim sempre nasce com o mesmo desenho
  function rng(seed) {
    return () => {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  const ease = x => x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.pow(1 - x, 3);
  const easeBack = x => { if (x <= 0) return 0; if (x >= 1) return 1; const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };

  /* ---------- construção das vinhas ---------- */
  function addVine(R, o) {
    const n = Math.max(18, Math.round(o.len / 9)), step = o.len / n;
    const pts = [{ x: o.x, y: o.y }];
    let a = o.ang;
    const ph = R() * 6.28, fr = .2 + R() * .2, curv = .09 + R() * .1;
    for (let i = 1; i <= n; i++) {
      const k = i / n;
      a += (o.bias - a) * .02 + Math.sin(i * fr + ph) * curv * (1 - k * .3);
      if (o.curl && k > .7) a += o.curl * Math.pow((k - .7) / .3, 1.3) * .55;      // ponta enrolada (gavinha)
      const p = pts[i - 1];
      pts.push({ x: p.x + Math.cos(a) * step, y: p.y + Math.sin(a) * step });
    }
    const v = {
      pts, n, thick: o.thick, start: o.start, dur: o.dur, parent: o.parent || null, at: o.at || 0,
      ph: R() * 6.28, amp: reduceMotion ? 0 : o.sway, thorns: [], leaves: [],
      X: new Float32Array(n + 1), Y: new Float32Array(n + 1), dx: new Float32Array(n + 1), dy: new Float32Array(n + 1), m: 0
    };
    for (let i = 4; i < n; i += 5 + Math.floor(R() * 3)) v.thorns.push({ i, side: v.thorns.length % 2 ? 1 : -1, s: 4 + R() * 4 });
    if (o.leaves !== false) for (let i = 7; i < n - 2; i += 8 + Math.floor(R() * 4)) v.leaves.push({ i, side: v.leaves.length % 2 ? 1 : -1, s: (9 + R() * 10) * Math.min(1.25, o.thick / 8 + .5) });
    vines.push(v);
    return v;
  }
  const tangent = (v, i) => { const p = v.pts, a = p[Math.max(0, i - 1)], b = p[Math.min(v.n, i + 1)]; return Math.atan2(b.y - a.y, b.x - a.x); };
  function addFlower(R, v, i, size, sc, delay) {
    flowers.push({
      v, i, size: size * sc, rot: (R() - .5) * 1.6, seed: R() * 6.28, white: R() < .2,
      bloom: v.start + v.dur * (i / v.n) + delay
    });
  }

  function buildGarden() {
    vines = []; flowers = [];
    const R = rng(20261202), inst = reduceMotion || !firstBuild, off = inst ? -1e5 : 0;
    const sc = clamp(Math.min(W, H) / 900, .55, 1.2), small = W < 700, lenK = small ? .78 : 1;
    // [x, y, ângulo, direção preferida, comprimento (fração da altura), grossura, atraso em segundos]
    const mains = [
      [-8, H + 8, -1.15, -1.45, .62, 11, .1], [W * .07, H + 10, -1.5, -1.62, .4, 8, .6],
      [W + 8, H + 8, -2.0, -1.7, .62, 11, .3], [W * .93, H + 10, -1.6, -1.5, .4, 8, .9],
      [-8, H * .62, -1.3, -1.5, .46, 8, 1.2], [W + 8, H * .58, -1.85, -1.65, .46, 8, 1.5],
      [-6, -6, 1.1, 1.38, .34, 8, 1.8], [W + 6, -6, 2.0, 1.78, .34, 8, 2.1],
      [W * .2, H + 10, -1.4, -1.5, .16, 6, 2.4], [W * .8, H + 10, -1.7, -1.62, .16, 6, 2.7]
    ];
    mains.forEach(([x, y, ang, bias, lf, th, dl], mi) => {
      if (small && mi > 7) return;
      const len = lf * H * lenK;
      const dur = 4.5 + R() * 2.5;
      const v = addVine(R, { x, y, ang, bias, len, thick: th * sc, start: off + dl, dur, sway: 14 * sc, curl: R() < .5 ? 1 : -1 });
      // galhos
      const nb = len > 220 ? 3 : 2;
      for (let b = 0; b < nb; b++) {
        const at = Math.floor(v.n * (.3 + b * .2 + R() * .08));
        const side = b % 2 ? 1 : -1, ta = tangent(v, at) + side * (.8 + R() * .4);
        const bl = len * (.26 + R() * .14);
        const br = addVine(R, {
          x: v.pts[at].x, y: v.pts[at].y, ang: ta, bias: ta, len: bl, thick: th * sc * .55,
          start: v.start + v.dur * (at / v.n) + .1, dur: dur * .55, parent: v, at, sway: 12 * sc, curl: R() < .6 ? side : 0
        });
        if (R() < .75 || b === 0) addFlower(R, br, br.n, 36 + R() * 20, sc, .2 + R() * .3);
        // gavinha curta saindo do galho
        const tat = Math.floor(br.n * (.4 + R() * .3));
        addVine(R, {
          x: br.pts[tat].x, y: br.pts[tat].y, ang: tangent(br, tat) - side * 1.1, bias: tangent(br, tat) - side * 1.1,
          len: (50 + R() * 40) * sc, thick: th * sc * .28, start: br.start + br.dur * (tat / br.n) + .1, dur: 1.8,
          parent: br, at: tat, sway: 7 * sc, curl: -side * 1.4, leaves: false
        });
      }
      // gavinha na base do tronco
      const gat = Math.floor(v.n * .45);
      addVine(R, {
        x: v.pts[gat].x, y: v.pts[gat].y, ang: tangent(v, gat) + (mi % 2 ? 1.2 : -1.2), bias: tangent(v, gat) + (mi % 2 ? 1.2 : -1.2),
        len: (60 + R() * 50) * sc, thick: th * sc * .3, start: v.start + v.dur * (gat / v.n) + .1, dur: 2,
        parent: v, at: gat, sway: 8 * sc, curl: mi % 2 ? 1.4 : -1.4, leaves: false
      });
      // flores: uma grande na ponta e uma no meio do tronco
      addFlower(R, v, v.n, 52 + R() * 22, sc, .3);
      if (!small || mi < 4) addFlower(R, v, Math.floor(v.n * (.55 + R() * .25)), 38 + R() * 18, sc, .5 + R() * .4);
    });
    t0 = performance.now();
  }

  /* ---------- desenho ---------- */
  function drawVines(ts, wind) {
    const leafPath = new Path2D(), thornPath = new Path2D();
    for (const v of vines) {
      const par = v.parent, n = v.n, gr = ease((ts - v.start) / v.dur), m = gr * n;
      v.m = m;
      if (m <= 0) continue;
      const bx = par ? par.dx[v.at] : 0, by = par ? par.dy[v.at] : 0;
      const lim = Math.min(n, Math.ceil(m));
      for (let i = 0; i <= n; i++) {                       // balanço: cresce da base para a ponta
        const k = Math.pow(i / n, 1.3), amp = v.amp * k;
        v.dx[i] = bx + Math.sin(ts * .9 + v.ph + i * .11) * amp * .6 + wind * amp * .8;
        v.dy[i] = by + Math.cos(ts * .7 + v.ph * 1.3 + i * .09) * amp * .25;
      }
      for (let i = 0; i <= lim; i++) {
        let x = v.pts[i].x, y = v.pts[i].y;
        if (i > m && i > 0) {                              // ponta ainda crescendo: ponto parcial
          const p0 = v.pts[i - 1], f = m - (i - 1);
          x = p0.x + (x - p0.x) * f; y = p0.y + (y - p0.y) * f;
        }
        v.X[i] = x + v.dx[i]; v.Y[i] = y + v.dy[i];
      }
      // corpo em 3 camadas (contorno, miolo, brilho), agrupado em 6 trechos para ficar leve
      const G = 6, per = Math.max(1, Math.ceil(lim / G));
      g.lineCap = 'round'; g.lineJoin = 'round';
      for (let pass = 0; pass < 3; pass++) {
        for (let s = 0; s < lim; s += per) {
          const e = Math.min(lim, s + per), k = (s + e) / 2 / n, w = v.thick * Math.pow(1 - k, 1.1) + 1.3;
          g.beginPath(); g.moveTo(v.X[s] - (pass === 2 ? w * .2 : 0), v.Y[s]);
          for (let i = s + 1; i <= e; i++) g.lineTo(v.X[i] - (pass === 2 ? w * .2 : 0), v.Y[i]);
          if (pass === 0) { g.strokeStyle = '#090102'; g.lineWidth = w + 3.2; }
          else if (pass === 1) { g.strokeStyle = `rgb(${58 + k * 70 | 0},${8 + k * 8 | 0},${14 + k * 10 | 0})`; g.lineWidth = w; }
          else { g.strokeStyle = 'rgba(255,70,85,.38)'; g.lineWidth = Math.max(.8, w * .22); }
          g.stroke();
        }
      }
      // espinhos
      for (const th of v.thorns) {
        if (th.i > m - 1) continue;
        const x = v.X[th.i], y = v.Y[th.i], a = Math.atan2(v.Y[th.i + 1] - v.Y[th.i - 1], v.X[th.i + 1] - v.X[th.i - 1]) + th.side * 1.25;
        const w = (v.thick * Math.pow(1 - th.i / n, 1.1) + 1.3) * .5, len = th.s * Math.min(1, (m - th.i) / 3);
        const nx = Math.cos(a + 1.57) * w, ny = Math.sin(a + 1.57) * w;
        thornPath.moveTo(x + nx, y + ny); thornPath.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); thornPath.lineTo(x - nx, y - ny); thornPath.closePath();
      }
      // folhas (abrem quando a vinha passa por elas)
      for (const lf of v.leaves) {
        if (lf.i > m) continue;
        const sc2 = easeBack((m - lf.i) / 7);
        if (sc2 <= 0) continue;
        const x = v.X[lf.i], y = v.Y[lf.i];
        const a = Math.atan2(v.Y[lf.i + 1] - v.Y[lf.i - 1], v.X[lf.i + 1] - v.X[lf.i - 1]) + lf.side * (.95 + Math.sin(ts * 1.2 + lf.i + v.ph) * .08);
        const L = lf.s * sc2, c = Math.cos(a), s = Math.sin(a), px = -s, py = c, w = L * .32;
        leafPath.moveTo(x, y);
        leafPath.quadraticCurveTo(x + c * L * .5 + px * w, y + s * L * .5 + py * w, x + c * L, y + s * L);
        leafPath.quadraticCurveTo(x + c * L * .5 - px * w, y + s * L * .5 - py * w, x, y);
      }
    }
    g.fillStyle = '#b30d1a'; g.fill(thornPath);
    g.fillStyle = '#1d0407'; g.fill(leafPath);
    g.strokeStyle = 'rgba(217,15,31,.75)'; g.lineWidth = .9; g.stroke(leafPath);
  }

  function drawFlower(x, y, rot, L, seed, white, ts) {
    g.save(); g.translate(x, y); g.rotate(rot + Math.sin(ts * 1.1 + seed) * .05);
    // brilho suave atrás da flor
    const gl = g.createRadialGradient(0, 0, 0, 0, 0, L * 1.7);
    gl.addColorStop(0, white ? 'rgba(244,240,234,.2)' : 'rgba(217,15,31,.3)'); gl.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gl; g.beginPath(); g.arc(0, 0, L * 1.7, 0, 6.283); g.fill();
    // pétalas finas e recurvadas
    for (let k = 0; k < 6; k++) {
      g.save(); g.rotate(k * Math.PI / 3 + seed * .3 + Math.sin(ts * 1.6 + seed + k) * .05);
      if (k % 2) g.scale(1, -1);
      const gp = g.createLinearGradient(0, 0, L, 0);
      if (white) { gp.addColorStop(0, '#7d7772'); gp.addColorStop(1, '#f4f0ea'); }
      else { gp.addColorStop(0, '#6e0911'); gp.addColorStop(.6, '#d90f1f'); gp.addColorStop(1, '#ff4a55'); }
      g.fillStyle = gp; g.beginPath(); g.moveTo(0, 0);
      g.bezierCurveTo(L * .3, -L * .22, L * .7, -L * .42, L, -L * .14);
      g.bezierCurveTo(L * .72, -L * .3, L * .32, -L * .1, 0, 0);
      g.fill(); g.restore();
    }
    // estames longos com pontinhas claras
    g.strokeStyle = white ? '#e8e2da' : '#ff5560'; g.lineWidth = Math.max(1, L * .035); g.lineCap = 'round';
    for (let k = 0; k < 6; k++) {
      const a = k * Math.PI / 3 + Math.PI / 6 + seed * .3 + Math.sin(ts * 1.3 + seed + k * 1.7) * .05, ca = Math.cos(a), sa = Math.sin(a);
      const ex = ca * L * 1.55 - sa * L * .05, ey = sa * L * 1.55 + ca * L * .05;
      g.beginPath(); g.moveTo(0, 0);
      g.quadraticCurveTo(ca * L * .9 - sa * L * .5, sa * L * .9 + ca * L * .5, ex, ey); g.stroke();
      g.fillStyle = '#f4f0ea'; g.beginPath(); g.arc(ex, ey, Math.max(1.3, L * .05), 0, 6.283); g.fill();
    }
    g.fillStyle = '#2a0508'; g.beginPath(); g.arc(0, 0, L * .09, 0, 6.283); g.fill();
    g.restore();
  }
  function drawFlowers(ts) {
    for (const f of flowers) {
      const v = f.v;
      if (v.m < f.i) continue;
      const b = (ts - f.bloom) / 1.8;
      if (b <= 0) continue;
      g.globalAlpha = Math.min(1, b * 3);
      drawFlower(v.X[f.i], v.Y[f.i], tangent(v, f.i) + f.rot, f.size * easeBack(b), f.seed, f.white, ts);
    }
    g.globalAlpha = 1;
  }

  /* ---------- cinzas e faíscas ---------- */
  function buildAsh() {
    ash.length = 0;
    const count = reduceMotion ? 20 : clamp(Math.round(W / 13), 40, 120);
    for (let i = 0; i < count; i++) ash.push(newAsh(true));
  }
  function newAsh(anywhere) {
    const red = Math.random() < .22;
    return {
      x: Math.random() * W, y: anywhere ? Math.random() * H : -10,
      vy: .25 + Math.random() * .8, vx: (Math.random() - .5) * .3,
      r: .6 + Math.random() * 2, red, ph: Math.random() * 6.28
    };
  }
  function burst(x, y, n = 36, power = 5) {
    if (reduceMotion) n = 10;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, s = (.4 + Math.random()) * power;
      sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1, life: 0, max: 40 + Math.random() * 40, r: 1 + Math.random() * 2.6 });
    }
  }

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    cv.width = W * DPR; cv.height = H * DPR;
    g.setTransform(DPR, 0, 0, DPR, 0, 0);
    // só refaz o jardim se a tela mudou de verdade (evita recomeçar quando a barra do celular some)
    if (!builtW || Math.abs(W - builtW) > 40 || Math.abs(H - builtH) > 120) {
      buildGarden(); builtW = W; builtH = H; firstBuild = false;
    }
    buildAsh();
  }

  let lastT = 0;
  function frame(t) {
    requestAnimationFrame(frame);
    if (document.hidden) return;
    if (t - lastT < 14) return; // limita em ~60 fps em telas rápidas
    lastT = t;
    g.clearRect(0, 0, W, H);

    // vinhas e flores
    const ts = (t - t0) / 1000;
    const wind = reduceMotion ? 0 : Math.sin(ts * .45) * .6 + Math.sin(ts * 1.1 + 1.3) * .4;
    g.save(); g.globalAlpha = .92;
    drawVines(ts, wind);
    g.restore();
    drawFlowers(ts);

    // cinzas
    ash.forEach(a => {
      a.y += a.vy; a.x += a.vx + Math.sin(t * .0009 + a.ph) * .25;
      if (a.y > H + 10 || a.x < -10 || a.x > W + 10) Object.assign(a, newAsh(false));
      g.globalAlpha = a.red ? .8 : .35;
      g.fillStyle = a.red ? '#ff2a3a' : '#e9e2da';
      g.beginPath(); g.arc(a.x, a.y, a.r, 0, 6.283); g.fill();
    });

    // faíscas
    g.globalCompositeOperation = 'lighter';
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i]; s.life++; s.x += s.vx; s.y += s.vy; s.vy += .12; s.vx *= .985;
      if (s.life > s.max) { sparks.splice(i, 1); continue; }
      g.globalAlpha = 1 - s.life / s.max;
      g.fillStyle = s.life < s.max * .3 ? '#ffffff' : '#ff2a3a';
      g.beginPath(); g.arc(s.x, s.y, s.r, 0, 6.283); g.fill();
    }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;

    updateEyes(ts);
  }

  /* ---------- cursor customizado ---------- */
  const cur = $('#cursor');
  const finePointer = matchMedia('(pointer:fine)').matches;
  if (finePointer) document.body.classList.add('has-cursor');
  const interactive = 'a,button,label,.chip,.tab,input';
  addEventListener('pointermove', e => {
    cur.style.translate = `${e.clientX}px ${e.clientY}px`;   // a ponta da seta fica exatamente no mouse
    cur.classList.add('on');
    const tgt = e.target.closest ? e.target : null;
    cur.classList.toggle('hover', !!(tgt && tgt.closest(interactive)));
    cur.classList.toggle('hide', !!(tgt && tgt.closest('input[type=text],input[type=number],input:not([type])')));          // sobre campos de texto, vale o cursor normal
  }, { passive: true });
  document.addEventListener('pointerleave', () => cur.classList.remove('on'));
  addEventListener('pointerdown', e => {
    cur.classList.add('down');
    // corte vermelho + faíscas onde clicou
    const s = document.createElement('div');
    s.className = 'slash'; s.style.left = e.clientX + 'px'; s.style.top = e.clientY + 'px';
    s.style.setProperty('--r', (-35 + rand(70)) + 'deg');
    document.body.appendChild(s); setTimeout(() => s.remove(), 500);
    burst(e.clientX, e.clientY, 18, 4);
    sndSlash();
  });
  addEventListener('pointerup', () => cur.classList.remove('down'));
  addEventListener('resize', resize);

  /* ============================================================
     SORTEIO · escolha os modos, clique, o sangue escorre e
     três mapas aparecem nas três lacunas
     ============================================================ */
  const ROMAN = ['I', 'II', 'III'];
  let rolling = false;

  /* ---------- escolha dos modos ---------- */
  function rollPool() { return availModes().filter(m => state.sel.includes(m.id)); }

  function updateRollBtn() { $('#rollBtn').disabled = rolling || !rollPool().length; if (typeof updateDlBtn === 'function') updateDlBtn(); }

  function renderFilter() {
    const avail = availModes();
    $('#filterChips').innerHTML = avail.map(m => {
      const x = meta(m.id), idx = state.sel.indexOf(m.id), on = idx >= 0;
      return `<button type="button" class="chip mode-chip ${on ? 'on' : ''}" data-id="${m.id}" aria-pressed="${on}">${on ? `<i class="ord" aria-label="escolha número ${idx + 1}">${idx + 1}</i>` : ''}${x.icone} ${esc(x.nome)} <small>${activeMaps(m).length}</small></button>`;
    }).join('') || '<span class="hint">Nenhum modo ativo. Ative algum no Cardápio.</span>';
    const pool = rollPool(), maps = pool.reduce((a, m) => a + activeMaps(m).length, 0);
    $('#poolInfo').textContent = pool.length
      ? `${pool.length} ${pool.length === 1 ? 'modo' : 'modos'} · ${maps} ${maps === 1 ? 'mapa' : 'mapas'} no sorteio`
      : 'Escolha ao menos um modo';
    updateRollBtn();
  }
  $('#filterChips').addEventListener('click', e => {
    const b = e.target.closest('.chip'); if (!b) return;
    const id = b.dataset.id, i = state.sel.indexOf(id);
    if (i >= 0) state.sel.splice(i, 1);
    else {
      const ativos = availModes().map(m => m.id);
      state.sel = state.sel.filter(x => ativos.includes(x));   // ignora modos desligados no Cardápio
      state.sel.push(id);
      while (state.sel.length > MAX_SEL) {                      // passou de 3: desmarca o primeiro que foi escolhido
        const out = state.sel.shift(); toast(`${meta(out).nome} saiu da seleção`);
      }
    }
    save(); renderFilter();
  });
  $('#selNone').addEventListener('click', () => { state.sel = []; save(); renderFilter(); });

  [['#optMap', 'noRepeatMap'], ['#optDiff', 'diffModes'], ['#optSound', 'sound']].forEach(([sel, key]) => {
    const el = $(sel); el.checked = !!state.opts[key];
    el.addEventListener('change', () => {
      state.opts[key] = el.checked;
      if (key === 'noRepeatMap') state.used = [];
      save(); if (key === 'sound' && el.checked) sndSlash();
    });
  });

  /* ---------- sorteio dos três mapas ---------- */
  function pickMapFree(mode, taken) {
    const names = activeMaps(mode).map(x => x.n).filter(n => !taken.includes(n));
    if (!state.opts.noRepeatMap) return pick(names);
    const key = n => mode.id + '|' + n;
    let free = names.filter(n => !state.used.includes(key(n)));
    if (!free.length) {                       // todos já saíram: recomeça o ciclo deste modo
      state.used = state.used.filter(k => !k.startsWith(mode.id + '|'));
      free = names;
    }
    return pick(free);
  }
  function drawThree() {
    const pool = rollPool(), chosen = [], counts = {};
    for (let k = 0; k < 3; k++) {
      // só entram modos que ainda têm mapa diferente dos já sorteados
      let cands = pool.filter(m => activeMaps(m).some(x => !chosen.some(c => c.mode === m.id && c.map === x.n)));
      if (!cands.length) break;
      if (state.opts.diffModes) {            // prefere os modos menos usados: com 3+ modos, sai um mapa de cada
        const min = Math.min(...cands.map(m => counts[m.id] || 0));
        cands = cands.filter(m => (counts[m.id] || 0) === min);
      }
      const m = pick(cands);
      const map = pickMapFree(m, chosen.filter(c => c.mode === m.id).map(c => c.map));
      chosen.push({ mode: m.id, map });
      counts[m.id] = (counts[m.id] || 0) + 1;
    }
    return shuffle(chosen);
  }

  /* ---------- as três lacunas ---------- */
  function slotHTML(i, pk) {
    if (!pk) return `<span class="roman">${ROMAN[i]}</span><div class="slot-empty"><b>空</b><small>lacuna vazia</small></div>`;
    const m = meta(pk.mode);
    return `<span class="roman">${ROMAN[i]}</span>
      <div class="slot-fill">
        <span class="s-icon">${m.icone}</span>
        <span class="s-mode">${esc(m.nome)}</span>
        <span class="s-en">${esc(m.en)}</span>
        <i class="s-line"></i>
        <strong class="s-map">${esc(pk.map)}</strong>
      </div>`;
  }
  // estado: 'pending' (preenchida, escondida até o sangue passar), 'shown' (já visível) ou vazio
  function renderSlots(picks, state_) {
    $$('#slots .slot').forEach((el, i) => {
      const pk = picks[i];
      el.className = 'slot' + (pk ? ' filled ' + state_ : '');
      el.style.setProperty('--k', i);
      el.innerHTML = slotHTML(i, pk);
      el.setAttribute('aria-label', pk ? `Lacuna ${ROMAN[i]}: ${meta(pk.mode).nome}, ${pk.map}` : `Lacuna ${ROMAN[i]} vazia`);
    });
  }
  function revealSlots() {
    $$('#slots .slot.filled').forEach((el, k) => {
      el.classList.remove('pending'); el.classList.add('show');
      setTimeout(() => {
        const r = el.getBoundingClientRect();
        burst(r.left + r.width / 2, r.top + r.height / 2, 46, 6);
        tone(220 + k * 70, .35, 'triangle', .04, -120);
      }, k * 280 + 250);
    });
    const box = $('#slots'); box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake');
  }

  /* ---------- sangue escorrendo pela tela inteira ---------- */
  const bl = $('#blood'), bg = bl.getContext('2d');
  const sndBlood = () => { tone(62, 1.3, 'sawtooth', .07, -14); tone(120, .9, 'sine', .09, -50); };
  const sndDrain = () => tone(440, .8, 'sine', .03, -330);

  function bloodWash(onCover) {
    return new Promise(resolve => {
      if (reduceMotion) { onCover(); resolve(); return; }
      const w = innerWidth, h = innerHeight, dpr = Math.min(window.devicePixelRatio || 1, 2);
      bl.width = w * dpr; bl.height = h * dpr; bg.setTransform(dpr, 0, 0, dpr, 0, 0);
      bl.classList.add('on');

      const cw = Math.max(6, Math.round(w / 120)), n = Math.ceil(w / cw) + 1;
      // "riachos": velocidade e atraso variam suavemente ao longo da largura
      const wave = () => { const a = Math.random() * 6, b = Math.random() * 6; return j => (Math.sin(j * .27 + a) + Math.sin(j * .11 + b) + 2) / 4; };
      const wf = wave(), wt = wave();
      const front = new Float32Array(n).fill(-30), vf = new Float32Array(n), df = new Float32Array(n);
      const tail = new Float32Array(n).fill(-30), vt = new Float32Array(n), dtl = new Float32Array(n);
      const streak = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const s = wf(i), s2 = wt(i);
        df[i] = (1 - s) * .55 + Math.random() * .12;  vf[i] = 140 + s * 320 + Math.random() * 90;
        dtl[i] = (1 - s2) * .5 + Math.random() * .1;  vt[i] = 60 + s2 * 220 + Math.random() * 60;
        streak[i] = Math.random();
      }
      const blobs = Array.from({ length: 9 }, (_, k) => ({ x: Math.random(), y: Math.random(), r: .12 + Math.random() * .22, dark: k % 3 !== 0 }));
      const smooth = a => {
        let src = a;
        for (let k = 0; k < 2; k++) {
          const dst = new Float32Array(n);
          for (let i = 0; i < n; i++) dst[i] = src[Math.max(0, i - 1)] * .25 + src[i] * .5 + src[Math.min(n - 1, i + 1)] * .25;
          src = dst;
        }
        return src;
      };

      let phase = 1, t = 0, last = performance.now();
      sndBlood();

      function step(now) {
        const dt = Math.min(.04, (now - last) / 1000); last = now; t += dt;

        if (phase === 1) {                       // 1) o sangue desce cobrindo a tela
          let done = true;
          for (let i = 0; i < n; i++) {
            if (t > df[i]) { vf[i] += 1700 * dt; front[i] += vf[i] * dt; }
            if (front[i] < h + 40) done = false; else front[i] = h + 40;
          }
          if (done) { phase = 2; t = 0; onCover(); }
        } else if (phase === 2) {                // 2) tela toda vermelha: troca os mapas por baixo
          if (t > .45) { phase = 3; t = 0; sndDrain(); }
        } else {                                 // 3) o sangue escorre para fora, revelando as lacunas
          let done = true;
          for (let i = 0; i < n; i++) {
            if (t > dtl[i]) { vt[i] += 1300 * dt; tail[i] += vt[i] * dt; }
            if (tail[i] < h + 40) done = false; else tail[i] = h + 40;
          }
          if (done) { bl.classList.remove('on'); bg.clearRect(0, 0, w, h); resolve(); return; }
        }

        // desenho
        bg.clearRect(0, 0, w, h);
        const top = phase === 3 ? smooth(tail) : null, bot = phase === 1 ? smooth(front) : null;
        const path = new Path2D();
        path.moveTo(0, top ? top[0] : -30);
        for (let i = 0; i < n; i++) path.lineTo(i * cw, top ? top[i] : -30);
        for (let i = n - 1; i >= 0; i--) path.lineTo(i * cw, bot ? bot[i] : h + 40);
        path.closePath();

        const gr = bg.createLinearGradient(0, 0, 0, h);
        gr.addColorStop(0, '#5a050c'); gr.addColorStop(.5, '#a50c19'); gr.addColorStop(1, '#6b0710');
        bg.fillStyle = gr; bg.fill(path);

        bg.save(); bg.clip(path);
        for (let i = 0; i < n; i++) {            // veios escuros bem sutis
          bg.fillStyle = `rgba(30,0,4,${.03 + streak[i] * .1})`;
          bg.fillRect(i * cw, -40, cw * (.4 + streak[i] * .8), h + 120);
        }
        for (const b of blobs) {                 // manchas escuras (coágulos) e poças claras, para não parecer cortina
          const g2 = bg.createRadialGradient(b.x * w, b.y * h, 0, b.x * w, b.y * h, b.r * Math.max(w, h));
          g2.addColorStop(0, b.dark ? 'rgba(25,0,3,.55)' : 'rgba(210,25,40,.40)'); g2.addColorStop(1, 'rgba(0,0,0,0)');
          bg.fillStyle = g2; bg.fillRect(0, -40, w, h + 120);
        }
        bg.restore();

        const edge = top || bot, dir = top ? 3 : -3;
        if (edge) {                              // brilho molhado na borda
          bg.strokeStyle = 'rgba(255,120,128,.55)'; bg.lineWidth = 3; bg.beginPath();
          for (let i = 0; i < n; i++) { const y = edge[i] + dir; i ? bg.lineTo(i * cw, y) : bg.moveTo(0, y); }
          bg.stroke();
        }
        if (bot) {                               // gotas pesadas na ponta dos riachos mais rápidos
          for (let i = 1; i < n - 1; i++) {
            if (front[i] < h && front[i] - bot[i] > 6) {
              const r = cw * .95;
              bg.fillStyle = '#a50c19'; bg.beginPath(); bg.arc(i * cw, front[i] + 2, r, 0, 6.283); bg.fill();
              bg.fillStyle = 'rgba(255,150,156,.55)'; bg.beginPath(); bg.arc(i * cw - r * .3, front[i] - r * .2, r * .28, 0, 6.283); bg.fill();
            }
          }
        }
        requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    });
  }

  /* ---------- clique em "Sortear mapas" ---------- */

  /* ---------- sorriso assustador: aparece antes do sangue ---------- */
  const grin = $('#grin');
  (function buildGrin() {
    const A = { x: 30, y: 70 }, B = { x: 770, y: 70 }, CU = { x: 400, y: 240 }, CL = { x: 400, y: 440 };
    const q = (P0, C, P1, t) => ({ x: (1 - t) * (1 - t) * P0.x + 2 * (1 - t) * t * C.x + t * t * P1.x, y: (1 - t) * (1 - t) * P0.y + 2 * (1 - t) * t * C.y + t * t * P1.y });
    const N = 15, up = [], lo = [];
    for (let i = 0; i < N; i++) {
      const t0 = .04 + .92 * i / N, t1 = .04 + .92 * (i + 1) / N, tm = (t0 + t1) / 2, mid = Math.sin(Math.PI * tm);
      const a = q(A, CU, B, t0), b = q(A, CU, B, t1), m = q(A, CU, B, tm);
      up.push(`${a.x.toFixed(1)},${a.y.toFixed(1)} ${(m.x).toFixed(1)},${(m.y + 34 + mid * 26).toFixed(1)} ${b.x.toFixed(1)},${b.y.toFixed(1)}`);
      const c = q(A, CL, B, t0 + .03), d = q(A, CL, B, t1 + .03), n = q(A, CL, B, tm + .03);
      lo.push(`${c.x.toFixed(1)},${c.y.toFixed(1)} ${n.x.toFixed(1)},${(n.y - 30 - mid * 22).toFixed(1)} ${d.x.toFixed(1)},${d.y.toFixed(1)}`);
    }
    const outline = `M${A.x},${A.y} Q${CU.x},${CU.y} ${B.x},${B.y} Q${CL.x},${CL.y} ${A.x},${A.y} Z`;
    grin.innerHTML = `<svg viewBox="0 0 800 400" xmlns="http://www.w3.org/2000/svg">
      <defs><clipPath id="gClip"><path d="${outline}"/></clipPath>
        <linearGradient id="gTooth" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffdf8"/><stop offset="1" stop-color="#cfc8bd"/></linearGradient>
        <radialGradient id="gMouth" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#5a0008"/><stop offset="1" stop-color="#0c0002"/></radialGradient></defs>
      <path d="${outline}" fill="url(#gMouth)"/>
      <g clip-path="url(#gClip)" fill="url(#gTooth)" stroke="#2a0508" stroke-width="1.6" stroke-linejoin="round">
        ${up.map(p => `<polygon points="${p}"/>`).join('')}${lo.map(p => `<polygon points="${p}"/>`).join('')}
      </g>
      <path d="${outline}" fill="none" stroke="#f4f0ea" stroke-width="5" stroke-linejoin="round"/>
      <path d="M30,70 q-18,-14 -22,-38 M770,70 q18,-14 22,-38" fill="none" stroke="#f4f0ea" stroke-width="5" stroke-linecap="round"/>
    </svg>`;
  })();
  const sndGrin = () => { tone(64, 1.6, 'sawtooth', .07, -12); tone(190, 1.1, 'triangle', .03, -80); setTimeout(() => tone(1250, .3, 'sine', .022, -700), 300); setTimeout(() => tone(980, .35, 'sine', .018, -500), 520); };
  async function showGrin() {
    if (reduceMotion) return;
    grin.classList.add('on'); sndGrin();
    await wait(1700);
  }
  const hideGrin = () => grin.classList.remove('on');

  async function roll() {
    if (rolling) return;
    if (!rollPool().length) { toast('Escolha ao menos um modo para sortear.'); return; }
    rolling = true; updateRollBtn(); setAwake(true);

    const picks = drawThree();
    if (picks.length < 3) toast(`Só há ${picks.length} ${picks.length === 1 ? 'mapa ativo' : 'mapas ativos'} nos modos escolhidos.`);

    // registra a rodada (um item por mapa)
    state.count++;
    const when = Date.now();
    for (let i = picks.length - 1; i >= 0; i--) state.history.unshift({ n: state.count, slot: i + 1, mode: picks[i].mode, map: picks[i].map, t: when });
    state.history = state.history.slice(0, 90);
    if (state.opts.noRepeatMap) picks.forEach(p => state.used.push(p.mode + '|' + p.map));
    save();

    await showGrin();
    await bloodWash(() => { hideGrin(); renderSlots(picks, 'pending'); renderHistory(); });
    revealSlots(); sndThump();
    await wait(reduceMotion ? 0 : 1300);
    setAwake(false); rolling = false; updateRollBtn();
  }
  $('#rollBtn').addEventListener('click', roll);


  /* ============================================================
     IMAGEM DO RESULTADO · baixa um PNG com as vinhas e flores do site
     ============================================================ */
  const dlBtn = $('#dlBtn');
  function lastPicks() {
    const lastN = state.history[0] && state.history[0].n;
    return state.history.filter(h => h.n === lastN).sort((a, b) => (a.slot || 0) - (b.slot || 0)).slice(0, 3);
  }
  function updateDlBtn() { dlBtn.disabled = rolling || !lastPicks().length; }
  const loadImg = src => new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });

  // desenha o mesmo jardim do fundo (já crescido, parado) em outro canvas
  function paintGarden(ctx, w, h) {
    const sv = { g, W, H, vines, flowers, t0, firstBuild };
    g = ctx; W = w; H = h; firstBuild = false;
    try {
      buildGarden();
      ctx.save(); ctx.globalAlpha = .96; drawVines(0, 0); ctx.restore();
      drawFlowers(0);
    } finally { ({ g, W, H, vines, flowers, t0, firstBuild } = sv); }
  }
  function archPath(c, x, y, w, h) {
    const ry = h * .24, rx = w / 2, r = 7;
    c.beginPath(); c.moveTo(x, y + h - r); c.lineTo(x, y + ry);
    c.ellipse(x + rx, y + ry, rx, ry, 0, Math.PI, Math.PI * 1.5);
    c.ellipse(x + rx, y + ry, rx, ry, 0, Math.PI * 1.5, Math.PI * 2);
    c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r); c.closePath();
  }
  function spaced(c, txt, cx, y, sp) {
    const ch = [...txt], ws = ch.map(k => c.measureText(k).width);
    let x = cx - (ws.reduce((a, b) => a + b, 0) + sp * (ch.length - 1)) / 2;
    const al = c.textAlign; c.textAlign = 'left';
    ch.forEach((k, i) => { c.fillText(k, x, y); x += ws[i] + sp; });
    c.textAlign = al;
  }
  function wrapLines(c, txt, maxW) {
    const lines = []; let cur = '';
    txt.split(' ').forEach(w => {
      const t = cur ? cur + ' ' + w : w;
      if (c.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t;
    });
    lines.push(cur); return lines;
  }
  const FONT_SERIF = '"Shippori Mincho","Noto Serif JP","Hiragino Mincho ProN",Georgia,serif';
  const FONT_LABEL = 'Oswald,"Arial Narrow",Arial,sans-serif';
  const FONT_JP = '"Zen Kaku Gothic New","Noto Sans JP","Yu Gothic","Hiragino Sans",sans-serif';

  async function buildResultImage(picks) {
    try {
      if (document.fonts && document.fonts.load) {
        await Promise.all([
          document.fonts.load('800 80px "Shippori Mincho"'), document.fonts.load('700 30px "Shippori Mincho"'),
          document.fonts.load('500 20px Oswald'), document.fonts.load('500 20px "Zen Kaku Gothic New"')
        ].map(p => p.catch(() => null)));
      }
    } catch (e) { /* segue com as fontes padrão */ }

    const Wd = 1600, Hd = 900, cvs = document.createElement('canvas');
    cvs.width = Wd; cvs.height = Hd;
    const c = cvs.getContext('2d');
    const n = picks[0].n, when = new Date(picks[0].t || Date.now());
    c.textAlign = 'center'; c.textBaseline = 'alphabetic';

    // fundo
    c.fillStyle = '#070607'; c.fillRect(0, 0, Wd, Hd);
    let gr = c.createRadialGradient(Wd / 2, Hd + 120, 20, Wd / 2, Hd + 120, 980);
    gr.addColorStop(0, 'rgba(120,10,20,.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = gr; c.fillRect(0, 0, Wd, Hd);

    // vinhas e flores
    paintGarden(c, Wd, Hd);

    // escurece o centro para o texto ficar legível, e vinheta nas bordas
    gr = c.createRadialGradient(Wd / 2, Hd / 2, 120, Wd / 2, Hd / 2, 720);
    gr.addColorStop(0, 'rgba(4,2,3,.82)'); gr.addColorStop(.7, 'rgba(4,2,3,.45)'); gr.addColorStop(1, 'rgba(4,2,3,0)');
    c.fillStyle = gr; c.fillRect(0, 0, Wd, Hd);
    gr = c.createRadialGradient(Wd / 2, Hd / 2, 450, Wd / 2, Hd / 2, 1000);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.4)');
    c.fillStyle = gr; c.fillRect(0, 0, Wd, Hd);

    // cinzas e brasas
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 110; i++) {
      const red = rnd() < .22;
      c.globalAlpha = red ? .8 : .1 + rnd() * .3;
      c.fillStyle = red ? '#ff2a3a' : '#e9e2da';
      c.beginPath(); c.arc(rnd() * Wd, rnd() * Hd, .6 + rnd() * 2, 0, 6.283); c.fill();
    }
    c.globalAlpha = 1;

    // título
    c.fillStyle = '#ff2a3a'; c.font = `500 20px ${FONT_JP}`;
    spaced(c, '喫茶 あんていく · XTREINO', Wd / 2, 78, 7);
    c.save(); c.shadowColor = 'rgba(217,15,31,.75)'; c.shadowBlur = 30;
    c.fillStyle = '#f4f0ea'; c.font = `800 96px ${FONT_SERIF}`;
    spaced(c, 'ANTEIKU', Wd / 2, 172, 20); c.restore();
    c.fillStyle = 'rgba(244,240,234,.82)'; c.font = `500 22px ${FONT_LABEL}`;
    spaced(c, `BRAWL STARS  /  SORTEIO #${pad2(n)}`, Wd / 2, 218, 9);
    gr = c.createLinearGradient(Wd / 2 - 130, 0, Wd / 2 + 130, 0);
    gr.addColorStop(0, 'rgba(217,15,31,0)'); gr.addColorStop(.5, '#d90f1f'); gr.addColorStop(1, 'rgba(217,15,31,0)');
    c.fillStyle = gr; c.fillRect(Wd / 2 - 130, 236, 260, 2);

    // as três lacunas
    const cw = 340, ch = 520, gap = 44, x0 = (Wd - (3 * cw + 2 * gap)) / 2, y0 = 266;
    const icons = await Promise.all([0, 1, 2].map(i => picks[i] && typeof ICON_DATA !== 'undefined' ? loadImg(ICON_DATA[picks[i].mode]) : null));
    for (let i = 0; i < 3; i++) {
      const x = x0 + i * (cw + gap), cx = x + cw / 2, pk = picks[i], ry = ch * .24;
      // corpo da lacuna
      c.save(); archPath(c, x, y0, cw, ch);
      c.shadowColor = 'rgba(217,15,31,.6)'; c.shadowBlur = 40;
      gr = c.createLinearGradient(0, y0, 0, y0 + ch); gr.addColorStop(0, '#030203'); gr.addColorStop(1, '#0d0708');
      c.fillStyle = gr; c.fill(); c.restore();
      c.save(); archPath(c, x, y0, cw, ch); c.clip();
      gr = c.createRadialGradient(cx, y0 + ch, 10, cx, y0 + ch, ch * .8);
      gr.addColorStop(0, 'rgba(130,12,22,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = gr; c.fillRect(x, y0, cw, ch);
      // sangue escorrendo do topo
      [[.3, 54, 7], [.5, 86, 9], [.7, 62, 7]].forEach(([f, len, wd]) => {
        const dx = x + cw * f, t = (dx - cx) / (cw / 2), top = y0 + ry - ry * Math.sqrt(Math.max(0, 1 - t * t)) - 4;
        c.fillStyle = '#a3101b';
        c.fillRect(dx - wd / 2, top, wd, len + 4);
        c.beginPath(); c.arc(dx, top + len + 4, wd * .95, 0, 6.283); c.fill();
        c.fillStyle = 'rgba(255,90,100,.35)'; c.fillRect(dx - wd / 2 + 1.5, top, 2, len);
      });
      c.restore();
      archPath(c, x, y0, cw, ch); c.strokeStyle = 'rgba(217,15,31,.9)'; c.lineWidth = 2; c.stroke();

      c.fillStyle = '#ff2a3a'; c.font = `500 22px ${FONT_LABEL}`; spaced(c, ROMAN[i], cx, y0 + 128, 8);
      if (!pk) {
        c.fillStyle = 'rgba(217,15,31,.35)'; c.font = `500 110px ${FONT_JP}`; c.fillText('空', cx, y0 + 300);
        c.fillStyle = 'rgba(244,240,234,.4)'; c.font = `500 15px ${FONT_LABEL}`; spaced(c, 'LACUNA VAZIA', cx, y0 + 350, 5);
        continue;
      }
      const m = meta(pk.mode), ic = icons[i];
      if (ic) {
        const k = Math.min(150 / ic.width, 124 / ic.height), iw = ic.width * k, ih = ic.height * k;
        c.save(); c.shadowColor = 'rgba(217,15,31,.45)'; c.shadowBlur = 18;
        c.drawImage(ic, cx - iw / 2, y0 + 150 + (124 - ih) / 2, iw, ih); c.restore();
      }
      c.fillStyle = '#f4f0ea'; c.font = `700 34px ${FONT_SERIF}`; c.fillText(m.nome, cx, y0 + 330);
      c.fillStyle = '#ff2a3a'; c.font = `500 15px ${FONT_LABEL}`; spaced(c, m.en.toUpperCase(), cx, y0 + 358, 5);
      gr = c.createLinearGradient(cx - 80, 0, cx + 80, 0);
      gr.addColorStop(0, 'rgba(217,15,31,0)'); gr.addColorStop(.5, '#ff2a3a'); gr.addColorStop(1, 'rgba(217,15,31,0)');
      c.fillStyle = gr; c.fillRect(cx - 80, y0 + 380, 160, 2);
      let size = 42, lines;
      do { c.font = `800 ${size}px ${FONT_SERIF}`; lines = wrapLines(c, pk.map, cw - 56); size -= 3; } while (lines.length > 2 && size > 24);
      const lh = size * 1.25 + 8, startY = y0 + 438 + (lines.length === 1 ? 14 : 0);
      c.save(); c.shadowColor = 'rgba(217,15,31,.55)'; c.shadowBlur = 14; c.fillStyle = '#ffffff';
      lines.forEach((ln, k) => c.fillText(ln, cx, startY + k * lh)); c.restore();
    }

    // rodapé
    const d = when, ds = `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()} · ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
    c.fillStyle = 'rgba(244,240,234,.55)'; c.font = `500 18px ${FONT_LABEL}`;
    spaced(c, `喰種  ·  ${ds}`, Wd / 2, 850, 6);
    return cvs;
  }

  async function exportImage() {
    const picks = lastPicks(); if (!picks.length || rolling) return;
    dlBtn.disabled = true;
    try {
      const cvs = await buildResultImage(picks), name = `anteiku-sorteio-${pad2(picks[0].n)}.png`;
      const blob = await new Promise(res => cvs.toBlob(res, 'image/png'));
      if (!blob) throw new Error('sem imagem');
      const url = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      toast('Imagem baixada!');
    } catch (e) { toast('Não foi possível gerar a imagem.'); }
    updateDlBtn();
  }
  dlBtn.addEventListener('click', exportImage);

  /* ============================================================
     CARDÁPIO (editar modos e mapas)
     ============================================================ */
  let sel = state.modes[0].id;

  function renderMenu() {
    if (!modeObj(sel)) sel = state.modes[0].id;
    $('#tabs').innerHTML = state.modes.map(m => {
      const x = meta(m.id), on = activeMaps(m).length;
      return `<button type="button" role="tab" aria-selected="${m.id === sel}" class="tab ${m.id === sel ? 'on' : ''} ${m.on ? '' : 'off'}" data-id="${m.id}">${x.icone} ${esc(x.nome)} <small>${on}/${m.maps.length}</small></button>`;
    }).join('');
    const m = modeObj(sel), x = meta(sel);
    $('#menuBody').innerHTML = `
      <div class="menu-head">
        <div><h3>${x.icone} ${esc(x.nome)}<em>${esc(x.en)}</em></h3><p>${esc(x.desc)}</p></div>
        <label class="switch"><input type="checkbox" id="modeOn" ${m.on ? 'checked' : ''}><i></i><span>Modo no sorteio</span></label>
      </div>
      <div class="map-grid">${m.maps.map((mp, i) => `
        <span class="mapchip">
          <button type="button" class="chip ${mp.on ? 'on' : ''}" data-act="tg" data-i="${i}" aria-pressed="${mp.on}">${esc(mp.n)}</button>
          <button type="button" class="del" data-act="del" data-i="${i}" title="Remover mapa" aria-label="Remover ${esc(mp.n)}">×</button>
        </span>`).join('') || '<span class="hint">Nenhum mapa neste modo. Adicione abaixo.</span>'}
      </div>
      <div class="add-row">
        <input type="text" id="newMap" maxlength="40" placeholder="Adicionar mapa a ${esc(x.nome)}…" aria-label="Nome do novo mapa">
        <button type="button" class="btn primary" id="addMap">Adicionar</button>
      </div>
      <div class="menu-actions">
        <button type="button" class="btn" id="allOn">Ativar todos</button>
        <button type="button" class="btn" id="allOff">Desativar todos</button>
        <button type="button" class="btn ghost" id="resetMode">Restaurar padrão deste modo</button>
      </div>`;
    renderFilter();
  }
  $('#tabs').addEventListener('click', e => {
    const b = e.target.closest('.tab'); if (!b) return;
    sel = b.dataset.id; renderMenu();
  });
  const menuBody = $('#menuBody');
  menuBody.addEventListener('click', e => {
    const m = modeObj(sel);
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.act === 'tg') m.maps[+b.dataset.i].on = !m.maps[+b.dataset.i].on;
    else if (b.dataset.act === 'del') m.maps.splice(+b.dataset.i, 1);
    else if (b.id === 'addMap') { addMap(); return; }
    else if (b.id === 'allOn') m.maps.forEach(x => { x.on = true; });
    else if (b.id === 'allOff') m.maps.forEach(x => { x.on = false; });
    else if (b.id === 'resetMode') {
      if (!confirm('Voltar os mapas deste modo para a lista original?')) return;
      m.maps = DEFAULT_MODES.find(d => d.id === sel).mapas.map(n => ({ n, on: true }));
    } else return;
    state.used = state.used.filter(k => !k.startsWith(sel + '|'));
    save(); renderMenu();
  });
  menuBody.addEventListener('change', e => {
    if (e.target.id === 'modeOn') { modeObj(sel).on = e.target.checked; save(); renderMenu(); }
  });
  menuBody.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'newMap') { e.preventDefault(); addMap(); } });
  function addMap() {
    const inp = $('#newMap'), name = inp.value.trim().replace(/\s+/g, ' ');
    if (!name) { toast('Digite o nome do mapa.'); inp.focus(); return; }
    const m = modeObj(sel);
    if (m.maps.some(x => x.n.toLowerCase() === name.toLowerCase())) { toast('Esse mapa já existe neste modo.'); return; }
    m.maps.push({ n: name, on: true });
    save(); renderMenu(); toast('Mapa adicionado!');
    $('#newMap').focus();
  }

  /* ============================================================
     REGISTRO
     ============================================================ */
  function renderHistory() {
    $('#history').innerHTML = state.history.map(h => {
      const m = meta(h.mode), d = new Date(h.t);
      return `<li><span class="h-n">#${pad2(h.n)}${h.slot ? '·' + ROMAN[h.slot - 1] : ''}</span><span>${m.icone} <strong>${esc(m.nome)}</strong> — ${esc(h.map)}</span><span class="h-t">${pad2(d.getHours())}:${pad2(d.getMinutes())}</span></li>`;
    }).join('');
    $('#histEmpty').style.display = state.history.length ? 'none' : '';
  }
  $('#histClear').addEventListener('click', () => {
    if (!state.history.length) return;
    if (!confirm('Apagar todo o registro de sorteios?')) return;
    state.history = []; state.used = []; state.count = 0; save(); renderHistory();
    renderSlots([], ''); updateDlBtn();
  });

  /* ============================================================
     ENTRADA SUAVE DAS SEÇÕES
     ============================================================ */
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { threshold: .12 });
    $$('.reveal').forEach(el => io.observe(el));
  } else $$('.reveal').forEach(el => el.classList.add('in'));

  /* ---------- início ---------- */
  renderMenu(); renderHistory();
  renderFilter();
  {
    const lastN = state.history[0] && state.history[0].n;
    const picks = state.history.filter(h => h.n === lastN).sort((a, b) => (a.slot || 0) - (b.slot || 0)).slice(0, 3);
    renderSlots(picks, 'shown');
  }
  updateDlBtn();
  resize();
  requestAnimationFrame(frame);
})();
