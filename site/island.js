import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const C = { grass: '#57d08a', grass2: '#43bd78', soil: '#ff9d6c', rock: '#e0705a', water: '#3d9bff', route: '#fff4e2', white: '#ffffff', violet: '#6a4bff', pink: '#ff7fb0', coral: '#ff5a5f', yellow: '#ffc93c', ink: '#1b1444', trunk: '#a35a44', green: '#1e9e6e' };
const mats = new Map();
const mat = (c, o = {}) => { const k = c + JSON.stringify(o); if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: 0.82, ...o })); return mats.get(k); };
const ease = (x) => x * x * (3 - 2 * x), clamp = (x) => Math.min(1, Math.max(0, x));

// The two barriers along the road, and how much room the truck needs: in front of its nose to stop, behind its tail to be clear.
const GATES = [-0.62, 2.82], NOSE = 1.1, TAIL = 0.9;

/** A whole island. `aim` is the wanted state; each value moves there at its own pace, hence the domino effect. */
export class Island {
  constructor(canvas, future) {
    this.r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.canvas = canvas; this.s = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(26, 1, 1, 100);
    const sun = new THREE.DirectionalLight(future ? '#ffd0a0' : '#fff6e6', future ? 2.7 : 2.9); sun.position.set(future ? 9 : 6, future ? 7 : 12, 7); sun.castShadow = true;
    sun.shadow.mapSize.set(1536, 1536); Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
    this.s.add(sun, new THREE.HemisphereLight(future ? '#ffe3f0' : '#e6f0ff', future ? '#d0709a' : '#8fb7a0', future ? 2.1 : 1.75));
    // v: values on screen; aim: wanted values; ph: phases of the endless motions
    this.v = { wind: 1, lamp: 1, wheel: 1, pane: 1, gate: 0, truck: 0, blind: 0, tree: 0, birds: 0, swingFall: 0 };
    this.aim = { ...this.v }; this.ph = { blade: 0, wheel: 0, route: 2.2, elapsed: 0, bar0: 0, bar1: 0 }; this.delays = {}; this.age = 9;
    this.island = new THREE.Group(); this.s.add(this.island); this.build();
  }
  box(p, l, h, d, c, x, y, z, r = 0.08, o) { const m = new THREE.Mesh(new RoundedBoxGeometry(l, h, d, 3, Math.min(r, l / 2.01, h / 2.01, d / 2.01)), o?.isMaterial ? o : mat(c, o)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; p.add(m); return m; }
  cylinder(p, r1, r2, h, c, x, y, z, n = 24, o) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, n), mat(c, o)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; p.add(m); return m; }
  ball(p, r, c, x, y, z, n = 2) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, n + 2), mat(c)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; p.add(m); return m; }
  build() {
    const G = this.island, group = (x, y, z, p = G) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
    // The ground: two banks, split by the river
    this.box(G, 6.5, 0.7, 9.4, C.grass, -3.05, -0.35, 0, 0.3); this.box(G, 4.3, 0.7, 9.4, C.grass, 4.15, -0.35, 0, 0.3);
    this.box(G, 12.3, 0.8, 9.1, C.soil, 0, -1.0, 0, 0.35); this.box(G, 10.6, 1.0, 7.6, C.rock, 0, -1.75, 0, 0.45);
    this.box(G, 2.1, 0.5, 9.2, C.water, 1.1, -0.45, 0, 0.1, { roughness: 0.25 });
    this.waves = [-3.2, -1.1, 3.4].map((z, i) => this.box(G, 0.55, 0.03, 0.09, '#bfe0ff', 0.8 + i * 0.3, -0.18, z, 0.01));
    // The road and the bridge
    this.box(G, 6.1, 0.06, 1.25, C.route, -3.05, 0.02, 2.1, 0.03); this.box(G, 4.0, 0.06, 1.25, C.route, 4.1, 0.02, 2.1, 0.03);
    const bridge = group(1.1, 0, 2.1); this.box(bridge, 2.9, 0.16, 1.4, C.coral, 0, 0.09, 0, 0.06);
    for (const z of [-0.68, 0.68]) { this.box(bridge, 2.9, 0.1, 0.1, C.white, 0, 0.58, z, 0.04); for (let i = -2; i <= 2; i++) this.box(bridge, 0.1, 0.5, 0.1, C.white, i * 0.66, 0.36, z, 0.04); }
    this.gates = GATES.map((x) => { const g = group(x, 0, 1.35); this.box(g, 0.2, 0.9, 0.2, C.ink, 0, 0.45, 0, 0.05); const b = group(0, 0.82, 0, g); for (let k = 0; k < 5; k++) this.box(b, 0.13, 0.15, 0.3, k % 2 ? C.white : C.coral, 0, 0, 0.18 + k * 0.3, 0.03); return b; });
    // The wind turbine
    const e = group(-4.7, 0, -2.9); this.ball(e, 1.0, C.grass2, 0, -0.35, 0); this.cylinder(e, 0.1, 0.22, 4.4, C.white, 0, 2.6, 0); this.box(e, 0.42, 0.42, 0.85, C.white, 0, 4.85, 0.1, 0.18);
    this.rotor = group(0, 4.85, 0.62, e); this.cylinder(this.rotor, 0.19, 0.19, 0.2, C.violet, 0, 0, 0).rotation.x = Math.PI / 2;
    for (let i = 0; i < 3; i++) { const p = group(0, 0, 0, this.rotor); p.rotation.z = i * Math.PI * 2 / 3; this.box(p, 0.3, 2.0, 0.07, C.white, 0.05, 1.1, 0, 0.03); this.box(p, 0.3, 0.32, 0.075, C.coral, 0.05, 1.96, 0, 0.03); }
    // The house
    const m = group(-3.7, 0, 0.05); this.box(m, 2.0, 1.5, 1.7, C.white, 0, 0.75, 0, 0.08);
    const pr = new THREE.Shape(); pr.moveTo(-1.12, 0); pr.lineTo(1.12, 0); pr.lineTo(0, 1.05); pr.closePath();
    const roof = new THREE.Mesh(new THREE.ExtrudeGeometry(pr, { depth: 2.16, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 3 }), mat(C.violet)); roof.rotation.y = Math.PI / 2; roof.position.set(-1.08, 1.5, 0); roof.castShadow = roof.receiveShadow = true; m.add(roof);
    this.box(m, 0.34, 0.9, 0.34, C.coral, 0.6, 2.35, -0.35, 0.05); this.box(m, 0.42, 0.85, 0.08, C.ink, 0.55, 0.43, 0.86, 0.04);
    this.glass = new THREE.MeshStandardMaterial({ color: '#2b2358', emissive: '#ffc93c', emissiveIntensity: 1.3, roughness: 0.4 });
    this.box(m, 0.6, 0.52, 0.08, 0, -0.35, 0.86, 0.86, 0.04, this.glass); this.box(m, 0.08, 0.52, 0.6, 0, 1.0, 0.86, 0.2, 0.04, this.glass); this.box(m, 0.08, 0.4, 0.4, 0, 1.0, 0.86, -0.5, 0.04, this.glass);
    // The street lights
    this.bulb = new THREE.MeshStandardMaterial({ color: '#fff1c4', emissive: '#ffb72e', emissiveIntensity: 1.6 });
    for (const x of [-5.4, -2.3, 3.6, 5.6]) { const g = group(x, 0, 1.2); this.cylinder(g, 0.045, 0.06, 1.5, C.ink, 0, 0.75, 0, 10); const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17, 3), this.bulb); b.position.y = 1.58; g.add(b); }
    // The big wheel
    const w = group(4.35, 0, -2.4); for (const z of [-0.42, 0.42]) for (const s of [-1, 1]) { const j = this.box(w, 0.15, 2.95, 0.12, C.white, s * 0.55, 1.35, z, 0.05); j.rotation.z = s * 0.38; }
    this.wheel = group(0, 2.7, 0, w); for (const z of [-0.26, 0.26]) { const t = new THREE.Mesh(new THREE.TorusGeometry(1.85, 0.07, 12, 60), mat(C.coral)); t.position.z = z; t.castShadow = true; this.wheel.add(t); }
    this.cylinder(this.wheel, 0.2, 0.2, 0.9, C.yellow, 0, 0, 0).rotation.x = Math.PI / 2;
    this.cabins = Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4; const b = this.box(this.wheel, 0.05, 3.7, 0.05, C.white, 0, 0, 0, 0.02); b.rotation.z = a; b.visible = i < 4; const n = group(Math.cos(a) * 1.85, Math.sin(a) * 1.85, 0, this.wheel); this.box(n, 0.5, 0.36, 0.5, [C.violet, C.yellow, C.pink, C.water][i % 4], 0, -0.3, 0, 0.12); this.box(n, 0.56, 0.08, 0.56, C.white, 0, 0.02, 0, 0.03); return n; });
    // The grocery shop
    const p = group(4.5, 0, 0.35); this.box(p, 1.9, 1.25, 1.1, '#ffe08a', 0, 0.62, 0, 0.07); this.box(p, 2.05, 0.16, 1.25, C.ink, 0, 1.3, 0, 0.06); this.box(p, 1.4, 0.72, 0.06, '#8fd0ff', 0, 0.55, 0.56, 0.03);
    for (let i = 0; i < 6; i++) { const a = this.box(p, 0.33, 0.07, 0.55, i % 2 ? C.white : C.coral, -0.83 + i * 0.333, 1.08, 0.78, 0.02); a.rotation.x = 0.42; }
    this.blind = this.box(p, 1.5, 0.8, 0.1, '#8d86b8', 0, 0.55, 0.6, 0.02); this.blind.geometry = this.blind.geometry.clone().translate(0, -0.4, 0); this.blind.position.y = 0.96;
    // The truck
    this.truck = group(0, 0.08, 2.1); const k = group(0, 0, 0, this.truck); this.body = k; this.box(k, 1.0, 0.72, 0.72, C.yellow, -0.2, 0.62, 0, 0.09); this.box(k, 0.5, 0.52, 0.68, C.white, 0.6, 0.5, 0, 0.12); this.box(k, 0.1, 0.24, 0.54, C.ink, 0.82, 0.6, 0, 0.03); this.box(k, 0.5, 0.3, 0.74, C.violet, -0.2, 0.62, 0, 0.02);
    this.wheels = [[-0.45, 0.34], [0.52, 0.34], [-0.45, -0.34], [0.52, -0.34]].map(([x, z]) => { const r = this.cylinder(k, 0.19, 0.19, 0.14, C.ink, x, 0.2, z, 18); r.rotation.x = Math.PI / 2; return r; });
    // The tall pink tree, its swing and its birds
    this.tree = group(-1.35, 0, -2.3); this.cylinder(this.tree, 0.2, 0.34, 2.3, C.trunk, 0, 1.15, 0, 12); const br = this.cylinder(this.tree, 0.09, 0.13, 1.5, C.trunk, 0.72, 2.0, 0.25, 8); br.rotation.z = -1.25; br.rotation.y = -0.3;
    for (const [r, x, y, z, c] of [[1.15, 0, 3.1, 0, C.pink], [0.85, 0.85, 2.85, 0.25, '#ff95bf'], [0.8, -0.85, 2.75, 0.1, '#ff6ea4'], [0.75, 0.1, 2.75, 0.85, '#ffa6ca'], [0.72, 0.15, 3.85, -0.1, '#ffb3d2']]) this.ball(this.tree, r, c, x, y, z);
    this.stump = group(-1.35, 0, -2.3); this.cylinder(this.stump, 0.3, 0.36, 0.34, C.trunk, 0, 0.17, 0, 12); this.cylinder(this.stump, 0.24, 0.24, 0.02, '#ffd9b0', 0, 0.35, 0, 12);
    this.swing = group(-0.12, 2.1, -1.55); for (const x of [-0.24, 0.24]) this.cylinder(this.swing, 0.022, 0.022, 1.5, C.ink, x, -0.75, 0, 6); this.box(this.swing, 0.66, 0.08, 0.3, C.violet, 0, -1.5, 0, 0.03);
    this.birds = Array.from({ length: 6 }, (_, i) => { const o = group(0, 0, 0); this.ball(o, 0.12, i % 2 ? C.water : C.white, 0, 0, 0, 1).scale.set(1.5, 0.9, 0.9); o.wings = [-1, 1].map((s) => { const a = group(0, 0.03, 0, o); this.box(a, 0.16, 0.03, 0.34, i % 2 ? C.water : C.white, 0, 0, s * 0.17, 0.01); return a; }); return o; });
    // Small trees and clouds
    for (const [x, z, h, c] of [[-5.5, 3.7, 1, C.green], [-4.2, 3.9, 0.75, C.green], [-1.0, 3.8, 0.9, C.green], [-2.9, -3.9, 1.05, C.green], [-0.5, -4.0, 0.7, C.green], [5.6, 3.8, 0.95, C.green], [3.1, 3.9, 0.7, C.green], [2.7, -3.9, 0.85, C.green], [5.7, -0.9, 0.7, C.green]]) { const g = group(x, 0, z); g.scale.setScalar(h); this.cylinder(g, 0.09, 0.12, 0.5, C.trunk, 0, 0.25, 0, 8); const co = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.15, 20), mat(c)); co.position.y = 0.95; const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.95, 20), mat('#2bb881')); c2.position.y = 1.5; for (const q of [co, c2]) { q.castShadow = q.receiveShadow = true; g.add(q); } }
    this.clouds = [[-2.4, 6.9, -3.8, 0.75], [2.4, 6.5, -3.2, 1], [6.6, 6.6, -3.6, 0.7]].map(([x, y, z, k2]) => { const g = group(x, y, z); g.scale.setScalar(k2); for (const [r, a, b] of [[0.55, 0, 0], [0.42, 0.6, -0.08], [0.38, -0.58, -0.1], [0.36, 0.2, 0.32]]) this.ball(g, r, C.white, a, b, 0); g.x0 = x; return g; });
  }
  /** Takes the exact position of another island. */
  copy(o) { Object.assign(this.v, o.v); Object.assign(this.aim, o.aim); Object.assign(this.ph, o.ph); this.age = 9; this.delays = {}; }
  aimAt(e, delays = {}) {
    Object.assign(this.aim, { wind: e.wind ? 1 : 0, pane: e.wind ? 1 : 0, lamp: e.wind ? 1 : 0, wheel: e.wind ? 1 : 0, gate: e.bridge ? 0 : 1, truck: e.bridge ? 0 : 1, blind: e.bridge ? 0 : 1, tree: e.tree ? 0 : 1, birds: e.tree ? 0 : 1, swingFall: e.tree ? 0 : 1 });
    this.delays = delays; this.age = 0;
  }
  advance(dt, reduced) {
    const v = this.v, p = this.ph, speeds = { wind: 1.3, pane: 6, lamp: 6, wheel: 1.4, gate: 2.2, truck: 9, blind: 1.7, tree: 1.15, birds: 0.8, swingFall: 2 }; this.age += dt;
    for (const k in v) { const c = this.aim[k]; if (reduced) { v[k] = c; continue; } if (this.age < (this.delays[k] ?? 0)) continue; const d = speeds[k] * dt; v[k] = Math.abs(c - v[k]) <= d ? c : v[k] + Math.sign(c - v[k]) * d; }
    if (!reduced) { p.elapsed += dt; p.blade += dt * 2.6 * v.wind; p.wheel += dt * 0.42 * v.wheel; }
    // The truck goes back and forth. When the bridge closes, it stops at the next barrier ahead, wherever it is.
    const L = 9.6, pos = p.route % (2 * L), outbound = pos < L, x0 = -4.8 + (outbound ? pos : 2 * L - pos);
    const ahead = GATES.map((g) => (outbound ? g - x0 : x0 - g)), under = ahead.map((d) => d < NOSE - 0.01 && d > -TAIL);
    // A barrier never comes down on the truck: it waits until the truck is clear.
    GATES.forEach((_, i) => { const k = `bar${i}`, down = v.gate > p[k]; if (down && under[i]) return; const d = reduced ? 1 : 2.2 * dt; p[k] = Math.abs(v.gate - p[k]) <= d ? v.gate : p[k] + (down ? d : -d); });
    let vc = 1.25; ahead.forEach((d, i) => { if ((v.truck > 0 || p[`bar${i}`] > 0.3) && d >= NOSE - 0.01) vc = Math.min(vc, Math.max(0, (d - NOSE) * 2.4)); }); if (vc < 0.01) vc = 0;
    if (!reduced) p.route += dt * vc;
    this.truck.position.x = x0; const edge = Math.min(outbound ? pos : pos - L, 0.35) / 0.35; this.truck.rotation.y = outbound ? (1 - edge) * Math.PI : edge * Math.PI; if (p.route < 0.4) this.truck.rotation.y = 0;
    this.body.position.y = vc > 0.1 ? Math.sin(p.elapsed * 17) * 0.012 : Math.abs(Math.sin(p.elapsed * 5)) * 0.05; this.wheels.forEach((r) => { r.rotation.y = -p.route * 5; });
    this.truck.position.y = 0.08 + (x0 > -0.45 && x0 < 2.65 ? 0.12 : 0);
    this.rotor.rotation.z = -p.blade; this.wheel.rotation.z = p.wheel; this.cabins.forEach((n) => { n.rotation.z = -p.wheel + Math.sin(p.elapsed * 1.8) * 0.07 * v.wheel; });
    this.glass.emissiveIntensity = 1.3 * v.pane; this.bulb.emissiveIntensity = 1.6 * v.lamp; this.bulb.color.set(v.lamp > 0.5 ? '#fff1c4' : '#8d86b8');
    this.gates.forEach((b, i) => { b.rotation.x = -(1 - ease(p[`bar${i}`])) * 1.35; }); this.blind.scale.y = Math.max(0.03, ease(v.blind));
    const ch = v.tree * v.tree, re = v.tree > 0.86 ? Math.sin((v.tree - 0.86) / 0.14 * Math.PI) * 0.06 : 0; this.tree.rotation.set(-(ch * 1.5 - re) * 0.35, 0, -(ch * 1.42 - re) + Math.sin(p.elapsed * 0.9) * 0.012 * (1 - v.tree)); this.tree.position.y = ch * 0.25; this.stump.visible = v.tree > 0.05;
    this.swing.visible = v.swingFall < 0.98; this.swing.rotation.x = Math.sin(p.elapsed * 1.7) * 0.34 * (1 - v.swingFall); this.swing.position.y = 2.1 - v.swingFall * v.swingFall * 1.9; this.swing.scale.setScalar(1 - 0.5 * v.swingFall);
    this.birds.forEach((o, i) => { const f = v.birds, a = p.elapsed * (0.8 + (i % 3) * 0.12) + i * 1.05, R = 1.9 + (i % 2) * 0.35, fu = f * f; o.position.set(-1.35 + Math.cos(a) * R * (1 + fu * 0.6) + fu * (3 + i), 4.0 + (i % 3) * 0.3 + Math.sin(a * 2) * 0.16 + fu * 4.5, -2.3 + Math.sin(a) * R * (1 + fu * 0.6) - fu * 3); o.rotation.y = -a - Math.PI / 2; o.scale.setScalar(Math.max(0.001, 1 - fu)); const b = Math.sin(p.elapsed * 13 + i) * 0.7; o.wings[0].rotation.x = b; o.wings[1].rotation.x = -b; });
    this.clouds.forEach((n, i) => { n.position.x = n.x0 + Math.sin(p.elapsed * 0.16 + i * 2) * 0.7; }); this.waves.forEach((w, i) => { w.position.z = ((p.elapsed * 0.5 + i * 3) % 8.6) - 4.3; });
  }
  resize(l, h, dpr) { if (this.l === l && this.h === h && this.d === dpr) return; this.l = l; this.h = h; this.d = dpr; this.r.setPixelRatio(dpr); this.r.setSize(l, h, false); this.cam.aspect = l / h; this.dist = 31.5 / Math.min(1, this.cam.aspect / 1.22); }
  draw(yaw, tilt, floatY) {
    this.island.rotation.y = yaw; this.island.position.y = floatY; const a = 0.5 + tilt; this.cam.position.set(0, Math.sin(a) * this.dist, Math.cos(a) * this.dist); this.cam.lookAt(0, 1.15, 0); this.cam.updateProjectionMatrix(); this.r.render(this.s, this.cam);
  }
  toScreen([x, y, z]) { const v = new THREE.Vector3(x, y, z).applyMatrix4(this.island.matrixWorld).project(this.cam); return [(v.x + 1) / 2 * this.l, (1 - v.y) / 2 * this.h]; }
}
