/* Cabinet, table and jigsaw rules. Pictures come from scenes.js (paintScene). */
{
/* Only drags are moves; turning is free. Score: 1000 means 1.5 moves a piece, and a perfect build, one drag a piece, scores about 1500. Fewer moves score higher, with no upper or lower limit. */
const PAR = 1.5, OLD_PAR = 7; /* wheel turning, the first version, took about 7 moves a piece */
/* moves a perfect build took when turns still counted, by save version: used to restate the moves of a puzzle in progress */
const PER_DRAG = { 1: 7, 2: 2.5 };
const scoreOf = (n, moves) => Math.round(PAR * 1000 * n / Math.max(1, moves)), starsOf = v => v >= 750 ? 3 : v >= 500 ? 2 : 1, upTo = (n, st) => Math.floor(PAR * 1000 * n / (st === 3 ? 749.5 : 499.5)), starStr = k => '★'.repeat(k) + '☆'.repeat(3 - k);
/* finished boxes keep the score they earned, also those from the first version, which stored moves only */
const bestOf = (d, n) => +d.s || Math.round(OLD_PAR * 1000 * n / Math.max(1, +d.best));
const STEP = 90, ANG = 12, NEAR = .25, RAD = Math.PI / 180;
const $ = i => document.getElementById(i), mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
const { noise, fbm } = sceneNoise;
/* id, name on the box, columns, rows, box colour, lettering colour */
const SHELVES = [
  ['Easy', '12 to 24 pieces', [['balloons', 'Up and away', 4, 3, '#e2583a'], ['rocket', 'Blast off', 4, 3, '#4b3291'], ['barn', 'Red barn', 4, 3, '#4f8f3f'], ['canal', 'Canal street', 5, 3, '#1f86a8'], ['penguins', 'Polar party', 5, 3, '#22406f'], ['reef', 'Coral reef', 5, 4, '#e8794a'], ['regatta', 'Regatta day', 5, 4, '#1c5fae'], ['meadow', 'Flutter field', 6, 4, '#c23f78'], ['autumn', 'Fox path', 6, 4, '#b4581c'], ['crayon', 'Crayon day', 6, 4, '#3f9a4a']]],
  ['Medium', '30 to 48 pieces', [['lighthouse', 'Last light', 6, 5, '#5a3578'], ['japan', 'Blossom bridge', 6, 5, '#cf5d86'], ['library', 'Reading room', 7, 5, '#6a3a1c'], ['train', 'Mountain express', 7, 5, '#2b6b52'], ['desert', 'Desert sundown', 7, 5, '#d0562f'], ['alpine', 'Lake village', 8, 5, '#2f7fae'], ['savanna', 'Watering hole', 8, 5, '#c98a2a'], ['captain', 'Old captain', 8, 6, '#223a6e'], ['city', 'Harbour lights', 8, 6, '#2a2466'], ['galaxy', 'Deep space', 8, 6, '#151a44']]],
  ['Hard', '54 to 96 pieces', [['jungle', 'Toucan falls', 9, 6, '#1c6b4a'], ['map', 'Amber isles', 9, 6, '#a87a3a'], ['dollhouse', 'Doll house', 9, 7, '#b8403a'], ['royalcat', 'His majesty', 9, 7, '#6a2f7a'], ['seasons', 'Four seasons', 10, 7, '#5f9a3f'], ['coast', 'Lemon coast', 10, 7, '#1f8ab8'], ['sketch', 'Corner café', 11, 7, '#4f5f86'], ['lady', 'Lady in straw', 11, 7, '#c0243a'], ['stilllife', 'Artist table', 12, 8, '#7a4426'], ['dragon', 'Dragon gold', 12, 8, '#1f7a56']]],
  ['Fiendish', '126 to 216 pieces', [['wreck', 'Sunken galleon', 14, 9, '#12698f'], ['market', 'Night market', 14, 9, '#8a2f6a'], ['aviator', 'Sky rider', 14, 10, '#8a4f28'], ['burrow', 'Under the oak', 15, 10, '#5f7a2a'], ['terraces', 'Rice terraces', 15, 10, '#c8603a'], ['storm', 'White squall', 16, 10, '#2a4a6a'], ['tiger', 'Tiger grove', 16, 11, '#d0701c'], ['masked', 'Masked ball', 17, 11, '#5a2a8a'], ['rooftops', 'Over the roofs', 17, 12, '#4a6a80'], ['fair', 'All the fair', 18, 12, '#b82a5a']]]];
const LV = SHELVES.flatMap(s => s[2]).map(([id, name, cols, rows, c]) => ({ id, name, cols, rows, c }));
const TABLES = [['plywood', 'Plywood'], ['velvet', 'Velvet'], ['metal', 'Metal']];
const store = { get(k) { try { return JSON.parse(localStorage.getItem('jig.' + k)); } catch { return null; } }, set(k, v) { try { v == null ? localStorage.removeItem('jig.' + k) : localStorage.setItem('jig.' + k, JSON.stringify(v)); return true; } catch { return false; } } };
let surface = store.get('table') || 'plywood', sound = store.get('sound') !== false, G = null, view = 1, dpr = 1;

/* ---------- materials ---------- */
const px = (w, h, f) => { const c = mk(w, h), x = c.getContext('2d'), d = x.createImageData(c.width, c.height), a = d.data; let i = 0; for (let y = 0; y < c.height; y++) for (let q = 0; q < c.width; q++) { const v = f(q, y); a[i++] = v[0]; a[i++] = v[1]; a[i++] = v[2]; a[i++] = 255; } x.putImageData(d, 0, 0); return c; };
const woodPix = (A, B, s = 1) => (x, y) => { x *= s; y *= s; const n = noise(x * .0018, y * .006) * 5 + noise(x * .006, y * .03) * .9, d = Math.hypot((x - 620) * .0042, (y - 360) * .021) * 2.1 + n, f = d - Math.floor(d), ring = f < .82 ? f / .82 : (1 - f) / .18, fib = noise(x * .018, y * .95) * .5 + noise(x * .05, y * 2.3) * .3, t = ring * ring * .55 + fib * .62 - .12; return [0, 1, 2].map(k => A[k] + (B[k] - A[k]) * t); };
const MAT = {
  plywood(w, h) {
    const c = px(w, h, woodPix([238, 208, 158], [184, 132, 78])), g = c.getContext('2d');
    for (let i = 0; i < w * h / 1500; i++) { g.fillStyle = `rgba(96,56,22,${.1 + Math.random() * .22})`; g.fillRect(Math.random() * w, Math.random() * h, 5 + Math.random() * 20, .9); }
    [[.76, .24], [.17, .7]].forEach(([X, Y]) => { const p = new Path2D('M-62 0Q0 -30 62 0Q0 30 -62 0Z'); g.save(); g.translate(w * X, h * Y); g.clip(p); g.drawImage(c, w * .4, h * .1, 130, 64, -65, -32, 130, 64); g.fillStyle = 'rgba(150,96,46,.2)'; g.fill(p); g.restore(); g.save(); g.translate(w * X, h * Y); g.strokeStyle = 'rgba(84,46,16,.6)'; g.lineWidth = 1.5; g.stroke(p); g.translate(0, 1.4); g.strokeStyle = 'rgba(255,238,200,.5)'; g.lineWidth = 1; g.stroke(p); g.restore(); });
    /* laminated front edge */
    ['#fbe6bd', '#8a5a2c', '#e2bd84', '#7c4c22', '#e8c892', '#5c3414'].forEach((q, i) => { g.fillStyle = q; g.fillRect(0, h - 14 + i * 2.4, w, 2.6); }); return c; },
  velvet(w, h) {
    const c = px(w, h, (x, y) => { const n = fbm(x * .0032 + 1.4 * noise(x * .004, y * .009), y * .0045, 3), s = noise(x * .012 + y * .006, y * .035 - x * .01), t = Math.pow(n * .75 + s * .32, 1.7) * 1.15 + (Math.random() - .5) * .13; return [54 + t * 128, 6 + t * 26, 20 + t * 44]; }), g = c.getContext('2d');
    g.fillStyle = '#6e4a12'; g.fillRect(0, h - 15, w, 15); for (let x = -8; x < w; x += 8) { const q = g.createLinearGradient(x, h - 15, x + 9, h); q.addColorStop(0, '#fff0b0'); q.addColorStop(.45, '#d8a83e'); q.addColorStop(1, '#6e4a12'); g.strokeStyle = q; g.lineWidth = 5; g.beginPath(); g.moveTo(x, h - 1); g.quadraticCurveTo(x + 7, h - 3, x + 12, h - 14); g.stroke(); } return c; },
  metal(w, h) {
    const c = px(w, h, (x, y) => { const s = noise(x * .006, y * 1.13) * .5 + noise(x * .025 + 40, y * 2.1) * .3 + noise(x * .002, y * .4) * .2, b = Math.sin(x * 5.2 / w + y * .0012) * .5 + .5, v = 104 + s * 62 + b * 34; return [v * .97, v, v * 1.035]; }), g = c.getContext('2d');
    for (let i = 0; i < 34; i++) { const x = Math.random() * w, y = Math.random() * h, l = 20 + Math.random() * 130, a = Math.random() * 1.2 - .6; [['rgba(30,34,40,.28)', 0], ['rgba(255,255,255,.4)', 1]].forEach(q => { g.strokeStyle = q[0]; g.lineWidth = .8; g.beginPath(); g.moveTo(x, y + q[1]); g.lineTo(x + l, y + q[1] + a * l * .4); g.stroke(); }); }
    const e = g.createLinearGradient(0, h - 15, 0, h); ['#5a6068', '#f4f8fb', '#a2a9b1', '#41474e'].forEach((q, i) => e.addColorStop(i / 3, q)); g.fillStyle = e; g.fillRect(0, h - 15, w, 15);
    [[24, 24], [w - 24, 24], [24, h - 38], [w - 24, h - 38]].forEach(([x, y], i) => { g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.arc(x + 1.5, y + 2.5, 11, 0, 7); g.fill(); const q = g.createRadialGradient(x - 3, y - 4, 1, x, y, 11); q.addColorStop(0, '#fff'); q.addColorStop(.6, '#aeb6be'); q.addColorStop(1, '#5a626a'); g.fillStyle = q; g.beginPath(); g.arc(x, y, 10, 0, 7); g.fill(); g.save(); g.translate(x, y); g.rotate(i * 1.1 + .4); g.fillStyle = '#33393f'; g.fillRect(-7, -1.4, 14, 2.8); g.fillRect(-1.4, -7, 2.8, 14); g.restore(); }); return c; } };
const light = (g, w, h) => { const q = g.createRadialGradient(w * .38, h * .25, 0, w * .5, h * .5, Math.hypot(w, h) * .62); q.addColorStop(0, 'rgba(255,246,220,.2)'); q.addColorStop(.45, 'rgba(255,240,210,0)'); q.addColorStop(1, 'rgba(14,5,8,.5)'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = (() => { const s = g.createLinearGradient(0, 0, 0, 16); s.addColorStop(0, 'rgba(0,0,0,.5)'); s.addColorStop(1, 'rgba(0,0,0,0)'); return s; })(); g.fillRect(0, 0, w, 16); };
const paper = px(140, 140, (x, y) => { const v = 118 + 60 * noise(x * .35, y * .35) * noise(x * .11, y * .8) * 2 + (Math.random() - .5) * 44; return [v, v, v]; });
/* linen emboss: the crosshatch pressed into a real puzzle's printed face */
const linen = px(128, 128, (x, y) => { const a = Math.sin(x * Math.PI / 2 + noise(x * .2, y * .06) * 2), b = Math.sin(y * Math.PI / 2 + noise(x * .06, y * .2) * 2), v = 128 + (Math.floor(x / 4) + Math.floor(y / 4) & 1 ? a : b) * 30 + (noise(x * .7, y * .7) - .5) * 50 + (Math.random() - .5) * 26; return [v, v, v]; });
const mirror = c => { const m = mk(c.width * 2, c.height * 2), g = m.getContext('2d'); [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(([a, b]) => { g.setTransform(a, 0, 0, b, a < 0 ? m.width : 0, b < 0 ? m.height : 0); g.drawImage(c, 0, 0); }); return m; };
const css = document.documentElement.style; css.setProperty('--walnut', `url(${mirror(px(700, 420, woodPix([140, 84, 46], [58, 28, 14], 1.1))).toDataURL('image/jpeg', .85)})`); css.setProperty('--paper', `url(${paper.toDataURL()})`);

/* ---------- sound ---------- */
let AC; const noiseHit = (f, q, v, d, t = 0) => { if (!sound) return; try { AC ||= new (window.AudioContext || window.webkitAudioContext)(); const n = AC.sampleRate * d, b = AC.createBuffer(1, n, AC.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 5); const s = AC.createBufferSource(), k = AC.createBiquadFilter(), m = AC.createGain(); s.buffer = b; k.type = 'bandpass'; k.frequency.value = f; k.Q.value = q; m.gain.value = v; s.connect(k).connect(m).connect(AC.destination); s.start(AC.currentTime + t); } catch { /* no audio */ } };
const snd = { snap() { noiseHit(1500, 1.6, 1.1, .06); noiseHit(420, 2, 1.3, .09, .025); }, drop() { noiseHit(260, .9, .7, .08); }, turn() { noiseHit(2600, 1, .12, .035); }, win() { [0, .09, .18, .3].forEach((t, i) => noiseHit(700 + i * 380, 14, 2.6, .4, t)); } };

/* ---------- cutting ---------- */
const rngOf = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
function cutPieces(W, H, cols, rows, seed) {
  const R = rngOf(seed), cw = W / cols, ch = H / rows, m = Math.min(cw, ch), u = j => (R() * 2 - 1) * j;
  const edge = (x0, y0, dx, dy, flat) => { if (flat) return [[x0, y0], [x0 + dx, y0 + dy]]; const s = R() < .5 ? 1 : -1, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, t = .098 + u(.012), a = u(.05), b = u(.06), c = u(.035), d = u(.035), e = u(.05);
    const P = (l, w) => { const al = .5 * L + (l - .5) * (Math.abs(l - .5) < .3 ? m : L); return [x0 + ux * al - uy * w * m * s, y0 + uy * al + ux * w * m * s]; };
    return [P(0, 0), P(.2, a), P(.5 + b + d, -t + c), P(.5 - t + b, t + c), P(.5 - 2 * t + b - d, 3 * t + c), P(.5 + 2 * t + b - d, 3 * t + c), P(.5 + t + b, t + c), P(.5 + b + d, -t + c), P(.8, e), P(1, 0)]; };
  const hz = [], vt = []; for (let r = 0; r <= rows; r++) { hz.push([]); for (let c = 0; c < cols; c++) hz[r].push(edge(c * cw, r * ch, cw, 0, !r || r === rows)); } for (let r = 0; r < rows; r++) { vt.push([]); for (let c = 0; c <= cols; c++) vt[r].push(edge(c * cw, r * ch, 0, ch, !c || c === cols)); }
  const out = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const p = new Path2D(), sides = [hz[r][c], vt[r][c + 1], [...hz[r + 1][c]].reverse(), [...vt[r][c]].reverse()]; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; p.moveTo(...sides[0][0]);
    sides.forEach(s => { if (s.length === 2) p.lineTo(...s[1]); else for (let i = 1; i < 10; i += 3) p.bezierCurveTo(...s[i], ...s[i + 1], ...s[i + 2]); s.forEach(q => { x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); }); }); p.closePath();
    const i = r * cols + c, nb = []; if (c) nb.push(i - 1); if (c < cols - 1) nb.push(i + 1); if (r) nb.push(i - cols); if (r < rows - 1) nb.push(i + cols); out.push({ i, cx: (c + .5) * cw, cy: (r + .5) * ch, path: p, box: [x0, y0, x1, y1], nb }); }
  return { list: out, cw, ch, m };
}

/* ---------- geometry: a group's pose is where the picture's centre sits on the table, and its angle ---------- */
const toTable = (g, u, v) => { const c = Math.cos(g.a * RAD), s = Math.sin(g.a * RAD), x = (u - G.W / 2) * G.k, y = (v - G.H / 2) * G.k; return [g.x + x * c - y * s, g.y + x * s + y * c]; };
const toPic = (g, x, y) => { const c = Math.cos(g.a * RAD), s = Math.sin(g.a * RAD), dx = x - g.x, dy = y - g.y; return [(dx * c + dy * s) / G.k + G.W / 2, (-dx * s + dy * c) / G.k + G.H / 2]; };
const norm = a => ((a + 180) % 360 + 360) % 360 - 180;
const probe = mk(1, 1).getContext('2d');
function pick(x, y, slack) {
  for (let n = G.groups.length - 1; n >= 0; n--) { const g = G.groups[n], [u, v] = toPic(g, x, y); for (const i of g.p) { const q = G.pc[i], b = q.box; if (u >= b[0] && u <= b[2] && v >= b[1] && v <= b[3] && probe.isPointInPath(q.path, u, v)) return { g, i }; } }
  if (slack) { let best = null, bd = 30 / view; for (const g of G.groups) for (const i of g.p) { const c = toTable(g, G.pc[i].cx, G.pc[i].cy), d = Math.hypot(c[0] - x, c[1] - y) - G.m * G.k * .4; if (d < bd) { bd = d; best = { g, i }; } } return best; } return null;
}

/* ---------- rendering ---------- */
const face = mk(1, 1), tint = mk(1, 1);
function sheetOf(img) { const c = mk(img.width, img.height), g = c.getContext('2d'); g.drawImage(img, 0, 0); g.globalCompositeOperation = 'overlay'; g.globalAlpha = .55; g.fillStyle = g.createPattern(linen, 'repeat'); g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'source-over'; g.globalAlpha = .07; g.fillStyle = '#ffe2b0'; g.fillRect(0, 0, c.width, c.height); return c; }
function bake(q) {
  const f = G.k * view * dpr, a = q.a * RAD, c = Math.cos(a), s = Math.sin(a), W2 = G.W / 2, H2 = G.H / 2; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const i of q.p) { const b = G.pc[i].box; for (const [u, v] of [[b[0], b[1]], [b[2], b[1]], [b[0], b[3]], [b[2], b[3]]]) { const X = ((u - W2) * c - (v - H2) * s) * f, Y = ((u - W2) * s + (v - H2) * c) * f; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); } }
  const cell = G.m * f, th = Math.max(1.5 * dpr, Math.min(4.5 * dpr, cell * .045)), bv = Math.max(.7 * dpr, Math.min(1.8 * dpr, cell * .02)); x0 = Math.floor(x0) - 2; y0 = Math.floor(y0) - 2; const w = Math.ceil(x1 - x0) + 4, h = Math.ceil(y1 - y0) + 4;
  if (face.width < w || face.height < h) { face.width = Math.max(face.width, w); face.height = Math.max(face.height, h); } if (tint.width < w || tint.height < h) { tint.width = Math.max(tint.width, w); tint.height = Math.max(tint.height, h); }
  const g = face.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.setTransform(f * c, f * s, -f * s, f * c, -x0 - (W2 * c - H2 * s) * f, -y0 - (W2 * s + H2 * c) * f); g.lineJoin = 'round';
  const off = d => [(d * c + d * s) / f, (-d * s + d * c) / f], lo = off(bv), hi = off(-bv);
  for (const i of q.p) { const P = G.pc[i], b = P.box, sx = Math.max(0, Math.floor(b[0]) - 1), sy = Math.max(0, Math.floor(b[1]) - 1), sw = Math.min(G.W, Math.ceil(b[2]) + 1) - sx, sh = Math.min(G.H, Math.ceil(b[3]) + 1) - sy;
    g.save(); g.clip(P.path); g.drawImage(G.sheet, sx, sy, sw, sh, sx, sy, sw, sh);
    g.save(); g.translate(...hi); g.strokeStyle = 'rgba(24,10,12,.42)'; g.lineWidth = bv * 2 / f; g.stroke(P.path); g.restore();
    g.save(); g.translate(...lo); g.strokeStyle = 'rgba(255,250,236,.55)'; g.lineWidth = bv * 1.7 / f; g.stroke(P.path); g.restore();
    g.strokeStyle = 'rgba(40,20,14,.5)'; g.lineWidth = .9 * dpr / f; g.stroke(P.path); g.restore(); }
  /* cut greyboard edge under the printed face */
  const body = mk(w + th + 1, h + th + 1), o = body.getContext('2d'), t = tint.getContext('2d'); const sil = col => { t.globalCompositeOperation = 'copy'; t.drawImage(face, 0, 0, w, h, 0, 0, w, h); t.globalCompositeOperation = 'source-in'; t.fillStyle = col; t.fillRect(0, 0, w, h); };
  const n = Math.ceil(th); [['#6f5a40', 1], ['#a58c68', .8], ['#cdb891', .5]].forEach(([col, k]) => { sil(col); for (let z = Math.round(n * k); z > 0; z--) o.drawImage(tint, 0, 0, w, h, z * th / n, z * th / n, w, h); }); o.drawImage(face, 0, 0, w, h, 0, 0, w, h);
  const bl = Math.max(5, Math.min(12, cell / dpr * .1)) * dpr / 2, pad = Math.ceil(bl * 2), sh = mk(w / 2 + pad * 2, h / 2 + pad * 2), e = sh.getContext('2d'); e.shadowColor = 'rgba(18,6,8,.72)'; e.shadowBlur = bl; e.shadowOffsetX = 20000; e.drawImage(face, 0, 0, w, h, pad - 20000, pad, w / 2, h / 2);
  q.im = body; q.sh = sh; q.pad = pad; q.ox = x0; q.oy = y0; q.f = f; q.rad = [w / 2, h / 2];
}
const fg = $('fg'), ctx = fg.getContext('2d'); let raf = 0, last = 0; const redraw = () => { raf ||= requestAnimationFrame(draw); };
const calm = matchMedia('(prefers-reduced-motion:reduce)');
function draw(now) {
  raf = 0; if (!G) return; const dt = Math.min(50, now - (last || now)); last = now; let busy = false; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, fg.width, fg.height); const D = view * dpr;
  for (const g of G.groups) { if (!g.im) bake(g);
    if (g.da || g.dx || g.dy) { const k = calm.matches ? 0 : Math.exp(-dt / (g.slow || 38)); g.da *= k; g.dx *= k; g.dy *= k; if (Math.abs(g.da) < .15 && Math.hypot(g.dx, g.dy) < .3) { g.da = g.dx = g.dy = 0; g.slow = 0; } else busy = true; }
    const lift = g === hold?.g ? 1 : 0; if (g.lift !== lift) { g.lift = (g.lift || 0) + (lift - (g.lift || 0)) * (calm.matches ? 1 : Math.min(1, dt / 45)); if (Math.abs(g.lift - lift) < .03) g.lift = lift; else busy = true; }
    const X = g.x * D, Y = g.y * D, L = (g.lift || 0) * dpr; ctx.setTransform(1, 0, 0, 1, (g.dx || 0) * D, (g.dy || 0) * D); if (g.da) { ctx.translate(g.px * D, g.py * D); ctx.rotate(-g.da * RAD); ctx.translate(-g.px * D, -g.py * D); }
    const so = (3 + L / dpr * 9) * dpr; ctx.globalAlpha = 1 - .25 * (g.lift || 0); ctx.drawImage(g.sh, X + g.ox + so - g.pad * 2, Y + g.oy + so * 1.25 - g.pad * 2, g.sh.width * 2, g.sh.height * 2); ctx.globalAlpha = 1; ctx.drawImage(g.im, X + g.ox - 2 * L, Y + g.oy - 4 * L);
    if (g.flash > 0) { ctx.globalAlpha = g.flash * .5; ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(g.im, X + g.ox, Y + g.oy); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; g.flash -= dt / 260; busy = true; } }
  ctx.setTransform(1, 0, 0, 1, 0, 0); if (busy) redraw(); else last = 0;
}
let bgKey = '';
function layout() {
  if ($('play').hidden) return; const r = $('table').getBoundingClientRect(); if (!r.width || !r.height) return; dpr = Math.min(2, devicePixelRatio || 1);
  const key = [surface, r.width | 0, r.height | 0, dpr].join(); if (key !== bgKey) { bgKey = key; const s = Math.min(1, Math.sqrt(1.1e6 / (r.width * r.height))), c = MAT[surface](r.width * s, r.height * s), b = $('bg'); b.width = r.width * dpr; b.height = r.height * dpr; const g = b.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, b.width, b.height); light(g, b.width, b.height); }
  const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr); if (fg.width !== w || fg.height !== h) { fg.width = w; fg.height = h; } if (G) { const v = Math.min(r.width / G.T[0], r.height / G.T[1]); if (v !== view || G.d !== dpr) { view = v; G.d = dpr; G.groups.forEach(g => g.im = null); } redraw(); }
}

/* ---------- rules ---------- */
function rotate(hit) {
  if (!G || G.over) return; const { g, i } = hit, [cx, cy] = toTable(g, G.pc[i].cx, G.pc[i].cy), d = STEP, c = Math.cos(d * RAD), s = Math.sin(d * RAD), dx = g.x - cx, dy = g.y - cy;
  g.x = cx + dx * c - dy * s; g.y = cy + dx * s + dy * c; g.a = norm(g.a + d); g.da = (g.da || 0) + d; g.dx ||= 0; g.dy ||= 0; g.px = cx; g.py = cy; g.im = null; snd.turn(); acted(g, 0);
}
function join(g) {
  let made = 0, again = true; const near = NEAR * (G.cw + G.ch) / 2 * G.k;
  while (again) { again = false; const of = []; G.groups.forEach(q => q.p.forEach(i => of[i] = q));
    out: for (const i of g.p) for (const j of G.pc[i].nb) { const h = of[j]; if (h === g || Math.abs(norm(g.a - h.a)) > ANG) continue; const P = G.pc[i], a = toTable(g, P.cx, P.cy), b = toTable(h, P.cx, P.cy); if (Math.hypot(a[0] - b[0], a[1] - b[1]) > near) continue;
      const [keep, gone] = g.p.length > h.p.length ? [g, h] : [h, g]; keep.p.push(...gone.p); keep.im = null; keep.da = keep.dx = keep.dy = 0; keep.flash = 1; G.groups.splice(G.groups.indexOf(gone), 1); g = keep; made++; again = true; break out; } }
  return made;
}
/* cost: 1 for a drag, 0 for a turn */
function acted(g, cost) {
  G.act += cost; G.used = true; $('hint').hidden = true; const n = join(g); if (n) snd.snap(); G.groups.sort((a, b) => (b.p.length > 1 ? b.p.length : 0) - (a.p.length > 1 ? a.p.length : 0));
  if (G.groups.length === 1) win(); save(); hud(); redraw();
}
function win() {
  const g = G.groups[0]; hold = null; G.over = 'won'; const ox = g.x, oy = g.y, a = norm(g.a); g.x = G.T[0] / 2; g.y = Math.min(G.T[1] * .46, 28 + G.H * G.k / 2); g.a = 0; g.da = -a; g.dx = ox - g.x; g.dy = oy - g.y; g.px = g.x; g.py = g.y; g.slow = 170; g.im = null; g.lift = 0;
  if (G.id !== 'own') { const d = store.get('done') || {}, o = d[G.id]; let pic = o?.pic; if (!pic) { const c = mk(210, 210); c.getContext('2d').drawImage(G.img, 250, 0, 1000, 1000, 0, 0, 210, 210); pic = c.toDataURL('image/jpeg', .8); } G.old = o ? bestOf(o, G.pc.length) : 0; d[G.id] = { s: Math.max(G.old, scoreOf(G.pc.length, G.act)), pic }; store.set('done', d); } snd.win(); setTimeout(finish, 900);
}
function finish() {
  if (!G?.over) return; const n = G.pc.length, v = scoreOf(n, G.act), i = LV.findIndex(l => l.id === G.id), nx = i >= 0 && LV[i + 1]; $('endT').textContent = `Score ${v.toLocaleString('en')}`; $('endS').textContent = starStr(starsOf(v)); $('endS').setAttribute('aria-label', `${starsOf(v)} of 3 stars`);
  $('endP').textContent = `${n} pieces in ${G.act.toLocaleString('en')} moves.` + (!G.old ? '' : v > G.old ? ` That beats your old best of ${G.old.toLocaleString('en')}.` : ` Your best is ${G.old.toLocaleString('en')}.`);
  const bs = [nx && ['Next box', () => open(nx.id)], ['Play again', restart], ['Cabinet', home]]; $('endB').replaceChildren(...bs.filter(Boolean).map(([t, f], k) => { const b = document.createElement('button'); b.className = 'btn' + (k ? ' alt' : ''); b.textContent = t; b.onclick = f; return b; })); $('end').hidden = false;
}
const pack = () => ({ v: 3, seed: G.seed, act: G.act, used: G.used, T: G.T, k: G.k, g: G.groups.map(g => [+g.x.toFixed(2), +g.y.toFixed(2), +g.a.toFixed(3), g.p]) });
const save = () => store.set('game.' + G.id, G.over ? null : pack());
function hud() {
  const n = G.pc.length, l = G.groups.length; $('tally').textContent = l === 1 ? `All ${n} pieces joined` : `${n} pieces, ${l} loose parts`; const s = String(Math.min(9999, G.act)).padStart(4, '0'); [...$('odo').children].forEach((e, i) => e.textContent = s[i]); $('odo').setAttribute('aria-label', `${G.act} moves`);
  const st = starsOf(scoreOf(n, G.act)); $('stars').textContent = starStr(st); $('stars').setAttribute('aria-label', `${st} of 3 stars still in reach`); $('goal').textContent = st > 1 ? `up to ${upTo(n, st).toLocaleString('en')} moves` : 'every move counts';
}

/* ---------- starting a puzzle ---------- */
/* A puzzle saved when pieces turned 15 degrees at a time: square every part up on the spot. */
function setAngle(g, a) { const n = g.p.length, u = g.p.reduce((t, i) => t + G.pc[i].cx, 0) / n, v = g.p.reduce((t, i) => t + G.pc[i].cy, 0) / n, c = toTable(g, u, v); g.a = norm(a); const e = toTable(g, u, v); g.x += c[0] - e[0]; g.y += c[1] - e[1]; }
const squareUp = () => G.groups.forEach(g => setAngle(g, Math.round(g.a / 90) * 90));
function scatter() {
  const [tw, th] = G.T, n = G.pc.length, R = Math.random; let cols = Math.max(2, Math.round(Math.sqrt(n * tw / th))), rows = Math.ceil(n / cols); const sl = []; for (let i = 0; i < cols * rows; i++) sl.push(i); sl.sort(() => R() - .5);
  const pad = G.m * G.k * .5, sx = (tw - pad * 2) / cols, sy = (th - 14 - pad * 2) / rows; G.groups = G.pc.map((p, i) => { const g = { x: 0, y: 0, a: norm(Math.floor(R() * 4) * 90 + (R() - .5) * 7), p: [i] }, X = pad + (sl[i] % cols + .5 + (R() - .5) * .3) * sx, Y = pad + (Math.floor(sl[i] / cols) + .5 + (R() - .5) * .3) * sy, c = toTable(g, p.cx, p.cy); g.x = X - c[0]; g.y = Y - c[1]; return g; });
  /* nothing may start already close enough to join */
  const near = NEAR * (G.cw + G.ch) / 2 * G.k * 1.6, clash = (g, i) => G.pc[i].nb.some(j => { const h = G.groups[j], P = G.pc[i], a = toTable(g, P.cx, P.cy), b = toTable(h, P.cx, P.cy); return Math.abs(norm(g.a - h.a)) <= ANG && Math.hypot(a[0] - b[0], a[1] - b[1]) < near; });
  G.groups.forEach((g, i) => { for (let t = 0; t < 3 && clash(g, i); t++) setAngle(g, g.a + 90); }); G.groups.sort(() => R() - .5);
}
function start(id, name, img, cols, rows, saved) {
  const r = $('table').getBoundingClientRect(), ok = [1, 2, 3].includes(saved?.v) && saved.g?.reduce((a, q) => a + q[3].length, 0) === cols * rows, seed = ok ? saved.seed : Math.random() * 1e9 | 0, W = img.width, H = img.height, c = cutPieces(W, H, cols, rows, seed);
  G = { id, name, img, W, H, cols, rows, seed, pc: c.list, cw: c.cw, ch: c.ch, m: c.m, act: 0, used: false, over: null, sheet: sheetOf(img) };
  if (ok) { G.T = saved.T; G.k = saved.k; G.groups = saved.g.map(q => ({ x: q[0], y: q[1], a: q[2], p: q[3] })); if (saved.v === 1) squareUp(); G.act = Math.round(saved.act / (PER_DRAG[saved.v] || 1)); G.used = saved.used ?? saved.act > 0; }
  else { const tw = Math.max(300, r.width), th = Math.max(260, r.height); G.T = [tw, th]; /* big cuts take up more of the table, so their pieces stay large enough to grab */ G.k = Math.min(Math.sqrt((G.pc.length > 100 ? .42 : .3) * tw * th / (W * H)), tw * .84 / W, th * .78 / H); scatter(); }
  view = 0; hold = null; $('name').textContent = name; $('end').hidden = true; $('hint').hidden = G.used; hud(); layout(); save();
}
const restart = () => start(G.id, G.name, G.img, G.cols, G.rows);
function show(play) { $('home').hidden = play; $('play').hidden = !play; scrollTo(0, 0); }
function open(id, saved) {
  const own = id === 'own' && store.get('own'), l = LV.find(q => q.id === id); if (!l && !own) return home(); G = null; show(true); $('end').hidden = true; $('hint').hidden = true; $('name').textContent = l ? l.name : 'Your picture'; $('tally').textContent = ''; $('wait').hidden = false; layout(); saved ||= store.get('game.' + id);
  setTimeout(async () => { try { if (l) start(id, l.name, paintScene(id), l.cols, l.rows, saved); else { const im = new Image(); im.src = own.src; await im.decode(); const c = mk(im.naturalWidth, im.naturalHeight); c.getContext('2d').drawImage(im, 0, 0); start('own', 'Your picture', c, own.cols, own.rows, saved); } } finally { $('wait').hidden = true; } }, 40);
}
function home() { G = null; hold = null; show(false); cabinet(); }

/* ---------- pointer, wheel, keys ---------- */
/* Press and move drags. Press and let go in place is a click, which turns the piece a quarter turn clockwise. */
let hold = null, mouse = null, last2 = null; const T = $('table'); const pos = e => { const r = T.getBoundingClientRect(); return [Math.max(0, Math.min(r.width, e.clientX - r.left)) / view, Math.max(0, Math.min(r.height, e.clientY - r.top)) / view]; };
/* A turn can swing a tab out from under the pointer, so quick repeat clicks on one spot stay with the same piece. */
const hitAt = (x, y, slack) => { if (last2 && performance.now() - last2.t < 900 && Math.hypot(last2.x - x, last2.y - y) * view < 8) { const g = G.groups.find(q => q.p.includes(last2.i)); if (g) return { g, i: last2.i }; } return pick(x, y, slack); };
const turn = (h, x, y) => { last2 = { i: h.i, x, y, t: performance.now() }; rotate(h); };
fg.addEventListener('pointerdown', e => { if (!G || G.over || hold || e.button) return; $('hint').hidden = true; const [x, y] = pos(e), mousey = e.pointerType === 'mouse', h = hitAt(x, y, !mousey); if (!h) return; e.preventDefault(); try { fg.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ } hold = { ...h, id: e.pointerId, x, y, sx: x, sy: y, slop: mousey ? 5 : 10, moved: false }; mouse = [x, y]; G.groups.splice(G.groups.indexOf(h.g), 1); G.groups.push(h.g); fg.style.cursor = 'grabbing'; redraw(); });
fg.addEventListener('pointermove', e => { if (!G) return; const [x, y] = pos(e); mouse = [x, y]; if (hold) { if (e.pointerId !== hold.id) return; if (!hold.moved && Math.hypot(x - hold.sx, y - hold.sy) * view < hold.slop) return; hold.moved = true; hold.g.x += x - hold.x; hold.g.y += y - hold.y; if (hold.g.da) { hold.g.px += x - hold.x; hold.g.py += y - hold.y; } hold.x = x; hold.y = y; redraw(); } else if (e.pointerType === 'mouse') fg.style.cursor = !G.over && pick(x, y) ? 'grab' : 'default'; });
const release = e => { if (!hold || e.pointerId !== hold.id) return; const h = hold; hold = null; fg.style.cursor = 'grab'; if (!G || G.over) return; if (h.moved) { last2 = null; snd.drop(); acted(h.g, 1); } else if (e.type === 'pointerup') turn(h, h.sx, h.sy); redraw(); };
fg.addEventListener('pointerup', release); fg.addEventListener('pointercancel', release);
T.addEventListener('wheel', e => e.preventDefault(), { passive: false });
addEventListener('keydown', e => { if (!G || G.over || hold || !mouse || e.repeat || e.ctrlKey || e.metaKey || e.altKey || $('own').open || e.key.toLowerCase() !== 'r') return; const h = hitAt(...mouse); if (h) { $('hint').hidden = true; turn(h, ...mouse); } });

/* ---------- rail ---------- */
$('back').onclick = home; let arm = 0; $('again').onclick = () => { const b = $('again'); if (!G) return; if (!arm && G.used && !G.over) { b.textContent = 'Sure? Press again'; arm = setTimeout(() => { arm = 0; b.textContent = 'Start over'; }, 2600); return; } clearTimeout(arm); arm = 0; b.textContent = 'Start over'; restart(); };
const sndLabel = () => { $('snd').textContent = sound ? 'Sound on' : 'Sound off'; $('snd').setAttribute('aria-pressed', sound); }; sndLabel(); $('snd').onclick = () => { sound = !sound; store.set('sound', sound); sndLabel(); snd.snap(); };
if (document.fullscreenEnabled) { $('full').hidden = false; $('full').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => { $('full').hidden = true; }); }
$('sw').innerHTML = TABLES.map(([k, n]) => `<label title="${n}"><input type="radio" name="surface" id="surface-${k}" value="${k}" aria-label="${n}" ${k === surface ? 'checked' : ''}><span></span></label>`).join('');
TABLES.forEach(([k], i) => { const c = mk(88, 88); c.getContext('2d').drawImage(MAT[k](300, 200), 60, 40, 88, 88, 0, 0, 88, 88); $('sw').children[i].querySelector('span').style.backgroundImage = `url(${c.toDataURL()})`; }); $('sw').onchange = e => { surface = e.target.value; store.set('table', surface); e.target.blur(); layout(); };

/* ---------- cabinet ---------- */
function cabinet() {
  const done = store.get('done') || {}; let n = 0; $('shelves').innerHTML = SHELVES.map(([t, sub, L]) => { const k = L.filter(l => done[l[0]]).length; return `<section class="shelf"><div class="row">${L.map(l => { const [id, name, c, r, col] = l, d = done[id], sv = store.get('game.' + id), half = sv?.act > 0 || sv?.used; return `<button class="sp${d ? ' done' : ''}${half ? ' half' : ''}" data-id="${id}" style="--c:${col};--fg:#fff6e0" aria-label="${name}, ${c * r} pieces${d ? `, finished, best score ${bestOf(d, c * r)}` : ''}${half ? ', in progress' : ''}"><b>${name}</b>${d ? `<u>${'★'.repeat(starsOf(bestOf(d, c * r)))}</u>` : ''}<i>${c * r}</i></button>`; }).join('')}</div><div class="lip"><h2>${t}</h2><span>${sub}${k ? `, ${k} of 10 finished, score ${L.reduce((a, l) => a + (done[l[0]] ? bestOf(done[l[0]], l[2] * l[3]) : 0), 0).toLocaleString('en')}` : ''}</span></div></section>`; }).join('');
  document.querySelectorAll('.sp.done').forEach(b => { const p = done[b.dataset.id].pic; if (/^data:image\/jpeg;base64,[\w+/=]+$/.test(p)) b.style.setProperty('--pic', `url(${p})`); }); $('ownGo').hidden = !store.get('own'); $('ownGo').textContent = store.get('game.own') ? 'Continue yours' : 'Play yours again';
}
$('shelves').onclick = e => { const b = e.target.closest('.sp'); if (b) open(b.dataset.id); };

/* ---------- own picture ---------- */
let mine = null; const SIZES = [['Easy', 24], ['Medium', 48], ['Hard', 96], ['Fiendish', 176]]; $('size').insertAdjacentHTML('beforeend', SIZES.map(([t, n], i) => `<label><input type="radio" name="size" id="size-${n}" value="${n}" ${i ? '' : 'checked'}><span>${t}<br>about ${n}</span></label>`).join(''));
const grid = (w, h, n) => { let r = Math.max(2, Math.round(Math.sqrt(n * h / w))), c = Math.max(2, Math.round(n / r)); return [c, r]; };
$('ownGo').onclick = () => open('own'); $('ownNew').onclick = () => { mine = null; $('cut').disabled = true; $('err').hidden = true; $('drop').querySelector('canvas')?.remove(); $('dropT').hidden = false; $('file').value = ''; $('own').showModal(); }; $('ownX').onclick = () => $('own').close();
async function load(f) {
  if (!f) return; $('err').hidden = true; const u = URL.createObjectURL(f); try { const im = new Image(); im.src = u; await im.decode(); let w = im.naturalWidth, h = im.naturalHeight; if (!w || !h) { w = 1200; h = 1200; } let cw = Math.min(w, h * 2), ch = Math.min(h, w * 2); const s = Math.min(3, Math.sqrt(1.5e6 / (cw * ch))), c = mk(Math.round(cw * s), Math.round(ch * s)), g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high'; g.drawImage(im, (w - cw) / 2, (h - ch) / 2, cw, ch, 0, 0, c.width, c.height); mine = c; const v = mk(c.width * 520 / Math.max(c.width, c.height), c.height * 520 / Math.max(c.width, c.height)); v.getContext('2d').drawImage(c, 0, 0, v.width, v.height); $('drop').querySelector('canvas')?.remove(); $('dropT').hidden = true; $('drop').prepend(v); $('cut').disabled = false; } catch { $('err').textContent = 'That file could not be opened as a picture. Try a JPEG or PNG.'; $('err').hidden = false; } finally { URL.revokeObjectURL(u); }
}
$('file').onchange = e => load(e.target.files[0]); ['dragover', 'dragleave', 'drop'].forEach(t => $('drop').addEventListener(t, e => { e.preventDefault(); $('drop').classList.toggle('over', t === 'dragover'); if (t === 'drop') load(e.dataTransfer.files[0]); }));
$('cut').onclick = () => { if (!mine) return; const n = +document.querySelector('[name=size]:checked').value, [cols, rows] = grid(mine.width, mine.height, n), img = mine; store.set('game.own', null); store.set('own', null); store.set('own', { src: img.toDataURL('image/jpeg', .85), cols, rows }); $('own').close(); show(true); layout(); start('own', 'Your picture', img, cols, rows); };

/* ---------- boot ---------- */
new ResizeObserver(() => layout()).observe(T); cabinet(); const hot = window.claude?.hot; hot?.snapshot?.(() => G ? { open: G.id, save: G.over ? null : pack() } : {}); const boot = d => { if (d?.open) open(d.open, d.save); }; hot?.ready ? hot.ready(boot) : boot(hot?.data);
}
