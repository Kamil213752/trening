// ---- m.js ----
// E3 — silnik animacji 3D ćwiczeń. Matematyka: wektory, kwaterniony, macierze 4x4 (kolumnowe).
var E3 = (typeof window !== 'undefined' ? (window.E3 = window.E3 || {}) : (globalThis.E3 = globalThis.E3 || {}));
(function () {
  'use strict';
  const D2R = Math.PI / 180;
  const V = {
    add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
    sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
    madd: (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s],
    dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    len: (a) => Math.hypot(a[0], a[1], a[2]),
    dist: (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]),
    norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
    lerp: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
    // składowa a prostopadła do (jednostkowego) n
    perp: (a, n) => { const d = a[0] * n[0] + a[1] * n[1] + a[2] * n[2]; return [a[0] - n[0] * d, a[1] - n[1] * d, a[2] - n[2] * d]; },
    mx: (a) => [-a[0], a[1], a[2]]
  };
  // kwaternion [x,y,z,w]
  const Q = {
    id: () => [0, 0, 0, 1],
    axis(ax, deg) { const n = V.norm(ax), r = deg * D2R / 2, s = Math.sin(r); return [n[0] * s, n[1] * s, n[2] * s, Math.cos(r)]; },
    mul(a, b) {
      return [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
        a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
        a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
        a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
    },
    conj: (q) => [-q[0], -q[1], -q[2], q[3]],
    rot(q, v) {
      const x = q[0], y = q[1], z = q[2], w = q[3];
      const ux = y * v[2] - z * v[1], uy = z * v[0] - x * v[2], uz = x * v[1] - y * v[0];
      const vx = y * uz - z * uy, vy = z * ux - x * uz, vz = x * uy - y * ux;
      return [v[0] + 2 * (w * ux + vx), v[1] + 2 * (w * uy + vy), v[2] + 2 * (w * uz + vz)];
    },
    // kolejność: odchylenie (Y) * pochylenie (X) * przechylenie (Z)
    euler(px, yy, rz) { return Q.mul(Q.mul(Q.axis([0, 1, 0], yy || 0), Q.axis([1, 0, 0], px || 0)), Q.axis([0, 0, 1], rz || 0)); },
    // z kolumn macierzy obrotu (obrazy osi X, Y, Z)
    fromCols(c0, c1, c2) {
      const m00 = c0[0], m10 = c0[1], m20 = c0[2], m01 = c1[0], m11 = c1[1], m21 = c1[2], m02 = c2[0], m12 = c2[1], m22 = c2[2];
      const tr = m00 + m11 + m22; let x, y, z, w, s;
      if (tr > 0) { s = 0.5 / Math.sqrt(tr + 1); w = 0.25 / s; x = (m21 - m12) * s; y = (m02 - m20) * s; z = (m10 - m01) * s; }
      else if (m00 > m11 && m00 > m22) { s = 2 * Math.sqrt(1 + m00 - m11 - m22); w = (m21 - m12) / s; x = 0.25 * s; y = (m01 + m10) / s; z = (m02 + m20) / s; }
      else if (m11 > m22) { s = 2 * Math.sqrt(1 + m11 - m00 - m22); w = (m02 - m20) / s; x = (m01 + m10) / s; y = 0.25 * s; z = (m12 + m21) / s; }
      else { s = 2 * Math.sqrt(1 + m22 - m00 - m11); w = (m10 - m01) / s; x = (m02 + m20) / s; y = (m12 + m21) / s; z = 0.25 * s; }
      const l = Math.hypot(x, y, z, w) || 1; return [x / l, y / l, z / l, w / l];
    },
    // baza z dwóch wektorów: a -> oś A, b (ortogonalizowany) -> oś B; zwraca obrót mapujący bazę spoczynkową na bieżącą
    basis(a, b) { const A = V.norm(a), B = V.norm(V.perp(b, A)), C = V.cross(A, B); return [A, B, C]; },
    map(a0, b0, a1, b1) {
      const r = Q.basis(a0, b0), c = Q.basis(a1, b1);
      const q0 = Q.fromCols(r[0], r[1], r[2]), q1 = Q.fromCols(c[0], c[1], c[2]);
      return Q.mul(q1, Q.conj(q0));
    },
    slerp(a, b, t) {
      let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]; let bb = b;
      if (d < 0) { d = -d; bb = [-b[0], -b[1], -b[2], -b[3]]; }
      if (d > 0.9995) { const r = [a[0] + (bb[0] - a[0]) * t, a[1] + (bb[1] - a[1]) * t, a[2] + (bb[2] - a[2]) * t, a[3] + (bb[3] - a[3]) * t]; const l = Math.hypot(...r); return r.map((x) => x / l); }
      const th = Math.acos(d), s = Math.sin(th), wa = Math.sin((1 - t) * th) / s, wb = Math.sin(t * th) / s;
      return [a[0] * wa + bb[0] * wb, a[1] * wa + bb[1] * wb, a[2] * wa + bb[2] * wb, a[3] * wa + bb[3] * wb];
    },
    // obrót najkrótszą drogą z wektora a do b
    between(a, b) {
      const A = V.norm(a), B = V.norm(b), d = V.dot(A, B);
      if (d > 0.99999) return [0, 0, 0, 1];
      if (d < -0.99999) { let ax = V.cross([1, 0, 0], A); if (V.len(ax) < 1e-4) ax = V.cross([0, 1, 0], A); return Q.axis(ax, 180); }
      const c = V.cross(A, B); const q = [c[0], c[1], c[2], 1 + d]; const l = Math.hypot(...q); return q.map((x) => x / l);
    }
  };
  // macierze 4x4 kolumnowe (Float32Array)
  const M = {
    id() { const m = new Float32Array(16); m[0] = m[5] = m[10] = m[15] = 1; return m; },
    mul(a, b) {
      const o = new Float32Array(16);
      for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
        o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
      }
      return o;
    },
    persp(fovy, asp, n, f) {
      const t = 1 / Math.tan(fovy * D2R / 2), m = new Float32Array(16);
      m[0] = t / asp; m[5] = t; m[10] = (f + n) / (n - f); m[11] = -1; m[14] = 2 * f * n / (n - f); return m;
    },
    ortho(l, r, b, t, n, f) {
      const m = M.id(); m[0] = 2 / (r - l); m[5] = 2 / (t - b); m[10] = -2 / (f - n);
      m[12] = -(r + l) / (r - l); m[13] = -(t + b) / (t - b); m[14] = -(f + n) / (f - n); return m;
    },
    look(eye, at, up) {
      const z = V.norm(V.sub(eye, at)), x = V.norm(V.cross(up, z)), y = V.cross(z, x), m = M.id();
      m[0] = x[0]; m[4] = x[1]; m[8] = x[2]; m[1] = y[0]; m[5] = y[1]; m[9] = y[2]; m[2] = z[0]; m[6] = z[1]; m[10] = z[2];
      m[12] = -V.dot(x, eye); m[13] = -V.dot(y, eye); m[14] = -V.dot(z, eye); return m;
    },
    // obrót q, przesunięcie t, skala s (liczba lub [sx,sy,sz])
    qts(q, t, s) {
      const x = q[0], y = q[1], z = q[2], w = q[3]; const sx = s == null ? 1 : (s.length ? s[0] : s), sy = s == null ? 1 : (s.length ? s[1] : s), sz = s == null ? 1 : (s.length ? s[2] : s);
      const m = new Float32Array(16);
      m[0] = (1 - 2 * (y * y + z * z)) * sx; m[1] = 2 * (x * y + z * w) * sx; m[2] = 2 * (x * z - y * w) * sx;
      m[4] = 2 * (x * y - z * w) * sy; m[5] = (1 - 2 * (x * x + z * z)) * sy; m[6] = 2 * (y * z + x * w) * sy;
      m[8] = 2 * (x * z + y * w) * sz; m[9] = 2 * (y * z - x * w) * sz; m[10] = (1 - 2 * (x * x + y * y)) * sz;
      m[12] = t[0]; m[13] = t[1]; m[14] = t[2]; m[15] = 1; return m;
    },
    xf(m, p) { return [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]]; }
  };
  const ease = {
    io: (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
    s: (t) => t * t * (3 - 2 * t),
    sine: (t) => 0.5 - 0.5 * Math.cos(Math.PI * t),
    lin: (t) => t,
    mj: (t) => t * t * t * (10 - 15 * t + 6 * t * t) // najmniejsze szarpnięcie: tak porusza się człowiek
  };
  const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  E3.V = V; E3.Q = Q; E3.M = M; E3.ease = ease; E3.sstep = sstep; E3.clamp = clamp; E3.D2R = D2R;
})();

;
// ---- skel.js ----
// E3 — szkielet, kinematyka (FK + IK dwuczłonowe) i rozwiązywanie póz.
// Jednostki: cm i stopnie. Oś Y w górę, Z do przodu (tam patrzy postać), X w lewo postaci.
(function () {
  'use strict';
  const { V, Q } = E3;
  // [nazwa, rodzic, pozycja spoczynkowa]
  const J = [
    ['pelvis', -1, [0, 94.07, 1.07]],
    ['spine', 0, [0, 102.59, -2.13]],
    ['chest', 1, [0, 114.76, -2.09]],
    ['neck', 2, [0, 149.43, 1.88]],
    ['head', 3, [0, 159.1, 5.32]],
    ['clavL', 2, [2.29, 141.95, 2.99]],
    ['shL', 5, [20.17, 139.04, 2.52]],
    ['elL', 6, [37.02, 120.01, 2.29]],
    ['wrL', 7, [50.44, 107.21, 21.34]],
    ['clavR', 2, [-2.29, 141.95, 2.99]],
    ['shR', 9, [-20.17, 139.04, 2.52]],
    ['elR', 10, [-37.02, 120.01, 2.29]],
    ['wrR', 11, [-50.44, 107.21, 21.34]],
    ['hipL', 0, [10.89, 93.44, 0]],
    ['knL', 13, [14.76, 51.2, 3.43]],
    ['anL', 14, [19.75, 7.18, 2.25]],
    ['hipR', 0, [-10.89, 93.44, 0]],
    ['knR', 16, [-14.76, 51.2, 3.43]],
    ['anR', 17, [-19.75, 7.18, 2.25]],
    ['toeL', 15, [20.57, 1.5, 15.79]],
    ['toeR', 18, [-20.57, 1.5, 15.79]]
  ];
  const NJ = J.length, IX = {}; J.forEach((j, i) => { IX[j[0]] = i; });
  const REST = J.map((j) => j[2]);
  const GRIP_F = 10.51, GRIP_N = 2.71, PALM_F = 7.0, PALM_N = 6.2; // PALM: punkt styku dłoni z podłożem (skóra wnętrza dłoni u nasady palców) // chwyt pięści i środek dłoni względem nadgarstka (z siatki)
  const HAND0 = {"L": {"F": [0.4307, -0.472, 0.7692], "N": [-0.7478, -0.6638, 0.0113]}, "R": {"F": [-0.4307, -0.472, 0.7692], "N": [0.7478, -0.6638, 0.0113]}};
  const BALL = { L: [20.57, 1, 15.79], R: [-20.57, 1, 15.79] };
  const LIMB = {};
  function limb(side, r, m, e, v0) {
    const a = V.dist(REST[r], REST[m]), b = V.dist(REST[m], REST[e]);
    const u0 = V.norm(V.sub(REST[e], REST[r]));
    const vp = V.perp(V.sub(REST[m], REST[r]), u0);
    const h0 = V.len(vp) > 0.5 ? V.norm(V.cross(u0, V.norm(vp))) : V.norm(V.cross(u0, v0));
    const bv0 = V.len(vp) > 0.5 ? V.norm(vp) : V.norm(V.cross(h0, u0));
    return { r, m, e, a, b, d0u: V.norm(V.sub(REST[m], REST[r])), d0l: V.norm(V.sub(REST[e], REST[m])), h0, side, u0, bv0 };
  }
  LIMB.aL = limb(1, IX.shL, IX.elL, IX.wrL, [0, 0, -1]);
  LIMB.aR = limb(-1, IX.shR, IX.elR, IX.wrR, [0, 0, -1]);
  LIMB.lL = limb(1, IX.hipL, IX.knL, IX.anL, [0, 0, 1]);
  LIMB.lR = limb(-1, IX.hipR, IX.knR, IX.anR, [0, 0, 1]);

  const qs = (t) => t ? Q.euler(t[0] || 0, t[2] || 0, -(t[1] || 0)) : Q.id(); // [zgięcie, skłon w lewo(+), skręt w lewo(+)]

  // dwuczłonowe IK: korzeń S, cel T, kierunek bieguna pole -> {E, u, v}
  function ik2(S, T, a, b, pole, fallback) {
    let d = V.dist(S, T); const u = d > 1e-6 ? V.norm(V.sub(T, S)) : [0, -1, 0];
    const dmax = (a + b) * 0.9985, dmin = Math.abs(a - b) + 1;
    d = Math.max(dmin, Math.min(dmax, d));
    let v = V.perp(pole, u); if (V.len(v) < 1e-3) v = V.perp(fallback, u); if (V.len(v) < 1e-3) v = V.perp([0, 0, 1], u);
    v = V.norm(v);
    const ca = (a * a + d * d - b * b) / (2 * a * d), al = Math.acos(Math.max(-1, Math.min(1, ca)));
    const E = V.add(S, V.add(V.mul(u, a * Math.cos(al)), V.mul(v, a * Math.sin(al))));
    const W = V.add(S, V.mul(u, d));
    return { E, W, u, v };
  }
  // łagodne dojście do wyprostu: staw nie "strzela", a brakujące 1-3 cm daje wysunięcie barku (biodra) w stronę celu
  function reach(S, T, a, b) {
    const L = a + b, d = V.dist(S, T), k = L > 70 ? 0.992 : 0.985, ds = k * L, w = (0.9985 - k) * L; // nogi (dłuższe) prostują się pełniej niż ręce
    if (d <= ds) return S;
    const miss = d - (ds + w * (1 - Math.exp(-(d - ds) / w))); return V.add(S, V.mul(V.norm(V.sub(T, S)), 3 * Math.tanh(miss / 3)));
  }
  const ik2s = (S, T, a, b, pole, fb) => { if (E3.SK && E3.SK.HARD) return Object.assign(ik2(S, T, a, b, pole, fb), { S }); const S2 = reach(S, T, a, b), d = V.dist(S2, T), L = a + b, k = L > 70 ? 0.992 : 0.985, ds = k * L, w = (0.9985 - k) * L; return Object.assign(ik2(S2, d <= ds ? T : V.add(S2, V.mul(V.norm(V.sub(T, S2)), ds + w * (1 - Math.exp(-(d - ds) / w)))), a, b, pole, fb), { S: S2 }); };
  // obroty kości kończyny z pozycji stawów
  function limbRot(L, S, E, W, u, v) {
    const h = V.norm(V.cross(u, v));
    const du = V.norm(V.sub(E, S)), dl = V.norm(V.sub(W, E));
    return { ru: Q.map(L.d0u, L.h0, du, h), rl: Q.map(L.d0l, L.h0, dl, h), h };
  }
  function swingPole(L, u, G0) {
    const ul = Q.rot(Q.conj(G0), u), a = L.u0;
    const c = V.cross(a, ul), sn = V.len(c), cs = V.dot(a, ul);
    const q = sn < 1e-6 ? (cs > 0 ? Q.id() : Q.axis(V.norm(V.perp([0, 0, 1], a)), 180)) : Q.axis(V.mul(c, 1 / sn), Math.atan2(sn, cs) * 180 / Math.PI);
    return Q.rot(G0, Q.rot(q, L.bv0));
  }
  // kierunek zgięcia przy prawie prostym stawie: płynne przejście z rzeczywistego na biegun
  function bendDir(v, pv, a) {
    const lv = V.len(v), lim = 0.22 * a;
    if (lv >= lim) return V.norm(v);
    if (V.len(pv) < 1e-6) return lv > 1e-9 ? V.norm(v) : [0, 0, 1];
    const t = lv / lim, sm = t * t * (3 - 2 * t);
    let r = V.add(V.mul(V.norm(pv), 1 - sm), V.mul(lv > 1e-9 ? V.norm(v) : V.norm(pv), sm));
    if (V.len(r) < 1e-6) r = pv;
    return V.norm(r);
  }
  function sideOf(k) { return k.endsWith('L') ? 1 : -1; }
  const swapLR = (j) => (j.endsWith('L') ? j.slice(0, -1) + 'R' : j.endsWith('R') ? j.slice(0, -1) + 'L' : j);
  function mirrorSpec(s) {
    if (!s) return s; const o = {};
    for (const k in s) {
      const v = s[k];
      if (Array.isArray(v) && v.length === 3 && typeof v[0] === 'number' && k !== 'rel') o[k] = [-v[0], v[1], v[2]];
      else if (v && typeof v === 'object' && !Array.isArray(v) && v.j) o[k] = Object.assign({}, v, { j: swapLR(v.j), o: v.o ? [-v.o[0], v.o[1], v.o[2]] : v.o });
      else if (k === 'fy' || k === 'fr') o[k] = -v; else if (k === 'fq' && Array.isArray(v)) o[k] = [v[0], -v[1], -v[2], v[3]]; else o[k] = v;
    }
    return o;
  }
  // przekształć wektor z układu lokalnego (rel: 'c' klatka, 'p' miednica, 'w' świat)
  function relv(pose, out, rel, v, isPoint) {
    if (v && typeof v === 'object' && !Array.isArray(v)) { // {j: staw, o: przesunięcie, r: układ przesunięcia ('c','p' lub nazwa stawu)}
      let o = v.o || [0, 0, 0];
      if (v.r && v.r !== 'w') o = Q.rot(out.G[v.r === 'c' ? IX.chest : v.r === 'p' ? IX.pelvis : IX[v.r]], o);
      return isPoint ? V.add(out.P[IX[v.j]], o) : o;
    }
    if (!rel || rel === 'w') return v;
    const j = rel === 'c' ? IX.chest : IX.pelvis;
    const r = Q.rot(out.G[j], v);
    return isPoint ? V.add(out.P[j], r) : r;
  }

  // Rozwiązanie pozy -> globalne obroty G[i] i pozycje P[i] stawów + dane dłoni/stóp
  function solve(pose) {
    const G = new Array(NJ), P = new Array(NJ);
    const out = { G, P, hand: {}, foot: {} };
    const R = pose.R || [0, 0, 0];
    if (pose.Rq) { const q = pose.Rq, l = Math.hypot(q[0], q[1], q[2], q[3]) || 1; G[0] = [q[0] / l, q[1] / l, q[2] / l, q[3] / l]; } else G[0] = Q.euler(R[0], R[1], -(R[2] || 0)); P[0] = pose.P || REST[0];
    const fk = (i, lq) => { const p = J[i][1]; G[i] = Q.mul(G[p], lq); P[i] = V.add(P[p], Q.rot(G[p], V.sub(REST[i], REST[p]))); };
    fk(IX.spine, qs(pose.S)); fk(IX.chest, qs(pose.C)); fk(IX.neck, qs(pose.N)); fk(IX.head, qs(pose.H));
    const sc = pose.sc || [0, 0];
    const scL = pose.scL || sc, scR = pose.scR || sc;
    fk(IX.clavL, Q.mul(Q.axis([0, 1, 0], -(scL[1] || 0)), Q.axis([0, 0, 1], scL[0] || 0)));
    fk(IX.clavR, Q.mul(Q.axis([0, 1, 0], (scR[1] || 0)), Q.axis([0, 0, 1], -(scR[0] || 0))));
    P[IX.shL] = V.add(P[IX.clavL], Q.rot(G[IX.clavL], V.sub(REST[IX.shL], REST[IX.clavL])));
    P[IX.shR] = V.add(P[IX.clavR], Q.rot(G[IX.clavR], V.sub(REST[IX.shR], REST[IX.clavR])));
    P[IX.hipL] = V.add(P[0], Q.rot(G[0], V.sub(REST[IX.hipL], REST[0])));
    P[IX.hipR] = V.add(P[0], Q.rot(G[0], V.sub(REST[IX.hipR], REST[0])));
    const chestL = Q.rot(G[IX.chest], [1, 0, 0]), chestF = Q.rot(G[IX.chest], [0, 0, 1]), chestU = Q.rot(G[IX.chest], [0, 1, 0]);
    const pelF = Q.rot(G[0], [0, 0, 1]), pelU = Q.rot(G[0], [0, 1, 0]);
    for (const k of ['lL', 'lR']) {
      let s = pose[k] || (pose.l ? (k === 'lL' ? pose.l : mirrorSpec(pose.l)) : null);
      solveLeg(k, s || {}, out, pose, pelF, pelU);
      // palce: zgięcie w stawach śródstopno-palcowych (tp > 0 = palce w górę względem stopy)
      const an = IX['an' + k[1]], ti = IX['toe' + k[1]];
      const tp = Math.max(-20, Math.min(80, out.foot[k[1]].tp || 0));
      G[ti] = Q.mul(G[an], Q.axis([1, 0, 0], -tp)); P[ti] = V.add(P[an], Q.rot(G[an], V.sub(REST[ti], REST[an])));
    }
    for (const k of ['aL', 'aR']) {
      let s = pose[k] || (pose.a ? (k === 'aL' ? pose.a : mirrorSpec(pose.a)) : null);
      solveArm(k, s || {}, out, pose, chestL, chestF, chestU);
    }
    return out;
  }

  function solveArm(k, s, out, pose, chestL, chestF, chestU) {
    const L = LIMB[k], side = L.side, G = out.G, P = out.P;
    const S = P[L.r];
    const defPole = V.norm(V.add(V.mul(chestF, -1), V.add(V.mul(chestL, 0.35 * side), V.mul(chestU, -0.3))));
    let pole = s.pole ? relv(pose, out, s.rel, s.pole) : defPole;
    if (s.sw) { const tg = s.p || s.g || s.w; if (tg) pole = Q.rot(Q.axis(V.norm(V.sub(relv(pose, out, s.rel, tg, true), S)), s.sw * side), pole); } // obrót łokcia wokół osi bark–dłoń (dłoń zostaje w miejscu)
    let W, F = null, N = null, style = 'flat', gp = null;
    const restN = [-side, 0, 0];
    if (s.p) { // dłoń płasko: punkt dłoni, kierunek palców, normalna dłoni (w stronę podłoża)
      const p = relv(pose, out, s.rel, s.p, true).slice(); if (s.fl != null) p[1] = s.fl; F = V.norm(relv(pose, out, s.rel, s.f || [0, 0, 1]));
      N = V.norm(V.perp(relv(pose, out, s.rel, s.n || [0, -1, 0]), F));
      W = V.sub(V.sub(p, V.mul(F, PALM_F)), V.mul(N, PALM_N)); style = s.h || 'flat';
    } else if (s.g) { // chwyt: oś drążka przechodzi przez pięść (w otworze zaciśniętych palców)
      gp = relv(pose, out, s.rel, s.g, true).slice(); if (s.fl != null) gp[1] = s.fl;
      style = s.h || 'fist';
      W = V.sub(gp, V.mul(V.norm(V.sub(gp, S)), 8.0));
      let best = 1e9, bW = W, step = 1, d = [0, 0, 0]; // dojście pięścią do uchwytu: krok maleje, gdy błąd rośnie (pewna zbieżność przy prostej i mocno zgiętej ręce)
      for (let it = 0; it < 14; it++) {
        const r = ik2s(S, W, L.a, L.b, pole, defPole);
        setArm(k, L, out, r.S, r.E, r.W, r.u, r.v);
        finishHand(k, s, out, pose, style, gp, chestL, restN);
        const h = out.hand[k[1]], c = V.add(V.add(r.W, V.mul(h.F, GRIP_F)), V.mul(h.N, GRIP_N)), e = V.sub(c, gp), l = V.len(e);
        if (l < best) { best = l; bW = W; d = e; if (l < 0.03) break; } else step *= 0.5;
        if (it === 12) { step = 0; } W = V.sub(bW, V.mul(d, step));
      }
      return;
    } else if (s.w) { W = relv(pose, out, s.rel, s.w, true).slice(); if (s.fl != null) W[1] = s.fl; style = s.h || 'flat'; }
    else { // kinematyka prosta: kierunek ramienia d i przedramienia fd
      const d = V.norm(relv(pose, out, s.rel, s.d || [0.12 * side, -1, 0]));
      const fd = V.norm(relv(pose, out, s.rel, s.fd || s.d || [0.1 * side, -1, 0.15]));
      const E = V.add(S, V.mul(d, L.a)); W = V.add(E, V.mul(fd, L.b));
      const u = V.norm(V.sub(W, S));
      const pp = s.pole ? pole : swingPole(L, u, G[IX.chest]);
      let v = bendDir(V.perp(V.sub(E, S), u), V.perp(pp, u), L.a), E2 = E;
      if (s.sw) { const q = Q.axis(u, s.sw * side); v = Q.rot(q, v); E2 = V.add(S, Q.rot(q, V.sub(E, S))); }
      setArm(k, L, out, S, E2, W, u, v);
      style = s.h || 'flat';
      finishHand(k, s, out, pose, style, null, chestL, restN);
      return;
    }
    const r = ik2s(S, W, L.a, L.b, pole, defPole);
    setArm(k, L, out, r.S, r.E, r.W, r.u, r.v);
    finishHand(k, s, out, pose, style, gp, chestL, restN, F, N);
  }
  function setArm(k, L, out, S, E, W, u, v) {
    const lr = limbRot(L, S, E, W, u, v);
    out.G[L.r] = lr.ru; out.G[L.m] = lr.rl; out.P[L.r] = S; out.P[L.m] = E; out.P[L.e] = W; (out.hinge = out.hinge || {})[k] = lr.h;
  }
  // anatomiczny zakres skrętu przedramienia (pronacja/supinacja względem zawiasu łokcia): miękkie ograniczenie,
  // aktywne tylko przy zgiętym łokciu (przy prostym ręka obraca się cała w barku)
  const TW0 = 80, TWL = 112;
  function twistLimit(k, out, F, N, side) {
    const L = LIMB[k], h = out.hinge && out.hinge[k]; if (!h) return N;
    const P = out.P, u = V.norm(V.sub(P[L.m], P[L.r])), f = V.norm(V.sub(P[L.e], P[L.m]));
    const bend = Math.acos(Math.max(-1, Math.min(1, V.dot(u, f)))) * 180 / Math.PI; if (bend < 18) return N;
    const Nneu = V.norm(V.perp(V.mul(h, -side), F)), Npro = V.norm(V.cross(V.mul(Nneu, -side), F)); // jak w QA: Npro = h × F
    if (!(V.len(Nneu) > 0.5)) return N;
    const g = Math.atan2(V.dot(N, Npro), V.dot(N, Nneu)) * 180 / Math.PI, ag = Math.abs(g); if (ag <= TW0) return N;
    const gl = Math.sign(g) * (TW0 + (TWL - TW0) * Math.tanh((ag - TW0) / (TWL - TW0)));
    const wf = Math.max(0, Math.min(1, (179 - ag) / 9)), w = (bend >= 42 ? 1 : ((bend - 18) / 24) ** 2 * (3 - 2 * (bend - 18) / 24)) * wf * wf * (3 - 2 * wf); // przy obrocie bliskim 180° znak jest niejednoznaczny: bez ograniczenia zamiast przeskoku
    const gg = (g + (gl - g) * w) * Math.PI / 180;
    return V.norm(V.add(V.mul(Nneu, Math.cos(gg)), V.mul(Npro, Math.sin(gg))));
  }
  function finishHand(k, s, out, pose, style, gp, chestL, restN, F0, N0) {
    const L = LIMB[k], side = L.side, G = out.G, P = out.P, W = P[L.e];
    let F = F0, N = N0;
    const fore = V.norm(V.sub(W, P[L.m]));
    if (!F) {
      if (s.hf) F = V.norm(relv(pose, out, s.rel, s.hf));
      else F = fore;
    }
    if (!N) {
      const chestF = Q.rot(G[IX.chest], [0, 0, 1]), chestU = Q.rot(G[IX.chest], [0, 1, 0]);
      let B = s.bar ? V.norm(relv(pose, out, s.rel, s.bar)) : chestL;
      if (!s.bar) { // ręka w bok (przedramię wzdłuż osi barków): oś chwytu płynnie przechodzi na przód-tył, bez osobliwości
        const kk = side * V.dot(F, chestL); if (kk > 0.45) { const t = Math.min(1, (kk - 0.45) / 0.45), sm = t * t * (3 - 2 * t); B = V.norm(V.add(V.mul(chestL, 1 - sm), V.mul(chestF, -side * sm))); }
      }
      if (V.dot(B, chestL) < 0 && !(V.dot(B, V.mul(chestF, -side)) > 0.5)) B = V.mul(B, -1);
      let Np = V.perp(V.cross(B, F), F);
      if (V.len(Np) < 1e-3) Np = V.perp(V.cross(chestL, F), F);
      if (V.len(Np) < 1e-3) Np = V.perp([0, 0, -1], F);
      Np = V.norm(Np);
      let Nn = V.perp(V.mul(chestL, -side), F);
      Nn = V.len(Nn) < 1e-3 ? V.norm(V.mul(V.cross(F, Np), -side)) : V.norm(Nn);
      const gt = s.grip || (gp ? 'pro' : 'neu');
      const fkArm = s.gsem === 'el' && !gp && s.p === undefined && s.g === undefined && s.w === undefined && !s.bar && out.hinge && out.hinge[k];
      if (s.hn) N = V.norm(V.perp(relv(pose, out, s.rel, s.hn), F));
      else if (fkArm) {
        const h = out.hinge[k], t = (gt === 'pro' ? 90 : gt === 'sup' ? -90 : (s.ga || 0)) * Math.PI / 180;
        const Nneu = V.mul(h, -side), Npro = V.cross(h, F);
        N = V.perp(V.add(V.mul(Nneu, Math.cos(t)), V.mul(Npro, Math.sin(t))), F);
        N = V.len(N) > 1e-6 ? V.norm(N) : Np;
      }
      else if (gt === 'pro') N = Np;
      else if (gt === 'sup') N = V.mul(Np, -1);
      else { // neutralny (dłonie do siebie); ga: +90 = nachwyt, -90 = podchwyt
        const t = (s.ga || 0) * Math.PI / 180;
        N = V.norm(V.add(V.mul(Nn, Math.cos(t)), V.mul(Np, Math.sin(t))));
      }
      N = twistLimit(k, out, F, N, side);
    }
    G[L.e] = Q.map(HAND0[k[1]].F, HAND0[k[1]].N, F, N);
    const center = style === 'fist' ? V.add(V.add(W, V.mul(F, GRIP_F)), V.mul(N, GRIP_N)) : V.add(W, V.mul(F, PALM_F));
    out.hand[k[1]] = { style, F, N, B: V.cross(N, F), c: center, W, gp }; // c = rzeczywisty punkt chwytu (rekwizyt nie "wisi" przy celu poza zasięgiem)
  }

  function solveLeg(k, s, out, pose, pelF, pelU) {
    const L = LIMB[k], side = L.side, G = out.G, P = out.P, S = P[L.r];
    const upright = Math.abs(pelU[1]) > 0.6;
    const hd = upright ? pelF : V.mul(pelU, -1);
    const heading = Math.atan2(hd[0], hd[2]) * 180 / Math.PI;
    const defPole = V.norm(V.add(pelF, V.mul(Q.rot(G[0], [1, 0, 0]), 0.12 * side)));
    let pole = s.pole ? relv(pose, out, s.rel, s.pole) : defPole;
    if (s.sw && (s.b || s.a)) pole = Q.rot(Q.axis(V.norm(V.sub(relv(pose, out, s.rel, s.b || s.a, true), S)), s.sw * side), pole); // obrót kolana wokół osi biodro–stopa
    let A, Rf = null, tp = s.tp || 0, fkPole = null;
    const fy = s.fy != null ? s.fy : heading + 7 * side;
    if (s.b) { // kontakt przodostopia: punkt, odchylenie stopy, uniesienie pięty
      const ball = relv(pose, out, s.rel, s.b, true).slice(); if (s.fl != null) ball[1] = s.fl;
      if (s.fq) { const q = s.fq, l = Math.hypot(q[0], q[1], q[2], q[3]) || 1; Rf = [q[0] / l, q[1] / l, q[2] / l, q[3] / l]; }
      else { Rf = Q.mul(Q.axis([0, 1, 0], fy), Q.axis([1, 0, 0], s.hr || 0)); if (s.fr) Rf = Q.mul(Rf, Q.axis([0, 0, 1], s.fr)); }
      A = V.add(ball, Q.rot(Rf, V.sub(REST[L.e], BALL[k[1]])));
      if (s.tp == null) tp = Math.max(0, s.hr || 0);
    } else if (s.a) {
      A = relv(pose, out, s.rel, s.a, true).slice(); if (s.fl != null) A[1] = s.fl;
    } else {
      const d = V.norm(relv(pose, out, s.rel, s.d || [0, -1, 0]));
      const sd = V.norm(relv(pose, out, s.rel, s.sd || s.d || [0, -1, 0]));
      const E = V.add(S, V.mul(d, L.a)); A = V.add(E, V.mul(sd, L.b));
      const u = V.norm(V.sub(A, S)); const pp = s.pole ? pole : swingPole(L, u, G[0]);
      fkPole = bendDir(V.perp(V.sub(E, S), u), V.perp(pp, u), L.a); if (s.sw) fkPole = Q.rot(Q.axis(u, s.sw * side), fkPole);
    }
    const r = fkPole ? ik2(S, A, L.a, L.b, fkPole, defPole) : ik2s(S, A, L.a, L.b, pole, defPole);
    if (r.S) P[L.r] = r.S; const lr = limbRot(L, r.S || S, r.E, r.W, r.u, r.v);
    G[L.r] = lr.ru; G[L.m] = lr.rl; P[L.m] = r.E; P[L.e] = r.W;
    if (s.fq) { const q = s.fq, l = Math.hypot(q[0], q[1], q[2], q[3]) || 1; Rf = [q[0] / l, q[1] / l, q[2] / l, q[3] / l]; }
    if (!Rf) {
      const nearFloor = (s.ft === 'flat') || (!s.ft && s.ak == null && upright && A[1] < (s.floor || 0) + 12);
      if (nearFloor) {
        Rf = Q.axis([0, 1, 0], fy);
        if (s.fp) Rf = Q.mul(Rf, Q.axis([1, 0, 0], -s.fp));
      } else if (s.ft === 'abs') {
        Rf = Q.mul(Q.axis([0, 1, 0], fy), Q.axis([1, 0, 0], -(s.fp || 0)));
      } else {
        Rf = Q.mul(G[L.m], Q.axis([1, 0, 0], -(s.ak != null ? s.ak : 0)));
        if (s.fr) Rf = Q.mul(Rf, Q.axis([0, 0, 1], s.fr));
      }
    }
    G[L.e] = Rf;
    out.foot[k[1]] = { A: r.W, ball: V.add(r.W, Q.rot(Rf, V.sub(BALL[k[1]], REST[L.e]))), tp, v: r.v };
  }

  // Macierze skórowania (kolumnowe, 16 liczb na kość): T(P) * R(G) * T(-rest)
  function skinMats(sol, arr) {
    const out = arr || new Float32Array(NJ * 16);
    for (let i = 0; i < NJ; i++) {
      const q = sol.G[i], p = sol.P[i], r = REST[i];
      const x = q[0], y = q[1], z = q[2], w = q[3];
      const m00 = 1 - 2 * (y * y + z * z), m10 = 2 * (x * y + z * w), m20 = 2 * (x * z - y * w);
      const m01 = 2 * (x * y - z * w), m11 = 1 - 2 * (x * x + z * z), m21 = 2 * (y * z + x * w);
      const m02 = 2 * (x * z + y * w), m12 = 2 * (y * z - x * w), m22 = 1 - 2 * (x * x + y * y);
      const o = i * 16;
      out[o] = m00; out[o + 1] = m10; out[o + 2] = m20; out[o + 3] = 0;
      out[o + 4] = m01; out[o + 5] = m11; out[o + 6] = m21; out[o + 7] = 0;
      out[o + 8] = m02; out[o + 9] = m12; out[o + 10] = m22; out[o + 11] = 0;
      out[o + 12] = p[0] - (m00 * r[0] + m01 * r[1] + m02 * r[2]);
      out[o + 13] = p[1] - (m10 * r[0] + m11 * r[1] + m12 * r[2]);
      out[o + 14] = p[2] - (m20 * r[0] + m21 * r[1] + m22 * r[2]);
      out[o + 15] = 1;
    }
    return out;
  }
  // kości jako kwaterniony dualne (rotacja q, część dualna d) — do mieszania w shaderze
  function skinDQ(sol, o) {
    o = o || { q: new Float32Array(NJ * 4), d: new Float32Array(NJ * 4) };
    for (let i = 0; i < NJ; i++) {
      const q = sol.G[i], t = V.sub(sol.P[i], Q.rot(q, REST[i]));
      o.q.set(q, i * 4);
      o.d.set([0.5 * (t[0] * q[3] + t[1] * q[2] - t[2] * q[1]), 0.5 * (-t[0] * q[2] + t[1] * q[3] + t[2] * q[0]), 0.5 * (t[0] * q[1] - t[1] * q[0] + t[2] * q[3]), -0.5 * (t[0] * q[0] + t[1] * q[1] + t[2] * q[2])], i * 4);
    }
    return o;
  }
  // Miękki kontakt w zgięciach: płaszczyzna dwusieczna w biodrze, kolanie i łokciu. Wierzchołek, który przeszedłby
  // na drugą stronę (łydka w udo, udo w brzuch, przedramię w biceps), zostaje na płaszczyźnie — ciało się spłaszcza, nie przenika.
  // [kości bliższe], [kość dalsza], staw, punkt w stronę bliższą, punkt w stronę dalszą, strona (dla bioder: tylko własna połowa tułowia)
  const SOFT = [
    { a: [0, 1, 2], b: 13, j: 'hipL', p: ['pelvis', 'chest'], d: 'knL', side: 1 }, { a: [0, 1, 2], b: 16, j: 'hipR', p: ['pelvis', 'chest'], d: 'knR', side: -1 },
    { a: [13], b: 14, j: 'knL', p: 'hipL', d: 'anL', side: 0 }, { a: [16], b: 17, j: 'knR', p: 'hipR', d: 'anR', side: 0 },
    { a: [6], b: 7, j: 'elL', p: 'shL', d: 'wrL', side: 0 }, { a: [10], b: 11, j: 'elR', p: 'shR', d: 'wrR', side: 0 }
  ];
  function softPlanes(sol, J4, N4) {
    J4 = J4 || new Float32Array(24); N4 = N4 || new Float32Array(24);
    SOFT.forEach((s, i) => {
      const J = sol.P[IX[s.j]];
      const a = V.norm(Array.isArray(s.p) ? V.sub(sol.P[IX[s.p[1]]], sol.P[IX[s.p[0]]]) : V.sub(sol.P[IX[s.p]], J));
      const b = V.norm(V.sub(sol.P[IX[s.d]], J));
      const flex = Math.acos(Math.max(-1, Math.min(1, -V.dot(a, b)))) * 180 / Math.PI; // 0 = prosto
      const k0 = i < 2 ? 55 : 70, t = Math.max(0, Math.min(1, (flex - k0) / 40));
      const n = V.norm(V.sub(a, b));
      J4.set([J[0], J[1], J[2], t * t * (3 - 2 * t)], i * 4); N4.set([n[0], n[1], n[2], s.side], i * 4);
    });
    return { J4, N4 };
  }
  // poprawka jednego wierzchołka (to samo liczy shader): w = funkcja wagi kości, rx = x w pozie spoczynkowej
  function softFix(pl, p, w, rx) {
    for (let i = 0; i < SOFT.length; i++) {
      const k = pl.J4[i * 4 + 3]; if (k <= 0) continue;
      const s = SOFT[i]; let wa = 0; for (const x of s.a) wa += w(x); const wb = w(s.b);
      if (wa + wb < 0.75) continue;
      const prox = wa >= wb; if (prox && s.side && rx * s.side < -1.5) continue;
      const nx = pl.N4[i * 4], ny = pl.N4[i * 4 + 1], nz = pl.N4[i * 4 + 2];
      const d = (p[0] - pl.J4[i * 4]) * nx + (p[1] - pl.J4[i * 4 + 1]) * ny + (p[2] - pl.J4[i * 4 + 2]) * nz;
      const c = prox ? Math.max(0, 0.15 - d) : Math.min(0, -0.15 - d);
      if (c) { p[0] += nx * c * k; p[1] += ny * c * k; p[2] += nz * c * k; }
    }
    return p;
  }

  // punkt w układzie kości (współrzędne spoczynkowe -> pozowane)
  function at(sol, joint, restPoint) { const i = typeof joint === 'number' ? joint : IX[joint]; return V.add(sol.P[i], Q.rot(sol.G[i], V.sub(restPoint, REST[i]))); }

  // środek masy (frakcje masy segmentów)
  const SEG = [['pelvis', 'spine', 0.142], ['spine', 'chest', 0.139], ['chest', 'neck', 0.216], ['neck', null, 0.081],
    ['shL', 'elL', 0.028], ['elL', 'wrL', 0.016], ['wrL', null, 0.006], ['shR', 'elR', 0.028], ['elR', 'wrR', 0.016], ['wrR', null, 0.006],
    ['hipL', 'knL', 0.1], ['knL', 'anL', 0.0465], ['anL', null, 0.0145], ['hipR', 'knR', 0.1], ['knR', 'anR', 0.0465], ['anR', null, 0.0145]];
  function com(sol) {
    let c = [0, 0, 0], m = 0;
    for (const [a, b, f] of SEG) {
      let p;
      if (b) p = V.lerp(sol.P[IX[a]], sol.P[IX[b]], 0.45);
      else if (a === 'neck') p = at(sol, 'head', [0, 163, 1]);
      else if (a.startsWith('wr')) p = at(sol, a, [REST[IX[a]][0], REST[IX[a]][1] - 7, 0]);
      else p = at(sol, a, [REST[IX[a]][0], 4, REST[IX[a]][2] + 6]);
      c = V.add(c, V.mul(p, f)); m += f;
    }
    return V.mul(c, 1 / m);
  }
  // wagi skórowania: przednia część stopy (przed linią przodostopia) przechodzi płynnie na kość palców
  function toeSplit(pos, bj, bw, nv, ws) {
    for (let i = 0; i < nv; i++) {
      const y = pos[i * 3 + 1], z = pos[i * 3 + 2]; if (y > 9) continue;
      for (const sd of ['L', 'R']) {
        const an = IX['an' + sd], toe = IX['toe' + sd], bz = REST[toe][2];
        const t = Math.max(0, Math.min(1, (z - (bz - 2.2)) / 3.2)); if (t <= 0) continue;
        const sm = t * t * (3 - 2 * t);
        let ka = -1; for (let k = 0; k < 4; k++) if (Math.round(bj[i * 4 + k]) === an && bw[i * 4 + k] > 0) ka = k;
        if (ka < 0) continue;
        let kf = -1; for (let k = 0; k < 4; k++) if (bw[i * 4 + k] === 0 || Math.round(bj[i * 4 + k]) === toe) { kf = k; break; }
        if (kf < 0) { let mn = 1e9; for (let k = 0; k < 4; k++) if (k !== ka && bw[i * 4 + k] < mn) { mn = bw[i * 4 + k]; kf = k; } bw[i * 4 + ka] += bw[i * 4 + kf]; bw[i * 4 + kf] = 0; }
        const w = bw[i * 4 + ka], mv = ws === 255 ? Math.round(w * sm) : w * sm;
        bw[i * 4 + ka] = w - mv; bj[i * 4 + kf] = toe; bw[i * 4 + kf] = (bw[i * 4 + kf] || 0) + mv;
      }
    }
  }
  E3.SK = { J, IX, REST, NJ, BALL, LIMB, solve, skinMats, softPlanes, softFix, skinDQ, at, com, mirrorSpec, swapLR, toeSplit, PALM: [PALM_F, PALM_N], GRIP: [GRIP_F, GRIP_N] };
})();

;
// ---- body.js ----
// E3 — proceduralny model ciała (siatka w pozycji spoczynkowej) z mapą mięśni i wagami skórowania.
(function () {
  'use strict';
  const { V, sstep } = E3; const SK = E3.SK, IX = SK.IX, REST = SK.REST;
  const MUS = ['', 'chest', 'delt_f', 'delt_s', 'delt_r', 'biceps', 'triceps', 'forearm', 'lats', 'traps', 'serr', 'abs', 'obliq', 'erect', 'glutes', 'gmed', 'hipflex', 'quads', 'hams', 'adduct', 'calves', 'tib', 'neck'];
  const MID = {}; MUS.forEach((k, i) => { if (k) MID[k] = i; });
  const win = (x, a, b, s) => sstep(a - s, a + s, x) * (1 - sstep(b - s, b + s, x));
  const ad = (t, c) => { let d = (t - c) % 360; if (d > 180) d -= 360; if (d < -180) d += 360; return d; };
  const awin = (t, c, half, s) => { const d = Math.abs(ad(t, c)); return 1 - sstep(half - s, half + s, d); };
  const g2 = (dx, sx, dy, sy) => Math.exp(-(dx * dx) / (sx * sx) - (dy * dy) / (sy * sy));
  // interpolacja tablicy profilu [u, ...wartości] (Catmull-Rom)
  function prof(tab) {
    return function (u) {
      const n = tab.length; if (u <= tab[0][0]) return tab[0].slice(1); if (u >= tab[n - 1][0]) return tab[n - 1].slice(1);
      let i = 0; while (i < n - 2 && tab[i + 1][0] < u) i++;
      const p0 = tab[Math.max(0, i - 1)], p1 = tab[i], p2 = tab[i + 1], p3 = tab[Math.min(n - 1, i + 2)];
      const t = (u - p1[0]) / (p2[0] - p1[0]), t2 = t * t, t3 = t2 * t;
      const out = [];
      for (let k = 1; k < p1.length; k++) {
        const m1 = (p2[k] - p0[k]) / (p2[0] - p0[0] || 1) * (p2[0] - p1[0]), m2 = (p3[k] - p1[k]) / (p3[0] - p1[0] || 1) * (p2[0] - p1[0]);
        out.push((2 * t3 - 3 * t2 + 1) * p1[k] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2[k] + (t3 - t2) * m2);
      }
      return out;
    };
  }
  function Builder() { this.P = []; this.N = []; this.SKN = []; this.MU = []; this.GR = []; this.I = []; this.nv = 0; }
  // spec: us (pierścienie), m (segmenty), cen(u), fr(u)->{a,e1,e2}, rad(u,th)->[r1,r2] (r1 wzdłuż e1=przód, r2 wzdłuż e2=bok), ex (wykładnik), bump(u,th,x)
  // skin(u,th,p)->[b0,b1,w0], mus(u,th,p)->[[id,w]...], gr, cap0, cap1
  Builder.prototype.loft = function (sp) {
    const m = sp.m || 32, rings = [];
    const pts = (u, th, sc, off) => {
      const f = sp.fr(u), c = sp.cen(u), r = sp.rad(u, th);
      const tr = th * Math.PI / 180, ct = Math.cos(tr), st = Math.sin(tr), n = sp.ex ? sp.ex(u) : 2;
      const pc = Math.sign(ct) * Math.pow(Math.abs(ct), 2 / n), ps = Math.sign(st) * Math.pow(Math.abs(st), 2 / n);
      const r1 = Array.isArray(r[0]) ? (ct >= 0 ? r[0][0] : r[0][1]) : r[0];
      let rv = V.add(V.mul(f.e1, pc * r1), V.mul(f.e2, ps * r[1]));
      const b = sp.bump ? sp.bump(u, th, rv) : 0;
      if (b) rv = V.add(rv, V.mul(V.norm(rv), b));
      return V.add(V.add(c, V.mul(rv, sc)), V.mul(f.a, off));
    };
    const us = sp.us, K = 5;
    if (sp.cap0) for (let k = K; k >= 1; k--) { const ph = k / K * Math.PI / 2; rings.push({ u: us[0], sc: Math.max(0.03, Math.cos(ph)), off: -sp.cap0 * Math.sin(ph) }); }
    us.forEach((u) => rings.push({ u, sc: 1, off: 0 }));
    if (sp.cap1) for (let k = 1; k <= K; k++) { const ph = k / K * Math.PI / 2; rings.push({ u: us[us.length - 1], sc: Math.max(0.03, Math.cos(ph)), off: sp.cap1 * Math.sin(ph) }); }
    const base = this.nv;
    const f0 = sp.fr(us[Math.floor(us.length / 2)]);
    const flip = V.dot(V.cross(f0.a, f0.e2), f0.e1) < 0;
    for (const rg of rings) {
      for (let j = 0; j < m; j++) {
        const th = j / m * 360;
        const p = pts(rg.u, th, rg.sc, rg.off);
        this.P.push(p); this.N.push([0, 0, 0]);
        const sk = sp.skin(rg.u, th, p); this.SKN.push(sk);
        let mu = sp.mus ? sp.mus(rg.u, th, p) : [];
        mu = mu.filter((x) => x[1] > 0.01).sort((a, b) => b[1] - a[1]);
        const a = mu[0] || [0, 0], b2 = mu[1] || [0, 0];
        this.MU.push([a[0], Math.min(1, a[1]), b2[0], Math.min(1, b2[1])]);
        this.GR.push(sp.gr || 0);
      }
    }
    for (let r = 0; r < rings.length - 1; r++) {
      for (let j = 0; j < m; j++) {
        const a = base + r * m + j, b = base + r * m + (j + 1) % m, c = base + (r + 1) * m + j, d = base + (r + 1) * m + (j + 1) % m;
        if (flip) this.I.push(a, b, c, b, d, c); else this.I.push(a, c, b, b, c, d);
      }
    }
    this.nv += rings.length * m;
  };
  Builder.prototype.normals = function () {
    const P = this.P, N = this.N, I = this.I;
    for (let i = 0; i < I.length; i += 3) {
      const a = P[I[i]], b = P[I[i + 1]], c = P[I[i + 2]];
      const n = V.cross(V.sub(b, a), V.sub(c, a));
      for (let k = 0; k < 3; k++) { const q = N[I[i + k]]; q[0] += n[0]; q[1] += n[1]; q[2] += n[2]; }
    }
    for (let i = 0; i < N.length; i++) N[i] = V.norm(N[i]);
  };
  Builder.prototype.arrays = function () {
    const n = this.nv;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), skn = new Float32Array(n * 3), mu = new Float32Array(n * 4), gr = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      pos.set(this.P[i], i * 3); nor.set(this.N[i], i * 3); skn.set(this.SKN[i], i * 3); mu.set(this.MU[i], i * 4); gr[i] = this.GR[i];
    }
    const idx = n > 65535 ? new Uint32Array(this.I) : new Uint16Array(this.I);
    return { pos, nor, skn, mu, gr, idx, count: this.I.length };
  };
  const fr2 = (a, hint, side) => { const A = V.norm(a); const e1 = V.norm(V.perp(hint, A)); return { a: A, e1, e2: V.mul(V.norm(V.cross(e1, A)), side) }; };
  const rng = (a, b, n) => { const o = []; for (let i = 0; i <= n; i++) o.push(a + (b - a) * i / n); return o; };
  const mix2 = (b0, b1, w0) => [b0, b1, Math.max(0, Math.min(1, w0))];

  // ---------- TUŁÓW + SZYJA ----------
  const TORSO = prof([
    // y, W, Df, Db, Cz
    [78, 5.5, 4.2, 4.2, 0], [80, 11, 7, 8.4, 0], [83, 14.6, 8.4, 10.6, -0.4], [87, 16.4, 9, 11.8, -0.5], [92, 17, 9.1, 10.8, 0],
    [97, 16, 9.1, 9, 0], [101, 14.6, 9.1, 7.6, 0.3], [106, 13.7, 9.4, 7.5, 0.3], [111, 13.9, 9.8, 8, 0.3], [116, 14.6, 10.3, 8.6, 0.2],
    [121, 15.6, 11, 9.4, 0], [126, 16.4, 11.8, 10, 0], [131, 16.9, 12, 10.1, -0.3], [135, 17.1, 11.4, 9.9, -0.6], [139, 16.3, 9.9, 9.5, -1],
    [142, 14.6, 7.6, 8.5, -1.5], [144.5, 11, 6.1, 7.2, -2], [146.5, 7.4, 5.4, 6.0, -2.5], [150, 6.0, 5.2, 5.6, -2.4], [155, 5.6, 5.1, 5.4, -1.8], [157.5, 5.4, 5, 5.2, -1.6]
  ]);
  function torsoBump(y, th, rv) {
    const x = rv[0], z = rv[2], ax = Math.abs(x); let b = 0;
    if (z > 0) {
      const dy = y - 131.5;
      b += 1.35 * Math.exp(-Math.pow((ax - 8.8) / 6.4, 2) - Math.pow(dy / (dy < 0 ? 3.6 : 7.5), 2)) * (1 - sstep(15, 18, ax));
      b -= 0.4 * Math.exp(-Math.pow(x / 1.3, 2)) * win(y, 121, 140, 2);
      const wy = win(y, 96, 121.5, 1.5);
      b += 0.6 * Math.exp(-Math.pow((ax - 3.7) / 2.6, 2)) * wy;
      b -= 0.35 * Math.exp(-Math.pow(x / 0.85, 2)) * wy;
      for (const yi of [106.5, 112.2, 117.8]) b -= 0.28 * Math.exp(-Math.pow((y - yi) / 0.75, 2)) * Math.exp(-Math.pow((ax - 3.7) / 3.4, 2));
      b += 0.35 * Math.exp(-Math.pow((y - 141.6) / 0.9, 2)) * win(ax, 2.5, 13, 1.5);
      b += 0.3 * win(y, 97, 115, 3) * awin(th, 75, 22, 10);
    } else {
      b += 1.25 * win(y, 112, 135, 4) * Math.exp(-Math.pow((Math.abs(ad(th, 180)) - 52) / 20, 2));
      b += 0.6 * g2(ax - 9.2, 4, y - 131, 5);
      b -= 0.6 * Math.exp(-Math.pow(x / 1.3, 2)) * win(y, 99, 141, 3);
      b += 0.6 * Math.exp(-Math.pow((ax - 3.3) / 2, 2)) * win(y, 97, 118, 3);
      b += 1.7 * g2(ax - 8.2, 6, y - 86.5, 5.6);
      b -= 1.25 * Math.exp(-Math.pow(x / 1.0, 2)) * win(y, 79, 96, 2);
      b += 0.9 * win(y, 139.5, 146.5, 1.6) * win(ax, 3.5, 12.5, 2.5);
    }
    return b;
  }
  function torsoMus(y, th, p) {
    const x = p[0], z = p[2], ax = Math.abs(x), back = Math.abs(ad(th, 180)) < 90; const o = [];
    const front = !back;
    o.push([MID.chest, front ? win(y, 122.5, 141.5, 1.5) * win(ax, 1.4, 17.5, 1.2) * (1 - awin(th, 90, 14, 8) * 0.0) : 0]);
    o.push([MID.abs, front ? win(y, 96.5, 121.5, 1.2) * (1 - sstep(5.6, 7.2, ax)) : 0]);
    o.push([MID.obliq, win(y, 95, 121, 2) * (awin(th, 82, 30, 10) + awin(th, -82, 30, 10)) * (1 - sstep(5.6, 7.2, front ? ax : 99))]);
    o.push([MID.serr, win(y, 119, 129.5, 1.5) * (awin(th, 92, 15, 6) + awin(th, -92, 15, 6))]);
    o.push([MID.lats, win(y, 103, 137, 3) * (awin(th, 132, 26, 8) + awin(th, -132, 26, 8))]);
    o.push([MID.traps, back ? Math.max(win(y, 124, 147, 2) * (1 - sstep(10.5, 13, ax)) * awin(th, 180, 62, 8), win(y, 139.5, 147, 1.5) * win(ax, 3, 15.5, 2) * (z < 3 ? 1 : 0)) : win(y, 140.5, 147, 1.5) * win(ax, 4.5, 13, 2) * (z < 2 ? 1 : 0)]);
    o.push([MID.erect, back ? win(y, 95, 122, 2) * (1 - sstep(5, 6.8, ax)) : 0]);
    o.push([MID.glutes, back ? win(y, 79, 97.5, 1.5) * awin(th, 180, 75, 12) : 0]);
    o.push([MID.gmed, win(y, 88, 100, 2) * (awin(th, 95, 20, 8) + awin(th, -95, 20, 8))]);
    o.push([MID.hipflex, front ? win(y, 85.5, 95, 1.5) * win(ax, 4.5, 11.5, 1.5) : 0]);
    o.push([MID.neck, win(y, 147, 158, 1)]);
    return o;
  }
  function torsoSkin(y, th, p) {
    const ax = Math.abs(p[0]);
    if (y > 145.4 && ax < 9) { const w = sstep(145.5, 149.5, y); return mix2(IX.chest, IX.neck, 1 - w); }
    if (y > 125) {
      const c = sstep(10.2, 15.5, ax) * sstep(134.5, 140.5, y) * 0.88;
      return mix2(IX.chest, p[0] > 0 ? IX.clavL : IX.clavR, 1 - c);
    }
    if (y > 115) return mix2(IX.spine, IX.chest, 1 - sstep(115, 125, y));
    if (y > 107) return mix2(IX.spine, IX.chest, 1);
    if (y > 97) return mix2(IX.pelvis, IX.spine, 1 - sstep(97, 107, y));
    return mix2(IX.pelvis, IX.spine, 1);
  }
  // ---------- GŁOWA ----------
  const HEAD = prof([[-3, 2.2, 2.6, 2.0, 3.0], [-1, 5.0, 6.0, 4.6, 3.4], [1.5, 6.3, 8.3, 6.3, 3.0], [4.5, 7.0, 9.2, 8.0, 2.2], [8, 7.45, 9.6, 9.6, 1.5],
    [11, 7.75, 9.4, 10.2, 1.0], [14, 7.6, 8.8, 10.0, 0.6], [17, 6.8, 7.6, 9.0, 0.2], [19.5, 5.0, 5.4, 6.6, 0], [21, 2.6, 2.8, 3.3, 0], [21.6, 0.5, 0.6, 0.6, 0]]);
  function headBump(y, th, rv) {
    const x = rv[0], z = rv[2], ax = Math.abs(x); let b = 0;
    if (z > 0) {
      b += 1.25 * Math.exp(-Math.pow(x / 1.15, 2)) * win(y, 5.6, 10, 1.2) * (0.55 + 0.45 * sstep(10, 5.6, y));
      b += 0.35 * Math.exp(-Math.pow((y - 10.6) / 0.9, 2)) * (1 - sstep(4.5, 6.5, ax));
      b -= 0.35 * g2(ax - 3.2, 1.6, y - 8.8, 1.1);
      b += 0.4 * Math.exp(-Math.pow(x / 2.4, 2)) * win(y, -1, 1.6, 0.8);
      b += 0.25 * Math.exp(-Math.pow(x / 1.8, 2)) * win(y, 3.2, 4.2, 0.4);
    }
    b += 1.0 * win(y, 6, 10.6, 0.8) * (awin(th, 92, 9, 4) + awin(th, -92, 9, 4));
    return b;
  }
  // ---------- KOŃCZYNY ----------
  function limbFrame(A, B, side) {
    const a = V.norm(V.sub(B, A)); const e1 = V.norm(V.perp([0, 0, 1], a)); const e2 = V.mul(V.norm(V.cross(e1, a)), side);
    return { a, e1, e2, L: V.dist(A, B) };
  }
  const UPPER = prof([[-0.05, 4.9, 5.0], [0.1, 5.0, 4.9], [0.3, 4.75, 4.4], [0.5, 4.55, 4.15], [0.7, 4.1, 3.85], [0.85, 3.75, 3.75], [1.0, 3.6, 3.9], [1.06, 3.5, 3.9]]);
  const DELT = prof([[-0.27, 2.6, 2.3], [-0.2, 4.9, 4.4], [-0.1, 6.1, 5.6], [0.04, 6.35, 5.95], [0.2, 5.75, 5.45], [0.34, 5.0, 4.75], [0.46, 4.55, 4.35], [0.52, 4.0, 3.8]]);
  const FORE = prof([[-0.06, 3.9, 4.15], [0.08, 4.25, 4.45], [0.25, 4.15, 4.0], [0.45, 3.7, 3.4], [0.65, 3.15, 2.8], [0.85, 2.75, 2.15], [1.0, 2.7, 1.95], [1.04, 2.6, 1.9]]);
  const THIGH = prof([[-0.14, 8.3, 8.6], [0.0, 8.6, 8.9], [0.15, 8.3, 8.4], [0.35, 7.6, 7.5], [0.55, 6.8, 6.6], [0.75, 5.9, 5.6], [0.9, 5.2, 5.1], [1.0, 5.0, 5.2], [1.05, 4.9, 5.2]]);
  const SHANK = prof([[-0.06, 5.2, 5.4], [0.06, 4.9, 5.0], [0.25, 4.95, 4.75], [0.45, 4.3, 4.05], [0.65, 3.5, 3.3], [0.85, 2.9, 2.9], [0.97, 2.8, 3.2], [1.03, 2.7, 3.1]]);
  const FOOT = prof([[-6.8, 2.4, 4.6, 0], [-5.6, 3.3, 6.4, 0], [-3, 3.45, 7.8, 0], [0, 3.6, 8.3, 0], [3, 3.9, 7.0, 0.2], [7, 4.3, 5.4, 0.45], [11, 4.7, 4.2, 0.55], [14, 4.85, 3.4, 0.45], [17, 4.4, 2.8, 0.2], [19, 3.4, 2.3, 0], [19.9, 1.6, 1.4, 0]]);

  function build(onlyExtras) {
    const B = new Builder();
    if (!onlyExtras) {
    // tułów
    B.loft({
      us: rng(78, 157.5, 52), m: 48, cap0: 2.4, cap1: 0,
      cen: (y) => [0, y, TORSO(y)[3]], fr: () => ({ a: [0, 1, 0], e1: [0, 0, 1], e2: [1, 0, 0] }),
      rad: (y) => { const t = TORSO(y); return [[t[1], t[2]], t[0]]; }, ex: (y) => 2.05 + 0.3 * win(y, 86, 138, 4),
      bump: torsoBump, skin: torsoSkin, mus: torsoMus
    });
    // głowa
    const H0 = REST[IX.head];
    B.loft({
      us: rng(-3, 21.6, 30), m: 40, cap0: 1.2, cap1: 0,
      cen: (y) => [0, H0[1] + y, H0[2] + HEAD(y)[3]], fr: () => ({ a: [0, 1, 0], e1: [0, 0, 1], e2: [1, 0, 0] }),
      rad: (y) => { const t = HEAD(y); return [[t[1], t[2]], t[0]]; }, ex: () => 2.1,
      bump: headBump, skin: () => [IX.head, IX.head, 1], mus: () => []
    });
    }
    for (const side of [1, -1]) {
      const s = side > 0 ? 'L' : 'R';
      const SH = REST[IX['sh' + s]], EL = REST[IX['el' + s]], WR = REST[IX['wr' + s]];
      const HI = REST[IX['hip' + s]], KN = REST[IX['kn' + s]], AN = REST[IX['an' + s]];
      const ua = limbFrame(SH, EL, side);
      const thA = (th) => th; // θ: 0 przód, 90 bok (na zewnątrz), 180 tył, 270 przyśrodkowo
      const fa = limbFrame(EL, WR, side);
      if (!onlyExtras) {
      // ramię
      B.loft({
        us: rng(-0.05, 1.06, 18), m: 28,
        cen: (u) => V.add(SH, V.mul(ua.a, u * ua.L)), fr: () => ua, rad: (u) => { const t = UPPER(u); return [t[0], t[1]]; },
        bump: (u, th) => 0.95 * awin(th, 0, 45, 18) * Math.exp(-Math.pow((u - 0.58) / 0.2, 2)) + 1.0 * awin(th, 188, 55, 20) * Math.exp(-Math.pow((u - 0.38) / 0.22, 2)) + 0.45 * awin(th, 135, 22, 12) * Math.exp(-Math.pow((u - 0.34) / 0.15, 2)),
        skin: (u) => mix2(IX['sh' + s], IX['el' + s], 1 - 0.5 * sstep(0.8, 1.06, u)),
        mus: (u, th) => [[MID.biceps, awin(th, 0, 52, 14) * win(u, 0.12, 0.92, 0.06)], [MID.triceps, awin(th, 185, 68, 16) * win(u, 0.04, 0.9, 0.06)], [MID.delt_s, win(u, -0.1, 0.2, 0.06) * awin(th, 90, 70, 15)]]
      });
      // naramienny
      B.loft({
        us: rng(-0.27, 0.52, 16), m: 32, cap0: 1.8,
        cen: (u) => V.add(V.add(SH, V.mul(ua.a, u * ua.L)), V.mul(ua.e2, 0.7)), fr: () => ua,
        rad: (u, th) => { const t = DELT(u); const md = awin(th, 270, 55, 25); return [t[0] * (1 - 0.18 * md), t[1] * (1 - 0.3 * md)]; },
        skin: (u) => mix2(IX['clav' + s], IX['sh' + s], 1 - sstep(-0.14, 0.2, u)),
        mus: (u, th) => [[MID.delt_f, awin(th, -15, 52, 14)], [MID.delt_s, awin(th, 90, 48, 14)], [MID.delt_r, awin(th, 188, 52, 14)]]
      });
      // przedramię (θ 0 = strona kciuka)
      B.loft({
        us: rng(-0.06, 1.04, 16), m: 26,
        cen: (u) => V.add(EL, V.mul(fa.a, u * fa.L)), fr: () => fa, rad: (u) => { const t = FORE(u); return [t[0], t[1]]; },
        bump: (u, th) => 0.75 * awin(th, 25, 35, 15) * Math.exp(-Math.pow((u - 0.17) / 0.14, 2)) + 0.4 * awin(th, 270, 45, 18) * Math.exp(-Math.pow((u - 0.25) / 0.18, 2)) + 0.35 * awin(th, 110, 40, 18) * Math.exp(-Math.pow((u - 0.25) / 0.18, 2)),
        skin: (u) => mix2(IX['el' + s], IX['sh' + s], 1 - 0.5 * (1 - sstep(-0.06, 0.13, u))),
        mus: (u) => [[MID.forearm, win(u, 0.0, 0.8, 0.06)]]
      });
      }
      // dłonie: pięść (gr 1/3) i otwarta (gr 2/4) — współrzędne lokalne nadgarstka, palce w dół (-Y), kciuk w przód (+Z), grzbiet na zewnątrz
      const gF = side > 0 ? 1 : 3, gO = side > 0 ? 2 : 4;
      const W0 = WR;
      const local = (p) => V.add(W0, p);
      B.loft({ // pięść
        us: rng(0, 9.6, 12), m: 24, cap0: 1.0, cap1: 1.8, gr: gF,
        cen: (u) => local([side * (0.35 - 0.5 * sstep(5.5, 9.6, u)), -u, 0.2]), fr: () => fr2([0, -1, 0], [0, 0, 1], side),
        rad: (u) => { const w = 2.6 + 1.7 * sstep(0, 3.8, u) - 0.3 * sstep(8, 9.6, u); const t = 2.0 + 0.45 * sstep(1, 4, u) + 0.9 * (sstep(5, 8, u) - 0.5 * sstep(8.6, 9.6, u)); return [w, t]; },
        ex: () => 3.2, skin: () => [IX['wr' + s], IX['wr' + s], 1], mus: () => []
      });
      B.loft({ // kciuk zaciśnięty
        us: rng(0, 1, 6), m: 12, cap0: 0.9, cap1: 0.9, gr: gF,
        cen: (u) => local(V.lerp([side * -0.6, -2.0, 3.0], [side * -2.6, -7.6, 1.6], u)), fr: () => fr2([side * -2, -5.6, -1.4], [0, 0, 1], side),
        rad: (u) => [1.25 - 0.25 * u, 1.05 - 0.2 * u], skin: () => [IX['wr' + s], IX['wr' + s], 1], mus: () => []
      });
      B.loft({ // dłoń otwarta (lekko ugięte palce)
        us: rng(0, 18.2, 22), m: 24, cap0: 0.9, cap1: 0.8, gr: gO,
        cen: (u) => { const c = sstep(9.5, 18.2, u); return local([side * (0.2 - 2.4 * c * c), -u, 0.25 - 0.4 * c]); },
        fr: (u) => { const c = sstep(9.5, 18.2, u); return fr2([side * -0.55 * c, -1, 0], [0, 0, 1], side); },
        rad: (u) => { const w = 2.7 + 1.5 * sstep(0, 4, u) + 0.0 * u - 0.5 * sstep(10, 13, u) - 1.1 * sstep(15.5, 18.2, u); const t = 1.6 + 0.35 * sstep(1, 4, u) - 0.55 * sstep(9, 12, u) - 0.25 * sstep(15, 18, u); return [w, t]; },
        ex: () => 2.8, skin: () => [IX['wr' + s], IX['wr' + s], 1], mus: () => []
      });
      B.loft({ // kciuk otwarty
        us: rng(0, 1, 6), m: 12, cap0: 0.9, cap1: 0.9, gr: gO,
        cen: (u) => local(V.lerp([side * -0.4, -2.2, 3.0], [side * -1.6, -10.2, 5.6], u)), fr: () => fr2([side * -1.2, -8, 2.6], [0, 0, 1], side),
        rad: (u) => [1.2 - 0.25 * u, 1.05 - 0.2 * u], skin: () => [IX['wr' + s], IX['wr' + s], 1], mus: () => []
      });
      // udo
      const th = limbFrame(HI, KN, side);
      if (!onlyExtras) {
      B.loft({
        us: rng(-0.14, 1.05, 22), m: 32,
        cen: (u) => V.add(V.add(HI, V.mul(th.a, u * th.L)), V.mul(th.e2, 0.9 * (1 - sstep(0, 0.6, u)))), fr: () => th,
        rad: (u) => { const t = THIGH(u); return [t[0], t[1]]; },
        bump: (u, t) => 0.7 * awin(t, 0, 40, 18) * Math.exp(-Math.pow((u - 0.45) / 0.25, 2)) + 0.75 * awin(t, 78, 30, 15) * Math.exp(-Math.pow((u - 0.5) / 0.22, 2)) + 1.0 * awin(t, -48, 24, 12) * Math.exp(-Math.pow((u - 0.82) / 0.09, 2)) + 0.6 * awin(t, 182, 45, 18) * Math.exp(-Math.pow((u - 0.45) / 0.25, 2)) + 0.6 * awin(t, -100, 30, 15) * Math.exp(-Math.pow((u - 0.2) / 0.18, 2)) + 0.7 * awin(t, 0, 22, 10) * Math.exp(-Math.pow((u - 1.0) / 0.045, 2)),
        skin: (u) => u < 0.4 ? mix2(IX['hip' + s], IX.pelvis, 1 - 0.45 * (1 - sstep(-0.14, 0.06, u))) : mix2(IX['hip' + s], IX['kn' + s], 1 - 0.5 * sstep(0.84, 1.05, u)),
        mus: (u, t) => [[MID.quads, awin(t, 10, 72, 14) * win(u, 0.04, 0.97, 0.05)], [MID.adduct, awin(t, -108, 40, 14) * win(u, -0.12, 0.62, 0.08)], [MID.hams, awin(t, 180, 62, 14) * win(u, 0.08, 0.92, 0.06)], [MID.glutes, awin(t, 175, 80, 15) * (1 - sstep(0.0, 0.12, u))], [MID.gmed, awin(t, 90, 32, 12) * (1 - sstep(0.03, 0.16, u))], [MID.hipflex, awin(t, -12, 36, 12) * (1 - sstep(-0.04, 0.08, u))]]
      });
      // podudzie
      const sh = limbFrame(KN, AN, side);
      B.loft({
        us: rng(-0.06, 1.03, 20), m: 28,
        cen: (u) => V.add(KN, V.mul(sh.a, u * sh.L)), fr: () => sh, rad: (u) => { const t = SHANK(u); return [t[0], t[1]]; },
        bump: (u, t) => 1.55 * awin(t, 182, 42, 18) * Math.exp(-Math.pow((u - 0.29) / 0.14, 2)) + 0.5 * awin(t, -150, 30, 15) * Math.exp(-Math.pow((u - 0.36) / 0.12, 2)) + 0.45 * awin(t, 180, 60, 20) * Math.exp(-Math.pow((u - 0.56) / 0.12, 2)) + 0.45 * awin(t, 38, 22, 12) * Math.exp(-Math.pow((u - 0.3) / 0.2, 2)) + 0.5 * (awin(t, 90, 15, 8) + awin(t, -90, 15, 8)) * Math.exp(-Math.pow((u - 0.97) / 0.035, 2)),
        skin: (u) => mix2(IX['kn' + s], IX['hip' + s], 1 - 0.5 * (1 - sstep(-0.06, 0.1, u))),
        mus: (u, t) => [[MID.calves, awin(t, 180, 68, 14) * win(u, 0.05, 0.78, 0.06)], [MID.tib, awin(t, 35, 30, 12) * win(u, 0.1, 0.7, 0.06)]]
      });
      }
      // stopa (but)
      const A0 = AN;
      B.loft({
        us: rng(-6.8, 19.9, 22), m: 26, cap0: 1.0, cap1: 0.7,
        cen: (z) => { const f = FOOT(z); return [A0[0] + side * (0.6 - f[2]), f[1] / 2 - 0.0, A0[2] + 1.5 + z]; },
        fr: () => fr2([0, 0, 1], [0, 1, 0], side),
        rad: (z, t) => { const f = FOOT(z); return [[f[1] / 2, f[1] / 2], f[0]]; },
        ex: (z) => 2.6, skin: () => [IX['an' + s], IX['an' + s], 1], mus: () => [], gr: 5
      });
    }
    B.normals();
    return B.arrays();
  }
  E3.BODY = { build, MUS, MID, Builder, prof, win, awin };
})();

;
// ---- contact.js ----
// E3.CT — styk ciała ze sprzętem i podłogą: bryły sprzętu (klasyfikacja), wybór najbliższych i ugięcie skóry.
// To samo liczy shader (gl.js, VS_BODY) i test qa/contact.js.
(function () {
  'use strict';
  const { V } = E3, I4 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], NP = 16, KIND = { box: 0, cyl: 1, sph: 2 };
  const mul = (a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; };
  function classify(pos) {
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let k = 0; k < pos.length; k += 3) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], pos[k + a]); hi[a] = Math.max(hi[a], pos[k + a]); }
    const h = [0, 1, 2].map((a) => (hi[a] - lo[a]) / 2), c = [0, 1, 2].map((a) => (hi[a] + lo[a]) / 2); let kind = 'box', nr = 0, ax = 1;
    for (const a of [1, 0, 2]) { // walec / kula / pierścień wokół osi a (przekrój 8-kątny ma promień do 1,09 półszerokości)
      const b = (a + 1) % 3, d = (a + 2) % 3; if (Math.abs(h[b] - h[d]) > 0.09 * Math.max(h[b], h[d])) continue;
      const r0 = Math.max(h[b], h[d]); let mr = 0, ms = 0, mn = 1e9; nr = 1e9;
      for (let k = 0; k < pos.length; k += 3) { const x = pos[k + b] - c[b], y = pos[k + d] - c[d], z = pos[k + a] - c[a], r = Math.hypot(x, y), s = Math.hypot(r, z); mr = Math.max(mr, r); nr = Math.min(nr, r); ms = Math.max(ms, s); mn = Math.min(mn, s); }
      if (mr > r0 * 1.1) continue;
      kind = (Math.abs(h[a] - r0) < 0.05 * r0 && mn > ms * 0.95) ? 'sph' : (nr > 0.3 * r0 && h[a] < r0 * 0.5 ? 'torus' : 'cyl'); ax = a; break;
    }
    return { kind, c, h, nr, a: ax };
  }
  const part = (pos, mtx) => Object.assign(classify(pos), { m: mtx ? Array.from(mtx) : I4 });
  const moved = (ps, mtx) => { const m = mtx ? Array.from(mtx) : I4; return ps.map((p) => Object.assign({}, p, { m: mul(m, p.m) })); };
  const UC = [{ kind: 'cyl', c: [0, 0, 0], h: [1, 0.5, 1], m: I4 }], US = [{ kind: 'sph', c: [0, 0, 0], h: [1, 1, 1], m: I4 }];
  const partsOf = (mesh) => (mesh.unit === 'cyl' ? UC : mesh.unit === 'sph' ? US : mesh.parts || []);
  function world(p, m) {
    const M = mul(m, p.m), ax = [], h = [];
    for (let a = 0; a < 3; a++) { const v = [M[a * 4], M[a * 4 + 1], M[a * 4 + 2]], l = Math.hypot(v[0], v[1], v[2]) || 1e-6; ax.push([v[0] / l, v[1] / l, v[2] / l]); h.push(p.h[a] * l); }
    const c0 = p.c, c = [0, 1, 2].map((r) => M[r] * c0[0] + M[4 + r] * c0[1] + M[8 + r] * c0[2] + M[12 + r]);
    if (p.kind === 'cyl' && p.a !== 1 && p.a != null) { const s = p.a, x = ax[1], y = h[1]; ax[1] = ax[s]; h[1] = h[s]; ax[s] = x; h[s] = y; } // oś walca zawsze jako druga
    return { kind: p.kind, c, ax, h };
  }
  // odcinki kości (stawy) z promieniem ciała — tylko do wyboru brył w zasięgu
  const SEG = [['pelvis', 'spine', 19], ['spine', 'chest', 19], ['chest', 'neck', 21], ['neck', 'head', 13], ['clavL', 'shL', 10], ['clavR', 'shR', 10]];
  for (const s of ['L', 'R']) SEG.push(['sh' + s, 'el' + s, 8], ['el' + s, 'wr' + s, 7], ['hip' + s, 'kn' + s, 13], ['kn' + s, 'an' + s, 9], ['an' + s, 'toe' + s, 11]);
  function dist(w, p) { let s = 0; const d = [p[0] - w.c[0], p[1] - w.c[1], p[2] - w.c[2]]; for (let a = 0; a < 3; a++) { const e = Math.abs(d[0] * w.ax[a][0] + d[1] * w.ax[a][1] + d[2] * w.ax[a][2]) - w.h[a]; if (e > 0) s += e * e; } return Math.sqrt(s); }
  // -> Float32Array: na bryłę 4 x vec4: [środek, rodzaj] [oś0, h0] [oś1, h1] [oś2, h2]
  function prims(items, sol, out) {
    const IX = E3.SK.IX, pts = [], L = [];
    for (const [a, b, r] of SEG) { const A = sol.P[IX[a]], B = sol.P[IX[b]]; for (let k = 0; k <= 4; k++) pts.push([V.lerp(A, B, k / 4), r]); }
    const hd = E3.SK.at(sol, 'head', [0, 165, 4]); pts.push([hd, 14]); for (const s of ['L', 'R']) if (sol.hand[s]) pts.push([sol.hand[s].c, 11]);
    for (const it of items) for (const p of partsOf(it.mesh)) {
      if (it.prop && it.prop.m === 'gloves') continue; // rękawica jest na dłoni
      if (p.kind === 'torus') continue; const w = world(p, it.m); let m = 1e9; const rb = Math.hypot(w.h[0], w.h[1], w.h[2]);
      for (const [q, r] of pts) { if (V.dist(q, w.c) > rb + r) continue; m = Math.min(m, dist(w, q) - r); }
      if (m < 0) L.push([m, w]);
    }
    L.sort((a, b) => a[0] - b[0]); const n = Math.min(NP, L.length); out = out || new Float32Array(NP * 16);
    for (let i = 0; i < n; i++) { const w = L[i][1], o = i * 16; out.set([w.c[0], w.c[1], w.c[2], KIND[w.kind]], o); for (let a = 0; a < 3; a++) out.set([w.ax[a][0], w.ax[a][1], w.ax[a][2], w.h[a]], o + 4 + a * 4); }
    return { P: out, n, all: L.length };
  }
  // punkt „rdzenia" ciała dla wierzchołka (pozycja spoczynkowa): w jego stronę ugina się skóra
  function core(x, y, z, j) {
    const R = E3.SK.REST, N = E3.SK.J[j][0], cl = (v, a, b) => Math.max(a, Math.min(b, v));
    const seg = (a, b, t0, t1) => { const A = R[E3.SK.IX[a]], B = R[E3.SK.IX[b]], u = V.sub(B, A), t = cl(V.dot(V.sub([x, y, z], A), u) / V.dot(u, u), t0, t1); return V.add(A, V.mul(u, t)); };
    const s = N.slice(-1);
    if (/^(pelvis|spine|chest)$/.test(N)) return [cl(x, -10, 10), cl(y, 90, 143), y > 118 ? 2.6 : 2.2];
    if (/^clav/.test(N)) return [cl(x, -17, 17), cl(y, 134, 141), 1.5];
    if (N === 'neck') return [0, y, 2.5]; if (N === 'head') return [0, cl(y, 157, 168), cl(z, 2, 7)];
    if (/^sh/.test(N)) return seg('sh' + s, 'el' + s, 0, 1); if (/^el/.test(N)) return seg('el' + s, 'wr' + s, 0, 1); if (/^wr/.test(N)) return seg('el' + s, 'wr' + s, 0, 1.6);
    if (/^hip/.test(N)) return seg('hip' + s, 'kn' + s, 0, 1); if (/^kn/.test(N)) return seg('kn' + s, 'an' + s, 0, 1);
    return [cl(x, -21, 21) === x ? cl(Math.abs(x), 18.6, 21) * Math.sign(x) : 21 * Math.sign(x), 4.6, cl(z, 0, 19)];
  }
  function cores(pos, bj, bw, nv, ws) {
    const o = new Float32Array(nv * 4); // xyz + udział dłoni i stóp
    for (let i = 0; i < nv; i++) { let h = 0; for (let k = 0; k < 4; k++) { const w = bw[i * 4 + k] / ws; if (!w) continue; const j = Math.round(bj[i * 4 + k]), c = core(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2], j); o[i * 4] += w * c[0]; o[i * 4 + 1] += w * c[1]; o[i * 4 + 2] += w * c[2]; if (j === 8 || j === 12 || j === 15 || j > 17) h += w; } o[i * 4 + 3] = h; }
    return o;
  }
  const MARG = 0.12, MAXP = 7, CAPMAX = +(typeof process !== 'undefined' && process.env && process.env.CAPMAX || 10.5), PASS = 4; // PASS: przebiegi dla dłoni i butów (dwie części uchwytu naraz)
  // odsunięcie punktu p (z rdzeniem b, dłoń h) od bryły o indeksie i; zwraca przesunięcie w cm (−1 = rdzeń w bryle)
  function pushOne(T, i, p, b, h) {
    const o = i * 16, kd = T[o + 3], d = [p[0] - T[o], p[1] - T[o + 1], p[2] - T[o + 2]], e = [b[0] - p[0], b[1] - p[1], b[2] - p[2]], q = [0, 0, 0], r = [0, 0, 0], H = [T[o + 7], T[o + 11], T[o + 15]];
    for (let a = 0; a < 3; a++) { const k = o + 4 + a * 4; q[a] = d[0] * T[k] + d[1] * T[k + 1] + d[2] * T[k + 2]; r[a] = e[0] * T[k] + e[1] * T[k + 1] + e[2] * T[k + 2]; H[a] += MARG; }
    let t0 = -1e9, t1 = 1e9;
    if (h > 0.5) { // dłoń i but (sztywne): najbliższa ściana, ale nie na wylot i nie w dół
      const w = [0, 0, 0]; let m = 1e9, v = 0, mx = 0;
      if (kd === 2) { const l = Math.hypot(q[0], q[1], q[2]) || 1; mx = m = H[0] - l; if (m <= 0) return 0; for (let c = 0; c < 3; c++) w[c] = d[c] / l; }
      else {
        const rad = kd === 1; let l = 1;
        if (rad) { l = Math.hypot(q[0], q[2]) || 1; mx = H[0] - l; if (mx <= 0 || Math.abs(q[1]) >= H[1]) return 0; if (H[1] > H[0] * 0.8) { m = v = mx; for (let c = 0; c < 3; c++) w[c] = (q[0] * T[o + 4 + c] + q[2] * T[o + 12 + c]) / l; } else mx = Math.min(mx, H[1] - Math.abs(q[1])); }
        else for (let a = 0; a < 3; a++) if (Math.abs(q[a]) >= H[a]) return 0;
        if (m > 1e8) for (let a = 0; a < 3; a++) for (let s = -1; s <= 1; s += 2) { if (rad && a !== 1) continue;
          const k = o + 4 + a * 4, x = H[a] - s * q[a], g = x + (s * (q[a] + r[a]) < H[a] ? 3 : 0) + (s * T[k + 1] < -0.5 ? 4 : 0);
          if (g < m) { m = g; v = x; for (let c = 0; c < 3; c++) w[c] = s * T[k + c]; } }
        if (rad && l > 0 && H[0] - l < v) { v = H[0] - l; for (let c = 0; c < 3; c++) w[c] = (q[0] * T[o + 4 + c] + q[2] * T[o + 12 + c]) / l; }
      }
      if (kd === 2) v = m; if (v > MAXP) return v; for (let c = 0; c < 3; c++) p[c] += w[c] * v; return v;
    }
    const slab = (x, v, s) => { if (Math.abs(v) < 1e-6) { if (Math.abs(x) > s) { t0 = 1; t1 = 0; } return; } const a = (-s - x) / v, c = (s - x) / v; t0 = Math.max(t0, Math.min(a, c)); t1 = Math.min(t1, Math.max(a, c)); };
    const quad = (A, B, C) => { const D = B * B - A * C; if (D <= 0 || A < 1e-9) { if (C > 0) { t0 = 1; t1 = 0; } return; } const s = Math.sqrt(D); t0 = Math.max(t0, (-B - s) / A); t1 = Math.min(t1, (-B + s) / A); };
    if (kd === 2) quad(r[0] * r[0] + r[1] * r[1] + r[2] * r[2], q[0] * r[0] + q[1] * r[1] + q[2] * r[2], q[0] * q[0] + q[1] * q[1] + q[2] * q[2] - H[0] * H[0]);
    else if (kd === 1) { quad(r[0] * r[0] + r[2] * r[2], q[0] * r[0] + q[2] * r[2], q[0] * q[0] + q[2] * q[2] - H[0] * H[0]); slab(q[1], r[1], H[1]); }
    else for (let a = 0; a < 3; a++) slab(q[a], r[a], H[a]);
    if (t1 <= t0 || t1 <= 0 || t0 >= 1) return 0; if (t1 >= 1) return -1;
    const m = t1 * Math.hypot(e[0], e[1], e[2]); if (m > MAXP) return m; for (let c = 0; c < 3; c++) p[c] += e[c] * t1; return m;
  }
  // --- ciało o ciało: kończyny jako zwężane kapsuły [staw, staw, od, do, r0, r1, kości ugniatane]; głębokość liczona wzdłuż drogi do rdzenia
  const TOR = [0, 1, 2], CAP = [];
  for (const s of ['L', 'R']) { const l = s === 'L', th = l ? 13 : 16, th2 = l ? 16 : 13, sh = l ? 14 : 17, sh2 = l ? 17 : 14, ua2 = l ? 10 : 6, fa2 = l ? 11 : 7;
    CAP.push({ a: 'el' + s, b: 'wr' + s, t: [0.12, 1], r: [4.9, 3.0], z: l ? [2.2, 0, 0] : [2.2, 0, 0], on: [...TOR, th, th2, sh, sh2, ua2, ...(l ? [fa2] : [])] });
    CAP.push({ h: s, r: [2.9, 2.9], on: [...TOR, th, th2, sh, sh2, ua2, fa2] });
    CAP.push({ a: 'sh' + s, b: 'el' + s, t: [0.42, 0.95], r: [5.2, 4.4], on: TOR });
    CAP.push({ a: 'kn' + s, b: 'an' + s, t: [0.3, 0.98], r: [5.6, 3.6], on: [...TOR, th2, ...(l ? [sh2] : [])] });
    CAP.push({ a: 'hip' + s, b: 'kn' + s, t: [0.5, 0.97], r: [7.6, 5.8], on: [1, 2, ...(l ? [th2] : [])] });
  }
  const NC = CAP.length, MASK = CAP.map((c) => { let m = 0; for (const j of c.on) m |= 1 << j; return m; });
  function caps(sol, out) { // na kapsułę 2 x vec4: [A, r0] [B, r1]
    out = out || new Float32Array(NC * 8); const IX = E3.SK.IX;
    CAP.forEach((c, i) => { let A, B; if (c.h) { const h = sol.hand[c.h], W = sol.P[IX['wr' + c.h]]; if (!h) { out.fill(0, i * 8, i * 8 + 8); return; } A = V.add(W, V.mul(h.F, 2)); B = V.add(W, V.mul(h.F, h.style === 'fist' ? 8.5 : 15)); if (h.style === 'fist') B = V.add(B, V.mul(h.N, 1.6)); } else { const a = sol.P[IX[c.a]], b = sol.P[IX[c.b]]; A = V.lerp(a, b, c.t[0]); B = V.lerp(a, b, c.t[1]); }
      const fl = c.h && sol.hand[c.h].style !== 'fist'; out.set([A[0], A[1], A[2], fl ? 1.7 : c.r[0], B[0], B[1], B[2], fl ? 1.2 : c.r[1]], i * 8); });
    return out;
  }
  function sdc(C, o, x, y, z) { const ax = C[o], ay = C[o + 1], az = C[o + 2], ux = C[o + 4] - ax, uy = C[o + 5] - ay, uz = C[o + 6] - az, t = Math.max(0, Math.min(1, ((x - ax) * ux + (y - ay) * uy + (z - az) * uz) / (ux * ux + uy * uy + uz * uz + 1e-6))); return Math.hypot(x - ax - ux * t, y - ay - uy * t, z - az - uz * t) - C[o + 3] - (C[o + 7] - C[o + 3]) * t; }
  function pushCap(C, i, p, b) { const o = i * 8; if (C[o + 3] <= 0 || sdc(C, o, p[0], p[1], p[2]) >= 0.1) return 0; 
    let lo = 0, hi = 1; for (let k = 0; k < 6; k++) { const m = (lo + hi) / 2; if (sdc(C, o, p[0] + (b[0] - p[0]) * m, p[1] + (b[1] - p[1]) * m, p[2] + (b[2] - p[2]) * m) < 0.1) lo = m; else hi = m; }
    const d = hi * Math.hypot(b[0] - p[0], b[1] - p[1], b[2] - p[2]); const s = hi * Math.min(1, CAPMAX / Math.max(d, 1e-3)); for (let k = 0; k < 3; k++) p[k] += (b[k] - p[k]) * s; return d; }
  // --- chwyt: pięść układa się na najbliższym uchwycie (oś dłoni = oś uchwytu, środek chwytu na osi); płynnie zanika z odległością
  const sm = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  // dla każdej części sprzętu w pobliżu pięści: odległość, przechył, siła dociągnięcia
  function gripCand(it, q, h) {
    if (q.kind !== 'cyl') return null; const w = world(q, it.m); if (w.h[0] > 2.7 || w.h[1] < 3.4) return null;
    const A = w.ax[1], d = V.sub(h.c, w.c), a = V.dot(d, A), over = Math.max(0, Math.abs(a) - w.h[1] + 3), e = V.sub(d, V.mul(A, Math.max(-w.h[1], Math.min(w.h[1], a)))), r = V.len(V.sub(d, V.mul(A, a)));
    const tilt = Math.asin(Math.min(1, Math.abs(V.dot(A, h.F)))) * 57.3, k = (1 - sm(4.6, 6.6, V.len(e))) * (1 - sm(50, 68, tilt));
    return { cost: r + tilt * 0.05 + over, k, A, a, r, w, c: V.sub(h.c, V.sub(d, V.mul(A, Math.max(-w.h[1] + 3, Math.min(w.h[1] - 3, a))))), w0: w.c };
  }
  const gripItem = (it) => !(it.mesh.unit || (it.prop && (it.prop.hand || it.prop.j)));
  // jeden uchwyt na całe ćwiczenie (wybór w każdej klatce osobno dawał przeskoki dłoni między rurkami)
  function pickGrip(samples) {
    const out = {};
    for (const s of ['L', 'R']) { const T = new Map(); let n = 0;
      for (const { items, sol } of samples) { const h = sol.hand[s]; if (!h || h.style !== 'fist') continue; n++;
        items.forEach((it, i) => { if (gripItem(it)) partsOf(it.mesh).forEach((q, j) => { const g = gripCand(it, q, h); if (!g || g.k <= 0) return; const key = i + ':' + j, o = T.get(key) || { i, j, s: 0, n: 0, x: 0, y: 0 }; o.s += g.cost; o.n++; o.x += V.dot(g.A, h.B);
          const up = [s === 'L' ? -0.5 : 0.5, 1, 0.3]; o.y += V.dot(g.A, up) * (Math.sign(V.dot(h.B, up)) || 1); T.set(key, o); }); }); }
      let best = null; for (const o of T.values()) { o.c = (o.s + (n - o.n) * 9) / n; if (!best || o.c < best.c) best = o; }
      if (best) { const x = best.x / best.n; best.sg = Math.abs(x) < 0.45 ? (best.y < 0 ? -1 : 1) : x < 0 ? -1 : 1; out[s] = best; } }
    return out;
  }
  function snapGrip(items, sol, p, pick) {
    const S = {}, GR = E3.SK.GRIP;
    for (const s in pick) { const h = sol.hand[s], b = pick[s], it = items[b.i]; if (!h || h.style !== 'fist' || !it || it.mesh.unit) continue; const q = partsOf(it.mesh)[b.j], g = q && gripCand(it, q, h); if (g && g.k > 0) { g.sg = b.sg; S[s] = g; } }
    if (S.L && S.R && V.dist(S.L.w0, S.R.w0) < 0.01) { const f = sm(5, 11, Math.abs(S.L.a - S.R.a)); if (f <= 0) return null; S.L.k *= f; S.R.k *= f; } // obie dłonie na jednym krótkim trzonku
    let P2 = null;
    for (const s in S) { const b = S[s], h = sol.hand[s]; const A = V.mul(b.A, b.sg);
      const ang = Math.acos(Math.max(-1, Math.min(1, V.dot(h.B, A))));
      let ax = V.cross(h.B, A); ax = V.len(ax) > 1e-4 ? V.norm(ax) : h.F; const q = E3.Q.axis(ax, ang * 57.29578 * b.k), F = E3.Q.rot(q, h.F), N = E3.Q.rot(q, h.N), c = V.lerp(h.c, b.c, b.k);
      const L = 'a' + s, lim = E3.SK.LIMB[L], Sh = sol.P[lim.r], El = sol.P[lim.m], W = V.sub(c, V.add(V.mul(F, GR[0]), V.mul(N, GR[1]))), u = V.norm(V.sub(sol.P[lim.e], Sh)); let v = V.perp(V.sub(El, Sh), u);
      if (V.len(v) < 0.22 * lim.a && sol.hinge && sol.hinge[L]) v = V.cross(sol.hinge[L], u); v = V.len(v) > 1e-6 ? V.norm(v) : [0, 0, -1];
      P2 = P2 || Object.assign({}, p); P2[L] = { w: W, pole: v, hf: F, hn: N, h: 'fist', rel: 'w' }; }
    return P2;
  }
  E3.CT = { dist, partsOf, world, CAPMAX, PASS, pickGrip, snapGrip, NC, MASK, CAP, caps, pushCap, NP, part, moved, partsOf, prims, core, cores, pushOne, dist, MARG, MAXP };
})();

;
// ---- gear.js ----
// E3 — geometria sprzętu: prymitywy (zaokrąglony prostopadłościan, walec, kula, torus) i modele urządzeń.
(function () {
  'use strict';
  const { V, Q, M } = E3;
  // materiał: kolor rgb + rodzaj w kanale alfa: 0 malowany, 0.33 guma/tapicerka, 0.66 tworzywo, 1 metal (chrom)
  const C = {
    frame: [0.2, 0.205, 0.22, 0], frameL: [0.44, 0.45, 0.48, 0], pad: [0.09, 0.09, 0.1, 0.33], rubber: [0.06, 0.06, 0.065, 0.33],
    chrome: [0.8, 0.82, 0.85, 1], steel: [0.62, 0.64, 0.68, 1], plate: [0.13, 0.13, 0.14, 0.5], mat: [0.15, 0.2, 0.32, 0.33],
    wood: [0.55, 0.42, 0.3, 0.66], wall: [0.2, 0.21, 0.24, 0.66], white: [0.85, 0.86, 0.88, 0.66], cable: [0.08, 0.08, 0.09, 0.66],
    band: [0.86, 0.33, 0.25, 0.66], bandG: [0.3, 0.7, 0.45, 0.66], ball: [0.32, 0.46, 0.78, 0.66], accent: [0.85, 0.55, 0.2, 0], red: [0.75, 0.2, 0.2, 0.33]
  };
  function Geo() { this.p = []; this.n = []; this.c = []; this.i = []; }
  Geo.prototype.push = function (pos, nor, idx, col, mtx) {
    const base = this.p.length / 3; (this.parts || (this.parts = [])).push(E3.CT.part(pos, mtx));
    for (let k = 0; k < pos.length; k += 3) {
      const p = mtx ? M.xf(mtx, [pos[k], pos[k + 1], pos[k + 2]]) : [pos[k], pos[k + 1], pos[k + 2]];
      let n = [nor[k], nor[k + 1], nor[k + 2]];
      if (mtx) n = V.norm([mtx[0] * n[0] + mtx[4] * n[1] + mtx[8] * n[2], mtx[1] * n[0] + mtx[5] * n[1] + mtx[9] * n[2], mtx[2] * n[0] + mtx[6] * n[1] + mtx[10] * n[2]]);
      this.p.push(p[0], p[1], p[2]); this.n.push(n[0], n[1], n[2]); this.c.push(Math.pow(col[0], 2.2), Math.pow(col[1], 2.2), Math.pow(col[2], 2.2), col[3]);
    }
    for (const x of idx) this.i.push(base + x);
    return this;
  };
  Geo.prototype.merge = function (g, mtx) {
    const base = this.p.length / 3; (this.parts || (this.parts = [])).push(...E3.CT.moved(g.parts || [], mtx));
    for (let k = 0; k < g.p.length; k += 3) {
      const p = mtx ? M.xf(mtx, [g.p[k], g.p[k + 1], g.p[k + 2]]) : [g.p[k], g.p[k + 1], g.p[k + 2]];
      let n = [g.n[k], g.n[k + 1], g.n[k + 2]];
      if (mtx) n = V.norm([mtx[0] * n[0] + mtx[4] * n[1] + mtx[8] * n[2], mtx[1] * n[0] + mtx[5] * n[1] + mtx[9] * n[2], mtx[2] * n[0] + mtx[6] * n[1] + mtx[10] * n[2]]);
      this.p.push(p[0], p[1], p[2]); this.n.push(n[0], n[1], n[2]);
    }
    for (const x of g.c) this.c.push(x);
    for (const x of g.i) this.i.push(base + x);
    return this;
  };
  Geo.prototype.arrays = function () {
    return { pos: new Float32Array(this.p), nor: new Float32Array(this.n), col: new Float32Array(this.c), idx: this.p.length / 3 > 65535 ? new Uint32Array(this.i) : new Uint16Array(this.i), count: this.i.length };
  };
  // ---------- prymitywy (lokalnie, wymiary w cm) ----------
  function rbox(sx, sy, sz, r) {
    const h = [sx / 2, sy / 2, sz / 2]; r = Math.min(r == null ? 0.8 : r, h[0] * 0.95, h[1] * 0.95, h[2] * 0.95);
    const samp = (hh) => { const s = [-hh, -hh + 0.3 * r, -hh + r * 0.72]; const inner = hh - r; const n = Math.max(1, Math.ceil(inner * 2 / 25)); for (let k = 0; k <= n; k++) s.push(-inner + 2 * inner * k / n); s.push(hh - r * 0.72, hh - 0.3 * r, hh); return s.filter((v, i, a) => i === 0 || v > a[i - 1] + 1e-4); };
    const S = [samp(h[0]), samp(h[1]), samp(h[2])];
    const pos = [], nor = [], idx = [];
    const faces = [[0, 1, 2, 1], [0, 1, 2, -1], [1, 2, 0, 1], [1, 2, 0, -1], [2, 0, 1, 1], [2, 0, 1, -1]];
    for (const [a, b, c, sg] of faces) {
      // oś c stała = sg*h[c], siatka po osiach a, b
      const A = S[a], B = S[b], base = pos.length / 3;
      for (let i = 0; i < A.length; i++) for (let j = 0; j < B.length; j++) {
        const q = [0, 0, 0]; q[a] = A[i]; q[b] = B[j]; q[c] = sg * h[c];
        const inner = [h[0] - r, h[1] - r, h[2] - r];
        const cl = [Math.max(-inner[0], Math.min(inner[0], q[0])), Math.max(-inner[1], Math.min(inner[1], q[1])), Math.max(-inner[2], Math.min(inner[2], q[2]))];
        let d = V.sub(q, cl); const L = V.len(d);
        let n; if (L < 1e-5) { n = [0, 0, 0]; n[c] = sg; } else n = V.mul(d, 1 / L);
        const p = r > 0 ? V.add(cl, V.mul(n, r)) : q;
        pos.push(p[0], p[1], p[2]); nor.push(n[0], n[1], n[2]);
      }
      for (let i = 0; i < A.length - 1; i++) for (let j = 0; j < B.length - 1; j++) {
        const v0 = base + i * B.length + j, v1 = v0 + 1, v2 = v0 + B.length, v3 = v2 + 1;
        // orientacja: normalna sg wzdłuż osi c; (a,b,c) cykliczne -> a x b = c
        if (sg > 0) idx.push(v0, v2, v1, v1, v2, v3); else idx.push(v0, v1, v2, v1, v3, v2);
      }
    }
    return { pos, nor, idx };
  }
  // walec wzdłuż osi Y od -h/2 do h/2, opcjonalnie zaokrąglone krawędzie (bev)
  function cyl(r, h, seg, caps, bev, r2) {
    seg = seg || 20; bev = Math.min(bev || 0, r * 0.45, h * 0.45); const rb = r2 == null ? r : r2;
    const pos = [], nor = [], idx = [];
    const prof = []; // [y, rad, ny, nr]
    const y0 = -h / 2, y1 = h / 2;
    if (caps !== false) prof.push([y0, 0, -1, 0]);
    if (bev > 0) { for (let k = 0; k <= 3; k++) { const a = k / 3 * Math.PI / 2; prof.push([y0 + bev - bev * Math.cos(a), rb - bev + bev * Math.sin(a), -Math.cos(a), Math.sin(a)]); } for (let k = 0; k <= 3; k++) { const a = k / 3 * Math.PI / 2; prof.push([y1 - bev + bev * Math.sin(a), r - bev + bev * Math.cos(a), Math.sin(a), Math.cos(a)]); } }
    else { if (caps !== false) prof.push([y0, rb, -1, 0]); prof.push([y0, rb, 0, 1]); prof.push([y1, r, 0, 1]); if (caps !== false) prof.push([y1, r, 1, 0]); }
    if (caps !== false) prof.push([y1, 0, 1, 0]);
    for (let i = 0; i < prof.length; i++) for (let j = 0; j <= seg; j++) {
      const a = j / seg * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), [y, rr, ny, nr] = prof[i];
      pos.push(rr * ca, y, rr * sa); const n = V.norm([nr * ca, ny, nr * sa]); nor.push(n[0], n[1], n[2]);
    }
    const W = seg + 1;
    for (let i = 0; i < prof.length - 1; i++) for (let j = 0; j < seg; j++) {
      const v0 = i * W + j, v1 = v0 + 1, v2 = v0 + W, v3 = v2 + 1;
      if (Math.abs(prof[i][0] - prof[i + 1][0]) < 1e-6 && Math.abs(prof[i][1] - prof[i + 1][1]) < 1e-6) continue;
      idx.push(v0, v1, v2, v1, v3, v2);
    }
    return { pos, nor, idx };
  }
  function sph(r, seg) {
    seg = seg || 16; const pos = [], nor = [], idx = [], rows = Math.ceil(seg / 2);
    for (let i = 0; i <= rows; i++) { const t = i / rows * Math.PI; for (let j = 0; j <= seg; j++) { const a = j / seg * Math.PI * 2; const n = [Math.sin(t) * Math.cos(a), -Math.cos(t), Math.sin(t) * Math.sin(a)]; pos.push(n[0] * r, n[1] * r, n[2] * r); nor.push(n[0], n[1], n[2]); } }
    const W = seg + 1; for (let i = 0; i < rows; i++) for (let j = 0; j < seg; j++) { const v0 = i * W + j, v1 = v0 + 1, v2 = v0 + W, v3 = v2 + 1; idx.push(v0, v1, v2, v1, v3, v2); }
    return { pos, nor, idx };
  }
  function torus(R, r, seg, seg2) {
    seg = seg || 24; seg2 = seg2 || 10; const pos = [], nor = [], idx = [];
    for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2; for (let j = 0; j <= seg2; j++) { const b = j / seg2 * Math.PI * 2; const n = [Math.cos(b) * Math.cos(a), Math.sin(b), Math.cos(b) * Math.sin(a)]; pos.push((R + r * Math.cos(b)) * Math.cos(a), r * Math.sin(b), (R + r * Math.cos(b)) * Math.sin(a)); nor.push(n[0], n[1], n[2]); } }
    const W = seg2 + 1; for (let i = 0; i < seg; i++) for (let j = 0; j < seg2; j++) { const v0 = i * W + j, v1 = v0 + 1, v2 = v0 + W, v3 = v2 + 1; idx.push(v0, v2, v1, v1, v2, v3); }
    return { pos, nor, idx };
  }
  // transformacje
  const T = (p, q) => M.qts(q || Q.id(), p, 1);
  const yawQ = (deg) => Q.axis([0, 1, 0], deg || 0);
  // walec między punktami a i b
  function cylAB(g, a, b, r, col, seg, bev, caps) {
    const d = V.sub(b, a), L = V.len(d); if (L < 1e-4) return;
    const q = Q.between([0, 1, 0], d); g.push(...Object.values(cyl(r, L, seg || 14, caps, bev)), col, T(V.lerp(a, b, 0.5), q));
  }
  function boxAt(g, c, s, col, q, r) { const b = rbox(s[0], s[1], s[2], r == null ? 0.8 : r); g.push(b.pos, b.nor, b.idx, col, T(c, q)); }
  function sphAt(g, c, r, col) { const s = sph(r, 28); g.push(s.pos, s.nor, s.idx, col, T(c)); }

  // ---------- modele sprzętu (układ lokalny: środek na podłodze, przód = +Z) ----------
  const MODELS = {};
  // ławka płaska: długość wzdłuż Z
  MODELS.bench = function (o) {
    const g = new Geo(), L = o.len || 122, H = o.h || 45, W = o.w || 28;
    boxAt(g, [0, H - 4.5, 0], [W, 9, L], C.pad, null, 3.2);
    boxAt(g, [0, H - 11, 0], [7, 4, L - 24], C.frame, null, 0.8);
    for (const z of [-(L / 2 - 16), L / 2 - 16]) {
      boxAt(g, [0, (H - 11) / 2, z], [6, H - 11, 6], C.frame, null, 0.8);
      boxAt(g, [0, 2.5, z], [44, 5, 7], C.frame, null, 1.2);
      for (const x of [-20, 20]) boxAt(g, [x, 0.6, z], [6, 1.2, 8], C.rubber, null, 0.5);
    }
    return g;
  };
  // ławka skośna: siedzisko + oparcie pod kątem ang (stopnie od poziomu); oparcie wznosi się w stronę -Z
  MODELS.incline = function (o) {
    const g = new Geo(), ang = o.ang == null ? 35 : o.ang, H = o.h || 46, W = o.w || 28;
    const hinge = [0, H - 4.5, -8];
    boxAt(g, [0, H - 7.3, 7], [W, 9, 30], C.pad, Q.axis([1, 0, 0], -8), 3.2);
    const gap = o.gap || 0, L = (o.len || 80), dir = [0, Math.sin(ang * Math.PI / 180), -Math.cos(ang * Math.PI / 180)]; // o.len: długość oparcia
    const c = V.add(hinge, V.mul(dir, (L + gap) / 2));
    boxAt(g, V.add(c, V.mul([0, Math.cos(ang * Math.PI / 180), Math.sin(ang * Math.PI / 180)], 0)), [W, 9, L - gap], C.pad, Q.axis([1, 0, 0], ang), 3.2);
    boxAt(g, [0, 3, -10], [7, 6, 110], C.frame, null, 0.8);
    boxAt(g, [0, (H - 9) / 2, 8], [6, H - 9, 6], C.frame, null, 0.8);
    const top = V.add(hinge, V.mul(dir, L * 0.62));
    cylAB(g, [0, 5, -58], V.add(top, [0, -6, 0]), 2.6, C.frame, 10);
    for (const z of [-62, 40]) { boxAt(g, [0, 2.5, z], [44, 5, 7], C.frame, null, 1.2); for (const x of [-20, 20]) boxAt(g, [x, 0.6, z], [6, 1.2, 8], C.rubber, null, 0.5); }
    return g;
  };
  // hantel z okrągłymi, gumowanymi głowicami wzdłuż osi X, środek w (0,0,0)
  MODELS.dumbbell = function (o) {
    const g = new Geo(), hw = o.head || 6.2, hl = o.hl || 8.5, grip = o.grip || 13.5;
    cylAB(g, [-grip / 2 - 1.5, 0, 0], [grip / 2 + 1.5, 0, 0], 1.5, C.chrome, 24);
    for (const s of [-1, 1]) {
      cylAB(g, [s * (grip / 2), 0, 0], [s * (grip / 2 + 1.4), 0, 0], 2.7, C.chrome, 28, 0.5);
      const a = [s * (grip / 2 + 1.4), 0, 0], b = [s * (grip / 2 + 1.4 + hl), 0, 0];
      cylAB(g, a, b, hw, C.plate, 36, Math.min(1.8, hl * 0.22));
      cylAB(g, V.add(b, [s * 0.2, 0, 0]), V.add(b, [s * 0.55, 0, 0]), hw * 0.5, C.chrome, 28, 0.15);
    }
    return g;
  };
  // sztanga / gryf wzdłuż X
  MODELS.barbell = function (o) {
    const g = new Geo(), L = o.len || 200, pr = o.plate || 22.5;
    cylAB(g, [-L / 2, 0, 0], [L / 2, 0, 0], 1.4, C.chrome, 14);
    for (const s of [-1, 1]) {
      cylAB(g, [s * 64, 0, 0], [s * 66, 0, 0], 3.2, C.chrome, 16, 0.3);
      cylAB(g, [s * 66, 0, 0], [s * (L / 2 - 2), 0, 0], 2.5, C.chrome, 16);
      if (pr > 0) { cylAB(g, [s * 67, 0, 0], [s * 72, 0, 0], pr, C.plate, 28, 0.8); cylAB(g, [s * 72.2, 0, 0], [s * 74, 0, 0], pr * 0.62, C.plate, 24, 0.4); }
    }
    return g;
  };
  // drążek prosty (np. wyciąg) wzdłuż X
  MODELS.latbar = function (o) {
    const g = new Geo(), L = o.len || 118;
    cylAB(g, [-L / 2 + 14, 0, 0], [L / 2 - 14, 0, 0], 1.6, C.chrome, 14);
    for (const s of [-1, 1]) {
      const a = [s * (L / 2 - 14), 0, 0], b = [s * L / 2, -6, 0];
      cylAB(g, a, b, 1.6, C.chrome, 14); cylAB(g, V.lerp(a, b, 0.25), V.lerp(a, b, 0.95), 2.2, C.rubber, 14, 0.6);
      sphAt(g, a, 1.6, C.chrome);
    }
    sphAt(g, [0, 1.6, 0], 2.2, C.steel);
    return g;
  };
  MODELS.mat = function (o) { const g = new Geo(); boxAt(g, [0, 0.6, 0], [o.w || 62, 1.2, o.len || 180], o.col || C.mat, null, 0.55); return g; };
  // wyciąg górny (stanowisko ściągania drążka); użytkownik siedzi w (0,0,0) twarzą do +Z
  MODELS.latmachine = function (o) {
    const g = new Geo();
    // podstawa: dwie szyny boczne + poprzeczka z tyłu (stopy na podłodze między szynami)
    for (const x of [-30, 30]) { boxAt(g, [x, 2.5, 20], [7, 5, 104], C.frame, null, 1.2); for (const z of [-28, 68]) boxAt(g, [x, 0.6, z], [8, 1.2, 8], C.rubber, null, 0.5); }
    boxAt(g, [0, 2.5, -30], [67, 5, 7], C.frame, null, 1.2);
    boxAt(g, [0, 2.5, 68], [67, 5, 7], C.frame, null, 1.2);
    // kolumna z przodu, belka górna i bloczek
    boxAt(g, [0, 118, 66], [14, 236, 12], C.frame, null, 1.2);
    boxAt(g, [0, 234, 34], [10, 9, 76], C.frame, null, 1.2);
    cylAB(g, [-3, 226, 2], [3, 226, 2], 5.5, C.steel, 24, 0.6); cylAB(g, [-4, 226, 2], [4, 226, 2], 1.4, C.chrome, 12);
    boxAt(g, [0, 231, 2], [10, 6, 12], C.frame, null, 1);
    // stos ciężarów za kolumną
    for (const x of [-9, 9]) cylAB(g, [x, 5, 79], [x, 160, 79], 1.0, C.chrome, 10);
    for (let k = 0; k < 12; k++) boxAt(g, [0, 8 + k * 4.2, 79], [26, 3.8, 9], C.plate, null, 0.6);
    boxAt(g, [0, 162, 79], [30, 4, 12], C.frame, null, 1);
    // siedzisko i wałki na uda
    boxAt(g, [0, 25, -6], [8, 42, 8], C.frame, null, 0.8);
    boxAt(g, [0, 47, -6], [38, 8, 40], C.pad, null, 3.2);
    boxAt(g, [0, 44, 30], [7, 5, 64], C.frame, null, 0.8);
    cylAB(g, [0, 46, 26], [0, 70, 17], 2.8, C.frame, 10);
    for (const s of [-1, 1]) cylAB(g, [s * 3, 70.5, 17], [s * 25, 70.5, 17], 5.5, C.pad, 20, 2);
    return g;
  };
  E3.GEAR = { Geo, C, MODELS, prim: { rbox, cyl, sph, torus }, cylAB, boxAt, sphAt, T, yawQ };
})();

;
// ---- gear2.js ----
// E3 — rozszerzona biblioteka sprzętu: wyciągi, maszyny, cardio, akcesoria (prymitywy z gear.js).
(function () {
  'use strict';
  const { V, Q } = E3; const G = E3.GEAR; const { Geo, C, MODELS, cylAB, boxAt, sphAt, prim, T } = G;
  const D = Math.PI / 180;
  const box = (g, c, s, col, r, q) => boxAt(g, c, s, col || C.frame, q || null, r == null ? 0.8 : r);
  const rx = (deg) => Q.axis([1, 0, 0], deg), ry = (deg) => Q.axis([0, 1, 0], deg), rz = (deg) => Q.axis([0, 0, 1], deg);
  const tube = (g, a, b, r, col) => cylAB(g, a, b, r || 2.6, col || C.frame, 12);
  const foot = (g, x, z) => box(g, [x, 0.6, z], [8, 1.2, 8], C.rubber, 0.5);
  function wheel(g, c, axis, r, w, col) { const a = V.add(c, V.mul(axis, -(w || 2) / 2)), b = V.add(c, V.mul(axis, (w || 2) / 2)); cylAB(g, a, b, r, col || C.steel, 24, 0.5); cylAB(g, V.add(a, V.mul(axis, -0.6)), V.add(b, V.mul(axis, 0.6)), r * 0.25, C.chrome, 12); }
  function stack(g, c, n, w) { // stos ciężarów (środek podstawy c)
    w = w || 24; for (const x of [-w / 2 + 3, w / 2 - 3]) cylAB(g, V.add(c, [x, 2, 0]), V.add(c, [x, 150, 0]), 0.9, C.chrome, 10);
    for (let k = 0; k < (n || 12); k++) box(g, V.add(c, [0, 6 + k * 4.2, 0]), [w, 3.8, 9], C.plate, 0.6);
    box(g, V.add(c, [0, 152, 0]), [w + 4, 4, 12], C.frame, 1);
  }
  function rails(g, x, z, len) { for (const s of [-1, 1]) box(g, [s * x, 3, z], [5, 6, len], C.frame, 1.2); box(g, [0, 3, z - len / 2 + 4], [2 * x + 5, 6, 8], C.frame, 1.2); box(g, [0, 3, z], [7, 6, len], C.frame, 1.2); }
  function padAt(g, c, s, q, col) { boxAt(g, c, s, col || C.pad, q || null, Math.min(3.2, s[1] * 0.4)); }
  function addM(name, fn) { MODELS[name] = fn; }
  function sub(g, other, at, q) { g.merge(other, T(at || [0, 0, 0], q)); }

  // ---------- wyciąg pojedynczy: kolumna w (0,0,0), bloczek z przodu (+Z) na wysokości o.h ----------
  addM('cable', function (o) {
    const g = new Geo(), h = o.h == null ? 100 : o.h;
    box(g, [0, 2, -6], [54, 4, 60], C.frame, 1.2); foot(g, -22, -30); foot(g, 22, -30); foot(g, -22, 20); foot(g, 22, 20);
    box(g, [0, 117, 0], [16, 230, 16], C.frame, 1.2);
    box(g, [0, 233, -8], [20, 6, 34], C.frame, 1.2);
    for (const x of [-4.5, 4.5]) tube(g, [x, 8, 10], [x, 222, 10], 1.1, C.steel);
    const y = Math.max(12, Math.min(215, h));
    box(g, [0, y, 11.5], [13, 12, 6], C.frameL, 1);
    wheel(g, [0, y, 15], [1, 0, 0], 4.2, 2.2);
    stack(g, [0, 0, -22], 12, 22);
    return g;
  });
  // bramownica: dwa wyciągi w x = ±w/2 zwrócone do środka; o.hl / o.hr wysokości bloczków
  addM('crossover', function (o) {
    const g = new Geo(), w = o.w || 210, hl = o.hl == null ? (o.h == null ? 100 : o.h) : o.hl, hr = o.hr == null ? (o.h == null ? 100 : o.h) : o.hr;
    sub(g, MODELS.cable({ h: hl }), [w / 2, 0, 0], ry(-90));
    sub(g, MODELS.cable({ h: hr }), [-w / 2, 0, 0], ry(90));
    box(g, [0, 236, 0], [w + 16, 7, 9], C.frame, 1.2);
    for (const x of [-34, 34]) { tube(g, [x, 236, 0], [x, 228, 12], 1.6, C.frame); cylAB(g, [x - 12, 228, 12], [x + 12, 228, 12], 1.5, C.chrome, 12); }
    return g;
  });
  // ---------- suwnica Smitha: prowadnice w x = ±62, gryf jako rekwizyt w dłoniach ----------
  addM('smith', function (o) {
    const g = new Geo();
    for (const x of [-70, 70]) { box(g, [x, 110, -28], [8, 220, 8]); box(g, [x, 110, 28], [8, 220, 8]); box(g, [x, 2.5, 0], [10, 5, 80], C.frame, 1.2); box(g, [x, 218, 0], [10, 6, 64]); foot(g, x, -36); foot(g, x, 36); }
    box(g, [0, 222, -28], [148, 7, 7]); box(g, [0, 222, 28], [148, 7, 7]); box(g, [0, 3, -32], [148, 6, 7]);
    for (const x of [-62, 62]) { tube(g, [x, 6, 0], [x, 216, 0], 1.3, C.chrome); box(g, [x, 216, 0], [6, 6, 10], C.frame); box(g, [x, 6, 0], [6, 6, 10], C.frame); }
    for (const x of [-66, 66]) for (let k = 0; k < 7; k++) box(g, [x, 40 + k * 22, -6], [3, 2, 4], C.steel, 0.4);
    return g;
  });
  // gryf Smitha (rekwizyt) — oś X, z hakami i talerzami
  addM('smithbar', function (o) {
    const g = new Geo(); cylAB(g, [-72, 0, 0], [72, 0, 0], 1.5, C.chrome, 14);
    for (const s of [-1, 1]) { box(g, [s * 62, 0, 0], [7, 8, 9], C.frameL, 1); if (!(o && o.noplate)) cylAB(g, [s * 66, 0, 0], [s * 69, 0, 0], 16, C.plate, 24, 0.6); cylAB(g, [s * 47, 0, 0], [s * 47.8, 0, 0], 2.6, C.chrome, 12); }
    return g;
  });
  // ---------- stojak (rama) z hakami na o.hook i drążkiem u góry ----------
  addM('rack', function (o) {
    const g = new Geo(), hk = o.hook || 135, w = o.w || 112;
    for (const x of [-w / 2, w / 2]) { box(g, [x, 115, 0], [7, 230, 7]); box(g, [x, 2.5, 0], [9, 5, 70], C.frame, 1.2); foot(g, x, -32); foot(g, x, 32); box(g, [x, hk, 5], [6, 4, 10], C.steel, 0.6); box(g, [x, hk + 4, 9], [6, 6, 2], C.steel, 0.4);
      for (let k = 0; k < 18; k++) sphAt(g, [x, 30 + k * 10, 3.6], 0.8, C.wall); }
    box(g, [0, 228, 0], [w + 8, 6, 7]); cylAB(g, [-w / 2, 222, 10], [w / 2, 222, 10], 1.6, C.chrome, 14);
    for (const x of [-w / 2, w / 2]) tube(g, [x, 228, 0], [x, 222, 10], 1.4);
    return g;
  });
  // drążek do podciągania: drążek wzdłuż X na wysokości o.h, w (0, h, 0)
  addM('pullbar', function (o) {
    const g = new Geo(), h = o.h || 228, w = o.w || 130;
    for (const x of [-w / 2, w / 2]) { box(g, [x, (h + 12) / 2, -42], [8, h + 12, 8]); box(g, [x, 2.5, -16], [10, 5, 80], C.frame, 1.2); foot(g, x, -54); foot(g, x, 26); tube(g, [x, h, -42], [x, h, 0], 2.2); }
    cylAB(g, [-w / 2 - 4, h, 0], [w / 2 + 4, h, 0], 1.5, C.chrome, 16);
    for (const x of [-w / 2 + 6, w / 2 - 6]) cylAB(g, [x - 5, h, 0], [x + 5, h, 0], 2.1, C.rubber, 14, 0.5);
    box(g, [0, h + 12, -42], [w + 8, 6, 8]);
    return g;
  });
  // poręcze: dwa drążki wzdłuż Z w x = ±s/2 na wysokości o.h (środek drążków w z = 0)
  addM('dipbars', function (o) {
    const g = new Geo(), h = o.h || 118, s = o.s || 54, L = o.len || 60;
    for (const x of [-s / 2, s / 2]) {
      cylAB(g, [x, h, -L / 2], [x, h, L / 2], 1.4, C.chrome, 14); cylAB(g, [x, h, -L / 2 + 4], [x, h, L / 2 - 4], 1.5, C.rubber, 14, 0.6);
      for (const z of [-L / 2, L / 2]) { tube(g, [x + Math.sign(x) * 3, 0, z * 1.3], [x, h, z], 2.4); foot(g, x + Math.sign(x) * 3, z * 1.3); }
    }
    box(g, [0, 4, -L / 2 * 1.3], [s + 10, 6, 6]); box(g, [0, 4, L / 2 * 1.3], [s + 10, 6, 6]);
    return g;
  });
  // ---------- ławka skośna ujemna (głowa niżej): o.ang w dół ----------
  addM('rowbench', function () { // ławka wyciągu dolnego: długie siedzisko i dwie płyty pod stopy
    const g = new Geo();
    padAt(g, [0, 38, 2], [30, 8, 62], null); box(g, [0, 20, -16], [8, 30, 8]); box(g, [0, 20, 22], [8, 30, 8]); box(g, [0, 5, 48], [9, 8, 142]);
    box(g, [0, 2.5, -20], [54, 5, 8], C.frame, 1.2); foot(g, -25, -20); foot(g, 25, -20);
    for (const s of [-1, 1]) { boxAt(g, [s * 14, 18, 67.5], [15, 30, 3], C.frameL, rx(-12), 1.2); boxAt(g, [s * 14, 18, 66], [13, 27, 1.4], C.rubber, rx(-12), 0.5); tube(g, [s * 4, 6, 70], [s * 14, 14, 69], 2.2); }
    return g;
  });
  addM('mtower', function (o) { // rama maszyny ze stosem ciężarków
    const g = new Geo(), w = o.w || 80, h = o.h || 170;
    for (const s of [-1, 1]) { box(g, [s * w / 2, h / 2, 0], [7, h, 8]); box(g, [s * w / 2, 2.5, 0], [9, 5, 46], C.frame, 1.2); foot(g, s * w / 2, -20); foot(g, s * w / 2, 20); }
    box(g, [0, h - 4, 0], [w, 8, 8]); box(g, [0, 5, 0], [w, 7, 7]); stack(g, [0, 0, 0], 12, 22);
    return g;
  });
  // uchwyty dla dłoni: o.b = [[środek, oś, punkt mocowania | null], …] (środek i oś liczy bake z ułożenia dłoni)
  addM('grips', function (o) {
    const g = new Geo();
    for (const [c, ax, to] of o.b) { const e = V.add(c, V.mul(ax, 8)), f = V.add(c, V.mul(ax, -8)); cylAB(g, f, e, 1.5, C.rubber, 14, 0.5); if (to) { const n = V.dist(e, to) < V.dist(f, to) ? e : f; tube(g, n, to, 1.4); } }
    return g;
  });
  addM('strut', function (o) { // wsporniki łączące osie dźwigni z ramą maszyny
    const g = new Geo(); for (const [a, b] of o.s) { tube(g, a, b, 2.6); if (b[1] < 1) box(g, [b[0], 1.5, b[2]], [16, 3, 24], C.frame, 1); }
    return g;
  });
  addM('roman', function () { // ławka rzymska 45°
    const g = new Geo(); const q = rx(45); // poduszka równoległa do nóg
    for (const x of [-9, 9]) padAt(g, [x * 1.05, 64.3, 6.6], [15, 7, 24], rx(-45), C.pad);
    tube(g, [0, 8, -66], [0, 59, 2], 3.2); tube(g, [0, 60, 4], [0, 4, 36], 3); box(g, [0, 3, -14], [7, 6, 128]);
    for (const z of [-74, 46]) { box(g, [0, 2.5, z], [56, 5, 7], C.frame, 1.2); foot(g, -26, z); foot(g, 26, z); }
    for (const s of [-1, 1]) { cylAB(g, [s * 3, 20, -73], [s * 24, 20, -73], 4.6, C.pad, 18, 2); }
    tube(g, [0, 8, -66], [0, 20, -73], 2.4); padAt(g, [0, 7.2, -54.6], [46, 2.4, 25], rx(45), C.rubber);
    return g;
  });
  addM('captain', function () { // poręcze z oparciem do unoszenia kolan
    const g = new Geo();
    padAt(g, [0, 134, -15.5], [28, 58, 7], rx(0), C.pad); box(g, [0, 100, -24], [10, 200, 8]);
    for (const s of [-1, 1]) { padAt(g, [s * 25, 109, 10], [12, 7, 34], rx(0), C.pad); tube(g, [s * 25, 103, -20], [s * 25, 103, 26], 2.4); tube(g, [s * 25, 103, -20], [0, 103, -24], 2.4); cylAB(g, [s * 25, 104, 30], [s * 25, 126, 30], 1.5, C.rubber, 14, 0.6);
      tube(g, [s * 25, 103, 26], [s * 25, 104, 30], 2.2); box(g, [s * 30, 3, 4], [7, 6, 80], C.frame, 1.2); tube(g, [s * 30, 4, -30], [s * 25, 103, -18], 2.6); foot(g, s * 30, -30); foot(g, s * 30, 38); }
    box(g, [0, 3, -28], [66, 6, 7], C.frame, 1.2);
    return g;
  });
  addM('decline', function (o) {
    const g = new Geo(), ang = o.ang == null ? 20 : o.ang;
    const L = 120, c = [0, 46 - 4.5, 0];
    padAt(g, c, [28, 9, L], rx(-ang));
    box(g, [0, 3, 0], [7, 6, 120]); for (const z of [-46, 46]) { box(g, [0, 2.5, z], [44, 5, 7], C.frame, 1.2); foot(g, -20, z); foot(g, 20, z); }
    box(g, [0, 22, -30], [6, 40, 6]); box(g, [0, 34, 34], [6, 62, 6]);
    for (const s of [-1, 1]) cylAB(g, [s * 3, 64, 52], [s * 22, 64, 52], 5.5, C.pad, 18, 2);
    return g;
  });
  // ---------- modlitewnik: siedzisko i pochyły pulpit na ramiona (pulpit przed użytkownikiem, +Z) ----------
  addM('preacher', function (o) {
    const g = new Geo(), ang = o.ang == null ? 45 : o.ang, sh = o.sh || 55;
    padAt(g, [0, sh - 4, -8], [34, 8, 30]); box(g, [0, (sh - 8) / 2, -8], [6, sh - 8, 6]);
    const pc = [0, (o.py || 100) - 0.9, (o.pz || 16) + 3.8];
    padAt(g, pc, [46, 6.4, 30], rx(-ang));
    tube(g, [0, 4, 12], [0, pc[1] - 10, pc[2] + 4], 3);
    const cr = o.cradle || [92, 40]; // podpórka na gryf [y, z]
    for (const s of [-1, 1]) cylAB(g, [s * 6, cr[0], cr[1]], [s * 24, cr[0], cr[1]], 1.4, C.steel, 10);
    box(g, [0, 2.5, 6], [8, 5, 80], C.frame, 1.2); box(g, [0, 2.5, -24], [50, 5, 7], C.frame, 1.2); box(g, [0, 2.5, 40], [50, 5, 7], C.frame, 1.2);
    return g;
  });
  // ---------- suwnica 45° (leg press): siedzisko w okolicy (0, 30, 0), szyny w górę do +Z pod kątem 45° ----------
  // o.rail = [y, z]: punkt na osi szyn (przy dolnym położeniu sań), o.travel: droga sań
  addM('legpress', function (o) {
    const g = new Geo(), d = [0, Math.SQRT1_2, Math.SQRT1_2], rl = o.rail || [60, 78], tr = o.travel || 30;
    const P0 = [0, rl[0], rl[1]], lo = V.add(P0, V.mul(d, -30)), hi = V.add(P0, V.mul(d, tr + 26));
    for (const x of [-34, 34]) {
      const at = (p) => [x, p[1], p[2]];
      tube(g, at(lo), at(hi), 2.6, C.steel);
      tube(g, [x, 3, lo[2]], at(lo), 3); tube(g, [x, 3, hi[2]], at(hi), 3); tube(g, [x, 3, -52], [x, 3, hi[2] + 8], 3);
      foot(g, x, -52); foot(g, x, hi[2] + 8);
      boxAt(g, at(V.add(P0, V.mul(d, -22))), [7, 7, 7], C.accent || C.frameL, rx(-45), 1.5); // ograniczniki
    }
    tube(g, [-34, 3, -52], [34, 3, -52], 3); tube(g, [-34, 3, hi[2] + 8], [34, 3, hi[2] + 8], 3);
    tube(g, [-34, hi[1], hi[2]], [34, hi[1], hi[2]], 2.6); tube(g, [-34, 3, lo[2]], [34, 3, lo[2]], 2.6);
    padAt(g, [0, 30, -6], [40, 8, 40], rx(-12));             // siedzisko
    padAt(g, [0, 56, -38], [40, 8, 62], rx(o.back == null ? 32 : o.back)); // oparcie
    box(g, [0, 14, -14], [26, 26, 30]); tube(g, [0, 46, -48], [0, 3, -52], 3);
    for (const s of [-1, 1]) { tube(g, [s * 26, 20, -10], [s * 30, 37, 4], 1.6, C.frameL); cylAB(g, [s * 30, 36, 4], [s * 30, 52, 4], 1.5, C.rubber, 12, 0.5); }
    return g;
  });
  // platforma suwnicy z saniami (rekwizyt, podąża za stopami): układ lokalny Y = w górę płyty, Z = od ćwiczącego; lico płyty w z = 0
  addM('lpplate', function (o) {
    const g = new Geo(), dy = o.dy || 0;
    box(g, [0, dy, 2.8], [60, 50, 5], C.frameL, 1.5); box(g, [0, dy, 0.1], [54, 45, 0.8], C.rubber, 0.3);
    box(g, [0, dy - 26, -1], [60, 3, 7], C.frame, 1); // próg pod piętami
    for (const x of [-20, 20]) box(g, [x, dy - 4, 18], [5, 12, 26], C.frame);
    box(g, [0, dy - 4, 32], [80, 7, 7], C.frame, 1.5);
    for (const s of [-1, 1]) {
      box(g, [s * 34, dy - 4, 32], [9, 11, 12], C.frameL, 2);             // wózek na szynie
      cylAB(g, [s * 40, dy - 4, 32], [s * 58, dy - 4, 32], 2.4, C.chrome, 12);
      cylAB(g, [s * 43, dy - 4, 32], [s * 50, dy - 4, 32], 13, C.plate, 28, 0.8);
      cylAB(g, [s * 50.2, dy - 4, 32], [s * 51, dy - 4, 32], 5, C.steel, 16);
    }
    return g;
  });
  // ---------- maszyna hack: platforma pochyła, szyny do tyłu (-Z) pod kątem ----------
  addM('hack', function (o) {
    const g = new Geo(), ang = o.ang == null ? 45 : o.ang;
    box(g, [0, 3, -30], [90, 6, 180], C.frame, 1.2); for (const x of [-40, 40]) { foot(g, x, -115); foot(g, x, 55); }
    padAt(g, [0, 9.6, 22], [64, 6, 46], rx(-20), C.frameL);  // platforma stóp
    const d = [0, Math.sin(ang * D), -Math.cos(ang * D)];
    for (const x of [-24, 24]) { const a = [x, 8, 8], b = V.add(a, V.mul(d, 200)); tube(g, a, b, 2.6, C.steel); tube(g, [x, 4, b[2]], b, 3.2); }
    return g;
  });
  // sanie hack (rekwizyt podążający za klatką): oparcie + poduszki na barki; oparcie skierowane do +Z
  addM('hacksled', function (o) {
    const g = new Geo(); padAt(g, [0, -18, -10], [40, 70, 8]);
    for (const s of [-1, 1]) { padAt(g, [s * 14, 21.5, 2], [12, 8, 20]); }
    box(g, [0, -18, -16], [50, 60, 4], C.frame);
    for (const s of [-1, 1]) { tube(g, [s * 24, -34, -16], [s * 34, -34, -10], 1.8); tube(g, [s * 34, -34, -10], [s * 34, -34, 20], 1.8); cylAB(g, [s * 34, -34, 20], [s * 34, -8, 20], 1.5, C.rubber, 14, 0.5); } // uchwyty w dłoniach
    return g;
  });
  // ---------- maszyny z siedziskiem: siedzisko w (0, sh, 0), oparcie z tyłu (-Z) ----------
  // o: sh wys. siedziska, back kąt oparcia od pionu (+ odchylone), bz pozycja oparcia, chest (podparcie klatki z przodu: [y, z, kąt]), tower 'back'|'L'|'R'|'front'|'none'
  addM('mseat', function (o) {
    const g = new Geo(), sh = o.sh || 48, back = o.back == null ? 8 : o.back, bz = o.bz == null ? -24 : o.bz;
    padAt(g, [0, sh - 4, o.sz || -4], [40, 8, o.sd || 40], o.sp ? rx(o.sp) : null);
    box(g, [0, (sh - 8) / 2, o.sz || -4], [7, sh - 8, 7]);
    rails(g, 30, -10, 70); for (const x of [-30, 30]) { foot(g, x, -42); foot(g, x, 22); }
    if (back !== null && o.noback !== true) {
      const bh = o.bh || 62, bq = rx(-back), c = V.add([0, sh + 4, bz], Q.rot(bq, [0, bh / 2, 0]));
      padAt(g, c, [38, bh, 8], bq); tube(g, [0, 8, bz - 6], V.add(c, Q.rot(bq, [0, -bh / 4, -5])), 3);
    }
    if (o.chest) { const [cy, cz, ca] = o.chest; padAt(g, [0, cy, cz + 1.6], [30, 34, 8], rx(ca || 0)); tube(g, [0, 8, cz + 14], [0, cy - 8, cz + 6], 3); box(g, [0, 3, cz + 10], [8, 6, 40], C.frame, 1.2); }
    if (o.knee) { const [ky, kz] = o.knee; for (const s of [-1, 1]) cylAB(g, [s * 4, ky, kz], [s * 24, ky, kz], 5.5, C.pad, 18, 2); tube(g, [0, sh - 6, kz - 4], [0, ky, kz], 2.4); }
    if (o.armpad) { const [ay, az0, aa] = o.armpad, az = az0 + 2.4; padAt(g, [0, ay - 2, az], [50, 6.4, 26], rx(-(aa || 40))); tube(g, [0, sh - 8, az - 6], [0, ay - 6, az], 3); }
    const tw = o.tower || 'back';
    if (tw !== 'none') {
      const tp = tw === 'back' ? [0, 0, bz - 46] : tw === 'front' ? [0, 0, o.tz || 70] : tw === 'L' ? [62, 0, -10] : [-62, 0, -10];
      box(g, V.add(tp, [0, 110, 0]), [36, 220, 16], C.frame, 1.4); box(g, V.add(tp, [0, 2.5, 0]), [50, 5, 30], C.frame, 1.2);
      stack(g, V.add(tp, [0, 0, tw === 'back' ? -14 : tw === 'front' ? 14 : 0]), 12, 22);
      if (o.top) { box(g, [0, o.top[0], (o.top[1] + tp[2]) / 2], [10, 9, Math.abs(o.top[1] - tp[2]) + 10]); }
    }
    return g;
  });
  // dźwignia maszyny z uchwytem (rekwizyt na dłoni): pręt + uchwyt
  addM('mhandle', function (o) {
    const g = new Geo(); cylAB(g, [-6.5, 0, 0], [6.5, 0, 0], 1.5, C.rubber, 14, 0.6); cylAB(g, [-8, 0, 0], [8, 0, 0], 1.2, C.chrome, 10); return g;
  });
  // poduszka wałka (rekwizyt): walec wzdłuż X
  addM('roll', function (o) { const g = new Geo(), L = o.len || 34, r = o.r || 6; cylAB(g, [-L / 2, 0, 0], [L / 2, 0, 0], r, C.pad, 20, 2); cylAB(g, [-L / 2 - 2, 0, 0], [L / 2 + 2, 0, 0], 1.4, C.chrome, 10); return g; });
  // płaska poduszka (rekwizyt): prostopadłościan
  addM('padblock', function (o) { const g = new Geo(); padAt(g, [0, 0, 0], o.s || [30, 8, 30]); return g; });
  // ---------- ławki do maszyn nóg ----------
  // prostowanie nóg: siedzisko (0, sh, 0), oparcie z tyłu, oś dźwigni w x = 26 na wysokości kolan
  addM('legext', function (o) {
    const g = new Geo(), sh = o.sh || 50;
    padAt(g, [0, sh - 4, -2], [40, 8, 42]); padAt(g, [0, sh + 34, -26], [40, 64, 8], rx(-8));
    rails(g, 31, -6, 76); box(g, [0, (sh - 8) / 2, -6], [10, sh - 8, 10]); tube(g, [0, 8, -34], [0, sh + 30, -30], 3);
    box(g, [30, sh + 2, 20], [8, 16, 12]); tube(g, [30, 6, 10], [30, sh - 4, 20], 3); for (const x of [-26, 26]) { foot(g, x, -42); foot(g, x, 30); }
    for (const s of [-1, 1]) box(g, [s * 23, sh + 10, -6], [4, 3, 26], C.rubber, 0.8);
    box(g, [-48, 110, -20], [30, 220, 16], C.frame, 1.4); stack(g, [-48, 0, -34], 12, 20);
    return g;
  });
  // uginanie nóg leżąc: ławka z podwyższeniem pod biodra, głowa w stronę +Z
  addM('legcurl', function (o) {
    const g = new Geo();
    padAt(g, [0, 62.4, 28], [36, 8, 60], rx(-6)); padAt(g, [0, 68.2, -12], [36, 8, 34], rx(18));
    box(g, [0, 3, 0], [56, 6, 120], C.frame, 1.2); box(g, [0, 34, 20], [8, 60, 8]); box(g, [0, 34, -24], [8, 60, 8]);
    box(g, [26, 68, -40], [8, 12, 12]); tube(g, [26, 6, -40], [26, 62, -40], 3); for (const x of [-24, 24]) { foot(g, x, -55); foot(g, x, 55); }
    box(g, [-46, 110, 10], [30, 220, 16], C.frame, 1.4); stack(g, [-46, 0, -4], 12, 20);
    return g;
  });
  // uginanie nóg siedząc: siedzisko (0, sh, 0), oparcie odchylone, wałek nad udami
  addM('legcurl_s', function (o) {
    const g = new Geo(), sh = o.sh || 50;
    padAt(g, [0, sh - 4, -2], [40, 8, 44]); padAt(g, [0, sh + 30, -30], [40, 60, 8], rx(-16));
    box(g, [0, 3, -6], [60, 6, 80], C.frame, 1.2); box(g, [0, (sh - 8) / 2, -6], [10, sh - 8, 10]);
    box(g, [30, sh + 4, 22], [8, 14, 12]); tube(g, [30, 6, 10], [30, sh, 22], 3); for (const x of [-26, 26]) { foot(g, x, -44); foot(g, x, 30); }
    tube(g, [30, sh + 30, 4], [30, sh + 4, 22], 2.4); box(g, [-48, 110, -20], [30, 220, 16], C.frame, 1.4); stack(g, [-48, 0, -34], 12, 20);
    return g;
  });
  // wspięcia siedząc: siedzisko (0, sh, 0), platforma pod przodostopie z przodu
  addM('calfseat', function (o) {
    const g = new Geo(), sh = o.sh || 46;
    padAt(g, [0, sh - 4, -6], [36, 8, 36]); box(g, [0, (sh - 8) / 2, -6], [8, sh - 8, 8]);
    box(g, [0, 8, 36], [44, 10, 22], C.frameL, 1.2); box(g, [0, 3, 14], [56, 6, 90], C.frame, 1.2); for (const x of [-24, 24]) { foot(g, x, -26); foot(g, x, 54); }
    if (!o.nopad) { tube(g, [0, 6, 48], [0, sh + 10, 44], 3); box(g, [0, sh + 12, 40], [8, 8, 10]); }
    return g;
  });
  // odwodzenie nóg: siedzisko (0, sh, 0), oparcie odchylone
  addM('abductor', function (o) {
    const g = new Geo(), sh = o.sh || 48;
    padAt(g, [0, sh - 4, 0], [42, 8, 40]); padAt(g, [0, sh + 28, -28], [40, 62, 8], rx(-25));
    rails(g, 36, 0, 90); box(g, [0, (sh - 8) / 2, 0], [12, sh - 8, 12]); for (const x of [-30, 30]) { foot(g, x, -40); foot(g, x, 40); }
    for (const s of [-1, 1]) { box(g, [s * 6, sh - 2, 30], [6, 6, 22], C.frame); padAt(g, [s * 12, sh - 12, 40], [6, 14, 14], null, C.rubber); }
    box(g, [0, 60, -62], [36, 120, 16], C.frame, 1.4); stack(g, [0, 0, -76], 10, 22);
    return g;
  });
  // ---------- T-sztanga z podparciem klatki: podparcie pochyłe, platforma stóp ----------
  addM('tbar', function (o) {
    const g = new Geo();
    box(g, [0, 3, 0], [70, 6, 140], C.frame, 1.2); for (const x of [-30, 30]) { foot(g, x, -65); foot(g, x, 65); }
    padAt(g, [0, 18, -46], [56, 6, 36], rx(-12), C.frameL);
    padAt(g, [0, 112, -5], [32, 46, 9], rx(50)); tube(g, [0, 6, -14], [0, 98, -12], 3.2);
    tube(g, [0, 6, 60], [0, 56, 26], 2.6);
    return g;
  });
  // ---------- landmine: tuleja przy podłodze w (0, 4, 0), gryf jako dźwignia ----------
  addM('landmine', function (o) { const g = new Geo(); box(g, [0, 1.5, 0], [30, 3, 30], C.frame, 1); cylAB(g, [0, 3, 0], [0, 10, 0], 3, C.steel, 14); sphAt(g, [0, 10, 0], 4, C.frameL); return g; });
  // ---------- cardio ----------
  addM('treadmill', function (o) {
    const g = new Geo(); box(g, [0, 9, 0], [80, 14, 190], C.frame, 2); box(g, [0, 16.5, 0], [54, 1.6, 150], C.rubber, 0.6);
    for (const x of [-35, 35]) tube(g, [x, 14, 86], [x * 0.85, 128, 70], 2.6);
    box(g, [0, 132, 74], [74, 18, 14], C.frame, 3); box(g, [0, 136, 70], [46, 12, 2], [0.1, 0.25, 0.35, 0.66], 1);
    for (const x of [-34, 34]) tube(g, [x, 122, 70], [x, 104, 34], 1.6, C.chrome);
    return g;
  });
  addM('bike', function (o) { // rower stacjonarny: siodełko (0, 96, -12), kierownica z przodu
    const g = new Geo(); box(g, [0, 3, 10], [56, 6, 110], C.frame, 1.2); for (const x of [-24, 24]) { foot(g, x, -40); foot(g, x, 60); }
    tube(g, [0, 6, -18], [0, 88, -12], 3); padAt(g, [0, 94, -12], [16, 6, 26]);
    cylAB(g, [-5, 40, 18], [5, 40, 18], 22, C.frameL, 28, 2); tube(g, [0, 6, 50], [0, 102, 40], 3);
    cylAB(g, [-24, 108, 38], [24, 108, 38], 1.6, C.rubber, 12); tube(g, [0, 102, 40], [0, 108, 38], 2);
    tube(g, [0, 40, 18], [0, 34, -2], 2.6); box(g, [0, 128, 46], [20, 14, 6], C.frame, 2);
    return g;
  });
  addM('recumbent', function (o) { // rower poziomy: siedzisko (0, 52, -20) z oparciem, pedały z przodu
    const g = new Geo(); box(g, [0, 3, 10], [56, 6, 150], C.frame, 1.2); for (const x of [-24, 24]) { foot(g, x, -60); foot(g, x, 80); }
    padAt(g, [0, 50, -20], [44, 8, 40]); padAt(g, [0, 82, -48], [44, 60, 8], rx(-22)); tube(g, [0, 6, -20], [0, 44, -20], 4);
    box(g, [0, 46, 60], [24, 50, 36], C.frameL, 6); box(g, [0, 96, 66], [28, 14, 8], C.frame, 2); tube(g, [0, 70, 62], [0, 92, 66], 2.4);
    for (const s of [-1, 1]) tube(g, [s * 24, 50, -14], [s * 26, 44, 4], 1.5, C.rubber);
    return g;
  });
  addM('rower', function (o) { // ergometr wioślarski: szyna wzdłuż Z, koło zamachowe z przodu (+Z)
    const g = new Geo(); box(g, [0, 26, -20], [12, 6, 200], C.frame, 1.5); tube(g, [0, 26, -118], [0, 3, -118], 3); box(g, [0, 3, -118], [50, 6, 8], C.frame, 1.2);
    box(g, [0, 40, 98], [26, 54, 40], C.frameL, 8); cylAB(g, [-11, 40, 98], [11, 40, 98], 22, C.frame, 28, 3);
    tube(g, [0, 26, 80], [0, 3, 110], 3); box(g, [0, 3, 110], [56, 6, 8], C.frame, 1.2);
    for (const s of [-1, 1]) boxAt(g, [s * 12, 32, 56], [14, 3, 30], C.frameL, rx(-40), 1); // podnóżki pochylone 40°
    tube(g, [0, 60, 90], [0, 92, 76], 2); box(g, [0, 96, 74], [18, 12, 4], C.frame, 1.5);
    return g;
  });
  addM('skierg', function (o) { // SkiErg: maszt przed użytkownikiem, bloczki u góry
    const g = new Geo(); box(g, [0, 2.5, 6], [90, 5, 70], C.frame, 1.2); box(g, [0, 110, 0], [16, 220, 12], C.frame, 2);
    box(g, [0, 205, 4], [40, 20, 22], C.frameL, 4); for (const x of [-14, 14]) wheel(g, [x, 196, 16], [0, 0, 1], 3, 2);
    box(g, [0, 150, 8], [18, 12, 3], [0.1, 0.25, 0.35, 0.66], 1);
    return g;
  });
  addM('armerg', function (o) { // ergometr ręczny: kolumna z korbą na wysokości o.h
    const g = new Geo(), h = o.h || 110; box(g, [0, 3, 0], [56, 6, 60], C.frame, 1.2); tube(g, [0, 6, 0], [0, h - 6, -6], 4);
    box(g, [0, h, -8], [22, 24, 26], C.frameL, 6); cylAB(g, [-12, h, -2], [12, h, -2], 2.2, C.steel, 12);
    return g;
  });
  addM('versa', function (o) { // VersaClimber: pionowy maszt (z = 0), użytkownik przodem do masztu (od +Z)
    const g = new Geo(); box(g, [0, 3, 20], [70, 6, 90], C.frame, 1.2); box(g, [0, 120, 0], [14, 240, 10], C.frame, 2);
    for (const s of [-1, 1]) tube(g, [s * 9, 10, 4], [s * 9, 230, 4], 1.2, C.steel);
    tube(g, [0, 6, 60], [0, 120, 4], 2.6); box(g, [0, 140, 4], [20, 12, 4], [0.1, 0.25, 0.35, 0.66], 1);
    return g;
  });
  addM('elliptical', function (o) { // orbitrek: koło z tyłu, kolumna z przodu
    const g = new Geo(); box(g, [0, 3, 0], [60, 6, 170], C.frame, 1.2); cylAB(g, [-10, 30, -70], [10, 30, -70], 24, C.frameL, 28, 3);
    tube(g, [0, 6, 70], [0, 120, 56], 3.4); box(g, [0, 126, 58], [26, 14, 8], C.frame, 2); for (const x of [-24, 24]) { foot(g, x, -80); foot(g, x, 80); }
    return g;
  });
  addM('stepper', function (o) { // stepper z pedałami: poręcze po bokach
    const g = new Geo(); box(g, [0, 3, 0], [70, 6, 90], C.frame, 1.2); box(g, [0, 60, 36], [26, 110, 14], C.frame, 2);
    for (const s of [-1, 1]) { tube(g, [s * 30, 6, 40], [s * 30, 106, 30], 2.4); tube(g, [s * 30, 106, 30], [s * 30, 106, -10], 1.5, C.rubber); }
    return g;
  });
  addM('stairmill', function (o) { // schody ruchome: stopnie wznoszą się w stronę konsoli (+Z); użytkownik stoi na stopniach 1–2 (y 27 i 46, z -55 i -32)
    const g = new Geo(); box(g, [0, 3, -20], [86, 6, 150], C.frame, 1.2);
    for (let k = 0; k < 6; k++) box(g, [0, 8 + k * 19, -78 + k * 23], [62, 3, 24], C.frameL, 1);
    box(g, [0, 60, 50], [74, 120, 12], C.frame, 2); box(g, [0, 138, 56], [62, 34, 10], C.frame, 3); box(g, [0, 142, 50], [44, 18, 2], [0.1, 0.25, 0.35, 0.66], 1);
    for (const s of [-1, 1]) { box(g, [s * 40, 30, -20], [6, 60, 136], C.frame, 2); tube(g, [s * 34, 60, 40], [s * 34, 128, 40], 2, C.frame); tube(g, [s * 34, 128, 40], [s * 34, 128, -62], 1.5, C.rubber); tube(g, [s * 34, 128, -62], [s * 38, 96, -70], 2, C.frame); }
    return g;
  });
  addM('airbike', function (o) { // rower powietrzny: siodełko (0, 96, -16), wentylator z przodu
    const g = new Geo(); box(g, [0, 3, 10], [56, 6, 120], C.frame, 1.2); tube(g, [0, 6, -22], [0, 88, -16], 3); padAt(g, [0, 94, -16], [18, 6, 26]);
    cylAB(g, [-10, 56, 46], [10, 56, 46], 30, C.frameL, 32, 4); for (let k = 0; k < 8; k++) { const a = k * 45 * D; tube(g, [0, 56, 46], [0, 56 + Math.sin(a) * 28, 46 + Math.cos(a) * 28], 0.8, C.steel); }
    tube(g, [0, 40, 22], [0, 34, 0], 2.6); for (const x of [-24, 24]) { foot(g, x, -40); foot(g, x, 70); }
    return g;
  });
  // ---------- drobne akcesoria i otoczenie ----------
  addM('box', function (o) { const g = new Geo(), s = o.s || [50, o.h || 30, 40]; box(g, [0, s[1] / 2, 0], s, o.col || C.wood, 1.2); return g; });
  addM('step', function (o) { const g = new Geo(), h = o.h || 15; box(g, [0, h / 2, 0], [o.w || 80, h, o.d || 32], C.frame, 1.5); box(g, [0, h - 0.2, 0], [(o.w || 80) - 4, 1.2, (o.d || 32) - 4], C.rubber, 0.4); return g; });
  addM('chair', function (o) { // krzesło: siedzisko (0, 46, 0), oparcie z tyłu (-Z)
    const g = new Geo(), sh = o.sh || 46; box(g, [0, sh - 2, 0], [44, 4, 42], C.wood, 1); box(g, [0, sh + 22, -20], [42, 34, 3], C.wood, 1);
    for (const x of [-19, 19]) for (const z of [-18, 18]) tube(g, [x, 0, z], [x, sh - 4, z], 1.4, C.frame);
    for (const x of [-19, 19]) tube(g, [x, sh, -19], [x, sh + 38, -21], 1.4, C.frame);
    return g;
  });
  addM('wall', function (o) { const g = new Geo(), w = o.w || 220, h = o.h || 240; box(g, [0, h / 2, -2], [w, h, 4], C.wall, 0.4); return g; }); // ściana w płaszczyźnie z = 0, przód +Z
  addM('door', function (o) { const g = new Geo(), w = o.w || 86; for (const x of [-w / 2 - 4, w / 2 + 4]) box(g, [x, 106, 0], [8, 212, 14], C.white, 0.8); box(g, [0, 216, 0], [w + 16, 8, 14], C.white, 0.8); for (const x of [-w / 2 - 60, w / 2 + 60]) box(g, [x, 110, 0], [104, 220, 10], C.wall, 0.4); return g; });
  addM('corner', function (o) { const g = new Geo(); box(g, [-62, 110, 0], [4, 220, 124], C.wall, 0.4); box(g, [62, 110, 0], [4, 220, 124], C.wall, 0.4); return g; }); // dwie ściany w x = ±62
  addM('post', function (o) { const g = new Geo(), h = o.h || 220; box(g, [0, h / 2, 0], [8, h, 8], C.frame, 1); box(g, [0, 2.5, 0], [30, 5, 30], C.frame, 1.2); return g; });
  addM('swissball', function (o) { const g = new Geo(); sphAt(g, [0, o.r || 32, 0], o.r || 32, C.ball); return g; });
  addM('ballp', function (o) { const g = new Geo(); sphAt(g, [0, 0, 0], o.r || 32, o.col || C.ball); return g; }); // piłka jako rekwizyt (środek w 0)
  addM('roller', function (o) { const g = new Geo(), L = o.len || 46, r = o.r || 7.5; cylAB(g, [-L / 2, 0, 0], [L / 2, 0, 0], r, o.col || [0.2, 0.34, 0.55, 0.33], 24, 1.5); return g; }); // oś X, środek w 0
  addM('medball', function (o) { const g = new Geo(); sphAt(g, [0, 0, 0], o.r || 11, [0.55, 0.25, 0.2, 0.33]); return g; });
  addM('smallball', function (o) { const g = new Geo(); sphAt(g, [0, 0, 0], o.r || 3.2, o.col || [0.85, 0.75, 0.2, 0.33]); return g; });
  addM('bag', function (o) { const g = new Geo(); cylAB(g, [0, 60, 0], [0, 165, 0], 17, [0.5, 0.16, 0.14, 0.33], 24, 4); tube(g, [0, 165, 0], [0, 235, 0], 0.6, C.steel); box(g, [0, 238, -20], [10, 6, 50]); return g; });
  addM('sled', function (o) { const g = new Geo(); box(g, [0, 4, 0], [56, 6, 90], C.frame, 1.5); for (const x of [-22, 22]) { tube(g, [x, 6, -30], [x, 96, -40], 2.4); cylAB(g, [x, 30, 20], [x, 48, 20], 3, C.chrome, 10); } box(g, [0, 14, 16], [44, 12, 30], C.plate, 1); return g; });
  addM('ropes', function (o) { const g = new Geo(); box(g, [0, 1, 0], [20, 2, 20], C.frame, 0.6); cylAB(g, [0, 2, 0], [0, 14, 0], 4, C.steel, 14); return g; }); // kotwica lin bojowych
  addM('anchor', function (o) { const g = new Geo(); box(g, [0, o.h || 200, -2], [10, 10, 6], C.frame, 1); sphAt(g, [0, (o.h || 200) - 6, 2], 1.6, C.steel); return g; }); // punkt zaczepienia TRX/gumy
  addM('pillow', function (o) { const g = new Geo(), s = o.s || [44, 9, 30]; boxAt(g, [0, s[1] / 2, 0], s, [0.82, 0.83, 0.86, 0.33], null, Math.min(4, s[1] * 0.45)); return g; });
  addM('towelroll', function (o) { const g = new Geo(); cylAB(g, [-o.len / 2 || -22, 0, 0], [o.len / 2 || 22, 0, 0], o.r || 5, [0.82, 0.86, 0.9, 0.33], 18, 2); return g; });
  addM('stick', function (o) { const g = new Geo(), L = o.len || 120; cylAB(g, [-L / 2, 0, 0], [L / 2, 0, 0], 1.3, C.wood, 12); return g; }); // kij wzdłuż X
  addM('ezbar', function (o) {
    const g = new Geo(), L = o.len || 120, k = [[-60, 0], [-34, 0], [-26, 2.4], [-18, 0], [-10, 2.4], [10, 2.4], [18, 0], [26, 2.4], [34, 0], [60, 0]];
    for (let i = 0; i < k.length - 1; i++) cylAB(g, [k[i][0], 0, k[i][1]], [k[i + 1][0], 0, k[i + 1][1]], 1.4, C.chrome, 12);
    for (const s of [-1, 1]) { cylAB(g, [s * 40, 0, 0], [s * 42, 0, 0], 3, C.chrome, 14); cylAB(g, [s * 43, 0, 0], [s * 47, 0, 0], o.plate || 16, C.plate, 24, 0.6); }
    return g;
  });
  addM('abwheel', function (o) { const g = new Geo(); cylAB(g, [-4, 0, 0], [4, 0, 0], 9, C.rubber, 24, 1.5); cylAB(g, [-15, 0, 0], [15, 0, 0], 1.3, C.chrome, 12); for (const s of [-1, 1]) cylAB(g, [s * 6, 0, 0], [s * 15, 0, 0], 1.8, C.rubber, 12, 0.5); return g; });
  addM('kb', function (o) { const g = new Geo(), s = o.s || 1; sphAt(g, [0, -11 * s, 0], 8.5 * s, C.plate); cylAB(g, [-5 * s, -4 * s, 0], [-5 * s, 2, 0], 1.5, C.plate, 10); cylAB(g, [5 * s, -4 * s, 0], [5 * s, 2, 0], 1.5, C.plate, 10); cylAB(g, [-5.5 * s, 2, 0], [5.5 * s, 2, 0], 1.6, C.plate, 12, 0.6); return g; }); // uchwyt w (0,0,0) wzdłuż X
  addM('kbdown', function (o) { const g = new Geo(); sphAt(g, [0, 11, 0], 8.5, C.plate); cylAB(g, [-5, 4, 0], [-5, -2, 0], 1.5, C.plate, 10); cylAB(g, [5, 4, 0], [5, -2, 0], 1.5, C.plate, 10); cylAB(g, [-5.5, -2, 0], [5.5, -2, 0], 1.6, C.plate, 12, 0.6); return g; }); // kettlebell dnem do góry
  addM('slider', function (o) { const g = new Geo(); cylAB(g, [0, 0, 0], [0, 1.2, 0], 9, [0.2, 0.2, 0.22, 0.66], 20, 0.4); return g; });
  addM('balloon', function (o) { const g = new Geo(); sphAt(g, [0, 0, 0], 9, [0.85, 0.3, 0.3, 0.66]); cylAB(g, [0, -9, 0], [0, -12, 0], 1.5, [0.85, 0.3, 0.3, 0.66], 10); return g; });
  addM('rope2', function (o) { const g = new Geo(); for (const s of [-1, 1]) { cylAB(g, [s * 3, 0, 0], [s * 3, 0, -14], 1.8, C.cable, 10, 0.6); cylAB(g, [s * 3, 0, 1], [s * 3, 0, -2], 2.4, C.rubber, 12); } return g; });
  addM('dh', function (o) { const g = new Geo(); cylAB(g, [-5.5, 0, 0], [5.5, 0, 0], 1.5, C.rubber, 14, 0.5); const t = prim.torus(7.2, 0.7, 24, 8); g.push(t.pos, t.nor, t.idx, C.chrome, E3.M.qts(Q.id(), [0, 0, o && o.back ? -4.2 : 4.2], [1, 1, 1.05])); return g; }); // o.back: pętla od strony nadgarstka (wypychanie linki)
  addM('handle1', function (o) { const g = new Geo(); cylAB(g, [-6, 0, 0], [6, 0, 0], 1.5, C.rubber, 14, 0.5); return g; });
  addM('platefat', function (o) { const g = new Geo(), r = o.r || 17; cylAB(g, [0, 0, -1.7], [0, 0, 1.7], r, C.plate, 28, 0.6); cylAB(g, [0, 0, -1.9], [0, 0, 1.9], 3, C.chrome, 14); return g; }); // talerz w płaszczyźnie XY
  addM('db', function (o) { return MODELS.dumbbell({ head: (o.s || 1) * 6.2, hl: (o.s || 1) * 8.5, grip: 13.5 }); });
  addM('gloves', function (o) { const g = new Geo(); sphAt(g, [0, 0, 0], 6.2, [0.7, 0.15, 0.12, 0.33]); return g; });
  addM('trxhandle', function (o) { const g = new Geo(); cylAB(g, [-6, 0, 0], [6, 0, 0], 1.5, C.rubber, 14, 0.5); return g; });
  addM('jrope', function (o) { const g = new Geo(); cylAB(g, [0, -5, 0], [0, 6, 0], 1.5, C.rubber, 10, 0.5); return g; });
})();

;
// ---- gl_classic.js ----
// Zapasowy silnik z wersji 6.3 (prostsza postać, body.bin bez tekstur): używany, gdy postać HD się nie wczyta.
// E3 — renderer WebGL2: postać skórowana, sprzęt, podłoga, cienie, tonemapping.
(function () {
  'use strict';
  const { V, Q, M } = E3;
  const lin = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => Math.pow(c / 255, 2.2)); };
  const COMMON = `
precision highp float;
precision highp sampler2DShadow;
uniform vec3 uEye; uniform sampler2DShadow uSM; uniform mat4 uLVP; uniform float uSMt; uniform vec3 uL1; uniform vec2 uRes; uniform float uExp; uniform vec3 uBgT; uniform vec3 uBgB;
const vec2 PD[12] = vec2[12](vec2(-0.326,-0.406),vec2(-0.840,-0.074),vec2(-0.696,0.457),vec2(-0.203,0.621),vec2(0.962,-0.195),vec2(0.473,-0.480),vec2(0.519,0.767),vec2(0.185,-0.893),vec2(0.507,0.064),vec2(0.896,0.412),vec2(-0.322,-0.933),vec2(-0.792,-0.598));
float shadowAt(vec3 W, vec3 N, float soft) {
  float nl = dot(N, uL1);
  vec4 l = uLVP * vec4(W + N * (0.5 + 1.5 * (1.0 - abs(nl))), 1.0);
  vec3 c = l.xyz / l.w * 0.5 + 0.5;
  if (c.x < 0.0 || c.x > 1.0 || c.y < 0.0 || c.y > 1.0 || c.z > 1.0) return 1.0;
  float s = 0.0;
  float an = 6.2831853 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  mat2 rot = mat2(cos(an), sin(an), -sin(an), cos(an));
  for (int i = 0; i < 12; i++) s += texture(uSM, vec3(c.xy + rot * PD[i] * uSMt * soft * 9.0, c.z - 0.0016));
  return s / 12.0;
}
vec3 bgCol(vec2 fc) {
  vec2 uv = fc / uRes;
  vec3 c = mix(uBgB, uBgT, smoothstep(0.0, 1.0, uv.y));
  float v = length((uv - vec2(0.5, 0.58)) * vec2(uRes.x / uRes.y, 1.0));
  c += uBgT * 0.55 * exp(-v * v * 5.0); c *= 1.0 - 0.38 * smoothstep(0.35, 1.2, v);
  return c;
}
vec3 envCol(vec3 d) {
  vec3 c = mix(vec3(0.05, 0.047, 0.045), vec3(0.24, 0.25, 0.28), smoothstep(-0.3, 0.9, d.y));
  c += vec3(2.4, 2.35, 2.25) * pow(max(dot(d, normalize(vec3(0.35, 0.85, 0.4))), 0.0), 28.0);
  c += vec3(0.45, 0.55, 0.85) * pow(max(dot(d, normalize(vec3(-0.65, 0.35, -0.65))), 0.0), 10.0);
  c += vec3(0.7, 0.7, 0.75) * smoothstep(0.82, 0.86, abs(d.x)) * smoothstep(-0.1, 0.3, d.y) * 0.35;
  return c;
}
vec3 aces(vec3 x) { x *= uExp; return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
vec3 outc(vec3 c) { return pow(aces(c), vec3(1.0 / 2.2)); }
vec3 lit(vec3 W, vec3 N, vec3 alb, float rough, float metal, float wrap, float sh, float ao) {
  vec3 Vv = normalize(uEye - W);
  float NV = max(dot(N, Vv), 0.0);
  vec3 F0 = mix(vec3(0.04), alb, metal);
  vec3 dif = alb * (1.0 - metal);
  vec3 col = vec3(0.0);
  float shp = mix(180.0, 6.0, rough), sps = mix(1.6, 0.06, rough);
  { vec3 L = uL1; vec3 H = normalize(L + Vv); float NL = dot(N, L);
    float d = max((NL + wrap) / (1.0 + wrap), 0.0);
    vec3 F = F0 + (1.0 - F0) * pow(1.0 - max(dot(H, Vv), 0.0), 5.0);
    float sp = pow(max(dot(N, H), 0.0), shp) * sps * (shp + 8.0) / 25.0;
    col += vec3(1.0, 0.955, 0.9) * 2.3 * sh * (dif * d + F * sp * smoothstep(0.0, 0.15, NL)); }
  { vec3 L = normalize(vec3(-0.8, 0.22, 0.56)); float NL = max((dot(N, L) + wrap) / (1.0 + wrap), 0.0);
    col += vec3(0.5, 0.6, 0.9) * 0.5 * dif * NL; }
  { vec3 L = normalize(vec3(0.15, 0.5, -0.85)); vec3 H = normalize(L + Vv); float NL = max(dot(N, L), 0.0);
    col += vec3(0.75, 0.82, 1.0) * 1.1 * (dif * NL * 0.55 + F0 * pow(max(dot(N, H), 0.0), shp * 0.5) * sps); }
  vec3 hemi = mix(vec3(0.17, 0.155, 0.145), vec3(0.36, 0.38, 0.43), N.y * 0.5 + 0.5);
  col += dif * hemi * ao;
  vec3 R = reflect(-Vv, N);
  vec3 Fr = F0 + (max(vec3(1.0 - rough), F0) - F0) * pow(1.0 - NV, 5.0);
  col += envCol(R) * Fr * mix(1.0, 0.04, rough) * (0.3 + 0.7 * sh) * ao;
  col += vec3(0.22, 0.27, 0.38) * pow(1.0 - NV, 3.0) * 0.5 * (1.0 - metal) * ao;
  return col;
}`;
  const VS_BODY = `#version 300 es
precision highp float;
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 aJ; layout(location=3) in vec4 aW; layout(location=4) in vec4 aM; layout(location=5) in float aG; layout(location=6) in float aCv;
uniform mat4 uB[21]; uniform mat4 uVP; uniform vec2 uHand; uniform vec3 uA[48]; uniform vec4 uSJ[6]; uniform vec4 uSN[6]; uniform vec4 uQ[21]; uniform vec4 uD[21]; uniform float uDQ;
out vec3 vW; out vec3 vN; out vec3 vAct; out vec3 vR; out float vE; out float vG; out vec2 vDbg; out float vCv; out vec3 vRN;
float bw(float b) { return (abs(aJ.x - b) < 0.5 ? aW.x : 0.0) + (abs(aJ.y - b) < 0.5 ? aW.y : 0.0) + (abs(aJ.z - b) < 0.5 ? aW.z : 0.0) + (abs(aJ.w - b) < 0.5 ? aW.w : 0.0); }
// miękki kontakt w zgięciach (jak E3.SK.softFix)
void soft(int i, float wa, float wb, inout vec3 p, inout vec3 n) {
  float k = uSJ[i].w; if (k <= 0.0 || wa + wb < 0.75) return;
  bool prox = wa >= wb; float side = uSN[i].w; if (prox && side != 0.0 && aP.x * side < -1.5) return;
  vec3 m = uSN[i].xyz; float d = dot(p - uSJ[i].xyz, m);
  float c = prox ? max(0.0, 0.15 - d) : min(0.0, -0.15 - d);
  if (c != 0.0) { p += m * c * k; n = normalize(mix(normalize(n), prox ? -m : m, clamp(abs(c) * k / 2.5, 0.0, 0.85))); }
}
void main() {
  mat4 m = uB[int(aJ.x + 0.5)] * aW.x + uB[int(aJ.y + 0.5)] * aW.y + uB[int(aJ.z + 0.5)] * aW.z + uB[int(aJ.w + 0.5)] * aW.w;
  vG = aG; vCv = aCv; vRN = aN;
  vec4 w = m * vec4(aP, 1.0);
  vec3 p = w.xyz, nn = mat3(m) * aN;
  { // mieszanie kwaternionów dualnych: bez "zapadania się" bioder i barków przy dużych zgięciach
    int j0 = int(aJ.x + 0.5), j1 = int(aJ.y + 0.5), j2 = int(aJ.z + 0.5), j3 = int(aJ.w + 0.5);
    vec4 q0 = uQ[j0]; vec4 q = q0 * aW.x, d = uD[j0] * aW.x;
    float s1 = dot(q0, uQ[j1]) < 0.0 ? -aW.y : aW.y, s2 = dot(q0, uQ[j2]) < 0.0 ? -aW.z : aW.z, s3 = dot(q0, uQ[j3]) < 0.0 ? -aW.w : aW.w;
    q += uQ[j1] * s1 + uQ[j2] * s2 + uQ[j3] * s3; d += uD[j1] * s1 + uD[j2] * s2 + uD[j3] * s3;
    float len = length(q); q /= len; d /= len;
    vec3 dp = aP + 2.0 * cross(q.xyz, cross(q.xyz, aP) + q.w * aP) + 2.0 * (q.w * d.xyz - d.w * q.xyz + cross(q.xyz, d.xyz));
    vec3 dn = aN + 2.0 * cross(q.xyz, cross(q.xyz, aN) + q.w * aN);
    p = mix(p, dp, uDQ); nn = normalize(mix(nn, dn, uDQ));
  }
  float trunk = bw(0.0) + bw(1.0) + bw(2.0);
  soft(0, trunk, bw(13.0), p, nn); soft(1, trunk, bw(16.0), p, nn);
  soft(2, bw(13.0), bw(14.0), p, nn); soft(3, bw(16.0), bw(17.0), p, nn);
  soft(4, bw(6.0), bw(7.0), p, nn); soft(5, bw(10.0), bw(11.0), p, nn);
  w = vec4(p, 1.0);
  vW = p; vN = nn; vR = aP; { float sh = smoothstep(56.0, 58.0, aP.y) * (1.0 - smoothstep(97.0, 98.0, aP.y)) * step(abs(aP.x), 24.0); p += nn * sh * mix(1.0, 0.35, smoothstep(80.0, 95.0, aP.y)); w = vec4(p, 1.0); vW = p; }
  int i0 = int(aM.x + 0.5), i1 = int(aM.z + 0.5);
  vAct = uA[i0] * aM.y + uA[i1] * aM.w;
  vE = aM.y; vDbg = vec2(aM.x, aM.y);
  bool hide = (aG > 0.5 && aG < 1.5 && uHand.x > 0.5) || (aG > 1.5 && aG < 2.5 && uHand.x < 0.5) || (aG > 2.5 && aG < 3.5 && uHand.y > 0.5) || (aG > 3.5 && uHand.y < 0.5);
  gl_Position = hide ? vec4(0.0, 0.0, 2.0, 1.0) : uVP * w;
}`;
  const FS_BODY = `#version 300 es
${COMMON}
in vec3 vW; in vec3 vN; in vec3 vAct; in vec3 vR; in float vE; in float vG; in vec2 vDbg; in float vCv; in vec3 vRN;
uniform float uDebug;
uniform vec3 uSkin; uniform vec3 uCp; uniform vec3 uCs; uniform vec3 uCt; uniform float uTime; uniform float uPulse; uniform float uHi;
out vec4 o;
float h3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float ns(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
float el(vec2 p, vec2 c, vec2 r) { return length((p - c) / r); }
vec3 bump(vec3 N, float hh, float k) { vec3 dx = dFdx(vW), dy = dFdy(vW); vec3 r1 = cross(dy, N), r2 = cross(N, dx); float det = dot(dx, r1); vec3 g = sign(det) * (dFdx(hh) * r1 + dFdy(hh) * r2); return normalize(abs(det) * N - k * g + 1e-9 * N); }
void main() {
  vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N;
  float ax = abs(vR.x); vec3 r0 = vR;
  float px = length(fwidth(vR)); float det = 1.0 - smoothstep(0.35, 1.2, px); // drobne szczegóły gasną z odległością
  // --- skóra
  float n1 = ns(vR * 0.35), n2 = ns(vR * 1.7);
  vec3 a = uSkin * (0.93 + 0.14 * n1) * (0.97 + 0.06 * n2 * det);
  a = mix(a, a * vec3(1.05, 0.86, 0.8), 0.35 * smoothstep(0.45, 0.8, ns(vR * 0.12 + 4.0)));
  float rough = 0.7, wrap = 0.34, cl = 0.0, skin = 1.0, mth = 0.0, hemK = 0.0;
  float cav = (vCv - 0.5) * 2.0; // + zagłębienie, - wypukłość
  cav *= 1.0 - 0.7 * smoothstep(38.0, 43.0, r0.y) * (1.0 - smoothstep(54.0, 58.0, r0.y)); // rzepka bez ciemnych plam
  a *= mix(vec3(1.0), vec3(0.74, 0.56, 0.5), clamp(cav * 1.6, 0.0, 0.75));
  a *= 1.0 + clamp(-cav, 0.0, 0.4) * 0.12;
  bool head = r0.y > 148.0 && ax < 12.0;
  if (head) {
    vec2 f = vec2(ax, r0.y); float fr = smoothstep(8.0, 11.0, r0.z);
    float lip = (1.0 - smoothstep(0.8, 1.05, el(f, vec2(0.0, 156.4), vec2(2.5, 0.95)))) * step(14.0, r0.z);
    a = mix(a, uSkin * vec3(0.78, 0.5, 0.47), lip * 0.75);
    float ml = (1.0 - smoothstep(0.05, 0.17, abs(r0.y - 156.12 + 0.03 * ax * ax))) * (1.0 - smoothstep(2.3, 2.7, ax)) * step(13.0, r0.z);
    float mi = smoothstep(0.25, 0.5, 16.15 - 0.11 * ax * ax - r0.z) * step(ax, 2.5) * step(155.2, r0.y) * step(r0.y, 157.0) * step(4.0, r0.z);
    mth = max(ml, mi); rough = mix(rough, 1.0, mth);
    float beard = smoothstep(1.0, 0.72, el(f, vec2(0.0, 153.6), vec2(7.6, 6.2))) * smoothstep(3.0, 6.0, r0.z) * smoothstep(149.8, 151.5, r0.y);
    a = mix(a, a * vec3(0.72, 0.7, 0.72), beard * 0.5 * (1.0 - lip));
    vec3 ec0 = vec3(ax, r0.yz) - vec3(3.12, 163.4, 13.6); float eye = 1.0 - smoothstep(1.6, 1.67, length(ec0)); // sama gałka, bez powiek
    vec2 ep = f - vec2(3.2, 163.36), ic = f - vec2(3.12, 163.38); float ir = length(ic);
    float iris = 1.0 - smoothstep(0.52, 0.6, ir), pup = 1.0 - smoothstep(0.2, 0.26, ir);
    vec3 ec = mix(vec3(0.34, 0.31, 0.29), vec3(0.07, 0.038, 0.02) * (1.0 + 1.3 * smoothstep(0.22, 0.5, ir)), iris); ec = mix(ec, vec3(0.004), pup);
    ec *= mix(1.0, 0.5, smoothstep(163.45, 163.75, r0.y));
    ec += vec3(0.45) * (1.0 - smoothstep(0.06, 0.1, length(ic - vec2(0.15, 0.15))));
    float lash = (1.0 - smoothstep(0.92, 1.12, length(ep / vec2(1.75, 0.62)))) * fr * (1.0 - eye);
    a = mix(a, a * 0.3, lash * smoothstep(163.3, 163.7, r0.y)); a = mix(a, a * 0.8, lash * 0.5); a = mix(a, ec, eye); rough = mix(rough, 0.6, eye);
    float bl = 165.55 + 0.35 * sin(clamp((ax - 1.3) / 4.2, 0.0, 1.0) * 2.6);
    float brow = smoothstep(0.62, 0.3, abs(r0.y - bl) * mix(1.0, 1.7, smoothstep(3.0, 5.6, ax))) * smoothstep(1.1, 1.8, ax) * (1.0 - smoothstep(5.0, 5.8, ax)) * fr;
    a = mix(a, vec3(0.035, 0.022, 0.015), brow * 0.85);
    vec3 q = (r0 - vec3(0.0, 152.0, 4.0)) / 1.035 + vec3(0.0, 152.0, 4.0); float hz = q.z, hx = abs(q.x);
    float line = 169.2 - 5.4 * (1.0 - smoothstep(5.0, 9.5, hz)) - 6.0 * (1.0 - smoothstep(-3.8, -0.6, hz));
    float side = 1.0 - smoothstep(7.0, 10.5, hz), w = mix(1.1, 2.8, side);
    float grain = 0.6 * ns(r0 * vec3(4.0, 2.0, 4.0)) + 0.4 * ns(r0 * vec3(9.0, 4.0, 9.0));
    float hr = smoothstep(-0.2 * w, w, q.y - line + (grain - 0.5) * 0.6);
    hr *= 1.0 - step(8.2, hx) * step(q.y, 165.0) * step(-2.5, hz); // uszy bez włosów
    float st = 0.6 * ns(vec3(r0.x * 7.0, r0.y * 2.2, r0.z * 4.0)) + 0.4 * ns(r0 * 11.0);
    a = mix(a, vec3(0.024, 0.015, 0.011) * (0.6 + 0.8 * st), hr * 0.97); rough = mix(rough, 1.0, hr); skin *= 1.0 - max(hr, eye);
    if (hr > 0.5) N = bump(N, st * det * 0.18, 0.3);
  }
  // --- spodenki
  float edge = 57.6 + 0.25 * sin(r0.z * 0.9);
  float sho = smoothstep(edge - 0.12, edge + 0.12, r0.y) * (1.0 - smoothstep(97.4, 97.6, r0.y)) * step(ax, 24.0);
  if (sho > 0.0) {
    vec3 c0 = vec3(0.021, 0.025, 0.036);
    float band = smoothstep(93.6, 93.8, r0.y); float hem = 1.0 - smoothstep(edge + 1.5, edge + 1.7, r0.y);
    c0 = mix(c0, vec3(0.036, 0.042, 0.058), max(band, hem * 0.6));
    hemK = sho * max(hem, band * 0.7);
    float side = (1.0 - smoothstep(0.8, 1.0, abs(r0.z - 3.2 + (r0.y - 75.0) * 0.03))) * step(9.0, ax) * (1.0 - band);
    c0 = mix(c0, vec3(0.33, 0.35, 0.4), side * 0.85);
    float fold = ns(vec3(r0.x * 0.3, r0.y * 0.1 + r0.x * 0.05, r0.z * 0.3)) * 1.4 + 0.35 * ns(vec3(r0.x * 0.35, r0.y * 0.42, r0.z * 0.35)); a = a;
    N = mix(N, bump(N, fold, 0.8), 0.8 * (1.0 - band)); a = mix(a, c0, sho); rough = mix(rough, 0.86, sho); cl = sho;
  }
  // --- buty i skarpety
  float fx = step(r0.y, 14.0) * step(ax, 26.0);
  if (fx > 0.0) {
    float sock = 1.0 - smoothstep(12.0, 12.2, r0.y);
    float top = 7.6 + smoothstep(6.0, -3.0, r0.z) * 1.6; float shoe = 1.0 - smoothstep(top - 0.08, top + 0.08, r0.y);
    a = mix(a, vec3(0.62, 0.63, 0.65) * (0.9 + 0.1 * sin(r0.y * 14.0) * det), sock); rough = mix(rough, 0.9, sock); cl = max(cl, sock);
    vec3 c1 = vec3(0.055, 0.062, 0.08); float sh0 = mix(2.35, 0.75, smoothstep(14.0, 20.0, r0.z)); float sole = 1.0 - smoothstep(sh0 - 0.07, sh0 + 0.08, r0.y);
    float lace = step(7.0, r0.z) * step(r0.z, 13.5) * step(2.6, r0.y) * step(ax, 25.0) * smoothstep(0.55, 0.75, sin(r0.z * 4.6)) * (1.0 - smoothstep(2.2, 2.7, abs(ax - 20.4))) * smoothstep(0.35, 0.6, vRN.y);
    c1 = mix(c1, vec3(0.6), lace); c1 = mix(c1, vec3(0.68, 0.69, 0.7), sole);
    a = mix(a, c1, shoe); rough = mix(rough, mix(0.66, 0.5, sole), shoe);
  }
  // --- praca mięśni
  float hi0 = uHi * (1.0 - fx);
  float pri = smoothstep(0.24, 0.5, vAct.x) * hi0, sec = smoothstep(0.22, 0.62, vAct.y) * hi0, st = smoothstep(0.22, 0.62, vAct.z) * hi0;
  float fib = 0.86 + 0.28 * ns(vec3(r0.x * 2.6, r0.y * 0.45, r0.z * 2.6)) * det;
  float ph = (vR.x * 0.55 + vR.y + vR.z * 0.35) / 3.2 - uTime * 0.45;
  float stripe = smoothstep(0.3, 0.7, abs(fract(ph) * 2.0 - 1.0));
  vec3 cp = uCp * uCp * 0.35 + uCp * 0.65;
  if (r0.y > 40.0 && r0.y < 57.6) pri *= smoothstep(0.5, 0.95, vAct.x); // przy kolanie bez rozlanej plamy
  float vis = mix(0.93, 0.72, cl) * (1.0 - 0.85 * hemK); cp *= mix(0.72, 1.0, cl);
  a = mix(a, mix(a, cp * 0.8 * fib, 0.5), sec);
  a = mix(a, cp * fib * mix(vec3(1.0), vec3(0.55), clamp(cav * 1.6, 0.0, 0.8)), pri * vis);
  a = mix(a, mix(uCt * 0.3, uCt * 0.9, stripe), st * 0.8);
  if (uDebug > 0.5) { float id = floor(vDbg.x + 0.5); float hh = fract(id * 0.618034); vec3 pc = clamp(abs(fract(hh + vec3(0.0, 2.0/3.0, 1.0/3.0)) * 6.0 - 3.0) - 1.0, 0.0, 1.0); a = mix(uSkin, pc * pc, step(0.5, id) * vDbg.y); }
  float sh = mix(1.0, shadowAt(vW, N, 1.0), 0.78);
  float ao = clamp(1.0 - max(cav, 0.0) * 0.9, 0.45, 1.0);
  { vec3 v = normalize(uEye - vW); float bk = smoothstep(0.2, 0.45, -dot(N, v)); a *= 1.0 - 0.8 * bk; N = normalize(mix(N, v, bk)); } // wnętrze ust itp. nie świeci
  a *= 1.0 - 0.85 * mth;
  vec3 c = lit(vW, N, a, rough, 0.0, mix(0.1, wrap, skin * (1.0 - cl)), sh, ao * (1.0 - 0.8 * mth));
  // rozpraszanie światła w skórze: cieplejszy terminator
  float nl = dot(N, uL1); c += a * vec3(0.5, 0.13, 0.07) * (1.0 - cl) * skin * smoothstep(-0.35, 0.05, nl) * (1.0 - smoothstep(0.05, 0.45, nl)) * 0.55;
  c += cp * pri * (0.03 + 0.1 * uPulse);
  o = vec4(outc(c), 1.0);
}`;
  const VS_GEAR = `#version 300 es
precision highp float;
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 aC;
uniform mat4 uM; uniform mat4 uVP;
out vec3 vW; out vec3 vN; out vec4 vC;
void main() { vec4 w = uM * vec4(aP, 1.0); vW = w.xyz; vN = mat3(uM) * aN; vC = aC; gl_Position = uVP * w; }`;
  const FS_GEAR = `#version 300 es
${COMMON}
in vec3 vW; in vec3 vN; in vec4 vC;
uniform vec4 uTint;
out vec4 o;
void main() {
  vec3 N = normalize(vN); if (dot(N, uEye - vW) < 0.0) N = -N;
  float k = vC.a; vec3 a = mix(vC.rgb, pow(uTint.rgb, vec3(2.2)), step(0.001, uTint.a));
  float rough = k > 0.9 ? 0.22 : (k > 0.6 ? 0.42 : (k > 0.25 ? 0.82 : 0.5));
  float metal = k > 0.9 ? 1.0 : 0.0;
  float sh = shadowAt(vW, N, 1.0);
  vec3 c = lit(vW, N, a, rough, metal, 0.05, sh, 1.0);
  o = vec4(outc(c), 1.0);
}`;
  const VS_DEPTH_GEAR = `#version 300 es
precision highp float;
layout(location=0) in vec3 aP; uniform mat4 uM; uniform mat4 uVP;
void main() { gl_Position = uVP * (uM * vec4(aP, 1.0)); }`;
  const FS_DEPTH = `#version 300 es
precision mediump float; out vec4 o; void main() { o = vec4(1.0); }`;
  const VS_FLOOR = `#version 300 es
precision highp float;
layout(location=0) in vec2 aP; uniform mat4 uVP; uniform vec3 uFC; uniform float uFR;
out vec3 vW;
void main() { vW = vec3(uFC.x + aP.x * uFR, uFC.y, uFC.z + aP.y * uFR); gl_Position = uVP * vec4(vW, 1.0); }`;
  const FS_FLOOR = `#version 300 es
${COMMON}
in vec3 vW; uniform vec3 uFC; uniform float uFR; uniform float uGrid;
out vec4 o;
void main() {
  vec3 bg = bgCol(gl_FragCoord.xy);
  float r = length(vW.xz - uFC.xz);
  float fade = 1.0 - smoothstep(uFR * 0.18, uFR * 0.62, r);
  vec2 gp = vW.xz / 100.0; vec2 gw = fwidth(gp);
  vec2 g = abs(fract(gp + 0.5) - 0.5) / max(gw, vec2(0.004));
  float line = (1.0 - min(min(g.x, g.y), 1.0)) * (1.0 - smoothstep(0.05, 0.3, max(gw.x, gw.y)));
  float sh = shadowAt(vW, vec3(0.0, 1.0, 0.0), 1.6);
  vec2 sp = floor(vW.xz * 2.6); float hs = fract(sin(dot(sp, vec2(12.9898, 78.233))) * 43758.5453);
  float spk = step(0.975, hs) * 0.6 * (1.0 - smoothstep(0.4, 1.1, length(fwidth(vW.xz))));
  vec3 base = vec3(0.06, 0.064, 0.074) * (1.0 - 0.35 * line * uGrid) + vec3(0.07, 0.08, 0.1) * spk;
  vec3 c = base * (0.3 + 0.95 * sh);
  vec3 vv = normalize(uEye - vW); vec3 hh = normalize(uL1 + vv); c += vec3(0.05) * pow(max(hh.y, 0.0), 40.0) * sh;
  o = vec4(mix(bg, outc(c), fade), 1.0);
}`;
  const VS_BG = `#version 300 es
precision highp float; const vec2 P[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
void main() { gl_Position = vec4(P[gl_VertexID], 0.9999, 1.0); }`;
  const FS_BG = `#version 300 es
${COMMON}
out vec4 o; void main() { o = vec4(bgCol(gl_FragCoord.xy), 1.0); }`;

  function Renderer(canvas, opt) {
    opt = opt || {};
    this.canvas = canvas;
    const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, premultipliedAlpha: false, preserveDrawingBuffer: !!opt.preserve, powerPreference: 'high-performance', depth: true, stencil: false });
    if (!gl) throw new Error('WebGL2 niedostępny');
    this.gl = gl; this.meshes = {}; this.smSize = opt.shadow || 2048;
    this.bg = { t: [0.165, 0.185, 0.225], b: [0.085, 0.095, 0.115] };
    this.skin = lin(opt.skin || '#A9714F');
    this.exposure = 0.9; this.noSoft = new Float32Array(24); this.res = opt.res; this.bodyData = opt.body || null;
    this._init();
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; }, false);
    canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.meshes = {}; this.lru = new Map(); this.snap = null; this._init(); if (this.onrestore) this.onrestore(); }, false);
  }
  Renderer.lin = lin;
  Renderer.prototype._prog = function (vs, fs) {
    const gl = this.gl;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o) + '\n' + s.split('\n').map((l, i) => (i + 1) + ': ' + l).join('\n')); return o; };
    const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const inf = gl.getActiveUniform(p, i); const nm = inf.name.replace(/\[0\]$/, ''); u[nm] = gl.getUniformLocation(p, inf.name); }
    return { p, u };
  };
  Renderer.prototype._init = function () {
    const gl = this.gl;
    this.P = {
      body: this._prog(VS_BODY, FS_BODY), bodyD: this._prog(VS_BODY, FS_DEPTH), gear: this._prog(VS_GEAR, FS_GEAR), gearD: this._prog(VS_DEPTH_GEAR, FS_DEPTH),
      floor: this._prog(VS_FLOOR, FS_FLOOR), bg: this._prog(VS_BG, FS_BG)
    };
    // ciało
    const b = this.bodyData; this.bodyCount = b.count; this.bodyType = b.idx instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT;
    this.bodyVao = this._vao([[b.pos, 3], [b.nor, 3], [b.bj, 4], [b.bw, 4], [b.mu, 4], [b.gr, 1], [b.cv, 1]], b.idx);
    // podłoga
    const fq = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
    this.floorVao = gl.createVertexArray(); gl.bindVertexArray(this.floorVao);
    const fb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, fb); gl.bufferData(gl.ARRAY_BUFFER, fq, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.emptyVao = gl.createVertexArray();
    gl.bindVertexArray(null);
    // mapa cieni
    const S = this.smSize;
    this.smTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.smTex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, S, S);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    this.smFbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.smFbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.smTex, 0);
    gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.unitCyl = this.mesh('__cyl', () => { const g = new E3.GEAR.Geo(); const c = E3.GEAR.prim.cyl(1, 1, 12, true, 0); g.push(c.pos, c.nor, c.idx, [1, 1, 1, 0.66]); return g; });
    this.unitSph = this.mesh('__sph', () => { const g = new E3.GEAR.Geo(); const c = E3.GEAR.prim.sph(1, 14); g.push(c.pos, c.nor, c.idx, [1, 1, 1, 0.66]); return g; });
  };
  Renderer.prototype._vao = function (attrs, idx) {
    const gl = this.gl, vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    vao._bufs = [];
    attrs.forEach(([data, n], i) => { const bf = gl.createBuffer(); vao._bufs.push(bf); gl.bindBuffer(gl.ARRAY_BUFFER, bf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0); });
    const ib = gl.createBuffer(); vao._bufs.push(ib); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    gl.bindVertexArray(null); return vao;
  };
  // siatka sprzętu z cache (klucz -> funkcja zwracająca Geo)
  Renderer.prototype.mesh = function (key, make) {
    if (!this.lru) this.lru = new Map();
    if (this.meshes[key]) { if (key[0] !== '_') { this.lru.delete(key); this.lru.set(key, 1); } return this.meshes[key]; }
    const g = make(); const a = g.arrays ? g.arrays() : g;
    let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
    for (let i = 0; i < a.pos.length; i += 3) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], a.pos[i + k]); mx[k] = Math.max(mx[k], a.pos[i + k]); }
    const m = { vao: this._vao([[a.pos, 3], [a.nor, 3], [a.col, 4]], a.idx), count: a.count, type: a.idx instanceof Uint32Array ? this.gl.UNSIGNED_INT : this.gl.UNSIGNED_SHORT, mn, mx };
    this.meshes[key] = m;
    if (key[0] !== '_') { // LRU: zwalnianie rzadko używanych siatek sprzętu z pamięci GPU
      this.lru.set(key, 1);
      while (this.lru.size > 48) { const old = this.lru.keys().next().value; this.lru.delete(old); const om = this.meshes[old]; delete this.meshes[old]; if (om && om.vao) { const gl = this.gl; (om.vao._bufs || []).forEach((b) => gl.deleteBuffer(b)); gl.deleteVertexArray(om.vao); } }
    }
    return m;
  };
  Renderer.prototype._common = function (pr, f) {
    const gl = this.gl, u = pr.u;
    if (u.uEye) gl.uniform3fv(u.uEye, f.eye);
    if (u.uLVP) gl.uniformMatrix4fv(u.uLVP, false, f.lvp);
    if (u.uSMt) gl.uniform1f(u.uSMt, 1 / this.smSize);
    if (u.uL1) gl.uniform3fv(u.uL1, f.L1);
    if (u.uRes) gl.uniform2f(u.uRes, f.w, f.h);
    if (u.uExp) gl.uniform1f(u.uExp, this.exposure);
    if (u.uBgT) gl.uniform3fv(u.uBgT, this.bg.t);
    if (u.uBgB) gl.uniform3fv(u.uBgB, this.bg.b);
    if (u.uSM) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.smTex); gl.uniform1i(u.uSM, 0); }
    if (u.uVP) gl.uniformMatrix4fv(u.uVP, false, f.vp);
  };
  // scene: {bones, hand:[l,r], act(Float32Array 72), cp, cs, ct, items:[{mesh, m, tint}], center, radius, time, pulse, hi}
  // cam: {eye, target, fov}
  Renderer.prototype.render = function (scene, cam, w, h, fbo) {
    const gl = this.gl; if (this.lost) return;
    const L1 = V.norm([0.42, 0.86, 0.5]);
    const C = scene.center, R = scene.radius * 1.15;
    const leye = V.add(C, V.mul(L1, R * 2));
    const lview = M.look(leye, C, Math.abs(L1[1]) > 0.95 ? [0, 0, 1] : [0, 1, 0]);
    const lproj = M.ortho(-R, R, -R, R, R * 0.2, R * 4);
    const lvp = M.mul(lproj, lview);
    const view = M.look(cam.eye, cam.target, [0, 1, 0]);
    const near = Math.max(5, V.dist(cam.eye, cam.target) - scene.radius * 2.5), far = V.dist(cam.eye, cam.target) + scene.radius * 6 + 400;
    const proj = M.persp(cam.fov || 30, w / h, near, far);
    const vp = M.mul(proj, view);
    const f = { eye: cam.eye, lvp, L1, w, h, vp };
    // 1) cienie
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.smFbo); gl.viewport(0, 0, this.smSize, this.smSize);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.CULL_FACE); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3);
    this._drawBody(this.P.bodyD, scene, { vp: lvp });
    this._drawItems(this.P.gearD, scene, { vp: lvp }, true);
    gl.disable(gl.POLYGON_OFFSET_FILL);
    // 2) obraz
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo || null); gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.depthMask(false); gl.disable(gl.DEPTH_TEST);
    gl.useProgram(this.P.bg.p); this._common(this.P.bg, f); gl.bindVertexArray(this.emptyVao); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
    if (scene.floor !== false) {
      const fp = this.P.floor; gl.useProgram(fp.p); this._common(fp, f);
      const fy = scene.floorY || 0;
      gl.uniform3f(fp.u.uFC, C[0], fy, C[2]); gl.uniform1f(fp.u.uFR, Math.max(260, scene.radius * 4)); gl.uniform1f(fp.u.uGrid, scene.grid == null ? 1 : scene.grid);
      gl.bindVertexArray(this.floorVao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    this._drawItems(this.P.gear, scene, f, false);
    this._drawBody(this.P.body, scene, f);
    gl.bindVertexArray(null);
  };
  Renderer.prototype._drawBody = function (pr, scene, f) {
    const gl = this.gl, u = pr.u; gl.useProgram(pr.p);
    if (f.lvp) this._common(pr, f); else gl.uniformMatrix4fv(u.uVP, false, f.vp);
    gl.uniformMatrix4fv(u.uB, false, scene.bones);
    if (u.uQ) { gl.uniform4fv(u.uQ, scene.dq.q); gl.uniform4fv(u.uD, scene.dq.d); gl.uniform1f(u.uDQ, scene.dqMix == null ? 0.7 : scene.dqMix); }
    if (u.uSJ) { gl.uniform4fv(u.uSJ, scene.soft ? scene.soft.J4 : this.noSoft); if (scene.soft) gl.uniform4fv(u.uSN, scene.soft.N4); }
    gl.uniform2f(u.uHand, scene.hand[0], scene.hand[1]);
    gl.uniform3fv(u.uA, scene.act);
    if (u.uSkin) {
      gl.uniform3fv(u.uSkin, scene.skin || this.skin); gl.uniform3fv(u.uCp, scene.cp); gl.uniform3fv(u.uCs, scene.cs); gl.uniform3fv(u.uCt, scene.ct);
      gl.uniform1f(u.uTime, scene.time || 0); gl.uniform1f(u.uPulse, scene.pulse || 0); gl.uniform1f(u.uHi, scene.hi == null ? 1 : scene.hi); if (u.uDebug) gl.uniform1f(u.uDebug, scene.debug ? 1 : 0);
    }
    gl.bindVertexArray(this.bodyVao); gl.drawElements(gl.TRIANGLES, this.bodyCount, this.bodyType, 0);
  };
  Renderer.prototype._drawItems = function (pr, scene, f, depth) {
    const gl = this.gl, u = pr.u; gl.useProgram(pr.p);
    if (!depth) this._common(pr, f); else gl.uniformMatrix4fv(u.uVP, false, f.vp);
    for (const it of scene.items) {
      if (depth && it.noShadow) continue;
      gl.uniformMatrix4fv(u.uM, false, it.m);
      if (u.uTint) gl.uniform4fv(u.uTint, it.tint || [0, 0, 0, 0]);
      gl.bindVertexArray(it.mesh.vao); gl.drawElements(gl.TRIANGLES, it.mesh.count, it.mesh.type, 0);
    }
  };
  // render do bufora poza ekranem i skopiowanie do canvasu 2D (miniatury)
  Renderer.prototype.snapshot = function (scene, cam, w, h, ctx2d) {
    const gl = this.gl;
    if (!this.snap || this.snap.w !== w || this.snap.h !== h) {
      if (this.snap) { gl.deleteFramebuffer(this.snap.fbo); gl.deleteFramebuffer(this.snap.res); gl.deleteRenderbuffer(this.snap.rbC); gl.deleteRenderbuffer(this.snap.rbD); gl.deleteRenderbuffer(this.snap.rbR); }
      const s = { w, h };
      const samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
      s.fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, s.fbo);
      s.rbC = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, s.rbC); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.RGBA8, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, s.rbC);
      s.rbD = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, s.rbD); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.DEPTH_COMPONENT24, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, s.rbD);
      s.res = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, s.res);
      s.rbR = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, s.rbR); gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, s.rbR);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      s.px = new Uint8Array(w * h * 4); s.img = new ImageData(w, h);
      this.snap = s;
    }
    const s = this.snap;
    this.render(scene, cam, w, h, s.fbo);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, s.fbo); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, s.res);
    gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, s.res);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, s.px);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const d = s.img.data, row = w * 4;
    for (let y = 0; y < h; y++) d.set(s.px.subarray((h - 1 - y) * row, (h - y) * row), y * row);
    ctx2d.putImageData(s.img, 0, 0);
  };
  // siatka postaci z pliku binarnego (body.bin z e3d/mh/build.js)
  function parseBody(buf) {
    const h = new Uint32Array(buf, 0, 4); if (h[0] !== 0x45334231) throw new Error('Zły plik modelu');
    const nv = h[1], ni = h[2]; let o = 16;
    const take = (T, n, bytes) => { const a = new T(buf, o, n); o += Math.ceil(n * bytes / 4) * 4; return a; };
    const pos = take(Float32Array, nv * 3, 4), n16 = take(Int16Array, nv * 3, 2), bj8 = take(Uint8Array, nv * 4, 1), bw8 = take(Uint8Array, nv * 4, 1), mu8 = take(Uint8Array, nv * 4, 1), gr8 = take(Uint8Array, nv, 1);
    const idx = take(Uint16Array, ni, 2);
    const cv = new Float32Array(nv).fill(0.5); if (buf.byteLength >= o + nv) { const c8 = new Uint8Array(buf, o, nv); for (let i = 0; i < nv; i++) cv[i] = c8[i] / 255; }
    const nor = new Float32Array(nv * 3), bj = new Float32Array(nv * 4), bw = new Float32Array(nv * 4), mu = new Float32Array(nv * 4), gr = new Float32Array(nv);
    for (let i = 0; i < nv * 3; i++) nor[i] = n16[i] / 32767;
    for (let i = 0; i < nv * 4; i++) { bj[i] = bj8[i]; bw[i] = bw8[i] / 255; mu[i] = (i & 1) ? mu8[i] / 255 : mu8[i]; }
    if (E3.SK && E3.SK.toeSplit) E3.SK.toeSplit(pos, bj, bw, nv, 1);
    for (let i = 0; i < nv; i++) gr[i] = gr8[i];
    return { pos: new Float32Array(pos), nor, bj, bw, mu, gr, cv, idx: new Uint16Array(idx), count: ni };
  }
  const E3C = {};
  E3C.loadBody = function (url) { return fetch(url || 'body.bin').then((r) => { if (!r.ok) throw new Error('Brak modelu 3D'); return r.arrayBuffer(); }).then(parseBody); };
  E3C.Renderer = Renderer; E3.CLASSIC = E3C;
})();

;
// ---- gl.js ----
// E3 — renderer WebGL2: postać skórowana, sprzęt, podłoga, cienie, tonemapping.
(function () {
  'use strict';
  const { V, Q, M } = E3;
  const lin = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => Math.pow(c / 255, 2.2)); };
  const COMMON = `
precision highp float;
precision highp sampler2DShadow;
uniform vec3 uEye; uniform sampler2DShadow uSM; uniform mat4 uLVP; uniform float uSMt; uniform vec3 uL1; uniform vec2 uRes; uniform float uExp; uniform vec3 uBgT; uniform vec3 uBgB;
const vec2 PD[12] = vec2[12](vec2(-0.326,-0.406),vec2(-0.840,-0.074),vec2(-0.696,0.457),vec2(-0.203,0.621),vec2(0.962,-0.195),vec2(0.473,-0.480),vec2(0.519,0.767),vec2(0.185,-0.893),vec2(0.507,0.064),vec2(0.896,0.412),vec2(-0.322,-0.933),vec2(-0.792,-0.598));
float shadowAt(vec3 W, vec3 N, float soft) {
  float nl = dot(N, uL1);
  vec4 l = uLVP * vec4(W + N * (0.5 + 1.5 * (1.0 - abs(nl))), 1.0);
  vec3 c = l.xyz / l.w * 0.5 + 0.5;
  if (c.x < 0.0 || c.x > 1.0 || c.y < 0.0 || c.y > 1.0 || c.z > 1.0) return 1.0;
  float s = 0.0;
  float an = 6.2831853 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  mat2 rot = mat2(cos(an), sin(an), -sin(an), cos(an));
  for (int i = 0; i < 12; i++) s += texture(uSM, vec3(c.xy + rot * PD[i] * uSMt * soft * 9.0, c.z - 0.0016));
  return s / 12.0;
}
vec3 bgCol(vec2 fc) {
  vec2 uv = fc / uRes;
  vec3 c = mix(uBgB, uBgT, smoothstep(0.0, 1.0, uv.y));
  float v = length((uv - vec2(0.5, 0.58)) * vec2(uRes.x / uRes.y, 1.0));
  c += uBgT * 0.55 * exp(-v * v * 5.0); c *= 1.0 - 0.38 * smoothstep(0.35, 1.2, v);
  return c;
}
vec3 envCol(vec3 d) {
  vec3 c = mix(vec3(0.05, 0.047, 0.045), vec3(0.24, 0.25, 0.28), smoothstep(-0.3, 0.9, d.y));
  c += vec3(2.4, 2.35, 2.25) * pow(max(dot(d, normalize(vec3(0.35, 0.85, 0.4))), 0.0), 28.0);
  c += vec3(0.45, 0.55, 0.85) * pow(max(dot(d, normalize(vec3(-0.65, 0.35, -0.65))), 0.0), 10.0);
  c += vec3(0.7, 0.7, 0.75) * smoothstep(0.82, 0.86, abs(d.x)) * smoothstep(-0.1, 0.3, d.y) * 0.35;
  return c;
}
vec3 aces(vec3 x) { x *= uExp; return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
vec3 outc(vec3 c) { return pow(aces(c), vec3(1.0 / 2.2)); }
vec3 lit(vec3 W, vec3 N, vec3 alb, float rough, float metal, float wrap, float sh, float ao) {
  vec3 Vv = normalize(uEye - W);
  float NV = max(dot(N, Vv), 0.0);
  vec3 F0 = mix(vec3(0.04), alb, metal);
  vec3 dif = alb * (1.0 - metal);
  vec3 col = vec3(0.0);
  float shp = mix(180.0, 6.0, rough), sps = mix(1.6, 0.06, rough);
  { vec3 L = uL1; vec3 H = normalize(L + Vv); float NL = dot(N, L);
    float d = max((NL + wrap) / (1.0 + wrap), 0.0);
    vec3 F = F0 + (1.0 - F0) * pow(1.0 - max(dot(H, Vv), 0.0), 5.0);
    float sp = pow(max(dot(N, H), 0.0), shp) * sps * (shp + 8.0) / 25.0;
    col += vec3(1.0, 0.955, 0.9) * 2.3 * sh * (dif * d + F * sp * smoothstep(0.0, 0.15, NL)); }
  { vec3 L = normalize(vec3(-0.8, 0.22, 0.56)); float NL = max((dot(N, L) + wrap) / (1.0 + wrap), 0.0);
    col += vec3(0.5, 0.6, 0.9) * 0.5 * dif * NL; }
  { vec3 L = normalize(vec3(0.15, 0.5, -0.85)); vec3 H = normalize(L + Vv); float NL = max(dot(N, L), 0.0);
    col += vec3(0.75, 0.82, 1.0) * 1.1 * (dif * NL * 0.55 + F0 * pow(max(dot(N, H), 0.0), shp * 0.5) * sps); }
  vec3 hemi = mix(vec3(0.17, 0.155, 0.145), vec3(0.36, 0.38, 0.43), N.y * 0.5 + 0.5);
  col += dif * hemi * ao;
  vec3 R = reflect(-Vv, N);
  vec3 Fr = F0 + (max(vec3(1.0 - rough), F0) - F0) * pow(1.0 - NV, 5.0);
  col += envCol(R) * Fr * mix(1.0, 0.04, rough) * (0.3 + 0.7 * sh) * ao;
  col += vec3(0.22, 0.27, 0.38) * pow(1.0 - NV, 3.0) * 0.5 * (1.0 - metal) * ao;
  return col;
}`;
  const VS_BODY = `#version 300 es
precision highp float;
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 aJ; layout(location=3) in vec4 aW; layout(location=4) in vec4 aM; layout(location=5) in float aG; layout(location=6) in float aPt; layout(location=7) in vec2 aUV; layout(location=8) in vec4 aB; layout(location=9) in vec3 aN0; layout(location=10) in vec3 aP0; uniform float uWear;
uniform vec4 uPr[64]; uniform int uPn; uniform float uFy; uniform vec4 uCa[20]; uniform int uCm[10];
float sdc(int i, vec3 x) { vec4 a = uCa[i * 2], b = uCa[i * 2 + 1]; vec3 u = b.xyz - a.xyz; float t = clamp(dot(x - a.xyz, u) / (dot(u, u) + 1e-6), 0.0, 1.0); return length(x - a.xyz - u * t) - mix(a.w, b.w, t); }
uniform mat4 uB[21]; uniform mat4 uVP; uniform vec2 uHand; uniform vec3 uA[48]; uniform vec4 uSJ[6]; uniform vec4 uSN[6]; uniform vec4 uQ[21]; uniform vec4 uD[21]; uniform float uDQ;
out vec3 vW; out vec3 vN; out vec3 vAct; out vec3 vR; out float vE; out float vG; out vec2 vDbg; out vec3 vRN; out vec2 vUV; out vec3 vC0; out vec3 vC1; out vec3 vC2; flat out float vPt;
float bw(float b) { return (abs(aJ.x - b) < 0.5 ? aW.x : 0.0) + (abs(aJ.y - b) < 0.5 ? aW.y : 0.0) + (abs(aJ.z - b) < 0.5 ? aW.z : 0.0) + (abs(aJ.w - b) < 0.5 ? aW.w : 0.0); }
// miękki kontakt w zgięciach (jak E3.SK.softFix)
void soft(int i, float wa, float wb, float side0, inout vec3 p, inout vec3 n) { // side0: strona zgięcia w pozycji spoczynkowej (po stronie wyprostu bez spłaszczania)
  float k = uSJ[i].w * smoothstep(-2.0, 1.5, side0); if (k <= 0.0 || wa + wb < 0.75) return;
  bool prox = wa >= wb; float side = uSN[i].w; if (prox && side != 0.0 && aP.x * side < -1.5) return;
  vec3 m = uSN[i].xyz; float d = dot(p - uSJ[i].xyz, m);
  float c = prox ? max(0.0, 0.15 - d) : min(0.0, -0.15 - d);
  if (c != 0.0) { p += m * c * k; n = normalize(mix(normalize(n), prox ? -m : m, clamp(abs(c) * k / 2.5, 0.0, 0.85))); }
}
// ugięcie skóry na sprzęcie (to samo co E3.CT.pushOne w contact.js): b = rdzeń ciała, h = dłoń lub but
void slab(float x, float v, float s, inout float t0, inout float t1) { if (abs(v) < 1e-6) { if (abs(x) > s) { t0 = 1.0; t1 = 0.0; } return; } float a = (-s - x) / v, c = (s - x) / v; t0 = max(t0, min(a, c)); t1 = min(t1, max(a, c)); }
void quad(float A, float B, float C, inout float t0, inout float t1) { float D = B * B - A * C; if (D <= 0.0 || A < 1e-9) { if (C > 0.0) { t0 = 1.0; t1 = 0.0; } return; } float s = sqrt(D); t0 = max(t0, (-B - s) / A); t1 = min(t1, (-B + s) / A); }
vec3 pushOut(int i, vec3 p, vec3 b, float hnd) {
  vec4 P0 = uPr[i * 4]; vec3 d = p - P0.xyz, e = b - p; mat3 A = mat3(uPr[i * 4 + 1].xyz, uPr[i * 4 + 2].xyz, uPr[i * 4 + 3].xyz);
  vec3 H = vec3(uPr[i * 4 + 1].w, uPr[i * 4 + 2].w, uPr[i * 4 + 3].w) + 0.12, q = d * A, r = e * A;
  if (hnd > 0.5) {
    if (P0.w > 1.5) { float l = max(length(q), 1e-4), g = H.x - l; return g > 0.0 && g < 7.0 ? p + d / l * g : p; }
    vec3 w = vec3(0.0); float v = 0.0;
    if (P0.w > 0.5) { float l = max(length(q.xz), 1e-4), g = H.x - l; if (g <= 0.0 || abs(q.y) >= H.y) return p; w = (q.x * A[0] + q.z * A[2]) / l; v = g;
      if (H.y <= H.x * 0.8) { float m = 1e9, bv = 0.0; vec3 bw3 = w; for (int s = -1; s <= 1; s += 2) { float f = float(s), x = H.y - f * q.y, k = x + (f * (q.y + r.y) < H.y ? 3.0 : 0.0) + (f * A[1].y < -0.5 ? 4.0 : 0.0); if (k < m) { m = k; bv = x; bw3 = f * A[1]; } } if (bv <= g) { v = bv; w = bw3; } } }
    else { if (any(greaterThanEqual(abs(q), H))) return p; float m = 1e9;
      for (int a = 0; a < 3; a++) for (int s = -1; s <= 1; s += 2) { float f = float(s), x = H[a] - f * q[a], k = x + (f * (q[a] + r[a]) < H[a] ? 3.0 : 0.0) + (f * A[a].y < -0.5 ? 4.0 : 0.0); if (k < m) { m = k; v = x; w = f * A[a]; } } }
    return v < 7.0 ? p + w * v : p;
  }
  float t0 = -1e9, t1 = 1e9;
  if (P0.w > 1.5) quad(dot(r, r), dot(q, r), dot(q, q) - H.x * H.x, t0, t1);
  else if (P0.w > 0.5) { quad(dot(r.xz, r.xz), dot(q.xz, r.xz), dot(q.xz, q.xz) - H.x * H.x, t0, t1); slab(q.y, r.y, H.y, t0, t1); }
  else { slab(q.x, r.x, H.x, t0, t1); slab(q.y, r.y, H.y, t0, t1); slab(q.z, r.z, H.z, t0, t1); }
  if (t1 <= t0 || t1 <= 0.0 || t0 >= 1.0 || t1 >= 1.0 || t1 * length(e) > 7.0) return p;
  return p + e * t1;
}
void main() {
  mat4 m = uB[int(aJ.x + 0.5)] * aW.x + uB[int(aJ.y + 0.5)] * aW.y + uB[int(aJ.z + 0.5)] * aW.z + uB[int(aJ.w + 0.5)] * aW.w;
  vG = aG; vPt = aPt; vUV = aUV; vRN = aN0; vC0 = m[0].xyz; vC1 = m[1].xyz; vC2 = m[2].xyz;
  vec4 w = m * vec4(aP, 1.0);
  vec3 p = w.xyz, nn = mat3(m) * aN;
  { // mieszanie kwaternionów dualnych: bez "zapadania się" bioder i barków przy dużych zgięciach
    int j0 = int(aJ.x + 0.5), j1 = int(aJ.y + 0.5), j2 = int(aJ.z + 0.5), j3 = int(aJ.w + 0.5);
    vec4 q0 = uQ[j0]; vec4 q = q0 * aW.x, d = uD[j0] * aW.x;
    float s1 = dot(q0, uQ[j1]) < 0.0 ? -aW.y : aW.y, s2 = dot(q0, uQ[j2]) < 0.0 ? -aW.z : aW.z, s3 = dot(q0, uQ[j3]) < 0.0 ? -aW.w : aW.w;
    q += uQ[j1] * s1 + uQ[j2] * s2 + uQ[j3] * s3; d += uD[j1] * s1 + uD[j2] * s2 + uD[j3] * s3;
    float len = length(q); q /= len; d /= len;
    vec3 dp = aP + 2.0 * cross(q.xyz, cross(q.xyz, aP) + q.w * aP) + 2.0 * (q.w * d.xyz - d.w * q.xyz + cross(q.xyz, d.xyz));
    vec3 dn = aN + 2.0 * cross(q.xyz, cross(q.xyz, aN) + q.w * aN);
    int sj = aP.x > 0.0 ? 6 : 10; // bark: przy opuszczonej ręce zwykłe wagi (bez "wieszaka"), przy uniesionej kwaterniony (bez zwężenia)
    float el = dot(normalize(mat3(uB[sj]) * vec3(aP.x > 0.0 ? 0.66 : -0.66, -0.75, 0.0)), normalize(mat3(uB[2]) * vec3(0.0, 1.0, 0.0)));
    float dq = uDQ * (1.0 - 0.75 * (1.0 - smoothstep(-0.7, -0.1, el)) * smoothstep(0.1, 0.8, bw(5.0) + bw(6.0) + bw(9.0) + bw(10.0)) * (1.0 - bw(7.0) - bw(11.0)));
    p = mix(p, dp, dq); nn = normalize(mix(nn, dn, dq));
  }
  float trunk = bw(0.0) + bw(1.0) + bw(2.0);
  soft(0, trunk, bw(13.0), aP.z + 0.5, p, nn); soft(1, trunk, bw(16.0), aP.z + 0.5, p, nn);
  soft(2, bw(13.0), bw(14.0), 3.4 - aP.z, p, nn); soft(3, bw(16.0), bw(17.0), 3.4 - aP.z, p, nn);
  soft(4, bw(6.0), bw(7.0), aP.z - 2.3, p, nn); soft(5, bw(10.0), bw(11.0), aP.z - 2.3, p, nn);
  { vec3 core = (m * vec4(aB.xyz, 1.0)).xyz; 
    int dj = int((aW.x >= aW.y && aW.x >= aW.z ? aJ.x : aW.y >= aW.z ? aJ.y : aJ.z) + 0.5);
    for (int i = 0; i < 10; i++) { if (uCa[i * 2].w <= 0.0 || (uCm[i] & (1 << dj)) == 0 || sdc(i, p) >= 0.1) continue; // ciało o ciało
      float lo = 0.0, hi = 1.0; for (int k = 0; k < 6; k++) { float m = 0.5 * (lo + hi); if (sdc(i, mix(p, core, m)) < 0.1) lo = m; else hi = m; } p = mix(p, core, hi * min(1.0, 10.5 / max(hi * length(core - p), 1e-3))); }
    if (p.y < uFy) p.y = uFy + 0.05; for (int s = 0; s < (aB.w > 0.5 ? 4 : 1); s++) { vec3 o = p; for (int i = 0; i < uPn; i++) p = pushOut(i, p, core, aB.w); if (dot(p - o, p - o) < 0.0025) break; } }
  w = vec4(p, 1.0);
  vW = p; vN = nn; vR = aP0;
  int i0 = int(aM.x + 0.5), i1 = int(aM.z + 0.5);
  vAct = uA[i0] * aM.y + uA[i1] * aM.w;
  vE = aM.y; vDbg = vec2(aM.x, aM.y);
  bool hide = (aG > 0.5 && aG < 1.5 && uHand.x > 0.5) || (aG > 1.5 && aG < 2.5 && uHand.x < 0.5) || (aG > 2.5 && aG < 3.5 && uHand.y > 0.5) || (aG > 3.5 && uHand.y < 0.5);
  if (uWear > 1.5) hide = hide || aPt < (uWear > 2.5 ? 1.5 : 0.5) || aPt > 2.5; else if (uWear > 0.5) hide = hide || (aPt > 0.5 && aPt < 4.5 && aG < 0.5); else hide = hide || aPt > 4.5; // bielizna albo strój treningowy
  gl_Position = hide ? vec4(0.0, 0.0, 2.0, 1.0) : uVP * w;
}`;
  const FS_BODY = `#version 300 es
${COMMON}
in vec3 vW; in vec3 vN; in vec3 vAct; in vec3 vR; in float vE; in float vG; in vec2 vDbg; in vec3 vRN; in vec2 vUV; in vec3 vC0; in vec3 vC1; in vec3 vC2; flat in float vPt;
uniform sampler2D uUC; uniform sampler2D uUN; uniform sampler2D uUO; uniform float uWear; uniform vec4 uLk; uniform vec3 uLs; uniform vec4 uLh; uniform vec3 uLe; uniform vec3 uLc; uniform float uLb; uniform float uTk; // awatar: uLk = (włączony, kobieta, rzeźba, -)
uniform sampler2D uTC; uniform sampler2D uTN; uniform sampler2D uTO;
uniform float uDebug;
uniform vec3 uSkin; uniform vec3 uCp; uniform vec3 uCs; uniform vec3 uCt; uniform float uTime; uniform float uPulse; uniform float uHi;
out vec4 o;
float h3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float ns(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
float el(vec2 p, vec2 c, vec2 r) { return length((p - c) / r); }
vec3 bump(vec3 N, float hh, float k) { vec3 dx = dFdx(vW), dy = dFdy(vW); vec3 r1 = cross(dy, N), r2 = cross(N, dx); float det = dot(dx, r1); vec3 g = sign(det) * (dFdx(hh) * r1 + dFdy(hh) * r2); return normalize(abs(det) * N - k * g + 1e-9 * N); }
void main() {
  // kolor, normalna (w pozycji spoczynkowej) i zagłębienia wypieczone w Blenderze (e3d/blender)
  if (vPt > 2.5 && vPt < 4.5 && vG < 0.5 && ((vPt < 3.5 && vR.y < 97.95) || (vPt > 3.5 && vR.y > 64.5))) discard; // skóra schowana pod spodenkami
  bool und = vPt > 4.5;
  if (uWear > 0.5 && vG < 0.5) { float yy = vR.y; bool sd = abs(vR.x) < 28.0; float ov = und ? 0.12 : -0.12; bool z1 = sd && yy > 59.0 - ov && yy < 101.6 + ov, z2 = yy < 15.6 + ov; if (und ? !(z1 || z2) : (vPt < 0.5 && (z1 || z2))) discard; }
  vec3 N = normalize(vN); vec3 r0 = vR; float ax = abs(r0.x);
  if (vPt < 2.5 || und) { vec3 d = normalize((und ? texture(uUN, vUV) : texture(uTN, vUV)).xyz * 2.0 - 1.0) - normalize(vRN); if (uLk.x > 0.5 && (vPt < 0.5 || und) && r0.y < 150.0 && !(und && r0.y > 77.0 && r0.y < 98.6)) d *= mix(1.0, uLk.z, smoothstep(150.0, 144.0, r0.y)); N = normalize(N + vC0 * d.x + vC1 * d.y + vC2 * d.z); }
  if (!gl_FrontFacing) N = -N;
  float px = length(fwidth(vR)); float det = 1.0 - smoothstep(0.35, 1.2, px);
  vec3 a = pow((und ? texture(uUC, vUV) : texture(uTC, vUV)).rgb, vec3(2.2)), orm = (und ? texture(uUO, vUV) : texture(uTO, vUV)).rgb; float ao0 = vPt > 2.5 && !und ? 1.0 : orm.r;
  float rough = orm.g, wrap = 0.3, cl = vPt > 3.5 && !und ? 0.0 : smoothstep(0.7, 0.9, orm.b), skin = 1.0 - smoothstep(0.05, 0.4, orm.b);
  if (vPt < 0.5 && vG < 0.5 && ax < 24.0 && r0.y > 97.0 && r0.y < 100.0 && max(orm.b, 0.75 - a.r * 3.0) > 0.35) { a = vec3(0.41, 0.18, 0.108); cl = 0.0; skin = 1.0; rough = 0.7; N = normalize(vN); ao0 = 0.9; } // brzeg skóry nad paskiem: bez koloru spodenek z sąsiednich tekseli
  if (vPt > 3.5 && !und) { cl = 0.0; skin = 1.0; ao0 = 0.45; rough = 0.62; }
  float fx = step(1.5, vPt) * step(vPt, 2.5), shorts = step(0.5, vPt) * step(vPt, 1.5) + (und && orm.b > 0.5 ? 1.0 : 0.0);
  if (uLk.x > 0.5) { // wygląd awatara
    float hm = vPt < 0.5 && r0.y > 152.0 ? smoothstep(0.06, 0.34, orm.b) : 0.0, lum = dot(a, vec3(0.3, 0.59, 0.11)); vec3 sk0 = a * uLs;
    ao0 = mix(ao0, 1.0, (1.0 - uLk.z) * 0.6 * step(r0.y, 146.0) * (1.0 - cl));
    vec3 hcol = uLh.rgb * clamp(lum / 0.016, 0.45, 2.1); vec3 bald = vec3(0.40, 0.176, 0.108) * uLs * (0.94 + 0.1 * ns(r0 * 1.7));
    float brow = r0.y > 163.9 && r0.y < 167.2 && r0.z > 8.0 && ax < 6.6 ? smoothstep(0.17, 0.07, lum) : 0.0; float thin = uLk.y * (1.0 - smoothstep(0.1, 0.24, abs(r0.y - 165.75 - 0.42 * sin(clamp((ax - 1.3) / 4.3, 0.0, 1.0) * 2.5)))); if (uLk.y > 0.5) { if (r0.y > 164.4 && r0.y < 167.6 && r0.z > 8.0 && ax < 6.8) { sk0 = mix(sk0, bald, smoothstep(0.24, 0.17, lum)); sk0 = mix(sk0, uLh.rgb * 0.45 + 0.004, thin * smoothstep(1.2, 1.9, ax) * (1.0 - smoothstep(4.9, 6.0, ax)) * (0.45 + 0.5 * ns(r0 * vec3(12.0, 5.0, 4.0)))); } } else sk0 = mix(sk0, uLh.rgb * 0.7 + 0.004, brow * 0.85);
    float hk = 1.0; if (uLk.w > 0.5 && vPt < 0.5 && r0.y > 151.0) { // włosy spięte lub rozpuszczone: własna linia włosów z miękką krawędzią
      vec3 hd = normalize(r0 - vec3(0.0, 164.5, 1.2)); float th = acos(clamp(hd.y, -1.0, 1.0)), aa = abs(atan(hd.x, hd.z)); float hl = aa < 0.45 ? mix(1.2, 1.23, aa / 0.45) : aa < 0.8 ? mix(1.23, 1.31, (aa - 0.45) / 0.35) : aa < 1.05 ? mix(1.31, 1.46, (aa - 0.8) / 0.25) : aa < 1.3 ? mix(1.46, 1.72, (aa - 1.05) / 0.25) : aa < 1.5 ? mix(1.72, 1.6, (aa - 1.3) / 0.2) : aa < 1.8 ? mix(1.6, 1.72, (aa - 1.5) / 0.3) : aa < 2.1 ? mix(1.72, 2.02, (aa - 1.8) / 0.3) : aa < 2.5 ? mix(2.02, 2.26, (aa - 2.1) / 0.4) : mix(2.26, 2.32, (aa - 2.5) / 0.65);
      float st = ns(vec3(hd.x * 70.0, th * 5.0, hd.z * 70.0)), wr = ns(hd * 9.0); float q = hl + 0.03 * (wr - 0.5) + 0.05 * (st - 0.45) - th; hm = smoothstep(-0.045, 0.06, q) * (1.0 - smoothstep(8.1, 8.6, ax) * step(r0.y, 166.3)); lum = 0.0125 * (0.75 + 0.55 * st); sk0 = mix(sk0, bald, smoothstep(0.06, 0.34, orm.b)); hcol = uLh.rgb * (0.5 + 0.35 * st); rough = mix(rough, 0.8, hm); N = normalize(mix(N, normalize(vN), smoothstep(165.5, 168.0, r0.y) * (1.0 - 0.4 * hm))); ao0 = mix(ao0, 1.0, smoothstep(166.0, 168.0, r0.y)); }
    if (vPt < 0.5 && r0.y > 149.0 && r0.y < 160.5 && r0.z > 1.0) { float bd = (1.0 - smoothstep(0.72, 1.05, length(vec2(ax / 7.9, (r0.y - 153.2) / 6.8)))) * smoothstep(1.5, 5.0, r0.z) * smoothstep(149.0, 152.0, r0.y), lp = 1.0 - smoothstep(0.9, 1.15, length(vec2(ax / 2.7, (r0.y - 156.3) / 1.05))); float ms = exp(-pow((r0.y - 157.9) / 0.75, 2.0)) * (1.0 - smoothstep(2.8, 3.9, ax)) * step(12.5, r0.z); float bb = clamp(max(bd, ms) * (1.0 - lp), 0.0, 1.0) * (0.72 + 0.5 * ns(r0 * vec3(16.0, 7.0, 16.0)));
      if (uLk.y > 0.5) sk0 = mix(sk0, bald, bd * 0.8 * (1.0 - lp)); sk0 = mix(sk0, uLh.rgb * 0.85 + 0.003, clamp(bb * uLb, 0.0, 0.93)); if (uLb > 0.6) rough = mix(rough, 0.95, bb); }
    a = mix(sk0, mix(bald, hcol, uLh.a * hk), hm); if (cl > 0.5 && !und) a = mix(sk0, sk0 / max(uLs, vec3(0.05)), 1.0); if (hm > 0.0) { skin = mix(skin, 1.0, (1.0 - uLh.a * hk) * hm); rough = mix(0.62, rough, max(uLh.a, 1.0 - hm)); if (uLh.a * hk < 0.3) N = normalize(mix(N, normalize(vN), hm)); }
    if (und) { float e1 = min(r0.y - 77.2, 98.6 - r0.y), w1 = max(fwidth(r0.y), 1e-4), ins = smoothstep(-w1, w1, e1); if (abs(e1) < 0.9) { a = mix(mix(a, bald, smoothstep(0.9, 0.5, -e1)), vec3(e1 > 0.0 && r0.y > 90.0 ? 0.5 : 0.3), ins); lum = dot(a, vec3(0.3, 0.59, 0.11)); } cl = r0.y > 20.0 ? ins : 0.0; skin = 1.0 - cl; rough = mix(0.68, 0.86, cl); }
    if (und && cl > 0.01) a = mix(a, uLc * clamp(lum / 0.3, 0.55, 1.9) + 0.004, cl);
    if (uLk.y > 0.5 && vPt < 0.5 && vG < 0.5 && r0.y > 114.0 && r0.y < 151.0 && ax < 22.0) { // top sportowy
      float bk0 = step(r0.z, 0.0), cx = 10.6, tp = mix(131.2 - 1.6 * (1.0 - smoothstep(0.0, 7.0, ax)), 129.5, bk0) - 2.6 * smoothstep(13.0, 17.0, ax); float d1 = min(r0.y - 116.4, tp - r0.y), d2 = min(2.2 - abs(ax - cx), r0.y - 125.0); float dd = max(d1, d2); float fw = max(fwidth(dd), 1e-4), bm = smoothstep(-fw, fw, dd);
      float hem2 = exp(-pow((dd - 0.75) / 0.1, 2.0)), bnd = 1.0 - smoothstep(119.3, 119.45, r0.y); vec3 cb = uLc * (0.95 + 0.1 * ns(r0 * 2.0)) * (1.0 - 0.35 * hem2) * mix(1.0, 1.35, bnd) + 0.004; a = mix(a, cb, bm); cl = max(cl, bm); skin *= 1.0 - bm; rough = mix(rough, 0.86, bm); ao0 = mix(ao0, 0.95, bm); N = normalize(mix(N, normalize(vN), bm * 0.75)); N = mix(N, bump(N, smoothstep(-0.35, 0.35, dd), 0.22), step(abs(dd), 0.8)); }
    if (uTk > 0.5 && (vPt < 0.5 || und) && vG < 0.5 && r0.y > 90.0 && r0.y < 151.0 && ax < 22.0) { // koszulka bez rękawów
      float bk1 = step(r0.z, 0.0), dd = min(min(r0.y - 93.0, 19.6 - ax + 0.35 * max(0.0, r0.y - 138.0)), mix(138.5 + 0.09 * ax * ax * ax * 0.12, 146.0, bk1) - r0.y + step(7.2, ax) * 20.0); float fw = max(fwidth(dd), 1e-4), bm = smoothstep(-fw, fw, dd); vec3 cb = uLc * (0.95 + 0.1 * ns(r0 * 2.0)) * (1.0 - 0.3 * exp(-pow((dd - 0.7) / 0.1, 2.0))) + 0.004; a = mix(a, cb, bm); cl = max(cl, bm); skin *= 1.0 - bm; rough = mix(rough, 0.88, bm); ao0 = mix(ao0, 0.95, bm); N = normalize(mix(N, normalize(vN), bm * 0.85)); }
  }
  if (r0.y > 160.0 && ax < 8.0) { // gałka oczna: ostra niezależnie od rozdzielczości tekstury
    float eye = 1.0 - smoothstep(1.6, 1.67, length(vec3(ax, r0.yz) - vec3(3.12, 163.4, 13.6)));
    vec2 ic = vec2(ax, r0.y) - vec2(3.12, 163.38); float ir = length(ic);
    float iris = 1.0 - smoothstep(0.52, 0.6, ir), pup = 1.0 - smoothstep(0.2, 0.26, ir);
    vec3 ec = mix(vec3(0.36, 0.33, 0.31), (uLk.x > 0.5 ? uLe : vec3(0.07, 0.038, 0.02)) * (1.0 + 1.3 * smoothstep(0.22, 0.5, ir)), iris); ec = mix(ec, vec3(0.004), pup);
    ec *= mix(1.0, 0.5, smoothstep(163.45, 163.75, r0.y));
    ec += vec3(0.45) * (1.0 - smoothstep(0.06, 0.1, length(ic - vec2(0.15, 0.15))));
    a = mix(a, ec, eye); rough = mix(rough, 0.6, eye); skin *= 1.0 - eye; N = normalize(mix(N, normalize(vN), eye)); ao0 = mix(ao0, 1.0, eye);
  }
  // --- praca mięśni
  float hi0 = uHi * (1.0 - fx);
  float pri = smoothstep(0.24, 0.5, vAct.x) * hi0, sec = smoothstep(0.22, 0.62, vAct.y) * hi0, st = smoothstep(0.22, 0.62, vAct.z) * hi0;
  float fib = 0.86 + 0.28 * ns(vec3(r0.x * 2.6, r0.y * 0.45, r0.z * 2.6)) * det;
  float ph = (vR.x * 0.55 + vR.y + vR.z * 0.35) / 3.2 - uTime * 0.45;
  float stripe = smoothstep(0.3, 0.7, abs(fract(ph) * 2.0 - 1.0));
  vec3 cp = uCp * uCp * 0.35 + uCp * 0.65;
  if (r0.y > 40.0 && r0.y < 61.0) pri *= smoothstep(0.5, 0.95, vAct.x); // przy kolanie bez rozlanej plamy
  if (uLk.x > 0.5 && r0.y > 94.0) { float ff = gl_FrontFacing ? 1.0 : mix(1.0, 0.0, shorts); pri *= ff; sec *= ff; }
  float vis = mix(0.86, 0.66, shorts) * mix(1.0, 0.35, shorts * smoothstep(94.9, 95.2, r0.y)); cp *= mix(0.74, 1.0, cl); float gro = 1.0 - ao0;
  a = mix(a, mix(a, cp * 0.8 * fib, 0.5), sec);
  if (uLk.x > 0.5) vis = mix(vis, 0.6, cl * (1.0 - shorts));
  a = mix(a, cp * fib * mix(vec3(1.0), vec3(0.5), clamp(gro * 1.4, 0.0, 0.8)), pri * vis);
  a = mix(a, mix(uCt * 0.3, uCt * 0.9, stripe), st * 0.8);
  if (uDebug > 0.5) { float id = floor(vDbg.x + 0.5); float hh = fract(id * 0.618034); vec3 pc = clamp(abs(fract(hh + vec3(0.0, 2.0/3.0, 1.0/3.0)) * 6.0 - 3.0) - 1.0, 0.0, 1.0); a = mix(uSkin, pc * pc, step(0.5, id) * vDbg.y); }
  float sh = mix(1.0, shadowAt(vW, N, 1.0), 0.78);
  float ao = clamp(ao0 * 1.08, 0.25, 1.0); a *= mix(0.82, 1.0, ao);
  { vec3 v = normalize(uEye - vW); float bk = smoothstep(0.2, 0.45, -dot(N, v)); a *= 1.0 - mix(0.8, 0.25, shorts) * bk; N = normalize(mix(N, v, bk)); } // wnętrze ust itp. nie świeci
  vec3 c = lit(vW, N, a, rough, 0.0, mix(0.1, wrap, skin * (1.0 - cl)), sh, ao);
  // rozpraszanie światła w skórze: cieplejszy terminator
  float nl = dot(N, uL1); c += a * vec3(0.5, 0.13, 0.07) * (1.0 - cl) * skin * smoothstep(-0.35, 0.05, nl) * (1.0 - smoothstep(0.05, 0.45, nl)) * 0.55;
  c += cp * pri * (0.03 + 0.1 * uPulse);
  o = vec4(outc(c), 1.0);
}`;
  const VS_GEAR = `#version 300 es
precision highp float;
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 aC;
uniform mat4 uM; uniform mat4 uVP;
out vec3 vW; out vec3 vN; out vec4 vC; out vec3 vO;
void main() { vO = aP; vec4 w = uM * vec4(aP, 1.0); vW = w.xyz; vN = mat3(uM) * aN; vC = aC; gl_Position = uVP * w; }`;
  const FS_GEAR = `#version 300 es
${COMMON}
in vec3 vW; in vec3 vN; in vec4 vC; in vec3 vO;
uniform vec4 uTint; uniform float uHr;
float h3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float ns(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
vec3 bump(vec3 N, float hh, float k) { vec3 dx = dFdx(vW), dy = dFdy(vW); vec3 r1 = cross(dy, N), r2 = cross(N, dx); float det = dot(dx, r1); vec3 g = sign(det) * (dFdx(hh) * r1 + dFdy(hh) * r2); return normalize(abs(det) * N - k * g + 1e-9 * N); }
out vec4 o;
void main() {
  vec3 N = normalize(vN); if (dot(N, uEye - vW) < 0.0) N = -N;
  float k = vC.a; vec3 a = mix(vC.rgb, pow(uTint.rgb, vec3(2.2)), step(0.001, uTint.a));
  float rough = k > 0.9 ? 0.22 : (k > 0.6 ? 0.42 : (k > 0.25 ? 0.82 : 0.5));
  float metal = k > 0.9 ? 1.0 : 0.0, hs = 0.0;
  if (uHr > 0.5) { // włosy: pasma wzdłuż kierunku czesania
    vec3 q = vO - vec3(0.0, 164.5, 1.2), T = vec3(0.0, 0.382, -0.924); vec2 c; float l;
    if (vC.a > 0.5) { c = vO.xz * 1.6; l = vO.y * 0.12; } else if (uHr < 1.5) { vec3 d = normalize(q), e1 = vec3(1.0, 0.0, 0.0), e2 = cross(T, e1); c = normalize(vec2(dot(d, e1), dot(d, e2)) + 1e-5) * 11.0; l = dot(d, T) * 1.6; } else { c = normalize(q.xz + 1e-5) * 11.0; l = q.y * 0.12; }
    float fq = length(fwidth(c)); float s1 = mix(ns(vec3(c * 3.4, l)), 0.5, smoothstep(0.12, 0.32, fq)), s2 = mix(ns(vec3(c * 1.1, l * 0.7 + 4.0)), 0.5, smoothstep(0.35, 0.9, fq)), s3 = ns(vec3(c * 0.35, l * 0.5 + 9.0)); hs = s1; a *= 0.55 + 0.42 * s1 + 0.38 * s2 + 0.25 * s3; rough = 0.74; metal = 0.0; N = bump(N, s1 * 0.6 + s2 * 0.9, 0.16);
  }
  float sh = shadowAt(vW, N, 1.0);
  vec3 c = lit(vW, N, a, rough, metal, 0.05, sh, 1.0);
  o = vec4(outc(c), 1.0);
}`;
  const VS_DEPTH_GEAR = `#version 300 es
precision highp float;
layout(location=0) in vec3 aP; uniform mat4 uM; uniform mat4 uVP;
void main() { gl_Position = uVP * (uM * vec4(aP, 1.0)); }`;
  const FS_DEPTH = `#version 300 es
precision mediump float; out vec4 o; void main() { o = vec4(1.0); }`;
  const VS_FLOOR = `#version 300 es
precision highp float;
layout(location=0) in vec2 aP; uniform mat4 uVP; uniform vec3 uFC; uniform float uFR;
out vec3 vW;
void main() { vW = vec3(uFC.x + aP.x * uFR, uFC.y, uFC.z + aP.y * uFR); gl_Position = uVP * vec4(vW, 1.0); }`;
  const FS_FLOOR = `#version 300 es
${COMMON}
in vec3 vW; uniform vec3 uFC; uniform float uFR; uniform float uGrid;
out vec4 o;
void main() {
  vec3 bg = bgCol(gl_FragCoord.xy);
  float r = length(vW.xz - uFC.xz);
  float fade = 1.0 - smoothstep(uFR * 0.18, uFR * 0.62, r);
  vec2 gp = vW.xz / 100.0; vec2 gw = fwidth(gp);
  vec2 g = abs(fract(gp + 0.5) - 0.5) / max(gw, vec2(0.004));
  float line = (1.0 - min(min(g.x, g.y), 1.0)) * (1.0 - smoothstep(0.05, 0.3, max(gw.x, gw.y)));
  float sh = shadowAt(vW, vec3(0.0, 1.0, 0.0), 1.6);
  vec2 sp = floor(vW.xz * 2.6); float hs = fract(sin(dot(sp, vec2(12.9898, 78.233))) * 43758.5453);
  float spk = step(0.975, hs) * 0.6 * (1.0 - smoothstep(0.4, 1.1, length(fwidth(vW.xz))));
  vec3 base = vec3(0.06, 0.064, 0.074) * (1.0 - 0.35 * line * uGrid) + vec3(0.07, 0.08, 0.1) * spk;
  vec3 c = base * (0.3 + 0.95 * sh);
  vec3 vv = normalize(uEye - vW); vec3 hh = normalize(uL1 + vv); c += vec3(0.05) * pow(max(hh.y, 0.0), 40.0) * sh;
  o = vec4(mix(bg, outc(c), fade), 1.0);
}`;
  const VS_BG = `#version 300 es
precision highp float; const vec2 P[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
void main() { gl_Position = vec4(P[gl_VertexID], 0.9999, 1.0); }`;
  const FS_BG = `#version 300 es
${COMMON}
out vec4 o; void main() { o = vec4(bgCol(gl_FragCoord.xy), 1.0); }`;

  E3.GLSL = { VS_BODY, FS_DEPTH };
  function Renderer(canvas, opt) {
    opt = opt || {};
    this.canvas = canvas;
    const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, premultipliedAlpha: false, preserveDrawingBuffer: !!opt.preserve, powerPreference: 'high-performance', depth: true, stencil: false });
    if (!gl) throw new Error('WebGL2 niedostępny');
    this.gl = gl; this.meshes = {}; this.smSize = opt.shadow || 2048;
    this.bg = { t: [0.165, 0.185, 0.225], b: [0.085, 0.095, 0.115] };
    this.skin = lin(opt.skin || '#A9714F');
    this.exposure = 0.9; this.noSoft = new Float32Array(24); this.res = opt.res; this.bodyData = opt.body || null;
    this._init();
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; }, false);
    canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.bodyTex = null; this.meshes = {}; if (E3.RL) E3.RL.lost(this); this.lru = new Map(); this.snap = null; this._fl = null; this._init(); if (this.onrestore) this.onrestore(); if (this._ra && this.look) E3.RL.apply(this, ...this._ra).then(() => { if (this.onrestore) this.onrestore(); }).catch(() => { }); }, false);
  }
  Renderer.lin = lin;
  Renderer.prototype._prog = function (vs, fs) {
    const gl = this.gl;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o) + '\n' + s.split('\n').map((l, i) => (i + 1) + ': ' + l).join('\n')); return o; };
    const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const inf = gl.getActiveUniform(p, i); const nm = inf.name.replace(/\[0\]$/, ''); u[nm] = gl.getUniformLocation(p, inf.name); }
    return { p, u };
  };
  Renderer.prototype._init = function () {
    const gl = this.gl;
    this.P = {
      body: this._prog(VS_BODY, FS_BODY), bodyD: this._prog(VS_BODY, FS_DEPTH), gear: this._prog(VS_GEAR, FS_GEAR), gearD: this._prog(VS_DEPTH_GEAR, FS_DEPTH),
      floor: this._prog(VS_FLOOR, FS_FLOOR), bg: this._prog(VS_BG, FS_BG)
    };
    // ciało
    const b = this.bodyData; this.bodyCount = b.count; this.bodyType = b.idx instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT;
    this.bodyVao = this._bodyVao(b);
    this._bodyTex();
    // podłoga
    const fq = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
    this.floorVao = gl.createVertexArray(); gl.bindVertexArray(this.floorVao);
    const fb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, fb); gl.bufferData(gl.ARRAY_BUFFER, fq, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.emptyVao = gl.createVertexArray();
    gl.bindVertexArray(null);
    // mapa cieni
    const S = this.smSize;
    this.smTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.smTex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, S, S);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    this.smFbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.smFbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.smTex, 0);
    gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.unitCyl = this.mesh('__cyl', () => { const g = new E3.GEAR.Geo(); const c = E3.GEAR.prim.cyl(1, 1, 12, true, 0); g.push(c.pos, c.nor, c.idx, [1, 1, 1, 0.66]); return g; }); this.unitCyl.unit = 'cyl';
    this.unitSph = this.mesh('__sph', () => { const g = new E3.GEAR.Geo(); const c = E3.GEAR.prim.sph(1, 14); g.push(c.pos, c.nor, c.idx, [1, 1, 1, 0.66]); return g; }); this.unitSph.unit = 'sph';
  };
  Renderer.prototype._bodyTex = function () {
    const gl = this.gl, b = this.bodyData;
    const an = gl.getExtension('EXT_texture_filter_anisotropic');
    (this.bodyTex || []).forEach((t) => gl.deleteTexture(t)); this.bodyTex = b.tex.map((im) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4); return t; });
  };
  Renderer.prototype._bodyVao = function (b) { return this._vao([[b.pos, 3], [b.nor, 3], [b.bj, 4], [b.bw, 4], [b.mu, 4], [b.gr, 1], [b.pt, 1], [b.uv, 2], [b.core, 4], [b.nor0 || b.nor, 3], [b.pos0 || b.pos, 3]], b.idx); };
  // podmiana sylwetki (awatar): ta sama topologia, nowe pozycje
  Renderer.prototype.setBody = function (b) {
    const gl = this.gl, old = this.bodyVao, tex = b.tex.length !== this.bodyData.tex.length; this.bodyData = b; if (this.lost) return;
    this.bodyCount = b.count; this.bodyType = b.idx instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT; this.bodyVao = this._bodyVao(b);
    if (old) { old._bufs.forEach((x) => gl.deleteBuffer(x)); gl.deleteVertexArray(old); } if (tex) this._bodyTex();
  };
  Renderer.prototype._vao = function (attrs, idx) {
    const gl = this.gl, vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    vao._bufs = [];
    attrs.forEach(([data, n], i) => { const bf = gl.createBuffer(); vao._bufs.push(bf); gl.bindBuffer(gl.ARRAY_BUFFER, bf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0); });
    const ib = gl.createBuffer(); vao._bufs.push(ib); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    gl.bindVertexArray(null); return vao;
  };
  // siatka sprzętu z cache (klucz -> funkcja zwracająca Geo)
  Renderer.prototype.mesh = function (key, make) {
    if (!this.lru) this.lru = new Map();
    if (this.meshes[key]) { if (key[0] !== '_') { this.lru.delete(key); this.lru.set(key, 1); } return this.meshes[key]; }
    const g = make(); const a = g.arrays ? g.arrays() : g;
    let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
    for (let i = 0; i < a.pos.length; i += 3) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], a.pos[i + k]); mx[k] = Math.max(mx[k], a.pos[i + k]); }
    const m = { parts: g.parts, vao: this._vao([[a.pos, 3], [a.nor, 3], [a.col, 4]], a.idx), count: a.count, type: a.idx instanceof Uint32Array ? this.gl.UNSIGNED_INT : this.gl.UNSIGNED_SHORT, mn, mx };
    this.meshes[key] = m;
    if (key[0] !== '_') { // LRU: zwalnianie rzadko używanych siatek sprzętu z pamięci GPU
      this.lru.set(key, 1);
      while (this.lru.size > 48) { const old = this.lru.keys().next().value; this.lru.delete(old); const om = this.meshes[old]; delete this.meshes[old]; if (om && om.vao) { const gl = this.gl; (om.vao._bufs || []).forEach((b) => gl.deleteBuffer(b)); gl.deleteVertexArray(om.vao); } }
    }
    return m;
  };
  Renderer.prototype._common = function (pr, f) {
    const gl = this.gl, u = pr.u;
    if (u.uEye) gl.uniform3fv(u.uEye, f.eye);
    if (u.uLVP) gl.uniformMatrix4fv(u.uLVP, false, f.lvp);
    if (u.uSMt) gl.uniform1f(u.uSMt, 1 / this.smSize);
    if (u.uL1) gl.uniform3fv(u.uL1, f.L1);
    if (u.uRes) gl.uniform2f(u.uRes, f.w, f.h);
    if (u.uExp) gl.uniform1f(u.uExp, this.exposure);
    if (u.uBgT) gl.uniform3fv(u.uBgT, this.bg.t);
    if (u.uBgB) gl.uniform3fv(u.uBgB, this.bg.b);
    if (u.uSM) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.smTex); gl.uniform1i(u.uSM, 0); }
    if (u.uVP) gl.uniformMatrix4fv(u.uVP, false, f.vp);
  };
  // scene: {bones, hand:[l,r], act(Float32Array 72), cp, cs, ct, items:[{mesh, m, tint}], center, radius, time, pulse, hi}
  // cam: {eye, target, fov}
  Renderer.prototype.render = function (scene, cam, w, h, fbo) {
    const gl = this.gl; if (this.lost) return;
    const L1 = V.norm([0.42, 0.86, 0.5]);
    const C = scene.center, R = scene.radius * 1.15;
    const leye = V.add(C, V.mul(L1, R * 2));
    const lview = M.look(leye, C, Math.abs(L1[1]) > 0.95 ? [0, 0, 1] : [0, 1, 0]);
    const lproj = M.ortho(-R, R, -R, R, R * 0.2, R * 4);
    const lvp = M.mul(lproj, lview);
    const view = M.look(cam.eye, cam.target, [0, 1, 0]);
    const near = Math.max(5, V.dist(cam.eye, cam.target) - scene.radius * 2.5), far = V.dist(cam.eye, cam.target) + scene.radius * 6 + 400;
    const proj = M.persp(cam.fov || 30, w / h, near, far);
    const vp = M.mul(proj, view);
    const f = { eye: cam.eye, lvp, L1, w, h, vp };
    // 1) cienie
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.smFbo); gl.viewport(0, 0, this.smSize, this.smSize);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.CULL_FACE); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3);
    const rl = this.real && this.look && E3.RL, gar = rl && scene.wear; if (rl) E3.RL.draw(this, scene, { vp: lvp }, true); if (!gar) this._drawBody(this.P.bodyD, scene, { vp: lvp });
    this._drawItems(this.P.gearD, scene, { vp: lvp }, true);
    gl.disable(gl.POLYGON_OFFSET_FILL);
    // 2) obraz
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo || null); gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.depthMask(false); gl.disable(gl.DEPTH_TEST);
    gl.useProgram(this.P.bg.p); this._common(this.P.bg, f); gl.bindVertexArray(this.emptyVao); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
    if (scene.floor !== false) {
      const fp = this.P.floor; gl.useProgram(fp.p); this._common(fp, f);
      const fy = scene.floorY || 0;
      gl.uniform3f(fp.u.uFC, C[0], fy, C[2]); gl.uniform1f(fp.u.uFR, Math.max(260, scene.radius * 4)); gl.uniform1f(fp.u.uGrid, scene.grid == null ? 1 : scene.grid);
      gl.bindVertexArray(this.floorVao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    this._drawItems(this.P.gear, scene, f, false);
    if (!gar) this._drawBody(this.P.body, scene, f); if (rl) E3.RL.draw(this, scene, f, false);
    gl.bindVertexArray(null);
  };
  Renderer.prototype._flat = function () { if (!this._fl) { const gl = this.gl; this._fl = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this._fl); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([128, 128, 128, 255])); } return this._fl; };
  Renderer.prototype._bodyUni = function (pr, scene, f) {
    const gl = this.gl, u = pr.u; gl.useProgram(pr.p);
    if (f.lvp) this._common(pr, f); else gl.uniformMatrix4fv(u.uVP, false, f.vp);
    gl.uniformMatrix4fv(u.uB, false, scene.bones);
    if (u.uQ) { gl.uniform4fv(u.uQ, scene.dq.q); gl.uniform4fv(u.uD, scene.dq.d); gl.uniform1f(u.uDQ, scene.dqMix == null ? 0.7 : scene.dqMix); }
    if (u.uSJ) { gl.uniform4fv(u.uSJ, scene.soft ? scene.soft.J4 : this.noSoft); if (scene.soft) gl.uniform4fv(u.uSN, scene.soft.N4); }
    gl.uniform2f(u.uHand, scene.hand[0], scene.hand[1]);
    if (u.uPr) { const c = scene.touch; gl.uniform1i(u.uPn, c ? c.n : 0); if (c) gl.uniform4fv(u.uPr, c.P); gl.uniform4fv(u.uCa, scene.caps || new Float32Array(80)); gl.uniform1iv(u.uCm, E3.CT.MASK); gl.uniform1f(u.uFy, scene.floor === false ? -1e6 : scene.floorY || 0); }
    gl.uniform3fv(u.uA, scene.act);
    if (u.uCp) {
      if (u.uSkin) gl.uniform3fv(u.uSkin, scene.skin || this.skin); gl.uniform3fv(u.uCp, scene.cp); if (u.uCs) gl.uniform3fv(u.uCs, scene.cs); gl.uniform3fv(u.uCt, scene.ct);
      gl.uniform1f(u.uTime, scene.time || 0); gl.uniform1f(u.uPulse, scene.pulse || 0); gl.uniform1f(u.uHi, scene.hi == null ? 1 : scene.hi); if (u.uDebug) gl.uniform1f(u.uDebug, scene.debug ? 1 : 0);
    }
  };
  Renderer.prototype._drawBody = function (pr, scene, f) {
    this._bodyUni(pr, scene, f); const gl = this.gl, u = pr.u;
    const lk = this.look; if (u.uWear) gl.uniform1f(u.uWear, this.real && lk && !scene.wear ? (lk.fem ? 3 : 2) : scene.wear && lk && this.bodyData.av ? 1 : 0);
    if (u.uTk && !lk) gl.uniform1f(u.uTk, 0); if (u.uLk) { gl.uniform4f(u.uLk, lk ? 1 : 0, lk ? lk.fem : 0, lk ? lk.def : 1, lk && lk.pulled ? 1 : 0); if (lk) { gl.uniform3fv(u.uLs, lk.skin); gl.uniform4f(u.uLh, lk.hair[0], lk.hair[1], lk.hair[2], lk.scalp); gl.uniform3fv(u.uLe, lk.eye); gl.uniform3fv(u.uLc, lk.cloth); gl.uniform1f(u.uLb, lk.beard); if (u.uTk) gl.uniform1f(u.uTk, lk.tank); } }
    if (u.uUC) [u.uUC, u.uUN, u.uUO].forEach((l, i) => { gl.activeTexture(gl.TEXTURE4 + i); gl.bindTexture(gl.TEXTURE_2D, this.bodyTex[this.bodyTex.length > 3 ? 3 + i : i]); gl.uniform1i(l, 4 + i); });
    if (u.uTC) [u.uTC, u.uTN, u.uTO].forEach((l, i) => { gl.activeTexture(gl.TEXTURE1 + i); gl.bindTexture(gl.TEXTURE_2D, this.bodyTex[i]); gl.uniform1i(l, 1 + i); });
    gl.activeTexture(gl.TEXTURE0);
    gl.bindVertexArray(this.bodyVao); gl.drawElements(gl.TRIANGLES, this.bodyCount, this.bodyType, 0);
  };
  Renderer.prototype._drawItems = function (pr, scene, f, depth) {
    const gl = this.gl, u = pr.u; gl.useProgram(pr.p);
    if (!depth) this._common(pr, f); else gl.uniformMatrix4fv(u.uVP, false, f.vp);
    const its = this.hairItem && this.look && scene.bones ? scene.items.concat([{ mesh: this.hairItem.mesh, m: scene.bones.subarray ? scene.bones.subarray(64, 80) : scene.bones.slice(64, 80), hair: 1 }]) : scene.items;
    for (const it of its) {
      if (depth && it.noShadow) continue;
      gl.uniformMatrix4fv(u.uM, false, it.m);
      if (u.uTint) gl.uniform4fv(u.uTint, it.tint || [0, 0, 0, 0]); if (u.uHr) gl.uniform1f(u.uHr, it.hair ? (/^(pony|bun)$/.test(this.look.style) ? 1 : 2) : 0);
      gl.bindVertexArray(it.mesh.vao); gl.drawElements(gl.TRIANGLES, it.mesh.count, it.mesh.type, 0);
    }
  };
  // render do bufora poza ekranem i skopiowanie do canvasu 2D (miniatury)
  Renderer.prototype.snapshot = function (scene, cam, w, h, ctx2d) {
    const gl = this.gl;
    if (!this.snap || this.snap.w !== w || this.snap.h !== h) {
      if (this.snap) { gl.deleteFramebuffer(this.snap.fbo); gl.deleteFramebuffer(this.snap.res); gl.deleteRenderbuffer(this.snap.rbC); gl.deleteRenderbuffer(this.snap.rbD); gl.deleteRenderbuffer(this.snap.rbR); }
      const s = { w, h };
      const samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
      s.fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, s.fbo);
      s.rbC = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, s.rbC); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.RGBA8, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, s.rbC);
      s.rbD = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, s.rbD); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.DEPTH_COMPONENT24, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, s.rbD);
      s.res = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, s.res);
      s.rbR = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, s.rbR); gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, s.rbR);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      s.px = new Uint8Array(w * h * 4); s.img = new ImageData(w, h);
      this.snap = s;
    }
    const s = this.snap;
    this.render(scene, cam, w, h, s.fbo);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, s.fbo); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, s.res);
    gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, s.res);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, s.px);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const d = s.img.data, row = w * 4;
    for (let y = 0; y < h; y++) d.set(s.px.subarray((h - 1 - y) * row, (h - y) * row), y * row);
    ctx2d.putImageData(s.img, 0, 0);
  };
  // postać do wyświetlania: body_hd.bin + 3 tekstury (e3d/blender). body.bin zostaje siatką obliczeniową (wypiek i testy).
  function parseBody(buf) {
    const h = new Uint32Array(buf, 0, 4); if (h[0] !== 0x45334232) throw new Error('Zły plik modelu');
    const nv = h[1], ni = h[2]; let o = 16;
    const take = (T, n, bytes) => { const a = new T(buf, o, n); o += Math.ceil(n * bytes / 4) * 4; return a; };
    const pos = new Float32Array(take(Float32Array, nv * 3, 4)), n16 = take(Int16Array, nv * 3, 2), bj8 = take(Uint8Array, nv * 4, 1), bw8 = take(Uint8Array, nv * 4, 1), mu8 = take(Uint8Array, nv * 4, 1), gr8 = take(Uint8Array, nv, 1), pt8 = take(Uint8Array, nv, 1), uv16 = take(Uint16Array, nv * 2, 2);
    const idx = new Uint16Array(take(Uint16Array, ni, 2));
    const nor = new Float32Array(nv * 3), bj = new Float32Array(nv * 4), bw = new Float32Array(nv * 4), mu = new Float32Array(nv * 4), uv = new Float32Array(nv * 2);
    for (let i = 0; i < nv * 3; i++) nor[i] = n16[i] / 32767;
    for (let i = 0; i < nv * 4; i++) { bj[i] = bj8[i]; bw[i] = bw8[i] / 255; mu[i] = (i & 1) ? mu8[i] / 255 : mu8[i]; }
    for (let i = 0; i < nv * 2; i++) uv[i] = uv16[i] / 65535;
    if (E3.SK && E3.SK.toeSplit) E3.SK.toeSplit(pos, bj, bw, nv, 1);
    return { core: E3.CT.cores(pos, bj, bw, nv, 1), pos, nor, bj, bw, mu, gr: Float32Array.from(gr8), pt: Float32Array.from(pt8), uv, idx, count: ni };
  }
  function loadTex(url) {
    return get(url).then((r) => r.blob()).then((b) => new Promise((ok, no) => { const im = new Image(), u = URL.createObjectURL(b); im.onload = () => { const end = () => { setTimeout(() => URL.revokeObjectURL(u), 60000); ok(im); }; im.decode ? im.decode().then(end, end) : end(); }; im.onerror = () => no(new Error('Brak tekstury postaci')); im.src = u; }));
  }
  function get(url, n) { // słaby zasięg: do 3 prób
    return fetch(url).then((r) => { if (!r.ok) throw new Error('plik ' + url.split('?')[0] + ': ' + r.status); return r; })
      .catch((e) => { if ((n || 0) >= 2) throw e; return new Promise((k) => setTimeout(k, 700 * ((n || 0) + 1))).then(() => get(url, (n || 0) + 1)); });
  }
  E3.parseBody = parseBody; E3.getFile = (f) => get((E3.BODY_DIR || '') + f + (E3.BODY_Q || '')); E3.getTex = (f) => loadTex((E3.BODY_DIR || '') + f + (E3.BODY_Q || ''));
  E3.loadBody = function () { const u = (f) => (E3.BODY_DIR || '') + f + (E3.BODY_Q || '');
    return Promise.all([get(u('body_hd.bin')).then((r) => r.arrayBuffer()).then(parseBody), loadTex(u('body_c.webp')), loadTex(u('body_n.webp')), loadTex(u('body_o.webp'))]).then(([b, c, n, o]) => { b.tex = [c, n, o]; b.pos0 = b.pos; b.nor0 = b.nor; b.nv0 = b.pos.length / 3; return b; }); };
  E3.Renderer = Renderer;
})();

;
// ---- ease.js ----
// Wygenerowane w Blenderze: e3d/blender/ease.py
(function () { const T = {"ecc": [0, 0.00437, 0.01292, 0.02478, 0.0393, 0.05603, 0.07459, 0.0947, 0.11612, 0.13865, 0.16214, 0.18645, 0.21145, 0.23703, 0.26312, 0.28961, 0.31644, 0.34354, 0.37083, 0.39827, 0.42579, 0.45334, 0.48086, 0.50832, 0.53565, 0.56281, 0.58975, 0.61642, 0.64278, 0.66877, 0.69434, 0.71944, 0.74402, 0.76801, 0.79135, 0.81399, 0.83584, 0.85684, 0.8769, 0.89593, 0.91384, 0.93051, 0.94583, 0.95966, 0.97183, 0.98218, 0.99049, 0.99653, 1], "conc": [0, 0.00316, 0.0113, 0.02305, 0.03757, 0.05431, 0.07284, 0.09287, 0.11417, 0.13654, 0.15984, 0.18392, 0.20868, 0.23401, 0.25982, 0.286, 0.31246, 0.33909, 0.36575, 0.3923, 0.4185, 0.444, 0.46816, 0.49261, 0.51943, 0.54745, 0.57605, 0.60483, 0.63353, 0.66195, 0.68994, 0.71737, 0.74414, 0.77014, 0.79527, 0.81946, 0.84261, 0.86463, 0.88543, 0.90491, 0.92296, 0.93948, 0.95434, 0.96742, 0.97855, 0.98757, 0.99431, 0.99853, 1], "pull": [0, 0.00262, 0.01011, 0.02192, 0.03762, 0.05679, 0.07908, 0.10416, 0.13174, 0.16152, 0.19324, 0.22662, 0.26138, 0.29725, 0.33391, 0.37101, 0.40813, 0.44477, 0.48026, 0.51368, 0.54467, 0.5746, 0.60351, 0.63143, 0.65837, 0.68434, 0.70935, 0.73339, 0.75647, 0.77859, 0.79975, 0.81993, 0.83913, 0.85733, 0.87454, 0.89073, 0.90589, 0.92, 0.93305, 0.94502, 0.95588, 0.96562, 0.9742, 0.98161, 0.98782, 0.9928, 0.99651, 0.99892, 1]};
  for (const k in T) E3.ease[k] = (u) => { const a = T[k], x = Math.max(0, Math.min(1, u)) * (a.length - 1), i = Math.min(a.length - 2, Math.floor(x)), f = x - i, g = (j) => a[Math.max(0, Math.min(a.length - 1, j))], m0 = (g(i + 1) - g(i - 1)) / 2, m1 = (g(i + 2) - g(i)) / 2; return (2 * f * f * f - 3 * f * f + 1) * g(i) + (f * f * f - 2 * f * f + f) * m0 + (3 * f * f - 2 * f * f * f) * g(i + 1) + (f * f * f - f * f) * m1; };
})();

;
// ---- anim.js ----
// E3 — animacja: interpolacja póz, oś czasu, rekwizyty (hantle, sztangi, linki), granice sceny.
(function () {
  'use strict';
  const { V, Q, M } = E3; const SK = E3.SK, G3 = E3.GEAR;
  const DIRK = { d: 1, fd: 1, f: 1, n: 1, hf: 1, hn: 1, bar: 1, sd: 1, Rq: 1, fq: 1 };
  const isNum = (x) => typeof x === 'number';
  const isVec = (x) => Array.isArray(x) && x.every(isNum);
  const clone = (o) => JSON.parse(JSON.stringify(o));
  // dopełnij brakujące klucze (żeby obie pozy miały tę samą strukturę)
  function unify(a, b) {
    const o = {};
    for (const k of new Set([...Object.keys(a || {}), ...Object.keys(b || {})])) {
      const x = a ? a[k] : undefined, y = b ? b[k] : undefined;
      if (x === undefined) o[k] = clone(y);
      else if (x && typeof x === 'object' && !Array.isArray(x) && y && typeof y === 'object' && !Array.isArray(y)) o[k] = unify(x, y);
      else o[k] = clone(x);
    }
    return o;
  }
  // interpolacja Catmull-Rom po wartościach liczbowych (p0..p3), u w [0,1]
  // RA, RB: czas odcinka poprzedniego i następnego względem bieżącego (bez tego prędkość skacze w punktach pośrednich)
  let RA = 1, RB = 1, Z0 = false, Z3 = false;
  const dotN = (a, b) => { let d = 0; for (let i = 0; i < a.length; i++) d += a[i] * b[i]; return d; };
  function arc(a, b, t) { let d = dotN(a, b); if (a.length === 4 && d < 0) { b = b.map((x) => -x); d = -d; } const th = Math.acos(Math.max(-1, Math.min(1, d))); let r;
    if (th < 1e-3) r = a.map((x, i) => x + (b[i] - x) * t);
    else { if (th > 3.1) { const k = Math.abs(a[1]) < 0.9 ? 1 : 0; b = b.map((x, i) => x + (i === k ? 0.05 : 0)); } const s = Math.sin(th) || 1e-6, w1 = Math.sin((1 - t) * th) / s, w2 = Math.sin(t * th) / s; r = a.map((x, i) => x * w1 + b[i] * w2); }
    const l = Math.hypot(...r) || 1; return r.map((x) => x / l); }
  function cr(p0, p1, p2, p3, u, key) {
    if (isNum(p1)) {
      const a = isNum(p0) ? p0 : p1, d = isNum(p3) ? p3 : p2, b = isNum(p2) ? p2 : p1;
      if (RA !== 1 || RB !== 1 || Z0 || Z3) { // Z0/Z3: podparta stopa lub dłoń (ta sama wartość w dwóch kolejnych pozach) stoi nieruchomo, bez ślizgania i przestrzału
        if ((Z0 || Z3) && Math.abs(b - p1) < 1e-6) return p1;
        const m1 = Z0 && Math.abs(p1 - a) < 1e-6 ? 0 : ((p1 - a) / RA + (b - p1) * RA) / (1 + RA), m2 = Z3 && Math.abs(d - b) < 1e-6 ? 0 : ((b - p1) * RB + (d - b) / RB) / (1 + RB), w2 = u * u, w3 = w2 * u; return p1 * (2 * w3 - 3 * w2 + 1) + m1 * (w3 - 2 * w2 + u) + b * (3 * w2 - 2 * w3) + m2 * (w3 - w2); }
      const u2 = u * u, u3 = u2 * u;
      return 0.5 * ((2 * p1) + (-a + b) * u + (2 * a - 5 * p1 + 4 * b - d) * u2 + (-a + 3 * p1 - 3 * b + d) * u3);
    }
    if (isVec(p1)) {
      // kierunki i kwaterniony: przy dużym kącie interpolacja po łuku (stała prędkość kątowa, bez "przeskoku" przez zero)
      if (DIRK[key] && isVec(p2) && p2.length === p1.length) {
        const nz = (x) => { const l = Math.hypot(...x); return l > 1e-6 ? x.map((y) => y / l) : null; }, A = nz(p1), B = nz(p2);
        if (A && B && Math.acos(Math.max(-1, Math.min(1, dotN(A, B)))) > 0.2) { // Catmull-Rom po łuku: ciągła prędkość kątowa także w punktach pośrednich
          const Z = isVec(p0) && p0.length === A.length ? nz(p0) || A : A, W = isVec(p3) && p3.length === A.length ? nz(p3) || B : B;
          const a1 = arc(Z, A, (u + RA) / RA), a2 = arc(A, B, u), a3 = arc(B, W, (u - 1) / RB); return arc(arc(a1, a2, (u + RA) / (1 + RA)), arc(a2, a3, u / (1 + RB)), u);
        }
      }
      if (DIRK[key] && p1.length === 4) { // kwaterniony: wszystkie punkty kontrolne na tej samej półsferze co p1 (q i -q to ten sam obrót)
        const al = (q) => { if (!isVec(q) || q.length !== 4) return q; let d = 0; for (let i = 0; i < 4; i++) d += q[i] * p1[i]; return d < 0 ? q.map((x) => -x) : q; };
        p0 = al(p0); p2 = al(p2); p3 = al(p3);
      }
      const r = p1.map((_, i) => cr(p0 && p0[i], p1[i], p2 && p2[i] != null ? p2[i] : p1[i], p3 && p3[i], u));
      if (DIRK[key]) { const l = Math.hypot(...r); if (l > 1e-6) return r.map((x) => x / l); }
      return r;
    }
    if (p1 && typeof p1 === 'object' && !Array.isArray(p1)) {
      const o = {};
      for (const k in p1) o[k] = cr(p0 && p0[k], p1[k], p2 && p2[k] !== undefined ? p2[k] : p1[k], p3 && p3[k], u, k);
      return o;
    }
    return u < 0.5 ? p1 : (p2 !== undefined ? p2 : p1);
  }
  // muskuły -> tablica aktywacji (24 x vec3: główne, pomocnicze, rozciągane)
  function actArray(m) {
    const a = new Float32Array(144); const MID = E3.BODY.MID;
    // nazwa[:L|:R]; m.side ogranicza całą listę do jednej strony
    const put = (list, k, v) => (list || '').split(',').map((s) => s.trim()).filter(Boolean).forEach((n) => {
      const [nm, sd0] = n.split(':'); const sd = sd0 || (m.side || ''); const id = MID[nm]; if (!id) return;
      const ids = sd === 'L' ? [id] : sd === 'R' ? [id + 24] : [id, id + 24];
      for (const i of ids) a[i * 3 + k] = Math.max(a[i * 3 + k], v);
    });
    if (m) { put(m.s, 1, 1); put(m.p, 0, 1); put(m.st, 2, 1); }
    for (let i = 1; i < 48; i++) { if (a[i * 3] > 0) { a[i * 3 + 1] = 0; } }
    return a;
  }
  function basisM(X, Y, Z, T) {
    const m = new Float32Array(16);
    m[0] = X[0]; m[1] = X[1]; m[2] = X[2]; m[4] = Y[0]; m[5] = Y[1]; m[6] = Y[2]; m[8] = Z[0]; m[9] = Z[1]; m[10] = Z[2]; m[12] = T[0]; m[13] = T[1]; m[14] = T[2]; m[15] = 1; return m;
  }
  function segM(a, b, r) { // walec jednostkowy (oś Y, wysokość 1) od a do b o promieniu r
    const d = V.sub(b, a), L = Math.max(1e-3, V.len(d)); const q = Q.between([0, 1, 0], d);
    return M.qts(q, V.lerp(a, b, 0.5), [r, L, r]);
  }
  // modele rekwizytów (siatki dodatkowe)
  const PROPS = {
    dhandle: function () { // uchwyt D do wyciągu, oś X = uchwyt
      const g = new G3.Geo();
      G3.cylAB(g, [-6.5, 0, 0], [6.5, 0, 0], 1.7, G3.C.rubber, 14, 0.5);
      G3.cylAB(g, [-7.8, 0, 0], [7.8, 0, 0], 1.0, G3.C.chrome, 10);
      const t = G3.prim.torus(7.6, 0.7, 24, 8); // pałąk D
      const half = { pos: [], nor: [], idx: [] };
      g.push(t.pos, t.nor, t.idx, G3.C.chrome, M.qts(Q.axis([1, 0, 0], 90), [0, 5.2, 0], [1.02, 1, 0.75]));
      return g;
    },
    rope: function () { // lina do triceps/face pull (dwie końcówki); X = rozstaw
      const g = new G3.Geo();
      for (const s of [-1, 1]) { G3.cylAB(g, [0, 6, 0], [s * 7, -10, 0], 1.6, G3.C.cable, 10, 0.8); G3.sphAt(g, [s * 7, -11, 0], 2.4, G3.C.rubber); }
      G3.sphAt(g, [0, 7, 0], 2.0, G3.C.chrome);
      return g;
    },
    vbar: function () {
      const g = new G3.Geo();
      for (const s of [-1, 1]) { G3.cylAB(g, [0, 8, 0], [s * 7.5, -2, 0], 1.3, G3.C.chrome, 10); G3.cylAB(g, [s * 7.5, -2, 0], [s * 8.5, -13, 0], 1.8, G3.C.rubber, 12, 0.6); }
      return g;
    },
    kettlebell: function () {
      const g = new G3.Geo(); G3.sphAt(g, [0, -13, 0], 9.5, G3.C.plate);
      G3.cylAB(g, [-5.5, -5, 0], [-5.5, 2, 0], 1.6, G3.C.plate, 10); G3.cylAB(g, [5.5, -5, 0], [5.5, 2, 0], 1.6, G3.C.plate, 10);
      G3.cylAB(g, [-6, 2, 0], [6, 2, 0], 1.7, G3.C.plate, 12, 0.6); return g;
    },
    nbar: function () { // szeroki drążek z uchwytami neutralnymi (uchwyty wzdłuż Z w x = ±24)
      const g = new G3.Geo(), C = G3.C;
      G3.cylAB(g, [-30, 7, 0], [30, 7, 0], 1.5, C.chrome, 14);
      for (const s of [-1, 1]) {
        G3.cylAB(g, [s * 30, 7, 0], [s * 30, 0, 0], 1.4, C.chrome, 12); G3.sphAt(g, [s * 30, 7, 0], 1.5, C.chrome);
        G3.cylAB(g, [s * 30, 0, -8], [s * 30, 0, 8], 1.2, C.chrome, 12);
        G3.cylAB(g, [s * 24, 0, -7], [s * 24, 0, 7], 1.5, C.rubber, 14, 0.6);
        G3.cylAB(g, [s * 24, 0, -8], [s * 30, 0, -8], 1.2, C.chrome, 10); G3.cylAB(g, [s * 24, 0, 8], [s * 30, 0, 8], 1.2, C.chrome, 10);
      }
      G3.sphAt(g, [0, 9, 0], 2.2, C.steel);
      return g;
    },
    plate: function () { const g = new G3.Geo(); G3.cylAB(g, [0, 0, -1.6], [0, 0, 1.6], 17, G3.C.plate, 28, 0.6); G3.cylAB(g, [0, 0, -1.8], [0, 0, 1.8], 3, G3.C.chrome, 14); return g; }
  };
  function propMesh(R, m, o) {
    const key = m + ':' + JSON.stringify(o || {});
    return R.mesh(key, () => (PROPS[m] ? PROPS[m](o || {}) : G3.MODELS[m](o || {})));
  }
  // ---- ujednolicenie kluczy przed interpolacją ----
  // Każdy klucz zachowuje dokładnie własną pozę; brakujące pola nie są brane z innych kluczy, tylko wyliczane z jego własnej pozy.
  const LIMBS = ['aL', 'aR', 'lL', 'lR'];
  const LT = { aL: ['p', 'g', 'w'], aR: ['p', 'g', 'w'], lL: ['b', 'a'], lR: ['b', 'a'] };
  function ltype(L, s) { if (!s) return null; for (const t of LT[L]) if (s[t] !== undefined) return t + '|' + (s.rel || '') + (Array.isArray(s[t]) ? '' : '|j:' + (s[t].j || '') + ':' + (s[t].r || '')); return 'fk|' + (s.rel || ''); }
  const relDir = (sol, rel, v) => (!rel || rel === 'w') ? v : Q.rot(Q.conj(sol.G[rel === 'c' ? E3.SK.IX.chest : E3.SK.IX.pelvis]), v);
  const r4 = (v) => v.map((x) => Math.round(x * 1e4) / 1e4);
  function prepOwn(L, s) {
    if (L[0] === 'a') {
      if (s.h == null) s.h = s.g !== undefined ? 'fist' : 'flat';
      if (!s.hn && s.p === undefined) { const gt = s.grip || (s.g !== undefined ? 'pro' : 'neu'); s.ga = gt === 'pro' ? 90 : gt === 'sup' ? -90 : (s.ga || 0); s.grip = 'neu'; }
      if (s.fl != null) for (const t of ['p', 'g', 'w']) if (Array.isArray(s[t])) { s[t] = [s[t][0], s.fl, s[t][2]]; delete s.fl; break; }
    } else if (s.fl != null) {
      for (const t of ['b', 'a']) if (Array.isArray(s[t])) { s[t] = [s[t][0], s.fl, s[t][2]]; delete s.fl; break; }
    }
    return s;
  }
  // różne typy celu (albo układy) w kolejnych kluczach -> cele IK w układzie świata
  function toWorld(keys, L) {
    const SK = E3.SK, lim = SK.LIMB[L]; let prevQ = null;
    keys.forEach((k) => {
      const sol = SK.solve(k.P);
      const S = sol.P[lim.r], E = sol.P[lim.m], W = sol.P[lim.e];
      const u = V.norm(V.sub(W, S)); let v = V.perp(V.sub(E, S), u);
      if (L[0] === 'l' && sol.foot[L[1]].v) v = sol.foot[L[1]].v;
      else if (V.len(v) < 0.22 * lim.a && sol.hinge && sol.hinge[L]) v = V.cross(sol.hinge[L], u);
      v = V.len(v) > 1e-6 ? V.norm(v) : [0, 0, L[0] === 'a' ? -1 : 1];
      if (L[0] === 'a') { const h = sol.hand[L[1]]; k.P[L] = { w: r4(W), pole: r4(v), hf: r4(h.F), hn: r4(h.N), h: h.style, rel: 'w' }; }
      else {
        let q = sol.G[lim.e].slice();
        if (prevQ && q[0] * prevQ[0] + q[1] * prevQ[1] + q[2] * prevQ[2] + q[3] * prevQ[3] < 0) q = q.map((x) => -x);
        prevQ = q; k.P[L] = { a: r4(W), pole: r4(v), fq: r4(q), tp: Math.round((sol.foot[L[1]].tp || 0) * 10) / 10, rel: 'w' };
      }
    });
  }
  // brakujące pola wyliczone z własnej pozy klucza: biegun (kierunek zgięcia), orientacja dłoni, orientacja stopy
  function fillFree(keys, L) {
    const SK = E3.SK, n = keys.length, lim = SK.LIMB[L], arm = L[0] === 'a';
    const S0 = keys.map((k) => k.P[L]);
    const fk = !LT[L].some((t) => S0[0][t] !== undefined);
    const sols = keys.map((k) => SK.solve(k.P));
    // biegun
    if (S0.some((s) => !s.pole)) {
      const pol = new Array(n).fill(null);
      keys.forEach((k, i) => {
        const s = k.P[L]; if (s.pole) return;
        const sol = sols[i], S = sol.P[lim.r], E = sol.P[lim.m], W = sol.P[lim.e];
        const u = V.norm(V.sub(W, S)); let v = V.perp(V.sub(E, S), u);
        if (!arm && sol.foot[L[1]].v && !fk) v = sol.foot[L[1]].v;
        else if (arm && !fk && V.len(v) < 0.22 * lim.a && sol.hinge && sol.hinge[L]) v = V.cross(sol.hinge[L], u);
        if (fk ? V.len(v) > 0.22 * lim.a : V.len(v) > 1e-6) pol[i] = relDir(sol, s.rel, V.norm(v));
      });
      keys.forEach((k, i) => {
        const s = k.P[L]; if (s.pole) return;
        let p = pol[i]; for (let d = 1; d < n && !p; d++) p = pol[(i + d) % n] || pol[(i - d + n) % n];
        if (p) s.pole = r4(p);
      });
    }
    if (arm) {
      const has = (s) => (s.hn ? 1 : 0) + (s.hf ? 2 : 0) + (s.bar ? 4 : 0);
      if (new Set(S0.map(has)).size > 1) keys.forEach((k, i) => { const s = k.P[L], h = sols[i].hand[L[1]]; s.hn = r4(relDir(sols[i], s.rel, h.N)); s.hf = r4(relDir(sols[i], s.rel, h.F)); delete s.bar; });
    } else {
      const FO = ['fy', 'hr', 'fr', 'ft', 'fp', 'ak', 'fq', 'tp'];
      const sig = (s) => FO.filter((f) => s[f] !== undefined).join(',');
      if (new Set(S0.map(sig)).size > 1) {
        let prevQ = null;
        keys.forEach((k, i) => {
          const s = k.P[L]; let q = sols[i].G[lim.e].slice();
          if (prevQ && q[0] * prevQ[0] + q[1] * prevQ[1] + q[2] * prevQ[2] + q[3] * prevQ[3] < 0) q = q.map((x) => -x);
          prevQ = q; const tp = sols[i].foot[L[1]].tp || 0;
          for (const f of FO) delete s[f]; s.fq = r4(q); s.tp = Math.round(tp * 10) / 10;
        });
      }
    }
  }
  // ramiona FK: chwyt jako kąt obrotu przedramienia względem zawiasu łokcia, dopasowany tak, by w kluczach dłoń była dokładnie jak w autorskiej pozie
  function elbowGrips(keys) {
    const SK = E3.SK;
    for (const L of ['aL', 'aR']) {
      const side = L === 'aL' ? 1 : -1; let prev = null;
      keys.forEach((k) => {
        const s = k.P[L]; if (!s || s.p !== undefined || s.g !== undefined || s.w !== undefined || s.hn || s.bar || s.gsem) return;
        const sol = SK.solve(k.P); const h = sol.hinge && sol.hinge[L], hd = sol.hand[L[1]]; if (!h || !hd) return;
        const Nneu = V.mul(h, -side), Npro = V.cross(h, hd.F);
        let ga = Math.atan2(V.dot(hd.N, Npro), V.dot(hd.N, Nneu)) * 180 / Math.PI;
        if (prev != null) { while (ga - prev > 180) ga -= 360; while (ga - prev < -180) ga += 360; }
        prev = ga; s.ga = Math.round(ga * 10) / 10; s.grip = 'neu'; s.gsem = 'el';
      });
    }
  }
  // keys: [{p: poza autorska, P: poza ujednolicona}], restFn: opcjonalne ułożenie ciała (kontakty) po kolei kluczy
  function canon(keys, restFn) {
    const n = keys.length; if (!n) return keys;
    const own = keys.map((k) => { const o = {}; for (const L of LIMBS) if (k.p[L]) o[L] = prepOwn(L, clone(k.p[L])); return o; });
    for (const L of LIMBS) {
      for (let i = 0; i < n; i++) {
        let j = i; for (let c = 0; c < n && !own[j][L]; c++) j = (j - 1 + n) % n;
        if (own[j][L]) keys[i].P[L] = clone(own[j][L]); else delete keys[i].P[L];
      }
    }
    if (restFn) keys.forEach((k, i) => { k.P = restFn(k.P, i); });
    for (const L of LIMBS) {
      const specs = keys.map((k) => k.P[L]); if (specs.some((s) => !s)) continue;
      if (new Set(specs.map((s) => ltype(L, s))).size > 1) toWorld(keys, L); else fillFree(keys, L);
    }
    elbowGrips(keys);
    return keys;
  }
  // kompilacja specyfikacji ćwiczenia
  function compile(spec, mus) {
    const keys = spec.keys.map((k) => Object.assign({ t: 1, hold: 0 }, k));
    // ujednolicenie struktur póz
    let all = {}; keys.forEach((k) => { all = unify(all, k.p); });
    keys.forEach((k) => { k.P = unify(k.p, all); });
    canon(keys);
    const n = keys.length;
    // ruchy: od przystanku do przystanku przez punkty pośrednie
    const stops = []; keys.forEach((k, i) => { if (!k.via) stops.push(i); });
    if (!stops.length) stops.push(0);
    const moves = []; let T = 0;
    for (let j = 0; j < stops.length; j++) {
      const a = stops[j], b = stops[(j + 1) % stops.length];
      const pts = [a]; let i = a; do { i = (i + 1) % n; pts.push(i); } while (i !== b);
      if (stops.length === 1 && n === 1) { pts.length = 1; }
      const durs = pts.slice(1).map((pi) => keys[pi].t);
      const D = durs.reduce((x, y) => x + y, 0);
      const hold = keys[a].hold || 0;
      moves.push({ a, b, pts, durs, D, hold, t0: T, ez: keys[b].ez || 'io' });
      T += hold + D;
    }
    const clip = { spec, keys, moves, dur: Math.max(0.001, T), act: actArray(mus) };
    // wygładzony tor łokci i kolan (e3d/smooth.js): dodatkowy obrót zgięcia wokół osi bark-dłoń / biodro-stopa
    const trk = spec.trk;
    clip.pose = function (t) {
      const f = clip.pose0(t); if (!trk) return f;
      const x = (((t % clip.dur) + clip.dur) % clip.dur) / clip.dur, p = Object.assign({}, f.p);
      for (const L in trk) { const a = trk[L], n = a.length, y = x * n, i = Math.floor(y), u = y - i, g = (k) => a[(i + k + n) % n], c0 = g(-1), c1 = g(0), c2 = g(1), c3 = g(2);
        const v = 0.5 * (2 * c1 + (c2 - c0) * u + (2 * c0 - 5 * c1 + 4 * c2 - c3) * u * u + (3 * c1 - c0 - 3 * c2 + c3) * u * u * u); if (p[L]) p[L] = Object.assign({}, p[L], { sw: (p[L].sw || 0) + v }); }
      f.p = p; return f;
    };
    clip.pose0 = function (t) {
      t = ((t % clip.dur) + clip.dur) % clip.dur;
      for (const mv of moves) {
        if (t < mv.t0 + mv.hold + mv.D || mv === moves[moves.length - 1]) {
          const lt = t - mv.t0;
          if (lt <= mv.hold || mv.D <= 0) return { p: keys[mv.a].P, cue: keys[mv.a].hc || keys[mv.a].c, ph: 'hold', k: mv.a, u: 0, ef: keys[mv.a].ef || 0 };
          const fe = mv.ez === 'io' ? E3.ease.mj : E3.ease[mv.ez] || E3.ease.mj;
          let u = fe(Math.min(1, (lt - mv.hold) / mv.D));
          // pozycja na łamanej punktów wg czasów
          let acc = 0, si = 0; const fr = mv.durs.map((d) => d / mv.D);
          while (si < fr.length - 1 && u > acc + fr[si]) { acc += fr[si]; si++; }
          const lu = fr[si] > 0 ? Math.min(1, (u - acc) / fr[si]) : 1;
          const P = mv.pts; const i1 = P[si], i2 = P[si + 1];
          let i0 = si > 0 ? P[si - 1] : i1, i3 = si + 2 < P.length ? P[si + 2] : i2, ra = si > 0 ? fr[si - 1] / fr[si] : 1, rb = si + 2 < P.length ? fr[si + 1] / fr[si] : 1;
          if (mv.ez === 'lin') { const m = moves.indexOf(mv), pv = moves[(m - 1 + moves.length) % moves.length], nx = moves[(m + 1) % moves.length], d = mv.durs[si]; // ruch cykliczny (bieg, rower): bez zatrzymań prędkość jest ciągła
            if (si === 0 && pv.ez === 'lin' && !mv.hold && pv.durs.length) { i0 = pv.pts[pv.pts.length - 2]; ra = pv.durs[pv.durs.length - 1] / d; } if (si === P.length - 2 && nx.ez === 'lin' && !nx.hold && nx.durs.length) { i3 = nx.pts[1]; rb = nx.durs[0] / d; } }
          RA = ra; RB = rb; Z0 = i0 !== i1; Z3 = i3 !== i2;
          let p = cr(keys[i0].P, keys[i1].P, keys[i2].P, keys[i3].P, lu); RA = RB = 1; Z0 = Z3 = false;
          const ef0 = keys[mv.a].ef || 0, ef1 = keys[mv.b].ef || 0;
          return { p, cue: keys[mv.b].c, ph: 'move', k: mv.b, u, ef: ef0 + (ef1 - ef0) * u };
        }
      }
      return { p: keys[0].P, cue: keys[0].c, ph: 'hold', k: 0, u: 0, ef: 0 };
    };
    return clip;
  }
  // zbudowanie sceny dla renderera w chwili t
  function frame(R, clip, t, out, raw) {
    const spec = clip.spec, f = clip.pose(t);
    if (clip.dur > 2.2 && f.p) { // spokojny oddech: klatka i barki unoszą się minimalnie, dłonie zostają na sprzęcie
      const br = Math.sin(6.2831853 * t * Math.max(1, Math.round(clip.dur / 3.4)) / clip.dur), C = f.p.C || [0, 0, 0], q = f.p.sc || [0, 0];
      f.p = Object.assign({}, f.p, { C: [C[0] - 0.7 * br, C[1] || 0, C[2] || 0], sc: [(q[0] || 0) + 0.5 * br, q[1] || 0] });
    }
    let sol = SK.solve(f.p);
    out = out || {};
    out.bpts = null; out.sol = sol; out.cue = f.cue; out.ph = f.ph; out.k = f.k; out.ef = f.ef;
    out.bones = SK.skinMats(sol, out.bones);
    out.dq = SK.skinDQ(sol, out.dq);
    out.soft = SK.softPlanes(sol, out.soft && out.soft.J4, out.soft && out.soft.N4);
    out.hand = [sol.hand.L && sol.hand.L.style === 'fist' ? 0 : 1, sol.hand.R && sol.hand.R.style === 'fist' ? 0 : 1];
    out.act = clip.act;
    const build = (sol) => { const items = []; out.bpts = null; out.cableLen = 0;
    for (const g of spec.gear || []) {
      const mesh = propMesh(R, g.m, g.o);
      const m = M.qts(Q.mul(Q.axis([0, 1, 0], g.yaw || 0), Q.axis([1, 0, 0], g.pitch || 0)), g.at || [0, 0, 0], 1);
      items.push({ mesh, m });
    }
    const hc = (s) => sol.hand[s];
    const pt = (x) => {
      if (Array.isArray(x) && typeof x[0] === 'string') { let c = [0, 0, 0]; for (const y of x) c = V.add(c, pt(y)); return V.mul(c, 1 / x.length); }
      if (x && !Array.isArray(x) && typeof x === 'object') { const c = pt(x.at); return x.o ? V.add(c, x.o) : c; }
      if (typeof x !== 'string') return x;
      if (x.length === 1) return hc(x).c;
      if (x === 'fL' || x === 'fR') return sol.foot[x[1]].ball;
      const nm = x.split(':')[0], rp = JSON.parse(x.split(':').slice(1).join(':') || 'null');
      return rp ? SK.at(sol, nm, rp) : sol.P[SK.IX[nm]];
    };
    for (const p of spec.props || []) {
      if (p.vis) { const tt = (((t || 0) % clip.dur) + clip.dur) % clip.dur; if (!p.vis.some((w) => tt >= w[0] && tt < w[1])) continue; }
      if (p.m) {
        const mesh = propMesh(R, p.m, p.mo || (p.o && !Array.isArray(p.o) ? p.o : null)); // opcje modelu: mo (o tylko gdy obiekt)
        const off = p.po || (Array.isArray(p.o) ? p.o : null); // przesunięcie położenia: po (o tylko gdy tablica)
        let m;
        if (p.hand) {
          const h = hc(p.hand); if (!h) continue;
          let X = h.B, Y = h.N, Z = h.F;
          if (p.alongF) { X = h.F; Y = h.N; Z = V.norm(V.cross(X, Y)); }
          if (p.hang) { X = h.B; Y = V.mul(h.F, -1); Z = V.norm(V.cross(X, Y)); } // uchwyt w pięści, ciężar w kierunku palców (kettlebell)
          if (p.grav) { // kettlebell: kula opada wokół uchwytu zgodnie z ciążeniem i opiera się o przedramię od strony grzbietu dłoni
            let th = Math.atan2(h.N[1], 0.3 - h.F[1]) * 180 / Math.PI; if (th < -75) th = th < -150 ? 112 : -75; th = Math.min(112, th);
            const c0 = Math.cos(th * Math.PI / 180), s0 = Math.sin(th * Math.PI / 180); X = h.B; Y = V.norm(V.add(V.mul(h.F, -c0), V.mul(h.N, s0))); Z = V.norm(V.cross(X, Y)); }
          if (p.rot) { const q = Q.axis(Z, p.rot); X = Q.rot(q, X); Y = Q.rot(q, Y); }
          const c = p.off ? V.add(h.c, V.add(V.add(V.mul(X, p.off[0]), V.mul(Y, p.off[1])), V.mul(Z, p.off[2]))) : h.c;
          m = basisM(X, Y, Z, c);
        } else if (p.hands) {
          const a = hc('L').c, b = hc('R').c; let X = V.norm(V.sub(a, b));
          let up = p.up ? p.up : V.norm(V.add(hc('L').N, hc('R').N)); if (V.len(up) < 0.1) up = [0, 1, 0];
          let Y = V.norm(V.perp(up, X)); if (!isFinite(Y[0])) Y = V.norm(V.perp([0, 1, 0], X));
          if (p.alongF) { const ac = X; X = V.norm(V.add(hc('L').F, hc('R').F)); Y = V.norm(V.perp(ac, X)); }
          const Z = V.cross(X, Y);
          let c = V.lerp(a, b, 0.5); if (p.off) c = V.add(c, V.add(V.add(V.mul(X, p.off[0]), V.mul(Y, p.off[1])), V.mul(Z, p.off[2])));
          m = basisM(X, Y, Z, c);
        } else if (p.pt) { // podąża za punktem (dłoń, stopa, staw), orientacja stała; rail: [punkt, kierunek] ogranicza ruch do prostej
          const L = Array.isArray(p.pt) ? p.pt : [p.pt]; let c = [0, 0, 0];
          for (const x of L) c = V.add(c, pt(x)); c = V.mul(c, 1 / L.length);
          if (off) c = V.add(c, off);
          let qa = null;
          if (p.along) { const d = V.norm(V.sub(p.along[0], c)); c = V.add(c, V.mul(d, p.along[1])); qa = Q.between([0, 0, 1], d); }
          if (p.rail) { const d = V.norm(p.rail[1]); c = V.add(p.rail[0], V.mul(d, V.dot(V.sub(c, p.rail[0]), d))); }
          if (p.fix) for (let k = 0; k < 3; k++) if (p.fix[k] != null) c[k] = p.fix[k];
          const q = qa ? qa : p.q ? Q.axis(p.q[0], p.q[1]) : Q.mul(Q.axis([0, 1, 0], p.yaw || 0), Q.axis([1, 0, 0], p.pitch || 0));
          m = M.qts(p.roll ? Q.mul(q, Q.axis([0, 0, 1], p.roll)) : q, c, 1);
        } else if (p.j) { // przyczepiony do stawu: o = przesunięcie w układzie stawu, q = [oś, kąt] obrót modelu
          const ji = SK.IX[p.j]; const G = sol.G[ji];
          let q = G; if (p.q) q = Q.mul(G, Q.axis(p.q[0], p.q[1]));
          m = M.qts(q, V.add(sol.P[ji], Q.rot(G, off || [0, 0, 0])), 1);
        } else m = M.qts(Q.axis([0, 1, 0], p.yaw || 0), p.at || [0, 0, 0], 1);
        items.push({ mesh, m, prop: p });
        if (p.cable) { // linka od bloczka do punktu zaczepienia rekwizytu
          const att = M.xf(m, p.att || [0, 0, 0]);
          items.push({ mesh: R.unitCyl, m: segM(p.cable, att, 0.35), tint: [0.06, 0.06, 0.065, 1] });
          out.cableLen = (out.cableLen || 0) + V.dist(p.cable, att);
        }
      }
      if (p.band) { // guma: łańcuch segmentów z lekkim zwisem
        const a = pt(p.band[0]), b = pt(p.band[1]); const N = 10, sag = p.sag == null ? 0 : p.sag; let prev = a;
        const col = p.col || [0.85, 0.3, 0.22, 0.33];
        for (let i = 1; i <= N; i++) { const u = i / N; const q = V.add(V.lerp(a, b, u), [0, -sag * 4 * u * (1 - u), 0]); items.push({ mesh: R.unitCyl, m: segM(prev, q, p.w || 0.9), tint: col }); prev = q; }
      }
      if (p.rope) { // skakanka: pętla od dłoni do dłoni obracająca się wokół osi dłoni (th = 0: pod stopami)
        const a = hc('L').c, b = hc('R').c, o = p.rope, th = o.phase + 2 * Math.PI * (t || 0) / o.period, N = 22;
        const d = [0, -Math.cos(th), Math.sin(th)]; let prev = a;
        for (let i = 1; i <= N; i++) { const u = i / N, sw = Math.sin(Math.PI * u);
          const q = V.add(V.add(V.lerp(a, b, u), V.mul(d, o.r * Math.pow(Math.max(0, sw), 0.55))), [(u < 0.5 ? 1 : -1) * 6 * sw, 0, 0]);
          items.push({ mesh: R.unitCyl, m: segM(prev, q, o.w || 0.5), tint: o.col || [0.85, 0.3, 0.22, 0.33] }); prev = q; (out.bpts || (out.bpts = [])).push(q); }
      }
      if (p.lever) { // dźwignia maszyny: od osi do uchwytu
        const a = typeof p.lever[0][0] !== 'number' ? pt(p.lever[0]) : p.lever[0], b = pt(p.lever[1]);
        items.push({ mesh: R.unitCyl, m: segM(a, b, p.r || 2.2), tint: [0.2, 0.21, 0.24, 1] });
        items.push({ mesh: R.unitSph, m: M.qts(Q.id(), a, (p.r || 2.2) * 1.6), tint: [0.5, 0.52, 0.56, 1] });
      }
    }
    return items; };
    let items = build(sol);
    if (raw) return { items, sol };
    if (E3.CT && !clip.grip) { const n = 12, l = []; for (let i = 0; i < n; i++) l.push(frame(R, clip, clip.dur * i / n, null, true)); clip.grip = E3.CT.pickGrip(l); }
    if (E3.CT) { const P2 = E3.CT.snapGrip(items, sol, f.p, clip.grip); if (P2) { f.p = P2; sol = out.sol = SK.solve(P2); out.bones = SK.skinMats(sol, out.bones); out.dq = SK.skinDQ(sol, out.dq); out.soft = SK.softPlanes(sol, out.soft.J4, out.soft.N4); items = build(sol); } }
    out.items = items; if (E3.CT) out.touch = E3.CT.prims(items, sol, out.touch && out.touch.P); if (E3.CT) out.caps = E3.CT.caps(sol, out.caps);
    return out;
  }
  // granice sceny: próbkowanie klatek
  function bounds(R, clip, n) {
    n = n || 24; let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
    const add = (p) => { for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], p[k]); mx[k] = Math.max(mx[k], p[k]); } };
    const tmp = {};
    let gearMn = [1e9, 1e9, 1e9], gearMx = [-1e9, -1e9, -1e9];
    for (let i = 0; i < n; i++) {
      const fr = frame(R, clip, clip.dur * i / n, tmp); const s = fr.sol;
      s.P.forEach(add); if (fr.bpts) fr.bpts.forEach(add); add(SK.at(s, 'head', [0, 176, 0])); add(SK.at(s, 'head', [0, 160, 10]));
      for (const k of ['L', 'R']) { if (s.hand[k]) add(V.add(s.hand[k].c, V.mul(s.hand[k].F, 3))); if (s.foot[k]) { add(s.foot[k].ball); add(V.add(s.foot[k].ball, [0, 0, 8])); } }
      if (i === 0) for (const it of fr.items) {
        if (it.prop && (it.prop.hand || it.prop.hands || it.prop.j || it.prop.pt)) continue;
        const a = it.mesh.mn, b = it.mesh.mx;
        for (let c = 0; c < 8; c++) { const p = M.xf(it.m, [c & 1 ? b[0] : a[0], c & 2 ? b[1] : a[1], c & 4 ? b[2] : a[2]]); for (let k = 0; k < 3; k++) { gearMn[k] = Math.min(gearMn[k], p[k]); gearMx[k] = Math.max(gearMx[k], p[k]); } }
      }
    }
    const bodyC = V.mul(V.add(mn, mx), 0.5);
    const allMn = mn.map((v, k) => Math.min(v, gearMn[k])), allMx = mx.map((v, k) => Math.max(v, gearMx[k]));
    // kadr: ciało ważniejsze niż sprzęt — sprzęt rozszerza kadr tylko częściowo
    const fMn = mn.map((v, k) => v + (allMn[k] - v) * 0.6), fMx = mx.map((v, k) => v + (allMx[k] - v) * 0.6);
    const c = V.mul(V.add(fMn, fMx), 0.5);
    return { mn: fMn, mx: fMx, c, r: V.len(V.sub(fMx, fMn)) / 2, body: { mn, mx, c: bodyC }, all: { mn: allMn, mx: allMx } };
  }
  E3.ANIM = { compile, frame, bounds, actArray, unify, cr, PROPS, segM, basisM, canon };
})();

;
// ---- avatar.js ----
// E3.AV — awatar: sylwetka z danych użytkownika. Kształty: MakeHuman (CC0), e3d/mh/morph.js.
// Długości kości zostają jak w animacjach, zmienia się objętość ciała, twarz, skóra i włosy.
(function () {
  'use strict';
  const { V } = E3, AV = (E3.AV = {}); const H0 = 174;
  const cl = (x, a, b) => Math.max(a, Math.min(b, x)), sm = (a, b, x) => { const t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  let D = null, loadP = null;
  AV.parse = function (buf) {
    const h = new Uint32Array(buf, 0, 2); if (h[0] !== 0x31565641) throw new Error('Zły plik awatara'); const H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, h[1]))), o = 8 + h[1], n = H.n;
    const d = { n, pos: new Float32Array(buf, o + H.pos, n * 3), tri: new Uint16Array(buf, o + H.tri, H.nt), wj: new Uint8Array(buf, o + H.wj, n * 4), ww: new Uint8Array(buf, o + H.ww, n * 4), m: {} };
    for (const k in H.m) { const m = H.m[k]; d.m[k] = { k: m.k, i: m.i == null ? null : new Uint16Array(buf, o + m.i, m.c), d: new Int16Array(buf, o + m.d, (m.i == null ? n : m.c) * 3) }; }
    d.grp = new Uint8Array(n); for (let i = 0; i < n; i++) d.grp[i] = GRP[d.wj[i * 4]]; // dominująca kość
    return (D = d);
  };
  // 0 tułów, 1 głowa i szyja, 2/3 ręka L/P, 4/5 noga L/P
  const GRP = [0, 0, 0, 1, 1, 0, 2, 2, 2, 0, 3, 3, 3, 4, 4, 4, 5, 5, 5, 4, 5]; // 19, 20: palce stóp
  const JN = (j) => { j = Math.round(j); return j === 19 ? 15 : j === 20 ? 18 : j; };
  AV.load = function (get) { return D ? Promise.resolve(D) : loadP || (loadP = get('avatar.bin').then((r) => r.arrayBuffer()).then(AV.parse).catch((e) => { loadP = null; throw e; })); };
  AV.data = () => D;
  function addM(P, name, w) { const m = D.m[name]; if (!m || !w) return; const k = m.k * w, d = m.d; if (!m.i) for (let i = 0; i < P.length; i++) P[i] += d[i] * k; else for (let j = 0; j < m.i.length; j++) { const i = m.i[j] * 3; P[i] += d[j * 3] * k; P[i + 1] += d[j * 3 + 1] * k; P[i + 2] += d[j * 3 + 2] * k; } }
  // współczynniki: płeć, umięśnienie i masa w skali 0–1 (0,5 = przeciętna); masa może wyjść poza zakres
  function lerp3(x) { x = cl(x, -0.25, 2.4); return x < 0.5 ? { min: 1 - x * 2, average: x * 2, max: 0 } : { min: 0, average: 2 - x * 2, max: x * 2 - 1 }; }
  AV.compose = function (c) {
    const P = new Float32Array(D.n * 3), M = lerp3(cl(c.m, 0, 1.15)), W = lerp3(c.w), s = c.sex === 'f' ? 'f' : 'm';
    for (const a in M) for (const b in W) addM(P, `${s}_${a}_${b}`, M[a] * W[b]);
    if (c.old) addM(P, s + '_old', c.old);
    for (const k in c.loc || {}) { const x = c.loc[k]; if (x) addM(P, k + (x > 0 ? '+' : '-'), Math.abs(x)); }
    return P; // przesunięcia względem postaci bazowej
  };
  const world = (P) => { const Q = new Float32Array(P.length); for (let i = 0; i < Q.length; i++) Q[i] = D.pos[i] + P[i]; return Q; };
  function volume(Q) { const T = D.tri; let v = 0; for (let t = 0; t < T.length; t += 3) { const a = T[t] * 3, b = T[t + 1] * 3, c = T[t + 2] * 3; v += Q[a] * (Q[b + 1] * Q[c + 2] - Q[b + 2] * Q[c + 1]) + Q[a + 1] * (Q[b + 2] * Q[c] - Q[b] * Q[c + 2]) + Q[a + 2] * (Q[b] * Q[c + 1] - Q[b + 1] * Q[c]); } return Math.abs(v) / 6; }
  // obwód przekroju płaszczyzną (jak centymetr krawiecki: otoczka wypukła)
  function hull(p) { if (p.length < 3) return 0; p.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), h = []; for (const q of p) { while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); } const l = h.length + 1; for (let i = p.length - 2; i >= 0; i--) { const q = p[i]; while (h.length >= l && cr(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); } let s = 0; for (let i = 1; i < h.length; i++) s += Math.hypot(h[i][0] - h[i - 1][0], h[i][1] - h[i - 1][1]); return s; }
  const triG = {}; function trisOf(gs) { const k = gs.join(); if (triG[k]) return triG[k]; const o = []; for (let t = 0; t < D.tri.length; t += 3) if ([0, 1, 2].every((j) => gs.includes(D.grp[D.tri[t + j]]))) o.push(t); return (triG[k] = o); }
  function girth(Q, gs, c, n, rmax) {
    const a = V.norm(Math.abs(n[1]) > 0.9 ? [1, 0, 0] : V.cross(n, [0, 0, 1])), b = V.cross(n, a), T = D.tri, p = [], d = [0, 0, 0];
    for (const t of trisOf(gs)) { let up = 0; for (let j = 0; j < 3; j++) { const i = T[t + j] * 3; d[j] = (Q[i] - c[0]) * n[0] + (Q[i + 1] - c[1]) * n[1] + (Q[i + 2] - c[2]) * n[2]; if (d[j] > 0) up++; } if (!up || up === 3) continue;
      for (let j = 0; j < 3; j++) { const q = (j + 1) % 3; if (d[j] > 0 === d[q] > 0) continue; const u = d[j] / (d[j] - d[q]), i = T[t + j] * 3, k = T[t + q] * 3, x = Q[i] + (Q[k] - Q[i]) * u - c[0], y = Q[i + 1] + (Q[k + 1] - Q[i + 1]) * u - c[1], z = Q[i + 2] + (Q[k + 2] - Q[i + 2]) * u - c[2]; if (rmax && x * x + y * y + z * z > rmax * rmax) continue; p.push([x * a[0] + y * a[1] + z * a[2], x * b[0] + y * b[1] + z * b[2]]); } }
    return hull(p);
  }
  const J = (k) => E3.SK.REST[E3.SK.IX[k]];
  const along = (a, b, u) => V.lerp(J(a), J(b), u), dir = (a, b) => V.norm(V.sub(J(b), J(a))), UP = [0, 1, 0];
  const mx = (f, us) => Math.max(...us.map(f));
  const MEAS = {
    neck: (Q) => Math.min(...[150, 151.5, 153].map((y) => girth(Q, [0, 1], [0, y, 2.8], V.norm([0, 1, 0.22]), 13))),
    chest: (Q) => girth(Q, [0], [0, 127, 0], UP),
    waist: (Q) => girth(Q, [0], [0, 104.5, 0], UP),
    hips: (Q) => mx((y) => girth(Q, [0, 4, 5], [0, y, 0], UP), [84, 87, 90, 93]),
    arm: (Q) => mx((u) => girth(Q, [2], along('shL', 'elL', u), dir('shL', 'elL'), 14), [0.45, 0.53, 0.61]),
    thigh: (Q) => girth(Q, [4], along('hipL', 'knL', 0.32), dir('hipL', 'knL'), 22),
    calf: (Q) => mx((u) => girth(Q, [4], along('knL', 'anL', u), dir('knL', 'anL'), 14), [0.2, 0.28, 0.36])
  };
  const LOCOF = { neck: 'c_neck', chest: 'c_bust', waist: 'c_waist', hips: 'c_hips', arm: 'c_upperarm', thigh: 'c_thigh', calf: 'c_calf' };
  AV.measure = function (P, H) { const Q = world(P), k = H / H0, o = {}; for (const m in MEAS) o[m] = MEAS[m](Q) * k; o.vol = volume(Q) * k * k * k; return o; };
  // tkanka tłuszczowa: pomiar własny, wzór US Navy (obwody) albo Deurenberga (BMI i wiek)
  AV.bodyFat = function (p) {
    const f = p.sex === 'f', h = p.h, bmi = p.w / (h / 100) ** 2; let bf = null, src = '';
    if (p.bf > 2) return { bf: p.bf, src: 'podana' };
    const lg = Math.log10; if (p.waist && p.neck && p.waist > p.neck + 5 && (!f || p.hips)) { bf = f ? 495 / (1.29579 - 0.35004 * lg(p.waist + p.hips - p.neck) + 0.221 * lg(h)) - 450 : 495 / (1.0324 - 0.19077 * lg(p.waist - p.neck) + 0.15456 * lg(h)) - 450; src = 'z obwodów'; }
    if (bf == null || !isFinite(bf) || bf < 3) { const a = p.age || 25; bf = a < 16 ? 1.51 * bmi - 0.7 * a - (f ? 0 : 3.6) + 1.4 : 1.2 * bmi + 0.23 * a - (f ? 0 : 10.8) - 5.4; src = 'z BMI i wieku'; if (p.build) bf += { slim: -2, ath: -5, avg: 0, soft: 4 }[p.build] || 0; }
    return { bf: cl(bf, f ? 10 : 4, 55), src };
  };
  AV.solve = function (p) { // p: {sex,h,w,age,bf?,neck?,chest?,waist?,hips?,arm?,thigh?,calf?,face?,cup?,shoulder?,build?}
    const f = p.sex === 'f', B = AV.bodyFat(p), h2 = (p.h / 100) ** 2, ffmi = p.w * (1 - B.bf / 100) / h2 + 6.1 * (1.8 - p.h / 100);
    const over = Math.max(0, B.bf - (f ? 30 : 22)), m = Math.max(0.12 * Math.min(1, over / 5), (f ? cl((ffmi - 13) / 9, 0, 1) : cl((ffmi - 15.5) / 8.5, 0, 1.1)) - over * 0.035), dens = 495 / (B.bf + 450); // Siri
    const c = { sex: f ? 'f' : 'm', m, w: 0.4, old: cl(((p.age || 25) - 38) / 32, 0, 1), loc: Object.assign({}, p.face) }; c.loc.f_fat = (c.loc.f_fat || 0) + cl((B.bf - (f ? 28 : 19)) / 14, -0.5, 1.6); if (f) { c.loc.shoulder = -0.7; for (const [k, x] of [['f_jaw', -0.7], ['f_lips', 0.2], ['f_chinh', -0.4], ['f_chinw', -0.5], ['f_nosew', -0.5], ['f_nosel', -0.35]]) c.loc[k] = (c.loc[k] || 0) + x; } if (f && p.cup) c.loc.cup = p.cup; if (p.shoulder) c.loc.shoulder = (c.loc.shoulder || 0) + p.shoulder;
    const k3 = (p.h / H0) ** 3 * dens / 1000, mass = () => volume(world(AV.compose(c))) * k3;
    const fitW = () => { let a = -0.25, b = 2.4; for (let i = 0; i < 12; i++) { c.w = (a + b) / 2; if (mass() > p.w) b = c.w; else a = c.w; } };
    fitW(); const k1 = p.h / H0, bmi = p.w / h2; p = Object.assign({}, p);
    if (!(p.waist > 5) && bmi > 27 && B.bf > (f ? 28 : 20)) { const t = p.h * ((f ? 0.41 : 0.42) + (f ? 0.0155 : 0.0148) * (bmi - 20)), g = MEAS.waist(world(AV.compose(c))) * k1; if (t > g) p.waist = t; } // bez pomiaru: typowy pas dla tej masy
    const want = Object.keys(LOCOF).filter((k) => p[k] > 5);
    const fitC = () => { for (let it = 0; it < 6; it++) {
      for (const k of want) { const L = LOCOF[k], g = () => MEAS[k](world(AV.compose(c))) * k1; const x0 = c.loc[L] || 0, g0 = g(), e = p[k] - g0; if (Math.abs(e) < 0.15) continue; const s = e > 0 ? 0.5 : -0.5; c.loc[L] = x0 + s; const dg = (g() - g0) / s; c.loc[L] = cl(x0 + (Math.abs(dg) > 0.05 ? e / dg : 0), -2.6, 3.4); }
      fitW();
    } }; if (want.length) fitC();
    for (let q = 0; q < 6 && want.length && c.w > 1.1 && c.m < 0.95 && B.bf < 38; q++) { c.m += 0.12; for (const k of want) c.loc[LOCOF[k]] = 0; fitW(); fitC(); } // wąskie obwody przy tej masie = więcej mięśni
    const P = AV.compose(c), o = AV.measure(P, p.h); o.mass = o.vol * dens / 1000;
    const lean = f ? B.bf - 8 : B.bf; const def = cl(1.35 - 0.05 * (lean - 7), 0.12, 1.25) * cl(0.55 + m * 0.65, 0.5, 1.1) * (f ? 0.7 : 1);
    return { c, P, fem: f, meas: o, bf: B.bf, bfSrc: B.src, ffmi, def: cl(def, 0.1, 1.2) };
  };
  // ---------- przeniesienie na siatkę wyświetlaną ----------
  let bindC = null;
  function bind(b) { // każdy wierzchołek HD -> trójkąt siatki MakeHuman (z tej samej części ciała)
    if (bindC && bindC.b === b.pos0) return bindC;
    const n = D.n, C = 3, key = (x, y, z) => ((x + 64) << 16) | ((y + 8) << 8) | (z + 64), G = new Map();
    for (let i = 0; i < n; i++) { const k = key(Math.floor(D.pos[i * 3] / C), Math.floor(D.pos[i * 3 + 1] / C), Math.floor(D.pos[i * 3 + 2] / C)); let a = G.get(k); if (!a) G.set(k, a = []); a.push(i); }
    const adj = Array.from({ length: n }, () => []); for (let t = 0; t < D.tri.length; t += 3) for (let j = 0; j < 3; j++) adj[D.tri[t + j]].push(t);
    const nv = b.pos0.length / 3, I = new Uint16Array(nv * 3), W = new Float32Array(nv * 3), O = new Float32Array(nv * 3), Pz = D.pos;
    for (let v = 0; v < nv; v++) {
      const x = b.pos0[v * 3], y = b.pos0[v * 3 + 1], z = b.pos0[v * 3 + 2]; let bj = 0, bm = -1; for (let k = 0; k < 4; k++) if (b.bw[v * 4 + k] > bm) { bm = b.bw[v * 4 + k]; bj = JN(b.bj[v * 4 + k]); } const g = GRP[bj] == null ? 0 : GRP[bj];
      const ok = (i) => { const q = D.grp[i]; if (q === g) return true; let s = 0; for (let a = 0; a < 4; a++) for (let c = 0; c < 4; c++) if (D.wj[i * 4 + c] === JN(b.bj[v * 4 + a])) s += Math.min(b.bw[v * 4 + a], D.ww[i * 4 + c] / 255); return s > 0.25; };
      const cx = Math.floor(x / C), cy = Math.floor(y / C), cz = Math.floor(z / C), best = [[1e9, 0], [1e9, 0], [1e9, 0]];
      for (let r = 1; r < 5; r++) { for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (let k = -r; k <= r; k++) { if (r > 1 && Math.max(Math.abs(i), Math.abs(j), Math.abs(k)) < r) continue; const a = G.get(key(cx + i, cy + j, cz + k)); if (a) for (const q of a) { const d = (Pz[q * 3] - x) ** 2 + (Pz[q * 3 + 1] - y) ** 2 + (Pz[q * 3 + 2] - z) ** 2; if (d < best[2][0] && ok(q)) { best[2] = [d, q]; best.sort((m, w) => m[0] - w[0]); } } } if (best[0][0] < (r * C) ** 2) break; }
      let bd = 1e18, bi = [best[0][1], best[0][1], best[0][1]], bw = [1, 0, 0];
      const seen = new Set(); for (const [d, q] of best) if (d < 1e9) for (const t of adj[q]) { if (seen.has(t)) continue; seen.add(t); const a = D.tri[t], e = D.tri[t + 1], f = D.tri[t + 2];
        const ax = Pz[a * 3], ay = Pz[a * 3 + 1], az = Pz[a * 3 + 2], e1 = [Pz[e * 3] - ax, Pz[e * 3 + 1] - ay, Pz[e * 3 + 2] - az], e2 = [Pz[f * 3] - ax, Pz[f * 3 + 1] - ay, Pz[f * 3 + 2] - az], p = [x - ax, y - ay, z - az];
        const d11 = V.dot(e1, e1), d12 = V.dot(e1, e2), d22 = V.dot(e2, e2), p1 = V.dot(p, e1), p2 = V.dot(p, e2), de = d11 * d22 - d12 * d12 || 1e-9; let u = (d22 * p1 - d12 * p2) / de, w = (d11 * p2 - d12 * p1) / de; u = Math.max(0, u); w = Math.max(0, w); if (u + w > 1) { const s = u + w; u /= s; w /= s; }
        const dd = (p[0] - e1[0] * u - e2[0] * w) ** 2 + (p[1] - e1[1] * u - e2[1] * w) ** 2 + (p[2] - e1[2] * u - e2[2] * w) ** 2; if (dd < bd) { bd = dd; bi = [a, e, f]; bw = [1 - u - w, u, w]; } }
      for (let k = 0; k < 3; k++) { I[v * 3 + k] = bi[k]; W[v * 3 + k] = bw[k]; } for (let k = 0; k < 3; k++) O[v * 3 + k] = b.pos0[v * 3 + k] - (Pz[bi[0] * 3 + k] * bw[0] + Pz[bi[1] * 3 + k] * bw[1] + Pz[bi[2] * 3 + k] * bw[2]);
    }
    // spawane wierzchołki do liczenia normalnych (szwy UV)
    const wk = new Map(), rep = new Uint32Array(nv); for (let v = 0; v < nv; v++) { const p5 = b.pt[v] === 5 ? 1 : 0, k = Math.round(b.pos0[v * 3] * 200) + ',' + Math.round(b.pos0[v * 3 + 1] * 200) + ',' + Math.round(b.pos0[v * 3 + 2] * 200) + ',' + b.gr[v] + ',' + p5; const q = wk.get(k); if (q == null) { wk.set(k, v); rep[v] = v; } else rep[v] = q; }
    return (bindC = { b: b.pos0, I, W, O, rep, n0: null });
  }
  function normals(pos, idx, rep) { const N = new Float32Array(pos.length); for (let i = 0; i < idx.length; i += 3) { const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3, x1 = pos[b] - pos[a], y1 = pos[b + 1] - pos[a + 1], z1 = pos[b + 2] - pos[a + 2], x2 = pos[c] - pos[a], y2 = pos[c + 1] - pos[a + 1], z2 = pos[c + 2] - pos[a + 2], nx = y1 * z2 - z1 * y2, ny = z1 * x2 - x1 * z2, nz = x1 * y2 - y1 * x2; for (let j = 0; j < 3; j++) { const r = rep[idx[i + j]] * 3; N[r] += nx; N[r + 1] += ny; N[r + 2] += nz; } } for (let v = 0; v < rep.length; v++) { const r = rep[v] * 3; if (r !== v * 3) continue; const l = Math.hypot(N[r], N[r + 1], N[r + 2]) || 1; N[r] /= l; N[r + 1] /= l; N[r + 2] /= l; } for (let v = 0; v < rep.length; v++) { const r = rep[v] * 3; N[v * 3] = N[r]; N[v * 3 + 1] = N[r + 1]; N[v * 3 + 2] = N[r + 2]; } return N; }
  AV.apply = function (b, sol) { // nowe pozycje i normalne; b ma pos0/nor0
    const B = bind(b), nv = b.pos0.length / 3, pos = new Float32Array(nv * 3), P = sol.P; if (!B.n0) B.n0 = normals(b.pos0, b.idx, B.rep);
    const cut = (1 - 0.75 * (1 - cl(sol.def, 0, 1))) * (sol.fem ? 0.45 : 1); // przy większej tkance tłuszczowej rzeźba znika także z siatki
    for (let v = 0; v < nv; v++) { const y = b.pos0[v * 3 + 1], sc = b.pt[v] < 0.5 || b.pt[v] === 5 ? 1 - (1 - cut) * (1 - sm(144, 150, y)) * sm(12, 22, y) * (b.gr[v] ? 0 : 1) * (sol.fem && y > 114 && y < 138 && b.pos0[v * 3 + 2] > 0 && Math.abs(b.pos0[v * 3]) < 19 ? 1.6 : 1) : 1; for (let k = 0; k < 3; k++) { let d = 0; for (let j = 0; j < 3; j++) d += P[B.I[v * 3 + j] * 3 + k] * B.W[v * 3 + j]; pos[v * 3 + k] = b.pos0[v * 3 + k] + d - B.O[v * 3 + k] * (1 - sc); } }
    { // przypisanie do trójkątów bywa nieciągłe, więc pole przesunięć trzeba wygładzić (twarz i dłonie bez zmian)
      const D3 = new Float32Array(nv * 3), Q = new Float32Array(nv * 3), n = new Uint16Array(nv), rp = B.rep, w = new Float32Array(nv); for (let i = 0; i < nv * 3; i++) D3[i] = pos[i] - b.pos0[i]; for (let v = 0; v < nv; v++) w[v] = b.gr[v] ? 0 : (1 - sm(149, 154, b.pos0[v * 3 + 1])) * sm(8, 16, b.pos0[v * 3 + 1]);
      if (!B.wr) { const M = new Map(), k3 = (v) => Math.round(b.pos0[v * 3] * 50) + ',' + Math.round(b.pos0[v * 3 + 1] * 50) + ',' + Math.round(b.pos0[v * 3 + 2] * 50); for (let v = 0; v < nv; v++) if (b.gr[v]) M.set(k3(v), v); B.wr = []; for (let v = 0; v < nv; v++) if (!b.gr[v]) { const q = M.get(k3(v)); if (q !== undefined) B.wr.push(v, q); } } // styk nadgarstka z dłonią
      for (let i = 0; i < B.wr.length; i += 2) { const v = B.wr[i], q = B.wr[i + 1]; w[v] = w[rp[v]] = 0; for (let k = 0; k < 3; k++) D3[v * 3 + k] = D3[rp[v] * 3 + k] = pos[q * 3 + k] - b.pos0[q * 3 + k]; }
      for (let it = 0; it < 6; it++) { Q.fill(0); n.fill(0); for (let t = 0; t < b.idx.length; t += 3) { const A = rp[b.idx[t]], C1 = rp[b.idx[t + 1]], E1 = rp[b.idx[t + 2]]; for (let k = 0; k < 3; k++) { Q[A * 3 + k] += D3[C1 * 3 + k] + D3[E1 * 3 + k]; Q[C1 * 3 + k] += D3[A * 3 + k] + D3[E1 * 3 + k]; Q[E1 * 3 + k] += D3[A * 3 + k] + D3[C1 * 3 + k]; } n[A] += 2; n[C1] += 2; n[E1] += 2; }
        for (let v = 0; v < nv; v++) if (rp[v] === v && n[v] && w[v]) for (let k = 0; k < 3; k++) D3[v * 3 + k] += (Q[v * 3 + k] / n[v] - D3[v * 3 + k]) * 0.7 * w[v]; for (let v = 0; v < nv; v++) if (rp[v] !== v) for (let k = 0; k < 3; k++) D3[v * 3 + k] = D3[rp[v] * 3 + k]; }
      for (let i = 0; i < nv * 3; i++) if (w[(i / 3) | 0]) pos[i] = b.pos0[i] + D3[i]; for (let i = 0; i < B.wr.length; i += 2) for (let k = 0; k < 3; k++) pos[B.wr[i] * 3 + k] = pos[B.wr[i + 1] * 3 + k];
    }
    if (sol.crop) for (let v = 0; v < nv; v++) { const x = b.pos0[v * 3], y = b.pos0[v * 3 + 1], z = b.pos0[v * 3 + 2]; if (y < 168 || b.pt[v] > 0.5) continue; const w = sm(169.5, 174.5, y) * (1 - 0.5 * sm(4, 8, Math.abs(x))), f = sm(-3, 9, z); pos[v * 3 + 1] += w * (1.1 + 1.5 * f); pos[v * 3 + 2] += w * f * 0.5; } // dłuższa góra
    for (let v = 0; v < nv; v++) { const y = b.pos0[v * 3 + 1]; if (y < 153 || y > 160 || b.pos0[v * 3 + 2] < 8) continue; pos[v * 3 + 1] += (sol.fem ? 0.42 : 0.2) * Math.exp(-(((Math.abs(b.pos0[v * 3]) - 2.7) / 0.9) ** 2) - ((y - 156.3) / 1.1) ** 2); } // kąciki ust
    { // okolice pasa: skóra, spodenki i bielizna dostają wspólne, gładkie pole przesunięć, więc nic się nie rozchodzi, a gumka biegnie równo
      const NB = 48, NY = 11, Y0 = 101, H = 2, YB = Y0 - (NY - 1) / 2 * H, G = Array.from({ length: 4 }, () => new Float64Array(NB * NY)), tor = (v) => Math.abs(b.pos0[v * 3]) < 24 && !b.gr[v] && Math.abs(b.pos0[v * 3 + 1] - Y0) < 9.9;
      const at = (v) => { const q = (Math.atan2(b.pos0[v * 3], b.pos0[v * 3 + 2] + 1) / 6.283185 + 1) % 1 * NB, r = (b.pos0[v * 3 + 1] - YB) / H, i = Math.floor(q), j = Math.floor(r), f = q - i, g = r - j; return [[(i % NB) + j * NB, (1 - f) * (1 - g)], [((i + 1) % NB) + j * NB, f * (1 - g)], [(i % NB) + (j + 1) * NB, (1 - f) * g], [((i + 1) % NB) + (j + 1) * NB, f * g]]; };
      for (let v = 0; v < nv; v++) if (tor(v)) for (const [c, w] of at(v)) { for (let k = 0; k < 3; k++) G[k][c] += w * (pos[v * 3 + k] - b.pos0[v * 3 + k]); G[3][c] += w; }
      for (let it = 0; it < 3; it++) { const O = G.map((x) => x.slice()); for (let j = 0; j < NY; j++) for (let i = 0; i < NB; i++) for (let k = 0; k < 4; k++) { let q = 0; for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) if (j + c >= 0 && j + c < NY) q += O[k][(i + a + NB) % NB + (j + c) * NB] * (a ? 0.5 : 1) * (c ? 0.4 : 1); G[k][i + j * NB] = q; } }
      for (let c = 0; c < NB * NY; c++) for (let k = 0; k < 3; k++) G[k][c] /= G[3][c] || 1;
      for (let j = 0; j < NY; j++) { let m = 0, c1 = 0; for (let i = 0; i < NB; i++) { m += G[1][i + j * NB] / NB; c1 += G[1][i + j * NB] * Math.cos(i / NB * 6.283185) * 2 / NB; } for (let i = 0; i < NB; i++) G[1][i + j * NB] = m + c1 * Math.cos(i / NB * 6.283185); }
      for (let v = 0; v < nv; v++) if (tor(v)) { const w = 1 - sm(4.5, 9.5, Math.abs(b.pos0[v * 3 + 1] - Y0)), d = [0, 0, 0]; for (const [c, q] of at(v)) for (let k = 0; k < 3; k++) d[k] += G[k][c] * q; for (let k = 0; k < 3; k++) { const p0 = b.pos0[v * 3 + k]; pos[v * 3 + k] = p0 + (pos[v * 3 + k] - p0) * (1 - w) + d[k] * w; } }
    }
    if (sol.fem) for (let v = 0; v < nv; v++) { const x = b.pos0[v * 3], y = b.pos0[v * 3 + 1], z = b.pos0[v * 3 + 2]; if (Math.abs(x) > 9 || y < 74 || y > 100 || z < 0) continue; const w = Math.exp(-((x / 5.2) ** 2)) * sm(75, 82, y) * (1 - sm(88, 99, y)) * sm(1, 7, z); pos[v * 3 + 2] -= 2.6 * w; pos[v * 3 + 1] += 1.0 * w; }
    const N1 = normals(pos, b.idx, B.rep), nor = new Float32Array(nv * 3); for (let v = 0; v < nv; v++) { const x = b.nor0[v * 3] + N1[v * 3] - B.n0[v * 3], y = b.nor0[v * 3 + 1] + N1[v * 3 + 1] - B.n0[v * 3 + 1], z = b.nor0[v * 3 + 2] + N1[v * 3 + 2] - B.n0[v * 3 + 2], l = Math.hypot(x, y, z) || 1; nor[v * 3] = x / l; nor[v * 3 + 1] = y / l; nor[v * 3 + 2] = z / l; }
    return { pos, nor };
  };
  // ---------- włączenie w rendererze ----------
  const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => Math.pow(c / 255, 2.2)); };
  AV.SKIN = ['#F0D3C2', '#E3BBA4', '#CB9A7D', '#B07F5E', '#8A5F45', '#6B4432', '#44291E'];
  AV.HAIR = ['#17120F', '#33241C', '#5A3B26', '#8A5A34', '#A88860', '#CDB48C', '#6F3522', '#9A9A9C'];
  AV.EYES = ['#4A2C17', '#8A5E33', '#4F6B3C', '#4A7391', '#7D8890'];
  AV.WEARC = ['#20242C', '#E8EAEE', '#2A4BA8', '#8E2436', '#2E6B52', '#7A7F8A'];
  function merge(a, u) { // ciało + część „w bieliźnie" (pt = 5) w jednej siatce
    const na = a.pos.length / 3, nu = u.pos.length / 3, cat = (x, y) => { const r = new Float32Array(x.length + y.length); r.set(x); r.set(y, x.length); return r; }, o = { count: a.count + u.count, tex: a.tex.concat(u.tex) };
    for (const k of ['pos', 'nor', 'bj', 'bw', 'mu', 'gr', 'pt', 'uv', 'core']) o[k] = cat(a[k], u[k]); const idx = new Uint32Array(o.count); idx.set(a.idx); for (let i = 0; i < u.count; i++) idx[a.count + i] = u.idx[i] + na; o.idx = idx; o.pos0 = o.pos; o.nor0 = o.nor; o.av = 1; o.nv0 = na; void nu; return o;
  }
  let fullP = null, seq = 0;
  const full = (R) => fullP || (fullP = AV.load(E3.getFile).then(() => { const b = Object.assign({}, R.bodyData); b.nv0 = b.pos0.length / 3; b.av = 0; return b; }).catch((e) => { fullP = null; throw e; })); // bez realistycznej siatki postać zostaje w stroju sportowym
  AV.ready = () => !!fullP;
  // p = dane sylwetki (jak w solve) + wygląd {skin, hair, style, beard, eyes, cloth}
  AV.set = (p) => E3.ready().then((R) => AV.setOn(R, p));
  AV.setOn = function (R, p) { // używane też przy starcie, zanim pojawi się pierwsza klatka
    const my = ++seq; if (!R.setBody) return Promise.reject(new Error('postać prosta'));
    return full(R).then((b) => { if (my !== seq) return null; const sol = AV.solve(p); sol.crop = p.style === 'crop'; const a = AV.apply(b, sol); b.pos = a.pos; b.nor = a.nor; const go = () => { R.setBody(b); AV.last = sol; AV.look(p, sol, R); return sol; }; if (!E3.RL) return go(); return E3.RL.apply(R, sol, p).then(() => (my !== seq ? null : go()), (e) => { console.warn('awatar uproszczony', e); return go(); }); });
  };
  AV.look = function (p, sol, R0) {
    const R = R0 || E3.R; if (!R) return; sol = sol || AV.last; const base = hex('#AA755D'), s = hex(AV.SKIN[p.skin == null ? 2 : p.skin] || AV.SKIN[2]), f = p.sex === 'f';
    const style = p.style || (f ? 'bob2' : 'short');
    R.look = { on: 1, fem: f ? 1 : 0, def: sol ? sol.def : 1, skin: s.map((x, i) => x / base[i]), hair: hex(AV.HAIR[p.hair == null ? 1 : p.hair] || AV.HAIR[1]), eye: hex(AV.EYES[p.eyes || 0] || AV.EYES[0]), cloth: hex(AV.WEARC[p.cloth || 0] || AV.WEARC[0]), beard: f ? 0 : p.beard || 0, tank: p.tank ? 1 : 0, scalp: style === 'bald' ? 0 : style === 'buzz' ? 0.55 : 1, style, pulled: /^(pony|bun|bob|long)$/.test(style), key: style + '|' + (p.hair == null ? 1 : p.hair) + '|' + seq };
    R.hairItem = R.real ? null : AV.hair(R, /^(bob|bob2)$/.test(style) ? 'bob' : /^(long|braid|afro)$/.test(style) ? 'long' : style, R.look);
  };
  AV.off = function () { seq++; const R = E3.R; if (R && R.look) { R.look = null; R.hairItem = null; if (E3.RL) E3.RL.off(R); const b = R.bodyData; if (b.pos0 && b.pos !== b.pos0) { b.pos = b.pos0; b.nor = b.nor0; R.setBody(b); } } };
  // naturalna linia włosów: kąt od czubka głowy zależnie od kierunku (0 = przód); te same punkty w shaderze skóry
  const HL = [[0, 1.2], [0.45, 1.23], [0.8, 1.31], [1.05, 1.46], [1.3, 1.72], [1.5, 1.6], [1.8, 1.72], [2.1, 2.02], [2.5, 2.26], [3.15, 2.32]];
  AV.hairline = (aa) => { for (let i = 1; i < HL.length; i++) if (aa <= HL[i][0]) { const [x0, y0] = HL[i - 1], [x1, y1] = HL[i]; return y0 + (y1 - y0) * (aa - x0) / (x1 - x0); } return HL[HL.length - 1][1]; };
  // ---------- fryzury przestrzenne: powłoka wokół czaszki + kucyk, kok lub dłuższe włosy ----------
  AV.hair = function (R, style, look) {
    if (!/^(pony|bun|bob|long)$/.test(style)) return null; const b = R.bodyData, C = [0, 164.5, 1.2], HP = [];
    for (let v = 0; v < b.nv0; v++) if (b.pt[v] < 0.5 && b.pos0[v * 3 + 1] > 152 && Math.round(b.bj[v * 4]) === 4) { const x = b.pos[v * 3], y = b.pos[v * 3 + 1], z = b.pos[v * 3 + 2]; if (Math.abs(x) > 8.2 && b.pos0[v * 3 + 1] < 165.5 && z > -2.5) continue; HP.push([x - C[0], y - C[1], z - C[2]]); }
    const NT = 200, NP = 34, rad = (d) => { let r = 0; for (const p of HP) { const l = Math.hypot(p[0], p[1], p[2]), c = (p[0] * d[0] + p[1] * d[1] + p[2] * d[2]) / l; if (c > 0.985) r = Math.max(r, l * (0.5 + 0.5 * c)); } return r || 9.5; }; const TN = 40, AN = 64, GR = []; for (let i = 0; i < AN; i++) { GR.push([]); for (let j = 0; j <= TN; j++) { const a = i / AN * 6.28319, t = j / TN * 2.4; GR[i].push(rad([Math.sin(a) * Math.sin(t), Math.cos(t), Math.cos(a) * Math.sin(t)])); } } for (let k = 0; k < 3; k++) { const o = GR.map((x) => x.slice()); for (let i = 0; i < AN; i++) for (let j = 0; j <= TN; j++) { let s = 0, n = 0; for (let a = -1; a <= 1; a++) for (let b2 = -1; b2 <= 1; b2++) if (j + b2 >= 0 && j + b2 <= TN) { s += o[(i + a + AN) % AN][j + b2]; n++; } GR[i][j] = s / n; } } { let m = 0; for (let i = 0; i < AN; i++) m += GR[i][0] / AN; for (let i = 0; i < AN; i++) GR[i][0] = m; }
    const rs = (a, t) => { const x = a / 6.28319 * AN, y = Math.min(TN - 1e-3, t / 2.4 * TN), i = Math.floor(x), j = Math.floor(y), u = x - i, w = y - j, A = GR[i % AN], B = GR[(i + 1) % AN]; return (A[j] * (1 - u) + B[j] * u) * (1 - w) + (A[j + 1] * (1 - u) + B[j + 1] * u) * w; };
    const hs = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); }, vn = (x) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return hs(i) * (1 - u) + hs(i + 1) * u; }, pern = (a, k) => { const x = (a / (2 * Math.PI)) * k; return vn(x) * (1 - x / k) + vn(x - k + 1000) * (x / k); };
    const pulled = style === 'pony' || style === 'bun', pos = [], col = [], idx = []; const h = look.hair, shade = (a, u, tb) => { const g = 0.62 + 0.16 * (pern(a, 13) - 0.5); void u; return [h[0] * g, h[1] * g, h[2] * g, tb ? 1 : 0]; };
    // dolna krawędź włosów (kąt biegunowy od czubka) zależnie od kierunku; a = 0 z przodu
    const lenY = { bob: 152.5, long: 141, crop: 160, pony: 156, bun: 156 }[style];
    for (let i = 0; i <= NT; i++) { const a = i / NT * 2 * Math.PI, aa = Math.min(a, 2 * Math.PI - a), sx = Math.sin(a), cz = Math.cos(a);
      const front = 1 - sm(0.5, 1.05, aa), back = sm(1.6, 2.2, aa), thMax = Math.min(pulled ? 9 : 1.52, AV.hairline(aa) - (pulled ? 0.03 : 0.0));
      let lr = 0; for (let j = 0; j <= NP; j++) { const u = j / NP, drop = pulled ? 1 : 0.62, th = Math.min(1, u / drop) * thMax, st = Math.sin(th), d = [sx * st, Math.cos(th), cz * st]; const r = rs(a, th); void lr;
        const e = Math.min(1, u / drop), rim = pulled ? 1 - sm(0.7, 1, e) : 1 - front * sm(0.62, 1, e), base = pulled ? 0.34 : 0.75, n = rim * Math.min(1, u * 4) * ((pern(a, 47) - 0.5) * (pulled ? 0.05 : 0.12) + (pern(a + 1, 19) - 0.5) * (pulled ? 0.06 : 0.3)), part = 0 * Math.exp(-((d[0] * r / 0.5) ** 2)) * sm(-0.2, 0.5, d[2] + d[1]); let R0 = r + base * rim - 0.22 * (1 - rim) + n + part * rim; const p = [C[0] + d[0] * R0, C[1] + d[1] * R0, C[2] + d[2] * R0];
        if (drop < 1 && u > drop) { const k = (u - drop) / (1 - drop), w = 1 - front; const y1 = p[1] + (lenY - p[1]) * k * w, in_ = style === 'bob' ? 1.6 * k * k : 0; p[1] = y1; const l = Math.hypot(p[0], p[2] - C[2]) || 1, bl = Math.max(l, 7.4 + (style === 'long' && y1 < 150 ? (150 - y1) * (back ? 0.32 : 0.12) : 0)) - in_ + 0.5 * k; p[0] *= bl / l; p[2] = C[2] + (p[2] - C[2]) * bl / l; }
        pos.push(p); col.push(shade(a, u)); } }
    for (let i = 0; i < NT; i++) for (let j = 0; j < NP; j++) { const q = i * (NP + 1) + j; idx.push(q, q + NP + 1, q + 1, q + 1, q + NP + 1, q + NP + 2); }
    const tube = (pts, rr, n) => { const o = pos.length; pts.forEach((c, i) => { const t = V.norm(V.sub(pts[Math.min(pts.length - 1, i + 1)], pts[Math.max(0, i - 1)])), e1 = V.norm(V.cross(t, [1, 0, 0.01])), e2 = V.cross(t, e1); for (let k = 0; k <= n; k++) { const a = k / n * 2 * Math.PI, r = rr[i] * (1 + 0.16 * (pern(a, 17) - 0.5) + 0.08 * (pern(a, 41) - 0.5)); pos.push(V.add(c, V.add(V.mul(e1, Math.cos(a) * r), V.mul(e2, Math.sin(a) * r)))); col.push(shade(a, i, 1)); } }); for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < n; k++) { const q = o + i * (n + 1) + k; idx.push(q, q + 1, q + n + 1, q + 1, q + n + 2, q + n + 1); } };
    const bz = C[2] - rad([0, 0.38, -0.92]) * 0.92, by = C[1] + rad([0, 0.38, -0.92]) * 0.38;
    if (style === 'pony') { const P = [], W = []; for (let i = 0; i <= 14; i++) { const u = i / 14; P.push([0, by + 0.6 + 2.2 * Math.sin(u * 2.2) * (1 - u) - 22 * u * u * 0.95 - 2 * u, bz - 0.6 - 5.6 * Math.sin(Math.min(1, u * 1.5) * 1.57) + 1.6 * u * u]); W.push([1.15, 1.5, 2.0, 2.35, 2.5, 2.55, 2.5, 2.4, 2.25, 2.05, 1.85, 1.6, 1.25, 0.8, 0.12][i]); } tube(P, W, 28); }
    if (style === 'bun') { const P = [], W = []; for (let i = 0; i <= 12; i++) { const u = i / 12; P.push([0, by + 1.4 + 1.6 * u, bz + 0.6 - 6.2 * u]); W.push(3.5 * Math.sqrt(Math.max(0.0009, 1 - (2 * u - 1) ** 2))); } tube(P, W, 28); }
    // normalne
    const n = pos.length, N = Array.from({ length: n }, () => [0, 0, 0]); for (let t = 0; t < idx.length; t += 3) { const [a, c, d] = [pos[idx[t]], pos[idx[t + 1]], pos[idx[t + 2]]], q = V.cross(V.sub(c, a), V.sub(d, a)); for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) N[idx[t + k]][j] += q[j]; } for (let j = 0; j <= NP; j++) { const a = N[j], c = N[NT * (NP + 1) + j]; for (let k = 0; k < 3; k++) a[k] = c[k] = a[k] + c[k]; }
    const key = '_hair' + look.key; if (R._hairKey && R._hairKey !== key) { delete R.meshes[R._hairKey]; } R._hairKey = key;
    return { mesh: R.mesh(key, () => ({ pos: new Float32Array(pos.flat()), nor: new Float32Array(N.map((x) => V.norm(x)).flat()), col: new Float32Array(col.flat()), idx: n > 65535 ? new Uint32Array(idx) : new Uint16Array(idx), count: idx.length, parts: [] })) };
  };
  AV.D = () => D; AV.MEAS = MEAS; AV.sm = sm; AV.cl = cl;
})();

;
// ---- real.js ----
// E3.RL — realistyczny awatar: siatka MakeHuman ze skórą ze zdjęć, oczami, brwiami i włosami (CC0, e3d/mh/real.js)
(function () {
  'use strict';
  const { V } = E3, RL = (E3.RL = {}); const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const COM = `
precision highp float;
precision highp sampler2DShadow;
uniform vec3 uEye; uniform sampler2DShadow uSM; uniform mat4 uLVP; uniform float uSMt; uniform vec3 uL1; uniform vec2 uRes; uniform float uExp; uniform vec3 uBgT; uniform vec3 uBgB;
const vec2 PD[12] = vec2[12](vec2(-0.326,-0.406),vec2(-0.840,-0.074),vec2(-0.696,0.457),vec2(-0.203,0.621),vec2(0.962,-0.195),vec2(0.473,-0.480),vec2(0.519,0.767),vec2(0.185,-0.893),vec2(0.507,0.064),vec2(0.896,0.412),vec2(-0.322,-0.933),vec2(-0.792,-0.598));
float shadowAt(vec3 W, vec3 N, float soft) {
  float nl = dot(N, uL1);
  vec4 l = uLVP * vec4(W + N * (0.5 + 1.5 * (1.0 - abs(nl))), 1.0);
  vec3 c = l.xyz / l.w * 0.5 + 0.5;
  if (c.x < 0.0 || c.x > 1.0 || c.y < 0.0 || c.y > 1.0 || c.z > 1.0) return 1.0;
  float s = 0.0;
  float an = 6.2831853 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  mat2 rot = mat2(cos(an), sin(an), -sin(an), cos(an));
  for (int i = 0; i < 12; i++) s += texture(uSM, vec3(c.xy + rot * PD[i] * uSMt * soft * 9.0, c.z - 0.0016));
  return s / 12.0;
}
uniform sampler2D uEnv; 
vec3 dec(vec3 c) { c = pow(c, vec3(2.2)); return c / max(1.0 - c, 0.012); }
vec2 eqr(vec3 d) { return vec2(atan(d.x, d.z) * 0.15915494 + 0.5, acos(clamp(d.y, -1.0, 1.0)) * 0.31830989); }
vec3 envL(vec3 d, float k) { vec2 u = eqr(d); return dec(textureLod(uEnv, vec2((clamp(u.x * 128.0, 0.5, 127.5) + 128.0 * k) / 512.0, (256.0 + clamp(u.y * 64.0, 0.5, 63.5)) / 320.0), 0.0).rgb); }
vec3 envDif(vec3 n) { return envL(n, 3.0); }
vec3 envSpec(vec3 r, float rough) { return rough < 0.42 ? mix(envL(r, 0.0), envL(r, 1.0), clamp((rough - 0.22) / 0.2, 0.0, 1.0)) : mix(envL(r, 1.0), envL(r, 2.0), clamp((rough - 0.42) / 0.26, 0.0, 1.0)); }
vec3 aces(vec3 x) { x *= uExp; return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
vec3 outc(vec3 c) { float l = dot(c, vec3(0.3, 0.59, 0.11)); c = mix(c, vec3(l), 0.1 + 0.25 * smoothstep(0.5, 2.5, l)); return pow(aces(c), vec3(1.0 / 2.2)); }
float vig(vec2 fc) { vec2 q = fc / uRes - 0.5; return 1.0 - 0.55 * smoothstep(0.12, 0.62, dot(q, q) * 1.5); }
float ggx(float NH, float r) { float a = r * r, a2 = a * a, d = NH * NH * (a2 - 1.0) + 1.0; return a2 / (3.14159 * d * d); }
float vis(float NL, float NV, float r) { float k = (r + 1.0) * (r + 1.0) * 0.125; return 0.25 / ((NL * (1.0 - k) + k) * (NV * (1.0 - k) + k)); }
vec3 envF(vec3 F0, float r, float NV) { vec4 q = r * vec4(-1.0, -0.0275, -0.572, 0.022) + vec4(1.0, 0.0425, 1.04, -0.04); float a = min(q.x * q.x, exp2(-9.28 * NV)) * q.x + q.y; vec2 ab = vec2(-1.04, 1.04) * a + q.zw; return F0 * ab.x + ab.y; }
const vec3 KEY = vec3(1.0, 0.94, 0.86) * 2.3, RIM = vec3(0.8, 0.9, 1.0) * 1.5, AMB = vec3(0.4, 0.44, 0.5);
vec3 lit(vec3 W, vec3 N, vec3 alb, float rough, float metal, float wrap, float sh, float ao) {
  vec3 Vv = normalize(uEye - W); float NV = max(dot(N, Vv), 0.02);
  vec3 F0 = mix(vec3(0.04), alb, metal), dif = alb * (1.0 - metal), col = vec3(0.0); rough = max(rough, 0.12);
  { vec3 L = uL1, H = normalize(L + Vv); float NL = dot(N, L), n0 = max(NL, 0.0); vec3 F = F0 + (1.0 - F0) * pow(1.0 - max(dot(H, Vv), 0.0), 5.0);
    col += KEY * sh * (dif * max((NL + wrap) / (1.0 + wrap), 0.0) + F * ggx(max(dot(N, H), 0.0), rough) * vis(n0, NV, rough) * n0 * 2.0); }
  { vec3 L = normalize(vec3(-0.35, 0.5, -0.8)), H = normalize(L + Vv); float n0 = max(dot(N, L), 0.0);
    col += RIM * n0 * (dif * 0.5 + F0 * ggx(max(dot(N, H), 0.0), rough) * vis(n0, NV, rough) * 2.0) * ao; }
  col += dif * envDif(N) * AMB * ao;
  vec3 rf = reflect(-Vv, N); col += envSpec(rf, rough) * envF(F0, rough, NV) * AMB * ao * mix(0.45, 1.0, sh);
  return col;
}`;
  const FS_SKIN = `#version 300 es
${COM}
in vec3 vW; in vec3 vN; in vec3 vAct; in vec3 vR; in float vE; in float vG; in vec2 vDbg; in vec3 vRN; in vec2 vUV; in vec3 vC0; in vec3 vC1; in vec3 vC2; flat in float vPt;
uniform sampler2D uSk; uniform sampler2D uNm; uniform vec4 uA1; uniform vec3 uTn; uniform vec3 uCl; uniform vec4 uA2; uniform vec3 uHc;
uniform vec3 uCp; uniform vec3 uCt; uniform float uTime; uniform float uPulse; uniform float uHi;
out vec4 o;
float h3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float ns(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
vec3 bump(vec3 N, float hh, float k) { vec3 dx = dFdx(vW), dy = dFdy(vW); vec3 r1 = cross(dy, N), r2 = cross(N, dx); float det = dot(dx, r1); vec3 g = sign(det) * (dFdx(hh) * r1 + dFdy(hh) * r2); return normalize(abs(det) * N - k * g + 1e-9 * N); }
// uA1 = (bielizna, kobieta, rzeźba, koszulka), uA2 = (zarost, włosy na głowie, usta, połysk)
void main() {
  vec3 r0 = vR; float ax = abs(r0.x), px = length(fwidth(vR)), det = 1.0 - smoothstep(0.25, 1.0, px); bool tr = vG < 0.5; float arm = tr ? clamp(vG / 0.4, 0.0, 1.0) : 1.0;
  if (uA1.x < 0.5 && tr && ((uA1.y < 0.5 && r0.y > 64.0 && r0.y < 98.4 && ax < 27.0 && arm < 0.5) || r0.y < 10.8)) discard; // pod spodenkami i butami
  vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N; vec3 Ng = N;
  vec3 t = texture(uSk, vUV).rgb, tl = textureLod(uSk, vUV, 5.5).rgb; vec3 a = pow(t, vec3(2.2));
  vec4 nm = texture(uNm, vUV); { vec3 d = (nm.xyz * 2.0 - 1.0) * 0.8; N = normalize(N + (vC0 * d.x + vC1 * d.y + vC2 * d.z) * uA1.z); Ng = normalize(mix(Ng, N, 0.55)); }
  float lum = dot(t, vec3(0.3, 0.59, 0.11)), lh = lum - dot(textureLod(uSk, vUV, 2.5).rgb, vec3(0.3, 0.59, 0.11));
  if (det > 0.0) N = bump(N, lh * 1.6, 0.16 * det);
  { float k = det * (1.0 - smoothstep(0.05, 0.16, px)); if (k > 0.0) { vec3 q = r0 * 11.0; N = normalize(N + (vec3(ns(q), ns(q + 17.0), ns(q + 41.0)) - 0.5) * k * 0.16); } }
  a *= uTn; { float l = dot(a, vec3(0.3, 0.59, 0.11)); a = mix(a, l * vec3(1.32, 0.93, 0.76), 0.35 * (1.0 - step(150.0, r0.y))); a *= 0.5; } float face = smoothstep(148.0, 152.0, r0.y) * step(0.0, r0.z), lips = smoothstep(0.03, 0.09, t.r - t.g * 1.32) * step(154.0, r0.y) * step(r0.y, 159.5) * step(ax, 3.4) * step(9.0, r0.z);
  float rough = mix(0.56, 0.46, face), oil = smoothstep(166.0, 171.0, r0.y) * face * 0.06 + exp(-pow(ax / 1.3, 2.0)) * step(157.0, r0.y) * step(r0.y, 163.0) * 0.08 * face; rough -= oil; rough = mix(rough, 0.36, lips); a = mix(a, a * vec3(1.02, 0.86, 0.86), lips * uA2.z);
  // skóra głowy i zarost
  if (uA2.y > 0.01 && r0.y > 152.0) { vec3 hd = normalize(r0 - vec3(0.0, 164.5, 1.2)); float th = acos(clamp(hd.y, -1.0, 1.0)), aa = abs(atan(hd.x, hd.z)); float hl = aa < 0.8 ? mix(1.0, 1.1, aa / 0.8) : aa < 1.25 ? mix(1.1, 1.62, (aa - 0.8) / 0.45) : aa < 1.75 ? mix(1.62, 1.6, (aa - 1.25) / 0.5) : mix(1.6, 2.3, clamp((aa - 1.75) / 0.8, 0.0, 1.0));
    float hs = ns(r0 * vec3(26.0, 12.0, 26.0)), q = smoothstep(-0.05, 0.07, hl - th + 0.05 * (hs - 0.5)) * (1.0 - smoothstep(7.9, 8.4, ax) * step(r0.y, 166.0)); a = mix(a, uHc * (0.35 + 0.35 * hs) + a * 0.12, q * uA2.y); rough = mix(rough, 0.85, q); N = bump(N, hs * q, 0.05 * det); }
  if (uA2.x > 0.01 && r0.y > 147.0 && r0.y < 163.0 && r0.z > 0.5) { float bd = (1.0 - smoothstep(0.76, 1.06, length(vec2(ax / 7.4, (r0.y - 152.2) / 6.7)))) * smoothstep(1.0, 4.5, r0.z) * smoothstep(147.6, 150.6, r0.y), sb = smoothstep(5.6, 6.6, ax) * (1.0 - smoothstep(159.5, 163.0, r0.y)) * smoothstep(3.0, 4.2, r0.z) * (1.0 - smoothstep(5.0, 7.0, r0.z)) * step(152.0, r0.y); bd *= smoothstep(1.8, 4.0, r0.z);
    float ms = exp(-pow((r0.y - 158.35 + 0.05 * ax * ax * 0.6) / 0.6, 2.0)) * (1.0 - smoothstep(1.8, 3.9, ax)) * 0.95 * step(11.0, r0.z), lp = 1.0 - smoothstep(0.92, 1.12, length(vec2(ax / 2.85, (r0.y - 156.9) / 1.15)));
    float hf = smoothstep(0.1, 0.34, px), hs = ns(vec3(r0.x * 13.0, r0.y * 4.5, r0.z * 13.0)) * 0.6 + ns(r0 * vec3(27.0, 9.0, 27.0)) * 0.55; hs = mix(hs, 0.575, hf); float bb = clamp(max(max(bd, ms), sb) * (1.0 - lp), 0.0, 1.0); float cov = smoothstep(1.0 - uA2.x * 0.7, 1.75 - uA2.x * 0.62, bb * (0.35 + hs * 1.05)) * 0.92; a = mix(a, a * 0.72 + uHc * 0.2, bb * min(uA2.x * 1.4, 1.0) * 0.55); a = mix(a, uHc * (0.55 + 0.7 * hs), cov * min(1.0, uA2.x * 1.3)); rough = mix(rough, 0.75, cov); N = bump(N, hs * cov * bb, 0.12 * det); }
  // bielizna i stroje malowane na skórze: gładkie krawędzie z pozycji spoczynkowej
  float cl = 0.0, hem = 0.0, sea = 0.0, band = 0.0, dd = -1.0;
  if (tr && ax < 27.0 && arm < 0.95) { float bk = step(r0.z, 0.0);
    if (uA1.x > 0.5 || uA1.y > 0.5) { float lh0 = uA1.x > 0.5 ? mix(76.6, 80.2 + 0.16 * max(0.0, ax - 6.0), uA1.y) : 57.5; float top = mix(99.2, uA1.x > 0.5 ? 98.4 : 101.5, uA1.y) + 0.5 * bk; dd = min(top - r0.y, r0.y - lh0); if (r0.y > 50.0 && dd > -1.5) { band = smoothstep(-0.03 - px * 0.5, 0.03 + px * 0.5, r0.y - (top - 3.1)); sea = exp(-pow((ax - (3.0 + 0.17 * clamp(r0.y - 83.0, 0.0, 12.0))) / 0.09, 2.0)) * step(2.0, r0.z) * step(80.5, r0.y) * (1.0 - band) * (1.0 - uA1.y) + exp(-pow((r0.z - 0.4) / 0.09, 2.0)) * step(9.0, ax) * (1.0 - band); } }
    if (uA1.y > 0.5 && uA1.w < 0.5 && r0.y > 112.0) { float tp = mix(130.6 - 2.4 * (1.0 - smoothstep(0.0, 8.0, ax)), 129.5, bk) - 3.2 * smoothstep(12.0, 17.0, ax), cx = 9.6 + 0.10 * (r0.y - 130.0); float d1 = min(r0.y - 115.6, tp - r0.y), d2 = min(1.75 - abs(ax - cx), r0.y - 126.0); dd = max(dd, max(d1, d2)); band = max(band, smoothstep(0.03, -0.03, r0.y - 118.2)); }
    if (uA1.w > 0.5 && r0.y > 88.0 && r0.y < 152.0) { float d3 = min(min(r0.y - 92.0, 19.0 - ax + 0.3 * max(0.0, r0.y - 138.0)), mix(139.5 + 0.011 * ax * ax * ax, 146.5, bk) - r0.y + step(8.0, ax) * 20.0); if (d3 > dd) { dd = d3; band = 0.0; } }
    dd = min(dd, (0.42 - arm) * 9.0 + step(r0.y, 105.0) * 9.0); float fw = clamp(fwidth(dd), 1e-4, 0.35); cl = smoothstep(-fw, fw, dd); }
  if (cl > 0.0) { float wv = (ns(vec3(r0.xy * 9.0, r0.z * 9.0)) - 0.5), rib = 0.5 + 0.5 * sin(r0.y * 24.0); float far = smoothstep(0.05, 0.2, px);
    vec3 cc = uCl * (0.92 + 0.16 * ns(r0 * 1.3)) * (1.0 + 0.10 * wv * det) + 0.004; cc *= 1.0 - 0.42 * sea; cc = mix(cc, cc * 1.25 + 0.012, band * 0.55); cc *= 1.0 - 0.22 * band * (1.0 - rib) * (1.0 - far); hem = exp(-pow((dd - 0.55) / max(0.07, px * 0.9), 2.0)) * (1.0 - band) * min(1.0, 0.09 / max(px, 0.09)); cc *= 1.0 - 0.35 * hem; cc *= 0.72 + 0.28 * smoothstep(0.0, 0.18, dd);
    vec3 Nc = normalize(mix(N, normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0), 0.8)); Nc = bump(Nc, smoothstep(-0.25, 0.25, dd) * 0.22 + band * rib * 0.03 * (1.0 - far) - sea * 0.05 - hem * 0.05, 0.9); a = mix(a, cc, cl); N = normalize(mix(N, Nc, cl)); rough = mix(rough, 0.78, cl); }
  else if (dd > -1.4 && uA1.x + uA1.y > 0.5) a *= 1.0 - 0.32 * max(0.0, exp(dd * 2.6) - 0.03); // cień przy krawędzi materiału
  // praca mięśni
  float pri = smoothstep(0.24, 0.5, vAct.x) * uHi, sec = smoothstep(0.22, 0.62, vAct.y) * uHi, st = smoothstep(0.22, 0.62, vAct.z) * uHi;
  if (pri + sec + st > 0.001) { float fib = 0.86 + 0.28 * ns(vec3(r0.x * 2.6, r0.y * 0.45, r0.z * 2.6)) * det, stripe = smoothstep(0.3, 0.7, abs(fract((r0.x * 0.55 + r0.y + r0.z * 0.35) / 3.2 - uTime * 0.45) * 2.0 - 1.0)); vec3 cp = uCp * uCp * 0.35 + uCp * 0.65; float lm = mix(clamp(dot(a, vec3(0.3, 0.59, 0.11)) / 0.36, 0.55, 1.4), 0.75, cl);
    a = mix(a, cp * lm * fib * 0.85, sec * 0.36); a = mix(a, cp * lm * fib, pri * 0.72); a = mix(a, mix(uCt * 0.3, uCt * 0.9, stripe), st * 0.8); }
  float sh = mix(1.0, shadowAt(vW, Ng, 1.0), 0.86), ao = mix(0.68, 1.0, smoothstep(-0.9, 0.5, N.y)) * mix(1.0, nm.a, 0.55 + 0.35 * min(uA1.z, 1.0)); if (tr) { ao *= 1.0 - 0.35 * smoothstep(6.0, 1.0, ax) * smoothstep(80.0, 76.0, r0.y) * step(60.0, r0.y); ao *= 1.0 - 0.3 * smoothstep(153.0, 150.0, r0.y) * smoothstep(145.0, 149.0, r0.y) * step(2.0, r0.z); }
  vec3 c, Vv = normalize(uEye - vW); if (dot(N, Vv) < 0.02) N = normalize(N + Vv * (0.03 - dot(N, Vv))); float NV = max(dot(N, Vv), 0.02);
  if (cl < 0.5) { // rozpraszanie podskórne: czerwień wnika najgłębiej i rozmywa cień
    vec3 L = uL1, nl3 = vec3(dot(mix(N, Ng, 0.7), L), dot(mix(N, Ng, 0.3), L), dot(N, L)), wr = vec3(0.42, 0.2, 0.13); vec3 d = max((nl3 + wr) / (1.0 + wr), 0.0); d *= d * (3.0 - 2.0 * min(d, 1.0)) * 0.3 + 0.7; vec3 s3 = vec3(pow(sh, 0.55), mix(sh, pow(sh, 0.75), 0.5), sh), a3 = pow(vec3(ao), vec3(0.7, 1.05, 1.15));
    c = a * KEY * d * s3; vec3 L2 = normalize(vec3(-0.55, 0.42, -0.72)), L3 = normalize(vec3(-0.75, 0.25, 0.6)); c += a * RIM * 0.55 * max((dot(N, L2) + 0.25) / 1.25, 0.0) * a3; c += a * vec3(0.62, 0.7, 0.85) * 0.34 * max((dot(Ng, L3) + 0.35) / 1.35, 0.0) * a3; c += a * envDif(mix(N, Ng, 0.6)) * AMB * 1.15 * a3;
    float r1 = clamp(rough, 0.3, 0.8), r2 = r1 * 0.62, NL = max(nl3.z, 0.0); vec3 H = normalize(L + Vv), H2 = normalize(L2 + Vv); float NH = max(dot(N, H), 0.0), F = 0.028 + 0.972 * pow(1.0 - max(dot(H, Vv), 0.0), 5.0), so = ao * ao, cav = clamp(1.0 + lh * 5.0, 0.4, 1.3);
    c += KEY * 2.0 * F * NL * sh * so * cav * uA2.w * (0.72 * ggx(NH, r1) * vis(NL, NV, r1) + 0.28 * ggx(NH, r2) * vis(NL, NV, r2)); float n2 = max(dot(N, L2), 0.0); c += RIM * 2.0 * 0.04 * n2 * ggx(max(dot(N, H2), 0.0), r1) * vis(n2, NV, r1) * so; c += envSpec(reflect(-Vv, N), r1) * envF(vec3(0.028), r1, NV) * AMB * so * cav * mix(0.45, 1.0, sh); c += a * vec3(0.5, 0.2, 0.13) * pow(1.0 - NV, 3.0) * 0.18; }
  else { c = lit(vW, N, a, rough, 0.0, 0.1, sh, ao) + (a * 0.5 + 0.004) * pow(1.0 - NV, 3.0) * 0.6; }
  c += uCp * pri * (0.012 + 0.05 * uPulse);
  o = vec4(outc(c), 1.0);
}`;
  const VS_HD = `#version 300 es
precision highp float; layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aUV; layout(location=3) in float aH;
uniform mat4 uB[21]; uniform mat4 uVP; out vec3 vW; out vec3 vN; out vec2 vUV; out vec3 vR; out vec3 vS;
void main() { mat4 m = uB[4] * aH + uB[2] * (1.0 - aH); vec4 w = m * vec4(aP, 1.0); vW = w.xyz; vN = mat3(m) * aN; vS = mat3(m) * (aP - vec3(0.0, 163.5, 1.5)); vUV = aUV; vR = aP; gl_Position = uVP * w; }`;
  const FS_HD = `#version 300 es
${COM}
in vec3 vW; in vec3 vN; in vec2 vUV; in vec3 vR; in vec3 vS; uniform sampler2D uTH; uniform float uK; uniform float uPass; uniform vec3 uHc; uniform vec4 uEyeC; out vec4 o;
void main() {
  vec4 t = texture(uTH, vUV); vec3 V = normalize(uEye - vW), N = normalize(vN), c; if (dot(N, V) < 0.0) N = -N; float al = t.a;
  if (uK > 0.5 && uK < 1.5) { // oko
    vec3 a = pow(t.rgb, vec3(2.2)); vec3 r = reflect(-V, N); float y = vR.y - uEyeC.y, lid = mix(0.38, 1.0, smoothstep(0.62, -0.1, y)) * mix(0.7, 1.0, smoothstep(-0.95, -0.4, y)), sh = mix(1.0, shadowAt(vW, N, 1.0), 0.5);
    float hl = KEY.r * 0.09 * ggx(max(dot(N, normalize(uL1 + V)), 0.0), 0.14) + 0.0; vec3 sp = (min(envL(r, 0.0), vec3(3.0)) * 0.03 + vec3(hl)) * lid;
    if (al < 0.5) { if (uPass < 1.5) discard; float s = clamp(dot(sp, vec3(0.33)), 0.0, 1.0); if (s < 0.01) discard; o = vec4(outc(sp / max(s, 0.05) * 0.9), s); return; }
    if (uPass > 1.5) discard; c = lit(vW, N, a * vec3(0.62, 0.58, 0.55), 0.45, 0.0, 0.3, sh, lid) * mix(0.75, 1.0, lid) + sp; o = vec4(outc(c), 1.0); return; }
  if (uK > 1.5) { al = clamp(al * (uK > 2.5 ? 1.1 : 1.0), 0.0, 1.0) * (uK > 2.5 ? 0.85 : 0.8); if (al < 0.03) discard; vec3 a = uK > 2.5 ? uHc * 0.55 + 0.002 : vec3(0.006); c = a * (KEY * 0.55 * mix(0.4, 1.0, shadowAt(vW, N, 1.0)) + envDif(N) * AMB); o = vec4(outc(c), al); return; }
  // włosy: pasma, połysk Kajiya-Kay, przejrzyste końcówki
  float w = fwidth(al); if (uPass < 0.5) { if (al < 0.42) discard; } else if (uPass < 1.5) { al = clamp((al - 0.5) / max(w, 0.0001) + 0.5, 0.0, 1.0); if (al < 0.5) discard; al = 1.0; } else { if (al > 0.6 || al < 0.035) discard; al = clamp(al * 1.25, 0.0, 1.0); }
  float lm = pow(dot(t.rgb, vec3(0.333)), 2.2), dp = smoothstep(0.0, 0.55, lm); vec3 a = uHc * (0.3 + 1.2 * lm); vec3 Ns = normalize(mix(N, normalize(vS), 0.55));
  vec3 dn = normalize(vec3(0.0, -1.0, 0.0) + vec3(vS.x, 0.0, vS.z) * 0.05); vec3 T = normalize(dn - Ns * dot(dn, Ns) + 1e-4); T = normalize(T - Ns * dot(T, Ns) * 0.7 + Ns * (lm - 0.5) * 0.35);
  float sh = shadowAt(vW, Ns, 1.0), NL = dot(Ns, uL1); vec3 H = normalize(uL1 + V); float th = dot(T, H), s1 = pow(sqrt(max(1.0 - th * th, 0.0)), 70.0), th2 = dot(normalize(T + Ns * 0.14), H), s2 = pow(sqrt(max(1.0 - th2 * th2, 0.0)), 22.0);
  float cr = mix(0.5, 1.0, smoothstep(153.0, 170.0, vR.y)); c = a * (KEY * max((NL + 0.35) / 1.35, 0.0) * mix(0.3, 1.0, sh) + envDif(Ns) * AMB * 1.1 * cr + RIM * 0.7 * max(dot(Ns, normalize(vec3(-0.55, 0.42, -0.72))), 0.0)) * mix(0.62, 1.0, dp);
  c += KEY * mix(0.25, 1.0, sh) * max(NL + 0.25, 0.0) * dp * (vec3(0.035) * s1 + (uHc * 0.55 + 0.004) * s2);
  o = vec4(outc(c), al);
}`;
  const FS_HDD = `#version 300 es
precision mediump float; in vec2 vUV; uniform sampler2D uTH; uniform float uK; out vec4 o; void main() { if (uK > 0.5 || texture(uTH, vUV).a < 0.45) discard; o = vec4(1.0); }`;
  // ---------- dane ----------
  let D = null, T0 = null, loadP = null;
  RL.load = () => loadP || (loadP = Promise.all([E3.getFile('real.bin').then((r) => r.arrayBuffer()), E3.getTex('env.webp'), E3.getTex('r_nm.webp').catch(() => null)]).then(([buf, env, nm]) => { const u = new Uint32Array(buf, 0, 2); if (u[0] !== 0x314c4552) throw new Error('Zły plik awatara'); const H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, u[1]))), o = 8 + u[1], a = (C, k, n) => new C(buf, o + k, n);
    D = { n: H.n, src: a(Uint16Array, H.src, H.n), pos: a(Float32Array, H.pos, H.n * 3), gr: a(Uint8Array, H.gr, H.n), bj: a(Uint8Array, H.bj, H.n * 4), bw: a(Uint8Array, H.bw, H.n * 4), mu: a(Uint8Array, H.mu, H.n * 4), nq: H.nq, q: a(Uint16Array, H.q, H.nq * 4), qt: a(Uint16Array, H.qt, H.nq * 4), qg: a(Uint8Array, H.qg, H.nq), uv: a(Uint16Array, H.uv, H.nt * 2), px: {}, env, nm };
    for (const k in H.px) { const p = H.px[k]; D.px[k] = { kind: p.kind, n: p.n, pos: a(Float32Array, p.pos, p.n * 3), uv: a(Float32Array, p.uv, p.n * 2), bi: a(Uint16Array, p.bi, p.n * 3), bw: a(Float32Array, p.bw, p.n * 3), idx: a(Uint16Array, p.idx, p.c) }; } T0 = topo(); return D; }).catch((e) => { loadP = null; throw e; }));
  // podział Catmulla-Clarka: raz liczona topologia, przy każdej sylwetce tylko pozycje
  function topo() {
    const sets = [[0, 2, 4], [0, 1, 3]].map((gs, si) => {
      const id = new Int32Array(D.n).fill(-1), S = new Map(), cv = []; const own = (v) => { if (id[v] >= 0) return id[v]; const k = D.src[v]; let i = S.get(k); if (i == null) { i = cv.length; S.set(k, i); cv.push(v); } return (id[v] = i); };
      const F = []; for (let f = 0; f < D.nq; f++) if (gs.includes(D.qg[f])) F.push(f); const nf = F.length, fv = new Int32Array(nf * 4); F.forEach((f, i) => { for (let k = 0; k < 4; k++) fv[i * 4 + k] = own(D.q[f * 4 + k]); });
      const nv = cv.length, E = new Map(), ev = [], ef = [], fe = new Int32Array(nf * 4), val = new Uint8Array(nv), bnd = [];
      for (let i = 0; i < nf; i++) for (let k = 0; k < 4; k++) { const a = fv[i * 4 + k], b = fv[i * 4 + (k + 1) % 4], h = a < b ? a * 65536 + b : b * 65536 + a; let e = E.get(h); if (e == null) { e = ev.length / 2; E.set(h, e); ev.push(a, b); ef.push(i, -1); } else ef[e * 2 + 1] = i; fe[i * 4 + k] = e; }
      const ne = ev.length / 2; for (let e = 0; e < ne; e++) { val[ev[e * 2]]++; val[ev[e * 2 + 1]]++; if (ef[e * 2 + 1] < 0) bnd.push(e); } const isB = new Uint8Array(nv); bnd.forEach((e) => { isB[ev[e * 2]] = isB[ev[e * 2 + 1]] = 1; });
      return { si, gs, F, nf, fv, nv, cv, ne, ev: Int32Array.from(ev), ef: Int32Array.from(ef), fe, val, bnd, isB, base: 0 };
    });
    // wierzchołki do rysowania
    const vs = [], vt = [], vi = [], vg = [], idx = []; const uvx = [], K = new Map(); const U = (t) => [D.uv[t * 2] / 65535, D.uv[t * 2 + 1] / 65535];
    const rv = (s, kind, i, uk, uvf, g) => { const h = s.si + '|' + kind + '|' + i + '|' + uk + '|' + g; let r = K.get(h); if (r == null) { r = vs.length; K.set(h, r); vs.push(s.si); vt.push(kind); vi.push(i); vg.push(g); const q = uvf(); uvx.push(q[0], q[1]); } return r; };
    sets.forEach((s) => s.F.forEach((f, i) => { const g = D.qg[f]; if (s.si === 1 && !g) return; const t = [0, 1, 2, 3].map((k) => D.qt[f * 4 + k]), uu = t.map(U), c = rv(s, 2, i, 0, () => [(uu[0][0] + uu[1][0] + uu[2][0] + uu[3][0]) / 4, (uu[0][1] + uu[1][1] + uu[2][1] + uu[3][1]) / 4], g);
      for (let k = 0; k < 4; k++) { const p = (k + 3) % 4, n = (k + 1) % 4, ed = (a, b) => (t[a] < t[b] ? t[a] * 65536 + t[b] : t[b] * 65536 + t[a]); const v = rv(s, 0, s.fv[i * 4 + k], t[k], () => uu[k], g), e1 = rv(s, 1, s.fe[i * 4 + k], ed(k, n), () => [(uu[k][0] + uu[n][0]) / 2, (uu[k][1] + uu[n][1]) / 2], g), e0 = rv(s, 1, s.fe[i * 4 + p], ed(p, k), () => [(uu[k][0] + uu[p][0]) / 2, (uu[k][1] + uu[p][1]) / 2], g); idx.push(v, e1, c, v, c, e0); } }));
    const n = vs.length, bj = new Float32Array(n * 4), bw = new Float32Array(n * 4), mu = new Float32Array(n * 4);
    for (let r = 0; r < n; r++) { const s = sets[vs[r]], i = vi[r], L = vt[r] === 0 ? [i] : vt[r] === 1 ? [s.ev[i * 2], s.ev[i * 2 + 1]] : [0, 1, 2, 3].map((k) => s.fv[i * 4 + k]), W = {}, MM = {}; for (const c of L) { const v = s.cv[c]; for (let k = 0; k < 4; k++) if (D.bw[v * 4 + k]) W[D.bj[v * 4 + k]] = (W[D.bj[v * 4 + k]] || 0) + D.bw[v * 4 + k]; for (let k = 0; k < 4; k += 2) if (D.mu[v * 4 + k + 1]) MM[D.mu[v * 4 + k]] = (MM[D.mu[v * 4 + k]] || 0) + D.mu[v * 4 + k + 1] / 255 / L.length; }
      const w = Object.entries(W).sort((a, b) => b[1] - a[1]).slice(0, 4), q = w.reduce((a, b) => a + b[1], 0) || 1; w.forEach(([b, x], k) => { bj[r * 4 + k] = +b; bw[r * 4 + k] = x / q; }); if (!w.length) bw[r * 4] = 1; const m = Object.entries(MM).sort((a, b) => b[1] - a[1]).slice(0, 2); m.forEach(([b, x], k) => { mu[r * 4 + k * 2] = +b; mu[r * 4 + k * 2 + 1] = Math.min(1, x); }); }
    const T = { sets, n, vs: Uint8Array.from(vs), vt: Uint8Array.from(vt), vi: Int32Array.from(vi), gr: Float32Array.from(vg, (g, r) => g + (g ? 0 : 0.4 * [6, 7, 8, 10, 11, 12].reduce((a, j) => { for (let k = 0; k < 4; k++) if (bj[r * 4 + k] === j) a += bw[r * 4 + k]; return a; }, 0))), uv: Float32Array.from(uvx), idx: Uint32Array.from(idx), bj, bw, mu, pt: new Float32Array(n) };
    const b = shape(T, D.pos); T.pos0 = b.pos; T.nor0 = b.nor; if (E3.SK && E3.SK.toeSplit) E3.SK.toeSplit(T.pos0, bj, bw, n, 1); return T;
  }
  function shape(T, P) { // P: pozycje siatki bazowej (n*3)
    const out = T.sets.map((s) => { const { nf, nv, ne, fv, ev, ef, val, isB, bnd, cv } = s, C = new Float32Array(nv * 3), Fp = new Float32Array(nf * 3), Ep = new Float32Array(ne * 3), Vp = new Float32Array(nv * 3), Fs = new Float32Array(nv * 3), Es = new Float32Array(nv * 3);
      for (let i = 0; i < nv; i++) for (let k = 0; k < 3; k++) C[i * 3 + k] = P[cv[i] * 3 + k];
      for (let i = 0; i < nf; i++) for (let k = 0; k < 3; k++) { const x = (C[fv[i * 4] * 3 + k] + C[fv[i * 4 + 1] * 3 + k] + C[fv[i * 4 + 2] * 3 + k] + C[fv[i * 4 + 3] * 3 + k]) / 4; Fp[i * 3 + k] = x; for (let q = 0; q < 4; q++) Fs[fv[i * 4 + q] * 3 + k] += x; }
      for (let e = 0; e < ne; e++) { const a = ev[e * 2], b = ev[e * 2 + 1], f = ef[e * 2], g = ef[e * 2 + 1]; for (let k = 0; k < 3; k++) { const m = (C[a * 3 + k] + C[b * 3 + k]) / 2; Es[a * 3 + k] += m; Es[b * 3 + k] += m; Ep[e * 3 + k] = g < 0 ? m : (m * 2 + Fp[f * 3 + k] + Fp[g * 3 + k]) / 4; } }
      for (let i = 0; i < nv; i++) { const n = val[i]; for (let k = 0; k < 3; k++) Vp[i * 3 + k] = isB[i] ? C[i * 3 + k] * 0.75 : (Fs[i * 3 + k] / n + 2 * Es[i * 3 + k] / n + (n - 3) * C[i * 3 + k]) / n; }
      for (const e of bnd) for (let k = 0; k < 3; k++) { Vp[ev[e * 2] * 3 + k] += C[ev[e * 2 + 1] * 3 + k] / 8; Vp[ev[e * 2 + 1] * 3 + k] += C[ev[e * 2] * 3 + k] / 8; }
      // normalne z podzielonych czworokątów
      const N = [new Float32Array(nv * 3), new Float32Array(ne * 3), new Float32Array(nf * 3)], fe = s.fe; const add = (A, i, n) => { A[i * 3] += n[0]; A[i * 3 + 1] += n[1]; A[i * 3 + 2] += n[2]; };
      for (let i = 0; i < nf; i++) for (let k = 0; k < 4; k++) { const v = fv[i * 4 + k] * 3, a = fe[i * 4 + k] * 3, b = fe[i * 4 + (k + 3) % 4] * 3, c = i * 3; const d1 = [Fp[c] - Vp[v], Fp[c + 1] - Vp[v + 1], Fp[c + 2] - Vp[v + 2]], d2 = [Ep[b] - Ep[a], Ep[b + 1] - Ep[a + 1], Ep[b + 2] - Ep[a + 2]], n = [d1[1] * d2[2] - d1[2] * d2[1], d1[2] * d2[0] - d1[0] * d2[2], d1[0] * d2[1] - d1[1] * d2[0]]; add(N[0], v / 3, n); add(N[1], a / 3, n); add(N[1], b / 3, n); add(N[2], i, n); }
      return { p: [Vp, Ep, Fp], N }; });
    const n = T.n, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); for (let r = 0; r < n; r++) { const o = out[T.vs[r]], a = o.p[T.vt[r]], b = o.N[T.vt[r]], i = T.vi[r] * 3, l = Math.hypot(b[i], b[i + 1], b[i + 2]) || 1; for (let k = 0; k < 3; k++) { pos[r * 3 + k] = a[i + k]; nor[r * 3 + k] = b[i + k] / l; } } return { pos, nor };
  }
  // ---------- sylwetka i wygląd ----------
  const HSTY = { short: 'short02', crop: 'short04', quiff: 'short01', side: 'short03', buzz: '', bald: '', bob: 'bob02', bob2: 'toigo_curled_under_bob', long: 'long01', pony: 'ponytail01', braid: 'braid01', bun: 'rehmanpolanski_hair_bun_brown', afro: 'afro01' };
  RL.STY = HSTY; const tex = {};
  function texOf(R, f, srgb) { const k = f; void srgb; R._rt = R._rt || {}; if (R._rt[k]) return R._rt[k]; return (R._rt[k] = (tex[f] || (tex[f] = E3.getTex(f))).then((im) => up(R, im))); }
  function up(R, im) { const gl = R.gl, t = gl.createTexture(), an = gl.getExtension('EXT_texture_filter_anisotropic'); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8); return t; }
  const SKN = [['c', [1.06, 1.04, 1.04]], ['c', [1, 1, 1]], ['c', [0.86, 0.78, 0.72]], ['a', [0.8, 0.7, 0.6]], ['a', [0.56, 0.44, 0.36]], ['b', [1.15, 1.35, 1.45]], ['b', [0.72, 0.82, 0.92]]], EYE = ['brown', 'brownlight', 'green', 'blue', 'grey'];
  RL.apply = async function (R, sol, p) { // sol z AV.solve: sol.P to pozycje siatki MakeHuman
    await RL.load(); R._ra = [sol, p]; const Z = E3.AV.D(), f = sol.fem, P = new Float32Array(D.n * 3), dl = Float32Array.from(sol.P);
    tweak(Z, dl, f, Object.assign({ bf0: sol.bf }, p)); for (let i = 0; i < D.n; i++) for (let k = 0; k < 3; k++) P[i * 3 + k] = D.pos[i * 3 + k] + dl[D.src[i] * 3 + k];
    if (f) { // biust pod topem bez wystających szczegółów
      if (!D.bz) { const S = new Map(); for (let i = 0; i < D.n; i++) if (!D.gr[i]) { const x = Math.abs(D.pos[i * 3]), y = D.pos[i * 3 + 1]; if (x > 3 && x < 15.5 && y > 115 && y < 137 && D.pos[i * 3 + 2] > 5) S.set(i, new Set()); } for (let q = 0; q < D.nq; q++) for (let k = 0; k < 4; k++) { const a = D.q[q * 4 + k], b = D.q[q * 4 + (k + 1) % 4], c = D.q[q * 4 + (k + 3) % 4]; if (S.has(a)) { S.get(a).add(b); S.get(a).add(c); } } D.bz = [...S].map(([i, s]) => [i, [...s]]); }
      for (let it = 0; it < 9; it++) { const o = D.bz.map(([i, s]) => [0, 1, 2].map((k) => s.reduce((a, j) => a + P[j * 3 + k], 0) / s.length)); const c = [[0, 0, -1e9], [0, 0, -1e9]]; D.bz.forEach(([i]) => { const s = P[i * 3] > 0 ? 0 : 1; if (P[i * 3 + 2] > c[s][2]) c[s] = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]; }); D.bz.forEach(([i], j) => { const q = c[P[i * 3] > 0 ? 0 : 1], d = Math.hypot(P[i * 3] - q[0], P[i * 3 + 1] - q[1], P[i * 3 + 2] - q[2]), w = 0.7 * (1 - sm(2.2, 4.5, d)); if (w) for (let k = 0; k < 3; k++) P[i * 3 + k] += (o[j][k] - P[i * 3 + k]) * w; }); } }
    const sh = shape(T0, P), n = T0.n, b = { pos: sh.pos, nor: sh.nor, bj: T0.bj, bw: T0.bw, mu: T0.mu, gr: T0.gr, pt: T0.pt, uv: T0.uv, nor0: T0.nor0, pos0: sh.pos, idx: T0.idx, core: null }; b.core = E3.CT.cores(b.pos, b.bj, b.bw, n, 1);
    const st = p.style || (f ? 'bob2' : 'short'), hs = HSTY[st] == null ? HSTY.short : HSTY[st], bald = st === 'bald'; const [race, tn] = SKN[p.skin == null ? 1 : p.skin] || SKN[1], old = (p.age || 25) >= 55 && race === 'c';
    const skin = 'r_' + (f ? 'f' : 'm') + (old ? 'o' : race) + (bald && !f ? '0' : '') + '.webp', brow = f ? [5, 3, 4, 2][p.brow || 0] : [9, 1, 8, 10][p.brow || 0];
    const parts = [['eyes', 1, 'r_eye_' + (EYE[p.eyes || 0] || 'brown')], [f ? 'lashf' : 'lash', 2, f ? 'r_lashf' : 'r_lash'], ['brow' + brow, 3, 'r_brow' + brow]]; if (hs) parts.push(['h_' + hs, 0, 'r_h_' + hs]);
    const [ts, ...tp] = await Promise.all([texOf(R, skin), ...parts.map((x) => texOf(R, x[2] + '.webp'))]);
    const mk = ([name, kind], j) => { const q = D.px[name], pos = new Float32Array(q.n * 3), h = new Float32Array(q.n).fill(1); for (let i = 0; i < q.n; i++) { for (let k = 0; k < 3; k++) { let d = 0; for (let c = 0; c < 3; c++) d += dl[q.bi[i * 3 + c] * 3 + k] * q.bw[i * 3 + c]; pos[i * 3 + k] = q.pos[i * 3 + k] + d; } if (kind === 0) h[i] = name === 'h_ponytail01' ? 1 : 0.35 + 0.65 * sm(141, 154, pos[i * 3 + 1]); } const nor = nrm(pos, q.idx); return { kind, tex: tp[j], vao: R._vao([[pos, 3], [nor, 3], [q.uv, 2], [h, 1]], q.idx), c: q.idx.length, type: R.gl.UNSIGNED_SHORT }; };
    const old2 = R.real, gl = R.gl; const Rr = { vao: R._bodyVao(b), count: b.idx.length, skin: ts, parts: parts.map(mk), tn, spec: race === 'b' ? 0.85 : 1 }; if (!R._env) R._env = up(R, D.env); if (!R._nm && D.nm) R._nm = up(R, D.nm);
    R.real = Rr; if (old2) [old2.vao, ...old2.parts.map((x) => x.vao)].forEach((v) => { v._bufs.forEach((x) => gl.deleteBuffer(x)); gl.deleteVertexArray(v); }); return Rr;
  };
  // drobne korekty kształtu ponad targety: usta, brwi, węższe barki (rękę przesuwa tylko u nasady, łokieć zostaje), gładki biust pod topem
  function tweak(Z, dl, f, p) {
    const g = (a, s) => Math.exp(-((a / s) ** 2)), J = E3.SK.REST, IX = E3.SK.IX, a = J[IX.shL], e = J[IX.elL], nar = (f ? 2.1 : 0) - (p.shoulder || 0) * 1.6, ap = [[-1e9, 0], [-1e9, 0]], q = (i, k) => Z.pos[i * 3 + k] + dl[i * 3 + k];
    for (let i = 0; i < Z.n; i++) { const x = Z.pos[i * 3], y = Z.pos[i * 3 + 1], z = Z.pos[i * 3 + 2], ax = Math.abs(x);
      if (y > 152 && y < 161 && z > 8) dl[i * 3 + 1] += (f ? 0.32 : 0.18) * g(ax - 2.75, 0.85) * g(y - 156.4, 1.0);
      if (f && y > 161.5 && y < 169 && z > 6) { dl[i * 3 + 1] += 0.3 * g(ax - 1.4, 1.5) * g(y - 164.6, 1.4) + 0.06 * g(ax - 3.1, 1.4) * g(y - 163.7, 0.6); }
      if (nar && y > 112 && y < 152 && ax > 9) { const u = Math.max(0, Math.min(1, ((ax - a[0]) * (e[0] - a[0]) + (y - a[1]) * (e[1] - a[1])) / ((e[0] - a[0]) ** 2 + (e[1] - a[1]) ** 2))); dl[i * 3] -= Math.sign(x) * nar * sm(9, 17, ax) * (1 - sm(0.15, 1, u)) * sm(112, 128, y + (ax > 19 ? 20 : 0)); }
      { const px = x - Math.sign(x) * a[0], vx = Math.sign(x) * (e[0] - a[0]), vy = e[1] - a[1], vz = e[2] - a[2], wy = y - a[1], wz = z - a[2], L2 = vx * vx + vy * vy + vz * vz, u = (px * vx + wy * vy + wz * vz) / L2, sl = (f ? 0.09 : 0.02) + 0.17 * sm(24, 38, p.bf0 || 0); // szczuplejsze ramiona u nasady
        if (ax > 15 && y > 105 && u > -0.12 && u < 0.95) { const w = sl * sm(15, 20, ax) * (1 - sm(0.6, 0.95, u)) * sm(-0.12, 0.1, u); for (let k = 0; k < 3; k++) { const ax0 = [Math.sign(x) * a[0] + vx * u, a[1] + vy * u, a[2] + vz * u][k]; dl[i * 3 + k] -= (q(i, k) - ax0) * w; } } }
      if (f && ax > 4 && ax < 14 && y > 112 && y < 136) { const s = x > 0 ? 0 : 1; if (q(i, 2) > ap[s][0]) ap[s] = [q(i, 2), i]; } }
    if (f) for (const [, i0] of ap) { const c = [q(i0, 0), q(i0, 1), q(i0, 2)]; for (let i = 0; i < Z.n; i++) { const d = Math.hypot(q(i, 0) - c[0], q(i, 1) - c[1], q(i, 2) - c[2]); if (d < 4) dl[i * 3 + 2] -= 0.3 * g(d, 1.6); } }
  }
  function nrm(pos, idx) { const N = new Float32Array(pos.length), W = new Map(), rep = new Int32Array(pos.length / 3); for (let i = 0; i < rep.length; i++) { const k = Math.round(pos[i * 3] * 300) + ',' + Math.round(pos[i * 3 + 1] * 300) + ',' + Math.round(pos[i * 3 + 2] * 300); if (!W.has(k)) W.set(k, i); rep[i] = W.get(k); } for (let t = 0; t < idx.length; t += 3) { const [a, b, c] = [idx[t] * 3, idx[t + 1] * 3, idx[t + 2] * 3], x1 = pos[b] - pos[a], y1 = pos[b + 1] - pos[a + 1], z1 = pos[b + 2] - pos[a + 2], x2 = pos[c] - pos[a], y2 = pos[c + 1] - pos[a + 1], z2 = pos[c + 2] - pos[a + 2], n = [y1 * z2 - z1 * y2, z1 * x2 - x1 * z2, x1 * y2 - y1 * x2]; for (const v of [a, b, c]) { const r = rep[v / 3] * 3; N[r] += n[0]; N[r + 1] += n[1]; N[r + 2] += n[2]; } } for (let i = 0; i < rep.length; i++) { const r = rep[i] * 3, l = Math.hypot(N[r], N[r + 1], N[r + 2]) || 1; if (r !== i * 3) { N[i * 3] = N[r] / l; N[i * 3 + 1] = N[r + 1] / l; N[i * 3 + 2] = N[r + 2] / l; } } for (let i = 0; i < rep.length; i++) if (rep[i] === i) { const l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1; for (let k = 0; k < 3; k++) N[i * 3 + k] /= l; } return N; }
  RL.off = (R) => { R.real = null; };
  RL.lost = (R) => { R._rt = null; R._env = null; R._nm = null; R.real = null; R._rp = null; };
  // ---------- rysowanie ----------
  RL.draw = function (R, scene, f, depth) {
    const gl = R.gl, X = R.real, lk = R.look; if (!X || !lk) return; const hl = lk.hair[0] * 0.3 + lk.hair[1] * 0.59 + lk.hair[2] * 0.11, hc = lk.hair.map((x) => x * (1 - 0.62 * sm(0.03, 0.4, hl))); if (!R._rp) R._rp = { skin: R._prog(E3.GLSL.VS_BODY, FS_SKIN), hd: R._prog(VS_HD, FS_HD), hdd: R._prog(VS_HD, FS_HDD) }; const S = R._rp;
    const bind = (u, unit, t) => { if (!u) return; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u, unit); };
    const pr = depth ? R.P.bodyD : S.skin, u = pr.u; R._bodyUni(pr, scene, f); if (u.uWear) gl.uniform1f(u.uWear, 0);
    if (!depth) { gl.uniform4f(u.uA1, scene.wear ? 1 : 0, lk.fem, lk.def, lk.tank); gl.uniform4f(u.uA2, lk.beard, lk.style === 'buzz' ? 0.86 : 0, lk.fem ? 0.8 : 0, X.spec); gl.uniform3fv(u.uTn, X.tn); gl.uniform3fv(u.uCl, lk.cloth); gl.uniform3fv(u.uHc, hc); bind(u.uSk, 1, X.skin); bind(u.uEnv, 2, R._env); if (u.uNm) bind(u.uNm, 3, R._nm || R._flat()); gl.activeTexture(gl.TEXTURE0); }
    gl.bindVertexArray(X.vao); gl.drawElements(gl.TRIANGLES, X.count, gl.UNSIGNED_INT, 0);
    const h = depth ? S.hdd : S.hd, w = h.u; gl.useProgram(h.p); if (!depth) R._common(h, f); else gl.uniformMatrix4fv(w.uVP, false, f.vp); gl.uniformMatrix4fv(w.uB, false, scene.bones); if (!depth) { bind(w.uEnv, 2, R._env); gl.uniform4f(w.uEyeC, 0, 163.3, 0, 0); }
    const go = (p, pass) => { gl.uniform1f(w.uK, p.kind); if (w.uPass) gl.uniform1f(w.uPass, pass); if (w.uHc) gl.uniform3fv(w.uHc, hc); bind(w.uTH, 1, p.tex); gl.bindVertexArray(p.vao); gl.drawElements(gl.TRIANGLES, p.c, p.type, 0); };
    if (depth) { X.parts.forEach((p) => { if (!p.kind) go(p, 0); }); gl.activeTexture(gl.TEXTURE0); return; }
    X.parts.forEach((p) => { if (p.kind === 1) go(p, 1); }); X.parts.forEach((p) => { if (!p.kind) go(p, 1); });
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); X.parts.forEach((p) => { if (p.kind) go(p, 2); }); X.parts.forEach((p) => { if (!p.kind) go(p, 2); }); gl.depthMask(true); gl.disable(gl.BLEND); gl.activeTexture(gl.TEXTURE0);
  };
})();

;
// ---- view.js ----
// E3 — przeglądarka 3D: wspólny renderer, kamera orbitalna, odtwarzanie, fazy ruchu, miniatury.
(function () {
  'use strict';
  const { V } = E3; const D2R = Math.PI / 180;
  const lin = (h) => E3.Renderer.lin(h);

  // ---------- wspólny renderer (jeden kontekst WebGL) ----------
  let R = null, readyP = null;
  const IDB = { db: null };
  function idb() {
    return new Promise((res) => {
      if (IDB.db) return res(IDB.db);
      try {
        const rq = indexedDB.open('e3cache', 1);
        rq.onupgradeneeded = () => rq.result.createObjectStore('kv');
        rq.onsuccess = () => { IDB.db = rq.result; res(IDB.db); };
        rq.onerror = () => res(null);
      } catch (e) { res(null); }
    });
  }
  const idbGet = (k) => idb().then((db) => new Promise((res) => { if (!db) return res(null); try { const r = db.transaction('kv').objectStore('kv').get(k); r.onsuccess = () => res(r.result || null); r.onerror = () => res(null); } catch (e) { res(null); } }));
  const idbPut = (k, v) => idb().then((db) => { if (!db) return; try { db.transaction('kv', 'readwrite').objectStore('kv').put(v, k); } catch (e) { } });
  function buildBody() { return E3.loadBody(); }
  E3.ready = function () {
    if (readyP) return readyP;
    const start = (K, body) => {
      const cv = document.createElement('canvas'); cv.className = 'e3v-cv';
      const r = new K(cv, { body }); const er = r.gl.getError(); if (er === r.gl.OUT_OF_MEMORY) throw new Error('za mało pamięci'); return r;
    };
    readyP = buildBody().then((body) => { const r = start(E3.Renderer, body); E3.MODE = 'HD'; return r; }).catch((e) => {
      E3.ERR = String((e && e.message) || e).slice(0, 160); // zapasowo prostsza postać
      return E3.CLASSIC.loadBody((E3.BODY_CLASSIC || 'body.bin') + (E3.BODY_Q || '')).then((body) => { const r = start(E3.CLASSIC.Renderer, body); E3.MODE = 'prosta'; return r; });
    }).then((r0) => {
      R = r0;
      R.onrestore = () => { VIEWERS.forEach((v) => { v.camS = null; v._kick(true); }); };
      E3.R = R; return E3.onReady ? Promise.resolve(E3.onReady(R)).then(() => R, () => R) : R;
    });
    readyP.catch(() => { readyP = null; });
    return readyP;
  };
  E3.ok = function () { try { const c = document.createElement('canvas'); return !!(window.WebGL2RenderingContext && c.getContext('webgl2')); } catch (e) { return false; } };
  // ---------- rejestr przeglądarek (jeden wspólny canvas) ----------
  const VIEWERS = new Set(); let ACTIVE = null;
  document.addEventListener('visibilitychange', () => { if (!document.hidden) VIEWERS.forEach((v) => v._kick()); });
  E3.active = () => ACTIVE;

  // ---------- kadrowanie ----------
  function camBasis(yaw, pitch) {
    const yr = yaw * D2R, pr = pitch * D2R;
    const f = [Math.sin(yr) * Math.cos(pr), Math.sin(pr), Math.cos(yr) * Math.cos(pr)];
    const r = V.norm(V.cross([0, 1, 0], f)); const u = V.cross(f, r);
    return { f, r, u };
  }
  // band: [ułamek zajęty u góry, ułamek zajęty u dołu] przez nakładki — scena mieści się między nimi
  function fit(pts, yaw, pitch, fov, asp, margin, band) {
    const { f, r, u } = camBasis(yaw, pitch);
    let mnx = 1e9, mxx = -1e9, mny = 1e9, mxy = -1e9, sz = 0;
    for (const p of pts) { const x = V.dot(p, r), y = V.dot(p, u); mnx = Math.min(mnx, x); mxx = Math.max(mxx, x); mny = Math.min(mny, y); mxy = Math.max(mxy, y); sz += V.dot(p, f); }
    const cx = (mnx + mxx) / 2, cy = (mny + mxy) / 2, cz = sz / pts.length;
    const tgt = V.add(V.add(V.mul(r, cx), V.mul(u, cy)), V.mul(f, cz));
    const tvAll = Math.tan(fov / 2 * D2R), top = band ? band[0] : 0, bot = band ? band[1] : 0;
    const tv = tvAll * (1 - top - bot), th = tvAll * asp;
    let d = 0;
    for (const p of pts) {
      const q = V.sub(p, tgt); const z = V.dot(q, f), x = Math.abs(V.dot(q, r)), y = Math.abs(V.dot(q, u));
      d = Math.max(d, z + x * (1 + margin) / th, z + y * (1 + margin) / tv);
    }
    return { tgt: band ? V.add(tgt, V.mul(u, -(bot - top) * tvAll * d)) : tgt, dist: d, mid: tgt };
  }
  function clipPoints(clip, gm, pm) {
    gm = gm == null ? 36 : gm; pm = pm == null ? 70 : pm; // zapas wokół ciała: sprzęt stały / przybory w ruchu
    const pts = []; const tmp = {}; const n = 16; const boxes = [];
    for (let i = 0; i < n; i++) {
      const fr = E3.ANIM.frame(R, clip, clip.dur * i / n, tmp); const s = fr.sol, SK = E3.SK;
      [SK.IX.pelvis, SK.IX.chest, SK.IX.shL, SK.IX.shR, SK.IX.elL, SK.IX.elR, SK.IX.wrL, SK.IX.wrR, SK.IX.hipL, SK.IX.hipR, SK.IX.knL, SK.IX.knR, SK.IX.anL, SK.IX.anR].forEach((j) => pts.push(s.P[j]));
      pts.push(SK.at(s, 'head', [0, 176, 0]), SK.at(s, 'head', [0, 160, 10]), SK.at(s, 'head', [0, 165, -10]));
      for (const k of ['L', 'R']) { if (s.hand[k]) pts.push(V.add(s.hand[k].c, V.mul(s.hand[k].F, 4))); if (s.foot[k]) { pts.push(s.foot[k].ball); pts.push(V.add(s.foot[k].A, V.sub(s.foot[k].A, s.foot[k].ball))); } }
      for (const it of fr.items) {
        const moving = !!it.prop;
        if (!moving && i > 0) continue; // sprzęt stały wystarczy raz
        if (!it.mesh || !it.mesh.mn || it.mesh === R.unitCyl || it.mesh === R.unitSph) continue;
        boxes.push({ a: it.mesh.mn, b: it.mesh.mx, m: Array.from(it.m), k: moving ? pm : gm });
      }
    }
    const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
    for (const p of pts) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], p[k]); mx[k] = Math.max(mx[k], p[k]); }
    for (const bx of boxes) {
      for (let c = 0; c < 8; c++) {
        const p = E3.M.xf(bx.m, [c & 1 ? bx.b[0] : bx.a[0], c & 2 ? bx.b[1] : bx.a[1], c & 4 ? bx.b[2] : bx.a[2]]);
        pts.push([Math.max(mn[0] - bx.k, Math.min(mx[0] + bx.k, p[0])), Math.max(0, Math.min(mx[1] + bx.k, p[1])), Math.max(mn[2] - bx.k, Math.min(mx[2] + bx.k, p[2]))]);
      }
    }
    return pts;
  }

  // ---------- style ----------
  const CSS = `
.e3v{position:relative;border-radius:22px;overflow:hidden;background:#050608;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;touch-action:pan-y;isolation:isolate}
.e3v.av .e3v-top,.e3v.av .e3v-bot,.e3v.av .e3v-hint{display:none}
.e3v-stage{position:absolute;inset:0;touch-action:pan-y}
.e3v-stage canvas{width:100%;height:100%;display:block}
.e3v-load{position:absolute;inset:0;pointer-events:none;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:10px;color:#A3AAB8;font:600 13px -apple-system,system-ui,sans-serif;transition:opacity .4s}
.e3v-load i{width:26px;height:26px;border-radius:50%;border:2.5px solid rgba(255,255,255,.12);border-top-color:#4D7CFF;animation:e3spin .8s linear infinite}
@keyframes e3spin{to{transform:rotate(360deg)}}
.e3v-top{position:absolute;left:10px;right:10px;top:10px;display:flex;justify-content:space-between;align-items:flex-start;gap:8px;pointer-events:none}
.e3v-views{display:flex;gap:2px;padding:3px;border-radius:12px;background:rgba(16,18,23,.72);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);pointer-events:auto;border:1px solid rgba(255,255,255,.07)}
.e3v-views button{border:0;background:transparent;color:#A3AAB8;font:600 12px -apple-system,system-ui,sans-serif;padding:6px 9px;border-radius:9px;cursor:pointer}
.e3v-views button.on{background:rgba(255,255,255,.12);color:#F4F5F8}
.e3v-legend{display:flex;flex-direction:column;gap:4px;font:600 11px -apple-system,system-ui,sans-serif;color:#A3AAB8;padding:7px 9px;border-radius:12px;background:rgba(16,18,23,.6);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.06)}
.e3v-legend span{display:flex;align-items:center;gap:6px;white-space:nowrap}
.e3v-legend b{width:9px;height:9px;border-radius:3px;display:inline-block}
.e3v-bot{position:absolute;left:10px;right:10px;bottom:10px;display:flex;flex-direction:column;gap:8px;pointer-events:none}
.e3v-cue{align-self:center;max-width:100%;text-align:center;color:#F4F5F8;font:600 14px/1.3 -apple-system,system-ui,sans-serif;padding:8px 13px;border-radius:14px;background:rgba(16,18,23,.72);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.07);transition:opacity .25s,transform .25s}
.e3v-cue.fade{opacity:0;transform:translateY(4px)}
.e3v-row{display:flex;align-items:center;gap:8px;pointer-events:auto}
.e3v-btn{flex:none;width:36px;height:36px;border-radius:12px;border:1px solid rgba(255,255,255,.08);background:rgba(16,18,23,.72);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);color:#F4F5F8;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0}
.e3v-btn svg{width:17px;height:17px}
.e3v-btn.txt{width:auto;padding:0 10px;font:700 12px -apple-system,system-ui,sans-serif}
.e3v-btn.off{color:#6C7382}
.e3v-tl{touch-action:none;flex:1;height:36px;border-radius:12px;background:rgba(16,18,23,.72);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.07);position:relative;overflow:hidden;cursor:pointer}
.e3v-tl .seg{position:absolute;top:13px;height:10px;border-radius:5px}
.e3v-tl .ph{position:absolute;top:7px;bottom:7px;width:3px;border-radius:2px;background:#fff;box-shadow:0 0 8px rgba(255,255,255,.6);transform:translateX(-1.5px)}
.e3v-hint{position:absolute;left:50%;top:46%;transform:translate(-50%,-50%);color:#F4F5F8;font:600 12px -apple-system,system-ui,sans-serif;padding:7px 11px;border-radius:12px;background:rgba(16,18,23,.6);pointer-events:none;transition:opacity .6s;display:flex;gap:6px;align-items:center}
`;
  let cssDone = false;
  function injectCSS() { if (cssDone) return; cssDone = true; const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); }
  const ICON = {
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="5.5" y="4" width="4.5" height="16" rx="1.4"/><rect x="14" y="4" width="4.5" height="16" rx="1.4"/></svg>',
    mus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 15c2-6 5-9 9-9 3 0 5 2 5 4s-2 3-4 3c-1.5 0-2.5-1-2.5-1"/><path d="M5 15c1 3 4 5 8 5 3 0 5-1 6-3"/></svg>',
    rot: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M20 12a8 8 0 1 1-2.3-5.7"/><path d="M20 4v5h-5"/></svg>'
  };
  // ---------- przeglądarka ----------
  function Viewer(el, opt) {
    injectCSS(); opt = opt || {};
    this.el = el; this.opt = opt; el.classList.add('e3v'); if (opt.av) el.classList.add('av');
    el.innerHTML = `<div class="e3v-stage"></div><div class="e3v-load"><i></i><span>Przygotowuję model 3D…</span></div>
      <div class="e3v-top"><div class="e3v-views"><button data-v="def" class="on">Skos</button><button data-v="front">Przód</button><button data-v="side">Bok</button><button data-v="back">Tył</button></div>
      <div class="e3v-legend"></div></div>
      <div class="e3v-hint" style="opacity:0">${ICON.rot.replace('<svg', '<svg width="15" height="15"')}Przeciągnij, aby obrócić</div>
      <div class="e3v-bot"><div class="e3v-cue fade">&nbsp;</div>
      <div class="e3v-row"><button class="e3v-btn" data-a="play" aria-label="Odtwarzaj">${ICON.pause}</button><div class="e3v-tl"></div>
      <button class="e3v-btn txt" data-a="speed">1×</button><button class="e3v-btn" data-a="mus" aria-label="Mięśnie">${ICON.mus}</button></div></div>`;
    this.stage = el.querySelector('.e3v-stage'); this.cueEl = el.querySelector('.e3v-cue'); this.tl = el.querySelector('.e3v-tl'); this.hint = el.querySelector('.e3v-hint');
    this.playing = opt.autoplay !== false; this.speed = 1; this.hi = 1; this.t = 0; this.yaw = 30; this.pitch = 10; this.zoom = 1; this.view = 'def';
    this.camA = null; this.scene = {}; this.visible = true; this.lastCue = '';
    this._bind();
    this.io = 'IntersectionObserver' in window ? new IntersectionObserver((en) => { this.visible = en[0].isIntersecting; if (this.visible) this._kick(); }) : null;
    if (this.io) this.io.observe(el);
    this.ro = 'ResizeObserver' in window ? new ResizeObserver(() => this._kick(true)) : null;
    if (this.ro) this.ro.observe(el);
    VIEWERS.add(this);
  }
  // obraz zastępczy (miniatura), widoczny gdy wspólny canvas jest w innej przeglądarce
  Viewer.prototype.poster = function (url) { this.stage.style.backgroundImage = url ? `url("${url}")` : ''; };
  Viewer.prototype.owns = function () { return !!(R && R.canvas.parentNode === this.stage); };
  // przejęcie wspólnego canvasu (np. po zamknięciu arkusza nad treningiem)
  Viewer.prototype.activate = function () {
    if (!this.ex) return Promise.resolve();
    if (this.owns()) { ACTIVE = this; this._kick(true); return Promise.resolve(); }
    return this.set(this.ex, true);
  };
  Viewer.prototype.destroy = function () {
    if (this.io) this.io.disconnect(); if (this.ro) this.ro.disconnect();
    if (this.raf) cancelAnimationFrame(this.raf); this.raf = 0; this.clip = null;
    VIEWERS.delete(this); this.dead = true;
    if (R && R.canvas.parentNode === this.stage) this.stage.removeChild(R.canvas);
    if (ACTIVE === this) ACTIVE = null;
  };
  Viewer.prototype._bind = function () {
    const el = this.el;
    el.querySelectorAll('.e3v-views button').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); this.setView(b.dataset.v); }));
    el.querySelector('[data-a=play]').addEventListener('click', (e) => { e.stopPropagation(); this.toggle(); });
    el.querySelector('[data-a=speed]').addEventListener('click', (e) => { e.stopPropagation(); this.speed = this.speed === 1 ? 0.5 : (this.speed === 0.5 ? 0.25 : 1); e.currentTarget.textContent = this.speed === 1 ? '1×' : (this.speed === 0.5 ? '½×' : '¼×'); this._kick(); });
    el.querySelector('[data-a=mus]').addEventListener('click', (e) => { e.stopPropagation(); this.hi = this.hi ? 0 : 1; e.currentTarget.classList.toggle('off', !this.hi); this._kick(); });
    this.tl.addEventListener('pointerdown', (e) => { e.stopPropagation(); this._seek(e); this.tl.setPointerCapture(e.pointerId); this.seeking = true; });
    this.tl.addEventListener('pointermove', (e) => { if (this.seeking) this._seek(e); });
    const stopSeek = () => { if (this.seeking) { this.seeking = false; this._kick(); } };
    this.tl.addEventListener('pointerup', stopSeek); this.tl.addEventListener('pointercancel', stopSeek); this.tl.addEventListener('lostpointercapture', stopSeek);
    // obracanie i przybliżanie
    const pts = new Map(); let last = null, pinch0 = null, tap = 0;
    this.stage.addEventListener('pointerdown', (e) => {
      pts.set(e.pointerId, [e.clientX, e.clientY]); this.stage.setPointerCapture(e.pointerId);
      if (pts.size === 1) { last = [e.clientX, e.clientY]; const now = Date.now(); if (now - tap < 300) this.setView(this.view); tap = now; }
      if (pts.size === 2) { const a = [...pts.values()]; pinch0 = { d: Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]), z: this.zoom }; }
      this.dragging = true; this._hideHint();
    });
    this.stage.addEventListener('pointermove', (e) => {
      if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2 && pinch0) { const a = [...pts.values()]; const d = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]); this.zoom = Math.max(0.55, Math.min(1.8, pinch0.z * pinch0.d / Math.max(1, d))); this.camA = null; this._kick(); return; }
      if (last) { const dx = e.clientX - last[0], dy = e.clientY - last[1]; last = [e.clientX, e.clientY]; this.yaw -= dx * 0.45; if (e.pointerType === 'mouse') this.pitch = Math.max(-12, Math.min(75, this.pitch + dy * 0.3)); this.camA = null; this._setOn(null); this._kick(); }
    });
    const up = (e) => { pts.delete(e.pointerId); if (pts.size < 2) pinch0 = null; if (pts.size === 1) last = [...pts.values()][0].slice(); if (!pts.size) { last = null; this.dragging = false; this._kick(); } };
    this.stage.addEventListener('pointerup', up); this.stage.addEventListener('pointercancel', up);
    this.stage.addEventListener('wheel', (e) => { e.preventDefault(); this.zoom = Math.max(0.55, Math.min(1.8, this.zoom * Math.exp(e.deltaY * 0.0012))); this._kick(); }, { passive: false });
  };
  Viewer.prototype._hideHint = function () { if (this.hint.style.opacity !== '0') this.hint.style.opacity = '0'; try { localStorage.setItem('e3hint', '1'); } catch (e) { } };
  Viewer.prototype._setOn = function (v) { this.el.querySelectorAll('.e3v-views button').forEach((b) => b.classList.toggle('on', b.dataset.v === v)); };
  Viewer.prototype.setView = function (v) {
    const c = (this.ex && this.ex.spec.cam) || {}; const dy = c.yaw == null ? 30 : c.yaw;
    const side = Math.abs(dy) > 90 ? (dy > 0 ? 90 : -90) : (dy >= 0 ? 90 : -90);
    const tgtYaw = v === 'front' ? 0 : v === 'side' ? side : v === 'back' ? 180 : dy;
    const tgtPitch = v === 'def' ? (c.pitch == null ? 10 : c.pitch) : 6;
    // najkrótsza droga obrotu
    let y0 = this.yaw; let d = ((tgtYaw - y0) % 360 + 540) % 360 - 180;
    this.camA = { y0, y1: y0 + d, p0: this.pitch, p1: tgtPitch, z0: this.zoom, t: 0 };
    this.view = v; this._setOn(v); this._kick();
  };
  Viewer.prototype.toggle = function (on) {
    this.playing = on == null ? !this.playing : on;
    this.el.querySelector('[data-a=play]').innerHTML = this.playing ? ICON.pause : ICON.play; this._kick();
  };
  Viewer.prototype._seek = function (e) {
    const r = this.tl.getBoundingClientRect(); const u = Math.max(0, Math.min(0.999, (e.clientX - r.left) / r.width));
    this.t = u * this.clip.dur; this._kick();
  };
  // ex: {spec, mus, col}
  Viewer.prototype.set = function (ex, keep) {
    const same = this.ex === ex && this.clip; this.ex = ex; if (!keep || !same) this.t = 0;
    const tok = this.tok = (this.tok || 0) + 1;
    const ld = this.el.querySelector('.e3v-load');
    return E3.ready().then((R) => {
      if (tok !== this.tok || this.dead) return;
      this.R = R; ACTIVE = this;
      if (R.canvas.parentNode !== this.stage) { const prev = [...VIEWERS].find((v) => v !== this && v.stage === R.canvas.parentNode); if (prev) prev._release(); this.stage.appendChild(R.canvas); }
      this.camS = null;
      if (same && keep) { this._kick(true); return; }
      this.clip = E3.ANIM.compile(ex.spec, ex.mus);
      this.pts = clipPoints(this.clip);
      const c = ex.spec.cam || {}; this.yaw = c.yaw == null ? 30 : c.yaw; this.pitch = c.pitch == null ? 10 : c.pitch; this.zoom = 1; this.view = 'def'; this._setOn('def');
      const col = ex.col || '#4D7CFF';
      this.colors = { cp: lin(col), ct: lin('#2EC5FF') };
      this._legend(ex.mus, col); this._timeline();
      ld.style.opacity = '0';
      let seen = false; try { seen = !!localStorage.getItem('e3hint'); } catch (e) { }
      if (!seen && !this.opt.av) { this.hint.style.opacity = '1'; setTimeout(() => this._hideHint(), 3500); }
      this._kick(true);
    }).catch((err) => {
      if (tok !== this.tok) return;
      ld.style.opacity = '1'; ld.innerHTML = `<span style="max-width:240px;text-align:center;line-height:1.4">Nie udało się wczytać animacji.<br><small style="font-weight:500;opacity:.8">Sprawdź internet i stuknij tutaj, aby spróbować ponownie.<br>${String((err && err.message) || err).slice(0, 120).replace(/[<&]/g, ' ')}</small></span>`;
      ld.style.pointerEvents = 'auto'; ld.onclick = () => { ld.onclick = null; ld.style.pointerEvents = ''; this.failed = false; this.ex = null; this.set(ex); };
      this.failed = true; if (window.console) console.warn('E3', err && err.message);
    });
  };
  Viewer.prototype._release = function () { if (this.raf) cancelAnimationFrame(this.raf); this.raf = 0; };
  Viewer.prototype._legend = function (m, col) {
    const L = this.el.querySelector('.e3v-legend'); const a = [];
    if (m && m.p) a.push(`<span><b style="background:${col}"></b>Główne</span>`);
    if (m && m.s) a.push(`<span><b style="background:color-mix(in srgb, ${col} 50%, #737985)"></b>Pomocnicze</span>`);
    if (m && m.st) a.push(`<span><b style="background:repeating-linear-gradient(135deg,#2EC5FF 0 2px,#0c4a63 2px 4px)"></b>Rozciągane</span>`);
    L.innerHTML = a.join(''); L.style.display = a.length ? '' : 'none';
  };
  Viewer.prototype._timeline = function () {
    const c = this.clip, T = c.dur; const h = [];
    const seg = (t0, d, bg) => `<div class="seg" style="left:calc(10px + (100% - 20px) * ${(t0 / T).toFixed(4)});width:calc((100% - 20px) * ${(d / T).toFixed(4)} - 3px);background:${bg}"></div>`;
    for (const mv of c.moves) {
      const k0 = c.keys[mv.a], k1 = c.keys[mv.b];
      if (mv.hold > 0) h.push(seg(mv.t0, mv.hold, 'rgba(255,255,255,.2)'));
      const up = (k1.ef || 0) > (k0.ef || 0);
      h.push(seg(mv.t0 + mv.hold, mv.D, up ? (this.ex.col || '#4D7CFF') : 'rgba(255,255,255,.5)'));
    }
    h.push('<div class="ph"></div>');
    this.tl.innerHTML = h.join(''); this.phEl = this.tl.querySelector('.ph');
  };
  Viewer.prototype._kick = function (resize) {
    if (resize) this.needResize = true;
    if (!this.clip || this.raf) return;
    this.prevT = performance.now();
    this.raf = requestAnimationFrame((ts) => this._loop(ts));
  };
  Viewer.prototype._loop = function (ts) {
    this.raf = 0;
    if (!this.clip || !this.R || this.R.canvas.parentNode !== this.stage || this.dead) return;
    if (this.R.lost) return;
    const dt = Math.min(0.1, (ts - (this.prevT || ts)) / 1000); this.prevT = ts;
    if (this.playing && !this.seeking) this.t = (this.t + dt * this.speed) % this.clip.dur;
    if (this.camA) { const a = this.camA; a.t = Math.min(1, a.t + dt / 0.55); const e = E3.ease.io(a.t); this.yaw = a.y0 + (a.y1 - a.y0) * e; this.pitch = a.p0 + (a.p1 - a.p0) * e; this.zoom = a.z0 + (1 - a.z0) * e; if (a.t >= 1) this.camA = null; }
    this.draw();
    if (this.visible && !document.hidden && (this.playing || this.camA || this.dragging)) this.raf = requestAnimationFrame((t2) => this._loop(t2));
  };
  Viewer.prototype.draw = function () {
    const R = this.R, cv = R.canvas; const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(this.stage.clientWidth * dpr)), h = Math.max(1, Math.round(this.stage.clientHeight * dpr));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    const fr = E3.ANIM.frame(R, this.clip, this.t, this.scene);
    const fv = 30, asp = w / h;
    // kadr: dopasowanie do obecnego kierunku (płynnie), między górnymi przyciskami a paskiem sterowania
    const ch = Math.max(200, this.stage.clientHeight);
    const F = fit(this.pts, this.yaw, this.pitch, fv, asp, 0.05, this.opt.av ? [0.03, 0.04] : [Math.min(0.16, 40 / ch), Math.min(0.3, 96 / ch)]);
    const { f } = camBasis(this.yaw, this.pitch);
    let dist = F.dist * this.zoom;
    let tgt = F.tgt;
    if (this.opt.av && this.face) { tgt = V.add(fr.sol.P[E3.SK.IX.head], [0, 5.5, 3]); dist = 88 * this.zoom; }
    if (!this.camS) this.camS = { tgt, dist };
    const k = this.dragging || this.camA ? 1 : 0.15; this.camS.tgt = V.lerp(this.camS.tgt, tgt, k); this.camS.dist += (dist - this.camS.dist) * k;
    const eye = V.add(this.camS.tgt, V.mul(f, this.camS.dist));
    const sc = fr;
    sc.cp = this.colors.cp; sc.cs = this.colors.cp; sc.ct = this.colors.ct; sc.time = this.t; sc.pulse = fr.ef || 0; sc.hi = this.opt.av ? 0 : this.hi; sc.wear = this.opt.av && !this.opt.dressed ? 1 : 0;
    const bc = E3.V.mul(E3.V.add(this.pts.reduce((a, p) => [Math.min(a[0], p[0]), Math.min(a[1], p[1]), Math.min(a[2], p[2])], [1e9, 1e9, 1e9]), this.pts.reduce((a, p) => [Math.max(a[0], p[0]), Math.max(a[1], p[1]), Math.max(a[2], p[2])], [-1e9, -1e9, -1e9])), 0.5);
    sc.center = [bc[0], 0, bc[2]]; sc.radius = Math.max(90, F.dist * 0.45);
    R.render(sc, { eye, target: this.camS.tgt, fov: fv }, w, h);
    if (fr.cue !== this.lastCue) { this.lastCue = fr.cue; const c = this.cueEl; c.classList.add('fade'); clearTimeout(this.cueT); this.cueT = setTimeout(() => { c.textContent = fr.cue || ''; c.classList.toggle('fade', !fr.cue); }, 180); }
    if (this.phEl) this.phEl.style.left = `calc(10px + (100% - 20px) * ${this.t / this.clip.dur})`;
  };
  // miniatura (statyczna klatka) do <canvas>
  E3.thumb = function (ex, canvas, opt) {
    opt = opt || {};
    return E3.ready().then((R) => {
      if (R.lost) throw new Error('context lost');
      const clip = E3.ANIM.compile(ex.spec, ex.mus); const pts = clipPoints(clip, 14, 40);
      const w = canvas.width, h = canvas.height; const c = ex.spec.cam || {};
      const yaw = opt.yaw != null ? opt.yaw : (c.yaw == null ? 30 : c.yaw), pitch = opt.pitch != null ? opt.pitch : (c.pitch == null ? 10 : c.pitch);
      const F = fit(pts, yaw, pitch, 30, w / h, 0.06); const { f } = camBasis(yaw, pitch);
      let t = opt.t; if (t == null) { let T = 0, best = 0, bt = 0; for (const mv of clip.moves) { const k = clip.keys[mv.b]; if ((k.ef || 0) >= best) { best = k.ef || 0; bt = T + mv.hold + mv.D; } T += mv.hold + mv.D; } t = bt + 0.01; }
      const fr = E3.ANIM.frame(R, clip, t, {});
      const col = ex.col || '#4D7CFF';
      fr.cp = lin(col); fr.cs = fr.cp; fr.ct = lin('#2EC5FF'); fr.time = 0.3; fr.pulse = 0.5; fr.hi = 1;
      let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (const p of pts) for (let i = 0; i < 3; i++) { mn[i] = Math.min(mn[i], p[i]); mx[i] = Math.max(mx[i], p[i]); }
      fr.center = [(mn[0] + mx[0]) / 2, 0, (mn[2] + mx[2]) / 2]; fr.radius = Math.max(90, F.dist * 0.45);
      R.snapshot(fr, { eye: V.add(F.tgt, V.mul(f, F.dist)), target: F.tgt, fov: 30 }, w, h, canvas.getContext('2d'));
    });
  };
  E3.Viewer = Viewer;
  E3.fit = fit;
  // wybór mięśnia dotknięciem: promień z kamery kontra zdeformowana siatka
  E3.pick = function (v, cx, cy) {
    if (!R || !v.clip || !v.camS) return null;
    const b = R.bodyData, sc = v.scene, B = sc.bones, r = v.stage.getBoundingClientRect(), n = b.pos.length / 3;
    const { f, r: rt, u } = camBasis(v.yaw, v.pitch), t = Math.tan(15 * D2R), nx = ((cx - r.left) / r.width * 2 - 1) * t * r.width / r.height, ny = (1 - (cy - r.top) / r.height * 2) * t;
    const O = V.add(v.camS.tgt, V.mul(f, v.camS.dist)), D = V.norm(V.add(V.add(V.mul(f, -1), V.mul(rt, nx)), V.mul(u, ny)));
    const p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const x = b.pos[3 * i], y = b.pos[3 * i + 1], z = b.pos[3 * i + 2]; for (let k = 0; k < 4; k++) { const w = b.bw[4 * i + k]; if (!w) continue; const m = b.bj[4 * i + k] * 16; p[3 * i] += w * (B[m] * x + B[m + 4] * y + B[m + 8] * z + B[m + 12]); p[3 * i + 1] += w * (B[m + 1] * x + B[m + 5] * y + B[m + 9] * z + B[m + 13]); p[3 * i + 2] += w * (B[m + 2] * x + B[m + 6] * y + B[m + 10] * z + B[m + 14]); } }
    let bt = 1e9, bi = -1; const I = b.idx;
    for (let q = 0; q < I.length; q += 3) {
      const a = I[q] * 3, c = I[q + 1] * 3, d = I[q + 2] * 3;
      const e1x = p[c] - p[a], e1y = p[c + 1] - p[a + 1], e1z = p[c + 2] - p[a + 2], e2x = p[d] - p[a], e2y = p[d + 1] - p[a + 1], e2z = p[d + 2] - p[a + 2];
      const px = D[1] * e2z - D[2] * e2y, py = D[2] * e2x - D[0] * e2z, pz = D[0] * e2y - D[1] * e2x, det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-9) continue;
      const tx = O[0] - p[a], ty = O[1] - p[a + 1], tz = O[2] - p[a + 2], U = (tx * px + ty * py + tz * pz) / det; if (U < 0 || U > 1) continue;
      const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, W = (D[0] * qx + D[1] * qy + D[2] * qz) / det; if (W < 0 || U + W > 1) continue;
      const T = (e2x * qx + e2y * qy + e2z * qz) / det; if (T > 0 && T < bt) { bt = T; bi = I[q]; }
    }
    if (bi < 0) return null;
    const H = V.add(O, V.mul(D, bt)), sum = {}, names = Object.keys(E3.BODY.MID);
    for (let i = 0; i < n; i++) { const dd = Math.hypot(p[3 * i] - H[0], p[3 * i + 1] - H[1], p[3 * i + 2] - H[2]); if (dd > 5) continue; for (const k of [0, 2]) { const id = b.mu[4 * i + k] % 24, w = b.mu[4 * i + k + 1]; if (id && w > 0.25) sum[id] = (sum[id] || 0) + w * (5.2 - dd) ** 2; } }
    let best = 0, bs = 0; for (const k in sum) if (sum[k] > bs) { bs = sum[k]; best = +k; }
    return best ? names.find((x) => E3.BODY.MID[x] === best) : null;
  };
  E3.setActive = function (v, list) { if (v.clip) { v.clip.act = E3.ANIM.actArray({ p: list.join(','), s: '', st: '' }); v._kick(true); } };
})();
