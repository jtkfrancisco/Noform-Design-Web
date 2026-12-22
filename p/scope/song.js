/* Noform, scope: the score. One stereo signal; left is the beam's x, right is its y.
   What you hear is what the beam draws. 100 BPM, A F D E, 12 bars and a tail (30 s).
   Shape space: x in [-1, 1], y in [-16/9, 16/9] (9:16 screen); the vertical gain knob is 9/16. */
(root => {
  const MARK = typeof module !== 'undefined' ? require('./mark.js') : root.NF_MARK;
  const SR = 96000, BT = 0.6, BAR = 4 * BT, LEN = 30, N = SR * LEN, YG = 9 / 16, TAU = 2 * Math.PI;
  const ROOT = [55, 43.654, 36.708, 41.203]; // A1 F1 D1 E1
  const cl = u => Math.max(0, Math.min(1, u)), ease = u => (u = cl(u), u * u * (3 - 2 * u)), mix = (a, b, u) => a + (b - a) * u;

  /* ---- shapes: phase in [0,1) -> point ---- */
  const P = [0, 0];
  function circle(r, f) { P[0] = r * Math.cos(TAU * f + Math.PI / 2); P[1] = r * Math.sin(TAU * f + Math.PI / 2); }
  function ocross(r, f) { // the logo's O: an upright ellipse and its stem
    if (f < 0.8) { const a = Math.PI / 2 + TAU * f / 0.8; P[0] = 0.8 * r * Math.cos(a); P[1] = r * Math.sin(a); }
    else { const u = (f - 0.8) / 0.2; P[0] = 0; P[1] = r * (1 - 4 * Math.min(u, 1 - u)); }
  }
  // the eye (NF.sight in shape space): lids, a spiral-filled pupil, four rings, and n sight lines above and below
  const CH = 0.8, GAP = 0.153, YT = 16 / 9;
  function eye(f, open, gx, gy, dil, n) {
    const s = Math.max(open, 1e-4) * 0.473, R = (CH * CH + s * s) / (2 * s);
    const lid = x => { x = Math.max(-CH, Math.min(CH, x)); return s - x * x / (Math.sqrt(Math.max(R * R - x * x, 0)) + R); };
    const clip = () => { const x = Math.max(-CH, Math.min(CH, P[0])), h = lid(x); if (Math.abs(P[0]) > CH || Math.abs(P[1]) > h) { P[0] = x; P[1] = Math.max(-h, Math.min(h, P[1])); } };
    const ef = n > 0 ? 0.42 : 1;
    if (f < ef) {
      const u = f / ef;
      if (u < 0.15) { P[0] = mix(-CH, CH, u / 0.15); P[1] = lid(P[0]); return; }
      if (u < 0.3) { P[0] = mix(CH, -CH, (u - 0.15) / 0.15); P[1] = -lid(P[0]); return; }
      const px = gx * 0.45, py = gy * s * 0.55, rp = 0.122 * dil;
      if (u < 0.52) { const v = (u - 0.3) / 0.22, r = rp * Math.sqrt(v), a = TAU * 10 * v; P[0] = px + r * Math.cos(a); P[1] = py + r * Math.sin(a); clip(); return; }
      const v = (u - 0.52) / 0.48 * 4, k = Math.min(3, Math.floor(v)), r = rp + (k + 1) * 0.0626, a = TAU * (v - k);
      P[0] = px + r * Math.cos(a); P[1] = py + r * Math.sin(a); clip(); return;
    }
    // sight lines: arcs on the lids' circles, k gaps further out, clipped to the screen; boustrophedon
    const v = (f - ef) / (1 - ef) * 2 * n, i = Math.min(2 * n - 1, Math.floor(v)), w = v - i, k = (i >> 1) + 1, up = (i & 1) === 0 ? 1 : -1;
    const Rk = R + k * GAP, c = R - s, xa = Math.min(1, Math.sqrt(Math.max(Rk * Rk - c * c, 0)));
    const x = (k & 1 ? 1 : -1) * mix(-xa, xa, w);
    P[0] = x; P[1] = up * Math.min(YT, Math.sqrt(Math.max(Rk * Rk - x * x, 0)) - c);
  }
  // the wordmark: contours by arc length; the beam crosses between them fast (dim), as a scope does
  const MT = []; let ML = 0;
  { let px = null, py = null;
    for (const c of MARK) for (let i = 0; i < c.length; i += 2) {
      const x = c[i], y = c[i + 1];
      if (px !== null) ML += Math.hypot(x - px, y - py) * (i === 0 ? 0.15 : 1);
      MT.push(ML, x, y); px = x; py = y;
    } }
  function mark(f, sc) {
    const L = f * ML; let lo = 0, hi = MT.length / 3 - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (MT[3 * m] <= L) lo = m; else hi = m; }
    const a = 3 * lo, b = 3 * hi, u = (L - MT[a]) / Math.max(1e-9, MT[b] - MT[a]);
    P[0] = sc * mix(MT[a + 1], MT[b + 1], u); P[1] = sc * mix(MT[a + 2], MT[b + 2], u);
  }

  /* ---- the score ---- */
  function render() {
    let seed = 0x9e3779b9; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
    const L = new Float32Array(N), Rr = new Float32Array(N);
    const KICK = [], SNARE = [];
    const kick = (bar, beat) => KICK.push(bar * BAR + beat * BT), snare = (bar, beat) => SNARE.push(bar * BAR + beat * BT);
    kick(1, 0); kick(1, 2); kick(1, 3.5);
    for (let b = 2; b <= 10; b++) { kick(b, 0); kick(b, 1.5); snare(b, 2); if (b % 2) kick(b, 3.5); }
    kick(11, 0);
    // saccades: the pupil jumps on the eighths through the eye bars
    const GZ = []; for (let i = 0; i < 80; i++) GZ.push([(rnd() * 2 - 1) * 0.75, (rnd() * 2 - 1) * 0.8]);
    let ph = 0, kph = 0, nx = 0, ny = 0, hx = 0, hy = 0, hpx = 0, hpy = 0;
    const A = [0, 0], B = [0, 0];
    for (let i = 0; i < N; i++) {
      const t = i / SR, bar = Math.floor(t / BAR), bt = t / BT, beat = bt - bar * 4;
      const root = ROOT[(Math.max(0, bar - 2)) % 4];
      // the shape for this bar
      let f0 = 55, x = 0, y = 0;
      const tk = t - KICK.reduce((m, k) => (k <= t ? k : m), -9), hit = Math.exp(-tk / 0.1), pump = 1 + 0.2 * hit, km = 1 + 4 * Math.exp(-tk / 0.03);
      if (bar < 2) { // the void: a resting point, then a hum
        const r = bar < 1 ? 0.02 * ease((t - 1.2) / 1.2) : Math.max(mix(0.02, 0.09, ease((t - BAR) / BAR)), bar >= 1 ? 0.8 * Math.exp(-tk / 0.22) : 0);
        circle(r, ph); x = P[0]; y = P[1];
      } else if (bar < 4) { // the O
        f0 = root; const r = mix(0.09, 0.62, ease((t - 2 * BAR) / BT)) * pump;
        ocross(r, ph); x = P[0]; y = P[1];
        if (bar === 3 && beat >= 3) { // the O opens into the eye
          const m = ease(beat - 3); A[0] = x; A[1] = y; eye(ph, 1, 0, 0, 1, 0); x = mix(A[0], P[0], m); y = mix(A[1], P[1], m);
        }
      } else if (bar < 11) { // the eye
        f0 = root;
        const e8 = Math.floor(bt * 2), sac = ease((bt * 2 - e8) / 0.08), g0 = GZ[(e8 + 79) % 80], g1 = GZ[e8 % 80];
        const gx = mix(g0[0], g1[0], sac), gy = mix(g0[1], g1[1], sac);
        let open = 1;
        const ts = t - SNARE.reduce((m, k) => (k <= t ? k : m), -9); if (ts < 0.25) open = 1 - 0.9 * Math.sin(Math.PI * ts / 0.25);
        if (bar === 6) open *= 0.55 + 0.45 * Math.cos(TAU * t / (BT / 2));             // wub in eighths
        if (bar === 7) open *= 0.55 + 0.45 * Math.cos(TAU * t / (beat < 2 ? BT / 3 : BT / 4)); // triplets, then sixteenths
        const n = bar === 8 ? Math.min(10, 2 + 2 * Math.floor(beat)) + (beat >= 3 ? 2 : 0) : bar === 9 ? 12 : 0;
        if (bar >= 8) f0 = root / 2; // an octave down when the lines arrive
        eye(ph, open, gx, gy, 1, n); x = P[0] * pump; y = P[1] * pump;
        if (bar === 9) { // the eye becomes the word, and back
          const m = ease((beat - 0.25) / 0.75) * (1 - ease((beat - 3) / 1));
          A[0] = x; A[1] = y; mark(ph, pump); x = mix(A[0], P[0], m); y = mix(A[1], P[1], m);
          f0 = root;
        }
        if (bar === 10) { // back to the eye; the pupil dilates until it is the O
          const d = ease(beat / 4); eye(ph, 1, gx * (1 - d), gy * (1 - d), 1 + 4.5 * d, 0); x = P[0] * pump; y = P[1] * pump;
          ocross(0.62, ph); x = mix(x, P[0], ease((beat - 3) / 1)); y = mix(y, P[1], ease((beat - 3) / 1));
          f0 = root;
        }
      } else { // the O closes to the point, the point goes still
        const u = ease((t - 11 * BAR) / (2 * BT)), r = mix(0.62, 0.02, u) * pump * (1 - ease((t - 11 * BAR - 2 * BT) / (0.5 * BT)));
        ocross(r, ph); A[0] = P[0]; A[1] = P[1];
        circle(r, ph); x = mix(A[0], P[0], u); y = mix(A[1], P[1], u);
        f0 = 55;
      }
      // kick: the shape itself is struck; it is drawn five times faster, falling to the note in 30 ms, and swells
      ph = (ph + f0 * (bar >= 1 ? km : 1) / SR) % 1;
      // snare: a burst of grain around the shape; hats: a tick of grain on the eighths
      nx += 0.35 * ((rnd() * 2 - 1) - nx); ny += 0.35 * ((rnd() * 2 - 1) - ny);
      const ts = t - SNARE.reduce((m, k) => (k <= t ? k : m), -9);
      if (ts >= 0 && ts < 0.5) { const an = 0.32 * Math.exp(-ts / 0.09); x += an * nx; y += an * ny; }
      if (bar >= 2 && bar < 11) {
        const th = (bt * 2) % 1 * BT / 2, wx = rnd() * 2 - 1, wy = rnd() * 2 - 1;
        hx = wx - hpx; hy = wy - hpy; hpx = wx; hpy = wy;
        const ah = 0.025 * Math.exp(-th / 0.012); x += ah * hx; y += ah * hy;
      }
      // the screen's edge: the beam pins softly at full deflection
      const sx = x, sy = y * YG, soft = v => { const a = Math.abs(v); return a < 0.9 ? v : Math.sign(v) * (0.9 + 0.1 * Math.tanh((a - 0.9) / 0.1)); };
      L[i] = soft(sx); Rr[i] = soft(sy);
    }
    return { L, R: Rr, SR, N, LEN, YG };
  }
  const API = { render, SR, BT, BAR, LEN, YG };
  if (typeof module !== 'undefined') module.exports = API; else root.NF_SCOPE = API;
})(this);
