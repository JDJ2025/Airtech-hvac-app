/* =========================================================
   AIRTECH HVAC: 3D rotating logo with airflow
   ---------------------------------------------------------
   Easy settings are in SETTINGS below. After editing this
   file it must be re-bundled (Claude does this for you).
   ========================================================= */
import * as THREE from "three";
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { A_PATH, HVAC_PATH, HVAC_TRANSFORM } from "./logo-data.js";

const SETTINGS = {
  mode: "spin",          // "spin" = slow full turn, "sway" = gentle side-to-side
  secondsPerTurn: 14,    // spin speed (higher = slower)
  swayDegrees: 35,       // how far it turns in "sway" mode
  depth: 26,             // thickness of the 3D logo
  faceColor: 0xffffff,   // front of the A
  sideColor: 0x2a78c8,   // edges, bevels and thickness (crisp AIRTECH blue)
  letterColor: 0x0b2a4a, // HVAC letters (navy)
  // Air colors by height: warm air rises (red), cool air sinks (blue),
  // and they mix around the middle of the logo.
  warmDeep: [226, 58, 64],    // red (top)
  warmLight: [255, 150, 150], // light red
  coolLight: [150, 200, 245], // light blue
  coolDeep: [60, 140, 230],   // blue (bottom)
  airParticles: 900,
};

function svgToShapes(d, transform) {
  const t = transform
    ? ` transform="translate(${transform.x} ${transform.y}) scale(${transform.scale})"`
    : "";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"${t}/></svg>`;
  const data = new SVGLoader().parse(svg);
  const shapes = [];
  data.paths.forEach((p) => shapes.push(...SVGLoader.createShapes(p)));
  return shapes;
}

export function startLogo3D({ mount, fallback, air }) {
  // Respect accessibility setting and check WebGL support
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch (e) {
    return; // no WebGL: keep the flat logo
  }
  if (reduceMotion) return;

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  mount.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(30, 1, 1, 2000);
  camera.position.set(0, 0, 520);

  // ----- Build the 3D logo -----
  const group = new THREE.Group();
  scene.add(group);

  const extrude = {
    depth: SETTINGS.depth,
    bevelEnabled: true,
    bevelThickness: 3,
    bevelSize: 2.2,
    bevelSegments: 6,
    curveSegments: 24,
  };

  const faceMat = new THREE.MeshPhysicalMaterial({
    color: SETTINGS.faceColor, roughness: 0.28, metalness: 0.05,
    clearcoat: 1, clearcoatRoughness: 0.12,
  });
  const sideMat = new THREE.MeshPhysicalMaterial({
    color: SETTINGS.sideColor, roughness: 0.3, metalness: 0.15,
    clearcoat: 1, clearcoatRoughness: 0.15,
  });
  const letterMat = new THREE.MeshPhysicalMaterial({
    color: SETTINGS.letterColor, roughness: 0.3, metalness: 0.2,
    clearcoat: 1, clearcoatRoughness: 0.1,
  });

  const aGeo = new THREE.ExtrudeGeometry(svgToShapes(A_PATH), extrude);
  const aMesh = new THREE.Mesh(aGeo, [faceMat, sideMat]);

  // HVAC letters: inlaid on the front face
  const letterGeo = new THREE.ExtrudeGeometry(svgToShapes(HVAC_PATH, HVAC_TRANSFORM), {
    depth: 2.4, bevelEnabled: true, bevelThickness: 0.5, bevelSize: 0.25, bevelSegments: 2, curveSegments: 12,
  });
  const letters = new THREE.Mesh(letterGeo, letterMat);
  letters.position.z = SETTINGS.depth + extrude.bevelThickness - 0.9;

  // Same letters on the back, flipped so they read correctly from behind
  letterGeo.computeBoundingBox();
  const lc = new THREE.Vector3();
  letterGeo.boundingBox.getCenter(lc);
  const backLetters = new THREE.Mesh(letterGeo, letterMat);
  const backPivot = new THREE.Group();
  backPivot.position.set(lc.x, 0, -extrude.bevelThickness + 0.9);
  backLetters.position.set(-lc.x, 0, -1);
  backPivot.add(backLetters);
  backPivot.rotation.y = Math.PI;

  const logo = new THREE.Group();
  logo.add(aMesh, letters, backPivot);
  // SVG y points down; flip it and center the logo
  logo.scale.set(1, -1, 1);
  logo.position.set(-100, 80.57, -(SETTINGS.depth / 2));
  group.add(logo);

  // ----- Lighting (studio look) -----
  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(200, 260, 400);
  const rim = new THREE.DirectionalLight(0x7fb3e0, 2.5);
  rim.position.set(-300, 100, -300);
  scene.add(key, rim, new THREE.AmbientLight(0xffffff, 0.25));

  // ----- Sizing -----
  function resize() {
    const w = mount.clientWidth, h = mount.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (air) air.resize();
  }
  window.addEventListener("resize", resize);
  resize();

  if (fallback) fallback.classList.add("is-hidden");
  mount.classList.add("is-ready");

  // ----- Animation loop -----
  const clock = new THREE.Clock();
  function frame() {
    const t = clock.getElapsedTime();
    const intro = Math.min(t / 1.6, 1);
    const ease = 1 - Math.pow(1 - intro, 3);

    if (SETTINGS.mode === "spin") {
      group.rotation.y = (t / SETTINGS.secondsPerTurn) * Math.PI * 2;
    } else {
      group.rotation.y = Math.sin(t * 0.5) * THREE.MathUtils.degToRad(SETTINGS.swayDegrees);
    }
    group.rotation.x = Math.sin(t * 0.6) * 0.05;
    group.position.y = Math.sin(t * 0.9) * 4;           // gentle float
    group.scale.setScalar(0.85 + 0.15 * ease);           // grow in on load

    if (air) air.step(group.rotation.y);
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  frame();
}

/* ---------- Airflow: particles streaming around the logo ---------- */
export function createAirflow(canvas) {
  const ctx = canvas.getContext("2d");
  let W = 0, H = 0, dpr = 1, R = 100, cx = 0, cy = 0;
  const N = SETTINGS.airParticles;
  const ps = [];

  function reset(p, anywhere) {
    // air enters from the top of the screen and blows downward
    p.x = Math.random() * W;
    p.y = anywhere ? Math.random() * H : -20 - Math.random() * H * 0.3;
    p.life = 0;
    p.max = 200 + Math.random() * 400;
    p.speed = 0.6 + Math.random() * 1.1;
    p.size = 0.6 + Math.random() * 1.6;
    p.mix = Math.random();   // decides warm vs cool where the two meet
    p.shade = Math.random(); // slight color variation per particle
    p.px = p.x; p.py = p.y;
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio, 2);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx = W / 2; cy = H * 0.42;
    R = Math.min(W * 0.36, 270);
    ps.length = 0;
    const count = Math.round(N * Math.min(1, (W * H) / (1280 * 800)) + 150);
    for (let i = 0; i < count; i++) { const p = {}; reset(p, true); ps.push(p); }
  }

  // Air blowing DOWN past a round object (smooth curves around the logo)
  function velocity(x, y, t) {
    const dx = x - cx, dy = (y - cy) * 1.15;
    const r2 = Math.max(dx * dx + dy * dy, 1), R2 = R * R;
    const rr = Math.max(r2, R2);
    const r4 = rr * rr;
    let v = 1 - (R2 * (dy * dy - dx * dx)) / r4;   // downward flow
    let u = -(2 * R2 * dx * dy) / r4;               // sideways split around the A
    // soft swirling turbulence
    u += Math.sin(y * 0.008 + t * 0.7) * 0.25 + Math.cos(x * 0.01 - t * 0.5) * 0.15;
    // how visible the air is here: fades out close to the logo (no hard ring)
    const near = Math.min(Math.max((r2 / R2 - 0.9) / 0.9, 0), 1);
    return [u, v, near * near * (3 - 2 * near), r2 < R2 * 0.75];
  }

  // Color from height, the same for every particle as it falls:
  // top = red / light red, middle = light red turning light blue, bottom = light blue / darker blue.
  function lerp(a, b, k) { return [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * k)); }
  function smooth(e0, e1, x) { const k = Math.min(Math.max((x - e0) / (e1 - e0), 0), 1); return k * k * (3 - 2 * k); }
  function airColor(p) {
    const y = Math.min(Math.max(p.y / H, 0), 1);            // 0 = top, 1 = bottom
    const warm = lerp(SETTINGS.warmLight, SETTINGS.warmDeep, p.shade * (1 - smooth(0.05, 0.4, y)) * 0.9 + 0.1 * p.shade);
    const cool = lerp(SETTINGS.coolLight, SETTINGS.coolDeep, smooth(0.55, 0.95, y) * (0.55 + p.shade * 0.45));
    return lerp(warm, cool, smooth(0.32, 0.62, y)).join(", ");   // red turns to blue on the way down
  }

  let t = 0;
  function step(spin) {
    t += 0.016;
    // fade old trails, keeping the canvas transparent
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = "rgba(0,0,0,0.08)";
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";

    for (const p of ps) {
      const [u, v, vis, inside] = velocity(p.x, p.y, t);
      if (inside) { reset(p, false); continue; }
      p.px = p.x; p.py = p.y;
      p.x += u * p.speed * 1.6;
      p.y += v * p.speed * 1.6;
      p.life++;
      const fade = Math.sin(Math.min(p.life / p.max, 1) * Math.PI);
      ctx.strokeStyle = `rgba(${airColor(p)}, ${0.5 * fade * vis})`;
      ctx.lineWidth = p.size;
      ctx.beginPath(); ctx.moveTo(p.px, p.py); ctx.lineTo(p.x, p.y); ctx.stroke();
      if (p.y > H + 20 || p.x < -20 || p.x > W + 20 || p.life > p.max) reset(p, false);
    }
  }

  window.addEventListener("resize", resize);
  resize();
  return { step, resize };
}

/* ---------- Start when the page is ready ---------- */
function boot() {
  const mount = document.getElementById("logo3d");
  if (!mount) return;
  const airCanvas = document.getElementById("airflow");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const air = airCanvas && !reduce ? createAirflow(airCanvas) : null;
  startLogo3D({ mount, fallback: document.querySelector(".welcome-logo"), air });
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
else boot();
