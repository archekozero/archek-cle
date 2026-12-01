// cle-device.js — la clé Rose montée, en 3D détaillée (même qualité que les cyberdecks)
import * as THREE from 'three';
import { RoomEnvironment } from './RoomEnvironment.js';
import { RoundedBoxGeometry } from './RoundedBoxGeometry.js';

const ACC = '#7FA2FF';
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const rb = (w, h, d, r = 0.05) => new RoundedBoxGeometry(w, h, d, 4, r);

// ---------- l'écran OLED (texture dessinée) ----------
function screenTex() {
  const c = document.createElement('canvas'); c.width = 320; c.height = 180;
  const x = c.getContext('2d');
  x.fillStyle = '#05101a'; x.fillRect(0, 0, 320, 180);
  x.strokeStyle = 'rgba(127,162,255,.35)'; x.lineWidth = 3; x.strokeRect(5, 5, 310, 170);
  x.font = '600 20px monospace';
  x.fillStyle = 'rgba(160,178,210,.75)'; x.fillText('Rose Launcher', 22, 42);
  x.fillStyle = ACC; x.fillText('> Lancer Rose', 22, 86);
  x.fillStyle = 'rgba(110,130,180,.8)'; x.fillText('  Lancer (PC)', 22, 120);
  x.fillStyle = ACC; x.fillRect(26, 132, 12, 4);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function mats() {
  return {
    shell: new THREE.MeshPhysicalMaterial({ color: 0x14161d, metalness: 0.4, roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.25 }),
    top: new THREE.MeshPhysicalMaterial({ color: 0x1b1e28, metalness: 0.5, roughness: 0.38, clearcoat: 0.6 }),
    plastic: new THREE.MeshPhysicalMaterial({ color: 0x2b2f3e, metalness: 0.1, roughness: 0.5, clearcoat: 0.4 }),
    chrome: new THREE.MeshPhysicalMaterial({ color: 0xE6E8EE, metalness: 1, roughness: 0.16, clearcoat: 1 }),
    pcb: new THREE.MeshPhysicalMaterial({ color: 0x1F7A4D, metalness: 0.35, roughness: 0.5 }),
    bezel: new THREE.MeshPhysicalMaterial({ color: 0x0a0c12, metalness: 0.3, roughness: 0.35 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x23262f, roughness: 0.8, metalness: 0.1 }),
    screen: new THREE.MeshBasicMaterial({ map: screenTex() }),
    ledG: new THREE.MeshStandardMaterial({ color: 0x0a3a24, emissive: 0x1ad27a, emissiveIntensity: 1.5, roughness: 0.3 }),
    ledR: new THREE.MeshStandardMaterial({ color: 0x3a0e16, emissive: 0xff3b5c, emissiveIntensity: 0.6, roughness: 0.3 }),
  };
}

function buildDevice() {
  const m = mats();
  const g = new THREE.Group();

  // corps + plateau
  const body = new THREE.Mesh(rb(3.4, 0.95, 2.3, 0.14), m.shell); g.add(body);
  const top = new THREE.Mesh(rb(3.14, 0.1, 2.05, 0.07), m.top); top.position.y = 0.5; g.add(top);
  // liseré PCB vert qui dépasse (le Pico à l'intérieur)
  const board = new THREE.Mesh(rb(3.0, 0.08, 1.9, 0.02), m.pcb); board.position.y = 0.42; g.add(board);

  // écran OLED (bisel + dalle) en arrière-gauche du plateau
  const sx = -0.55, sz = -0.42;
  const bezel = new THREE.Mesh(rb(1.72, 0.12, 1.04, 0.05), m.bezel); bezel.position.set(sx, 0.55, sz); g.add(bezel);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.84), m.screen);
  scr.rotation.x = -Math.PI / 2; scr.position.set(sx, 0.615, sz); g.add(scr);

  // 4 boutons en croix, avant-droit
  const bx = 0.95, bz = 0.42, btn = rb(0.34, 0.2, 0.34, 0.06);
  [[0, -0.42], [0, 0.42], [-0.42, 0], [0.42, 0]].forEach(([dx, dz]) => {
    const b = new THREE.Mesh(btn, m.plastic); b.position.set(bx + dx, 0.58, bz + dz); g.add(b);
  });

  // 2 voyants (verte + rouge)
  const led = new THREE.SphereGeometry(0.09, 20, 14);
  const lg = new THREE.Mesh(led, m.ledG); lg.position.set(1.4, 0.58, -0.6); g.add(lg);
  const lr = new THREE.Mesh(led, m.ledR); lr.position.set(1.4, 0.58, -0.28); g.add(lr);
  // halo doux de la verte
  const halo = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 12),
    new THREE.MeshBasicMaterial({ color: 0x1ad27a, transparent: true, opacity: 0.16 }));
  halo.position.copy(lg.position); g.add(halo);

  // connecteur USB + câble
  const usb = new THREE.Mesh(rb(0.52, 0.24, 0.34, 0.03), m.chrome); usb.position.set(-1.85, 0.0, 0); g.add(usb);
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.1, 0.0, 0), new THREE.Vector3(-2.7, -0.3, 0.15),
    new THREE.Vector3(-3.0, -0.95, 0.1), new THREE.Vector3(-3.15, -1.5, -0.1),
  ]);
  const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 44, 0.075, 12, false), m.rubber); g.add(cable);
  const plug = new THREE.Mesh(rb(0.3, 0.2, 0.2, 0.03), m.chrome); plug.position.set(-3.15, -1.55, -0.1); g.add(plug);

  g.userData.leds = { g: lg, halo };
  return g;
}

export function mountDevice(sel) {
  const host = document.querySelector(sel);
  if (!host) return;
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'width:100%;height:100%;display:block';
  host.appendChild(canvas);

  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' }); }
  catch (e) { host.style.display = 'none'; return; }
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  const key = new THREE.DirectionalLight(0xffffff, 2.0); key.position.set(3, 5, 4); scene.add(key);
  const rim = new THREE.DirectionalLight(0x9ab4ff, 0.6); rim.position.set(-5, 2, -4); scene.add(rim);

  const cam = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  cam.position.set(0, 2.5, 7.8); cam.lookAt(0, 0.15, 0);

  const obj = buildDevice(); scene.add(obj);

  let mx = 0, my = 0, hover = 0, ry = -0.5, rx = 0, visible = true;
  canvas.addEventListener('pointermove', e => {
    const r = canvas.getBoundingClientRect();
    mx = ((e.clientX - r.left) / r.width - 0.5) * 2; my = ((e.clientY - r.top) / r.height - 0.5) * 2;
  }, { passive: true });
  canvas.addEventListener('pointerenter', () => hover = 1);
  canvas.addEventListener('pointerleave', () => { hover = 0; mx = my = 0; });
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(canvas);

  function size() { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  size(); addEventListener('resize', size);

  let t0 = performance.now();
  (function loop(t) {
    requestAnimationFrame(loop);
    if (!visible) return;
    const dt = Math.min(50, t - t0); t0 = t;
    if (!reduce) ry += 0.0035 * (1 + hover * 2) * dt / 16;
    rx += ((my * 0.22) - rx) * 0.08;
    obj.rotation.y = ry + mx * 0.3;
    obj.rotation.x = rx + 0.08;
    obj.position.y = reduce ? 0 : Math.sin(t * 0.0012) * 0.08;
    const pulse = 1.1 + Math.sin(t * 0.004) * 0.5;
    obj.userData.leds.g.material.emissiveIntensity = pulse;
    obj.userData.leds.halo.material.opacity = 0.1 + 0.08 * Math.sin(t * 0.004);
    renderer.render(scene, cam);
  })(t0);
}

mountDevice('#vx-detail');
