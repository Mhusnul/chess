import { useEffect, useRef } from "react";
import { ArrowRight } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import * as THREE from "three";

const CITIES = [
  { name: "Jakarta", lat: -6.2, lon: 106.82 },
  { name: "Surabaya", lat: -7.25, lon: 112.75 },
  { name: "Bandung", lat: -6.91, lon: 107.61 },
  { name: "Yogyakarta", lat: -7.8, lon: 110.36 },
  { name: "Medan", lat: 3.59, lon: 98.67 },
  { name: "Makassar", lat: -5.14, lon: 119.43 },
  { name: "Singapore", lat: 1.35, lon: 103.82 },
  { name: "Kuala Lumpur", lat: 3.14, lon: 101.69 },
  { name: "Manila", lat: 14.6, lon: 120.98 },
  { name: "Tokyo", lat: 35.68, lon: 139.69 },
  { name: "London", lat: 51.51, lon: -0.13 },
  { name: "New York", lat: 40.71, lon: -74.01 },
];

const REGIONS = 38;
const NODES = 2200;
const LINKS = 4;
const REACH = 0.2;
const CHORDS = 0.12;
const MAX_PULSES = 4;
const FOV = 20;
const CAMERA_Z = 16;
const PULSE_SPEED = 0.95;
const DEPLOY_EVERY = 7.5;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const smooth = (from, to, value) => {
  const t = clamp((value - from) / (to - from), 0, 1);
  return t * t * (3 - 2 * t);
};

const random = (seed) => {
  let state = (Math.floor(seed * 9973) ^ 0x2545f491) >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const normalize = (x, y, z) => {
  const length = Math.hypot(x, y, z) || 1;
  return [x / length, y / length, z / length];
};

const fromLatLon = (lat, lon) => {
  const phi = (lat * Math.PI) / 180;
  const lambda = (lon * Math.PI) / 180;
  return [
    Math.cos(phi) * Math.sin(lambda),
    Math.sin(phi),
    Math.cos(phi) * Math.cos(lambda),
  ];
};

const randomDirection = (next) => {
  const z = next() * 2 - 1;
  const angle = next() * Math.PI * 2;
  const r = Math.sqrt(1 - z * z);
  return [r * Math.cos(angle), r * Math.sin(angle), z];
};

const scatter = (point, amount, next) => {
  const gauss = () =>
    Math.sqrt(-2 * Math.log(Math.max(next(), 1e-6))) *
    Math.cos(Math.PI * 2 * next());
  return normalize(
    point[0] + gauss() * amount,
    point[1] + gauss() * amount,
    point[2] + gauss() * amount
  );
};

const slerp = (a, b, t) => {
  const omega = Math.acos(clamp(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1));
  if (omega < 1e-4) return a.slice();
  const s = Math.sin(omega);
  const wa = Math.sin((1 - t) * omega) / s;
  const wb = Math.sin(t * omega) / s;
  return normalize(
    a[0] * wa + b[0] * wb,
    a[1] * wa + b[1] * wb,
    a[2] * wa + b[2] * wb
  );
};

const buildNetwork = () => {
  const next = random(4.2);
  const hubs = CITIES.map((city) => fromLatLon(city.lat, city.lon));
  while (hubs.length < 27) hubs.push(randomDirection(next));
  const filaments = [];
  hubs.forEach((hub, i) => {
    const order = hubs
      .map((other, j) => ({
        j,
        d:
          j === i
            ? Infinity
            : 1 - (other[0] * hub[0] + other[1] * hub[1] + other[2] * hub[2]),
      }))
      .sort((a, b) => a.d - b.d);
    for (let n = 0; n < 3; n++) {
      const j = order[n].j;
      if (
        !filaments.some(([a, b]) => (a === i && b === j) || (a === j && b === i))
      ) {
        filaments.push([i, j]);
      }
    }
  });
  const points = new Float32Array(NODES * 3);
  for (let i = 0; i < NODES; i++) {
    const pick = next();
    let point;
    if (pick < 0.2775) point = randomDirection(next);
    else if (pick < 0.53)
      point = scatter(
        hubs[Math.floor(next() * hubs.length)],
        0.07 + next() * 0.06,
        next
      );
    else {
      const [a, b] = filaments[Math.floor(next() * filaments.length)];
      point = scatter(
        slerp(hubs[a], hubs[b], next()),
        0.018 + next() * 0.02,
        next
      );
    }
    points.set(point, i * 3);
  }
  const cells = new Map();
  const keyOf = (x, y, z) =>
    `${Math.floor(x / REACH)},${Math.floor(y / REACH)},${Math.floor(z / REACH)}`;
  for (let i = 0; i < NODES; i++) {
    const key = keyOf(points[i * 3], points[i * 3 + 1], points[i * 3 + 2]);
    const bucket = cells.get(key);
    if (bucket) bucket.push(i);
    else cells.set(key, [i]);
  }
  const degree = new Float32Array(NODES);
  const seen = new Set();
  const edges = [];
  const lengths = [];
  const link = (i, j, length, walk) => {
    const key = i < j ? i * NODES + j : j * NODES + i;
    if (seen.has(key)) return;
    seen.add(key);
    edges.push(i, j);
    lengths.push(length);
    if (walk) {
      degree[i] += 1;
      degree[j] += 1;
    }
  };
  const candidates = [];
  for (let i = 0; i < NODES; i++) {
    candidates.length = 0;
    const ax = points[i * 3];
    const ay = points[i * 3 + 1];
    const az = points[i * 3 + 2];
    const cx = Math.floor(ax / REACH);
    const cy = Math.floor(ay / REACH);
    const cz = Math.floor(az / REACH);
    for (let x = cx - 1; x <= cx + 1; x++) {
      for (let y = cy - 1; y <= cy + 1; y++) {
        for (let z = cz - 1; z <= cz + 1; z++) {
          for (const j of cells.get(`${x},${y},${z}`) ?? []) {
            if (j === i) continue;
            const d =
              (points[j * 3] - ax) ** 2 +
              (points[j * 3 + 1] - ay) ** 2 +
              (points[j * 3 + 2] - az) ** 2;
            if (d < REACH * REACH) candidates.push({ j, d });
          }
        }
      }
    }
    candidates.sort((a, b) => a.d - b.d);
    for (let n = 0; n < Math.min(LINKS, candidates.length); n++) {
      link(i, candidates[n].j, Math.sqrt(candidates[n].d), true);
    }
  }
  for (let c = 0; c < Math.round(NODES * CHORDS); c++) {
    const i = Math.floor(next() * NODES);
    for (let attempt = 0; attempt < 6; attempt++) {
      const j = Math.floor(next() * NODES);
      if (j === i) continue;
      const length = Math.hypot(
        points[j * 3] - points[i * 3],
        points[j * 3 + 1] - points[i * 3 + 1],
        points[j * 3 + 2] - points[i * 3 + 2]
      );
      if (length > 0.45 && length < 1.6) {
        link(i, j, length, false);
        break;
      }
    }
  }
  const seeds = new Float32Array(NODES);
  for (let i = 0; i < NODES; i++) seeds[i] = next();
  const regions = hubs.slice();
  while (regions.length < REGIONS) regions.push(randomDirection(next));
  return { points, degree, seeds, edges, lengths, regions };
};

const pulseChunk = `
uniform float uClock;
uniform float uDepthFade;
uniform vec4 uPulseTime;
uniform vec3 uPulseOrigin[${MAX_PULSES}];

float pulseGlow(vec3 direction) {
  float glow = 0.0;
  for (int k = 0; k < ${MAX_PULSES}; k++) {
    float age = uClock - uPulseTime[k];
    if (age < 0.0 || age > 12.0) continue;
    float travelled = acos(clamp(dot(direction, uPulseOrigin[k]), -1.0, 1.0));
    float front = age * ${PULSE_SPEED.toFixed(2)} - travelled;
    glow += exp(-front * front * 60.0) * exp(-age * 0.38) + smoothstep(0.0, 0.3, front) * exp(-age * 0.42) * 0.24;
  }
  return glow;
}
`;

const sharedChunk = `
${pulseChunk}
uniform float uTime;
uniform float uWorldRadius;
uniform vec2 uPointer;
uniform float uHover;
uniform float uAspect;

void shellLight(vec4 mv, out vec4 clip, out float depthLight, out float hover, out float front) {
  vec4 center = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  float facing = clamp((mv.z - center.z) / max(uWorldRadius, 1e-4), -1.0, 1.0);
  front = smoothstep(-0.6, 0.6, facing);
  float rim = 1.0 - abs(facing);
  depthLight = mix(1.0 - uDepthFade, 1.0, front) * (1.0 + rim * rim * 0.45);
  clip = projectionMatrix * mv;
  vec2 delta = (clip.xy / clip.w - uPointer) * vec2(uAspect, 1.0);
  hover = exp(-dot(delta, delta) / 0.04) * uHover * front;
}
`;

const nodeVertex = `
${sharedChunk}
attribute float aDegree;
attribute float aSeed;
uniform float uPixelRatio;
uniform float uIntro;
varying float vBright;
varying float vHeat;

void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vec4 clip;
  float depthLight;
  float hover;
  float front;
  shellLight(mv, clip, depthLight, hover, front);
  float pulse = pulseGlow(normalize(position)) * mix(1.0 - uDepthFade * 0.8, 1.0, front);
  float hub = min(aDegree / 6.0, 1.0);
  float twinkle = 0.78 + 0.22 * sin(uTime * (0.5 + aSeed * 1.3) + aSeed * 40.0);
  vHeat = clamp(hover * 0.9 + pulse, 0.0, 1.0);
  vBright = (depthLight * (0.5 + 0.5 * hub) * twinkle + hover * 1.1 + pulse * 1.3) * uIntro;
  gl_Position = clip;
  vec4 center = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  gl_PointSize = 2.6 * uPixelRatio * (center.z / min(mv.z, -1e-3)) * (0.65 + 0.7 * hub) * (1.0 + vHeat * 0.7);
}
`;

const nodeFragment = `
precision highp float;
uniform vec3 uBase;
uniform vec3 uHot;
uniform float uInk;
varying float vBright;
varying float vHeat;

void main() {
  float r = length(gl_PointCoord - 0.5) * 2.0;
  float amount = (1.0 - smoothstep(0.35, 1.0, r)) * vBright;
  if (amount < 0.003) discard;
  vec3 color = mix(uBase, uHot, clamp(vHeat + 0.25, 0.0, 1.0));
  float alpha = clamp(amount * (uInk > 0.5 ? 0.9 : 1.0), 0.0, 1.0);
  gl_FragColor = uInk > 0.5 ? vec4(color * alpha, alpha) : vec4(color * amount, alpha);
}
`;

const lineVertex = `
${sharedChunk}
attribute float aLength;
uniform float uIntro;
varying float vBright;
varying float vHover;
varying float vFront;
varying float vSpan;
varying vec3 vDirection;

void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vec4 clip;
  float depthLight;
  float hover;
  float front;
  shellLight(mv, clip, depthLight, hover, front);
  float span = 1.0 - smoothstep(${(REACH * 0.35).toFixed(3)}, ${REACH.toFixed(3)}, aLength);
  vBright = (depthLight * 0.42 * (0.35 + 0.65 * span) + hover * 0.55) * uIntro;
  vHover = hover;
  vFront = front;
  vSpan = mix(0.55, 1.0, span);
  vDirection = position;
  gl_Position = clip;
}
`;

const lineFragment = `
precision highp float;
${pulseChunk}
uniform vec3 uBase;
uniform vec3 uHot;
uniform float uInk;
uniform float uLineGain;
varying float vBright;
varying float vHover;
varying float vFront;
varying float vSpan;
varying vec3 vDirection;

void main() {
  float pulse = pulseGlow(normalize(vDirection)) * mix(1.0 - uDepthFade * 0.8, 1.0, vFront);
  vec3 color = mix(uBase, uHot, clamp(vHover * 0.8 + pulse, 0.0, 1.0));
  float amount = (vBright + pulse * 0.8) * vSpan * uLineGain;
  float alpha = clamp(amount * (uInk > 0.5 ? 0.85 : 1.0), 0.0, 1.0);
  gl_FragColor = uInk > 0.5 ? vec4(color * alpha, alpha) : vec4(color * amount, alpha);
}
`;

function createGlobe(
  root,
  stage,
  copy,
  labels,
  status,
  dot,
  courseCountText
) {
  const doc = root.ownerDocument;
  const view = doc.defaultView ?? window;
  const reduced = view.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canvas = doc.createElement("canvas");
  canvas.style.cssText =
    "position:absolute;inset:0;width:100%;height:100%;display:block";

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      premultipliedAlpha: true,
      powerPreference: "high-performance",
    });
  } catch {
    return null;
  }
  stage.appendChild(canvas);
  renderer.setClearColor(0x000000, 0);

  const network = buildNetwork();
  const nodeGeometry = new THREE.BufferGeometry();
  nodeGeometry.setAttribute(
    "position",
    new THREE.BufferAttribute(network.points, 3)
  );
  nodeGeometry.setAttribute(
    "aDegree",
    new THREE.BufferAttribute(network.degree, 1)
  );
  nodeGeometry.setAttribute("aSeed", new THREE.BufferAttribute(network.seeds, 1));

  const edgeCount = network.edges.length / 2;
  const linePositions = new Float32Array(edgeCount * 6);
  const lineLengths = new Float32Array(edgeCount * 2);
  for (let e = 0; e < edgeCount; e++) {
    const a = network.edges[e * 2];
    const b = network.edges[e * 2 + 1];
    linePositions.set(network.points.subarray(a * 3, a * 3 + 3), e * 6);
    linePositions.set(network.points.subarray(b * 3, b * 3 + 3), e * 6 + 3);
    lineLengths[e * 2] = network.lengths[e];
    lineLengths[e * 2 + 1] = network.lengths[e];
  }
  const lineGeometry = new THREE.BufferGeometry();
  lineGeometry.setAttribute(
    "position",
    new THREE.BufferAttribute(linePositions, 3)
  );
  lineGeometry.setAttribute(
    "aLength",
    new THREE.BufferAttribute(lineLengths, 1)
  );

  const uniforms = {
    uTime: { value: 0 },
    uClock: { value: 0 },
    uWorldRadius: { value: 1 },
    uDepthFade: { value: 0.88 },
    uPointer: { value: new THREE.Vector2(9, 9) },
    uHover: { value: 0 },
    uAspect: { value: 1 },
    uPulseTime: { value: new THREE.Vector4(-99, -99, -99, -99) },
    uPulseOrigin: {
      value: Array.from(
        { length: MAX_PULSES },
        () => new THREE.Vector3(0, 0, 1)
      ),
    },
    uPixelRatio: { value: 1 },
    uLineGain: { value: 1 },
    uIntro: { value: reduced ? 1 : 0 },
    uBase: { value: new THREE.Color("#7C6BFF") },
    uHot: { value: new THREE.Color("#FFE6FA") },
    uInk: { value: 0 },
  };

  const material = (vertexShader, fragmentShader) => {
    const m = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: THREE.CustomBlending,
    });
    m.blendEquation = THREE.AddEquation;
    m.blendSrc = THREE.OneFactor;
    m.blendDst = THREE.OneFactor;
    m.blendSrcAlpha = THREE.OneFactor;
    m.blendDstAlpha = THREE.OneMinusSrcAlphaFactor;
    return m;
  };

  const lineMaterial = material(lineVertex, lineFragment);
  const nodeMaterial = material(nodeVertex, nodeFragment);
  const group = new THREE.Group();
  const lines = new THREE.LineSegments(lineGeometry, lineMaterial);
  const nodes = new THREE.Points(nodeGeometry, nodeMaterial);
  lines.frustumCulled = false;
  nodes.frustumCulled = false;
  group.add(lines, nodes);
  const scene = new THREE.Scene();
  scene.add(group);

  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
  camera.position.set(0, 0, CAMERA_Z);

  const cities = CITIES.map(
    (city) => new THREE.Vector3(...fromLatLon(city.lat, city.lon))
  );
  const regions = network.regions.map(
    (point) => new THREE.Vector3(point[0], point[1], point[2])
  );
  const values = labels.map((label) =>
    label.querySelector("[data-latency]")
  );
  const widths = labels.map((label) => label.offsetWidth);
  const measure = () =>
    labels.forEach((label, i) => (widths[i] = label.offsetWidth));

  // Rotate slightly so Southeast Asia / Indonesia sits near the initial focal front
  const spin = new THREE.Quaternion().setFromAxisAngle(
    new THREE.Vector3(0, 1, 0),
    -1.85
  );
  const tilt = new THREE.Quaternion().setFromAxisAngle(
    new THREE.Vector3(1, 0, 0),
    THREE.MathUtils.degToRad(10)
  );
  const axis = new THREE.Vector3();
  const turn = new THREE.Quaternion();
  const world = new THREE.Vector3();
  const facingDirection = new THREE.Vector3();
  const toCamera = new THREE.Vector3();
  const raycaster = new THREE.Raycaster();
  const sphere = new THREE.Sphere();
  const ndc = new THREE.Vector2();
  const hit = new THREE.Vector3();

  const pulseTimes = [-99, -99, -99, -99];
  const pulseOrigins = Array.from(
    { length: MAX_PULSES },
    () => new THREE.Vector3(0, 0, 1)
  );
  let nextSlot = 0;
  let deploy = null;
  let nextDeploy = reduced ? Infinity : 2.2;
  let width = 1;
  let height = 1;
  let radiusPx = 1;
  let centerX = 0;
  let centerY = 0;
  let worldRadius = 1;
  let clock = 0;
  let time = 0;
  let introAt = -1;
  let spinVelocity = 0;
  let tiltVelocity = 0;
  let dragging = false;
  let dragX = 0;
  let dragY = 0;
  let travel = 0;
  let pointerX = 9;
  let pointerY = 9;
  let hover = 0;
  let inside = false;
  let copyBox = { left: 0, top: 0, right: 0, bottom: 0 };
  let raf = 0;
  let last = 0;
  let visible = true;
  let destroyed = false;

  const resize = () => {
    const box = root.getBoundingClientRect();
    const text = copy.getBoundingClientRect();
    if (box.width < 2 || box.height < 2) return;
    width = Math.max(1, box.width);
    height = Math.max(1, box.height);
    copyBox = {
      left: text.left - box.left,
      top: text.top - box.top,
      right: text.right - box.left,
      bottom: text.bottom - box.top,
    };
    const dpr = Math.min(view.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    uniforms.uPixelRatio.value = dpr;
    uniforms.uLineGain.value = 1 + (Math.max(dpr, 1) - 1) * 0.85;
    uniforms.uAspect.value = width / height;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    if (width >= 1024) {
      radiusPx = Math.min(height * 0.5, width * 0.34);
      centerX = Math.max(copyBox.right + 56 + radiusPx * 0.92, width * 0.7);
      centerY = height * 0.52;
    } else {
      radiusPx = Math.min(width * 0.62, 280);
      centerX = width * 0.5;
      centerY = copyBox.bottom + 48 + radiusPx;
    }
    const halfHeight =
      CAMERA_Z * Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    worldRadius = (radiusPx / height) * 2 * halfHeight;
    group.position.set(
      (centerX / width - 0.5) * 2 * halfHeight * (width / height),
      (0.5 - centerY / height) * 2 * halfHeight,
      0
    );
    group.scale.setScalar(worldRadius);
    uniforms.uWorldRadius.value = worldRadius;
  };

  const frontmost = () => {
    let best = 0;
    let score = -Infinity;
    cities.forEach((city, i) => {
      world.copy(city).applyQuaternion(group.quaternion);
      const s = world.z - Math.abs(world.y) * 0.4;
      if (s > score) {
        score = s;
        best = i;
      }
    });
    return cities[best];
  };

  const launch = (origin) => {
    const slot = nextSlot;
    nextSlot = (nextSlot + 1) % MAX_PULSES;
    pulseOrigins[slot].copy(origin);
    pulseTimes[slot] = clock;
    const latency = regions.map((region) =>
      Math.round(
        12 + (Math.acos(clamp(region.dot(origin), -1, 1)) / Math.PI) * 140
      )
    );
    deploy = {
      start: clock,
      arrivals: regions.map(
        (region) =>
          Math.acos(clamp(region.dot(origin), -1, 1)) / PULSE_SPEED
      ),
      latency,
      reached: 0,
      done: false,
    };
    values.forEach((value) => {
      if (value) value.style.opacity = "0";
    });
    dot.dataset.state = "deploying";
    status.textContent = `Menghubungkan sesi kelas · 0 dari ${REGIONS} wilayah`;
    nextDeploy = clock + DEPLOY_EVERY;
    schedule();
  };

  const updateDeploy = () => {
    if (!deploy) return;
    const age = clock - deploy.start;
    let reached = 0;
    deploy.arrivals.forEach((arrival, i) => {
      if (age >= arrival) {
        reached++;
        if (i < values.length) {
          const value = values[i];
          if (value && value.style.opacity !== "1") {
            value.textContent = `${deploy.latency[i]} murid`;
            value.style.opacity = "1";
            widths[i] = labels[i].offsetWidth;
          }
        }
      }
    });
    if (reached !== deploy.reached && !deploy.done) {
      deploy.reached = reached;
      status.textContent = `Menghubungkan sesi kelas · ${reached} dari ${REGIONS} wilayah`;
    }
    if (!deploy.done && reached >= REGIONS) {
      deploy.done = true;
      dot.dataset.state = "live";
      status.textContent = `Kelas aktif di ${REGIONS} wilayah · ${courseCountText.current}`;
    }
    if (deploy.done && age > Math.PI / PULSE_SPEED + 3.2) {
      values.forEach((value) => {
        if (value) value.style.opacity = "0";
      });
    }
  };

  const placeLabels = (intro) => {
    cities.forEach((city, i) => {
      const label = labels[i];
      if (!label) return;
      facingDirection.copy(city).applyQuaternion(group.quaternion);
      world
        .copy(facingDirection)
        .multiplyScalar(worldRadius)
        .add(group.position);
      toCamera.copy(camera.position).sub(world).normalize();
      const facing = facingDirection.dot(toCamera);
      world.project(camera);
      const x = (world.x * 0.5 + 0.5) * width;
      const y = (0.5 - world.y * 0.5) * height;
      const flip = x > width - 170;
      const span = widths[i] || 120;
      const left = flip ? x - span : x;
      const right = flip ? x : x + span;
      const overlaps =
        right > copyBox.left - 12 &&
        left < copyBox.right + 16 &&
        y > copyBox.top - 20 &&
        y < copyBox.bottom + 20;
      const inView =
        left > 8 && right < width - 8 && y > 16 && y < height - 16;
      const alpha =
        smooth(0.1, 0.36, facing) * intro * (overlaps || !inView ? 0 : 1);
      if ((label.dataset.side === "left") !== flip)
        label.dataset.side = flip ? "left" : "right";
      label.style.transform = `translate3d(${(flip ? x - span + 6 : x).toFixed(
        1
      )}px, ${y.toFixed(1)}px, 0)`;
      label.style.opacity = alpha.toFixed(3);
    });
  };

  const schedule = () => {
    if (destroyed || !visible || raf) return;
    raf = view.requestAnimationFrame(frame);
  };

  const frame = (now) => {
    raf = 0;
    if (destroyed) return;
    const dt =
      last && now - last < 100
        ? Math.min((now - last) / 1000, 0.05)
        : 1 / 60;
    last = now;
    if (introAt < 0) introAt = now;
    const intro = reduced ? 1 : smooth(0, 1, (now - introAt) / 1600);
    if (!reduced) {
      time += dt;
      clock += dt;
    }
    if (!dragging) {
      spinVelocity *= Math.exp(-dt * 1.6);
      tiltVelocity *= Math.exp(-dt * 2.4);
    }
    const drift = reduced ? 0 : 0.06 + (1 - intro) * 0.5;
    axis.set(0, 1, 0);
    turn.setFromAxisAngle(axis, (drift + spinVelocity) * dt);
    spin.premultiply(turn);
    axis.set(1, 0, 0);
    turn.setFromAxisAngle(axis, tiltVelocity * dt);
    spin.premultiply(turn);
    spin.normalize();
    group.quaternion.copy(tilt).multiply(spin);
    group.updateMatrixWorld();

    hover +=
      ((inside && !dragging && !reduced ? 1 : 0) - hover) *
      (1 - Math.exp(-dt * 5));
    uniforms.uHover.value = hover * 0.8;
    uniforms.uPointer.value.set(pointerX, pointerY);
    uniforms.uTime.value = time;
    uniforms.uClock.value = clock;
    uniforms.uIntro.value = intro;
    uniforms.uPulseTime.value.set(
      pulseTimes[0],
      pulseTimes[1],
      pulseTimes[2],
      pulseTimes[3]
    );
    pulseOrigins.forEach((origin, k) =>
      uniforms.uPulseOrigin.value[k].copy(origin)
    );

    if (clock >= nextDeploy) launch(frontmost());
    updateDeploy();
    placeLabels(intro);
    renderer.render(scene, camera);
    if (!reduced || dragging || Math.abs(spinVelocity) > 1e-4) schedule();
    else last = 0;
  };

  const local = (event) => {
    const box = root.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };

  const onGlobe = (x, y) =>
    Math.hypot(x - centerX, y - centerY) < radiusPx * 1.02;

  const isControl = (target) =>
    !!target?.closest?.(
      "a,button,input,textarea,select,label,[role=button]"
    );

  let lastMove = performance.now();
  const moveDt = () => {
    const now = performance.now();
    const s = (now - lastMove) / 1000;
    lastMove = now;
    return s;
  };

  const onMove = (event) => {
    const p = local(event);
    pointerX = (p.x / width) * 2 - 1;
    pointerY = 1 - (p.y / height) * 2;
    inside = onGlobe(p.x, p.y);
    root.style.cursor = dragging ? "grabbing" : inside ? "grab" : "";
    if (dragging) {
      const dx = (p.x - dragX) / height;
      const dy = (p.y - dragY) / height;
      dragX = p.x;
      dragY = p.y;
      travel += Math.hypot(dx, dy);
      const rate = 1 / Math.max(moveDt(), 1 / 240);
      spinVelocity = dx * 3.2 * rate * 0.35;
      tiltVelocity = event.pointerType === "mouse" ? dy * 3.2 * rate * 0.2 : 0;
      axis.set(0, 1, 0);
      turn.setFromAxisAngle(axis, dx * 3.2);
      spin.premultiply(turn);
      if (event.pointerType === "mouse") {
        axis.set(1, 0, 0);
        turn.setFromAxisAngle(axis, dy * 2.4);
        spin.premultiply(turn);
      }
    }
    schedule();
  };

  const onDown = (event) => {
    const p = local(event);
    if (!event.isPrimary || isControl(event.target) || !onGlobe(p.x, p.y))
      return;
    if (event.pointerType === "mouse") event.preventDefault();
    doc.getSelection()?.removeAllRanges();
    root.style.setProperty("user-select", "none");
    root.style.setProperty("-webkit-user-select", "none");
    dragging = true;
    travel = 0;
    dragX = p.x;
    dragY = p.y;
    moveDt();
    spinVelocity = 0;
    tiltVelocity = 0;
    root.setPointerCapture?.(event.pointerId);
    root.style.cursor = "grabbing";
    schedule();
  };

  const onUp = (event) => {
    if (!dragging) return;
    dragging = false;
    try {
      root.releasePointerCapture?.(event.pointerId);
    } catch {
      // ignore
    }
    root.style.removeProperty("user-select");
    root.style.removeProperty("-webkit-user-select");
    if (travel < 0.012 && !reduced) {
      const p = local(event);
      ndc.set((p.x / width) * 2 - 1, 1 - (p.y / height) * 2);
      raycaster.setFromCamera(ndc, camera);
      sphere.set(group.position, worldRadius);
      if (raycaster.ray.intersectSphere(sphere, hit)) {
        hit
          .sub(group.position)
          .normalize()
          .applyQuaternion(group.quaternion.clone().invert());
        launch(hit.clone());
      }
    }
    root.style.cursor = inside ? "grab" : "";
    schedule();
  };

  const onLeave = () => {
    inside = false;
    if (!dragging) root.style.cursor = "";
    schedule();
  };

  const resizeObserver = new ResizeObserver(() => {
    resize();
    measure();
    schedule();
  });
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    last = 0;
    schedule();
  });

  root.addEventListener("pointermove", onMove);
  root.addEventListener("pointerdown", onDown);
  root.addEventListener("pointerup", onUp);
  root.addEventListener("pointercancel", onUp);
  root.addEventListener("pointerleave", onLeave);
  resizeObserver.observe(root);
  resizeObserver.observe(copy);
  intersection.observe(root);

  resize();
  if (reduced) {
    dot.dataset.state = "live";
    status.textContent = `Kelas aktif di ${REGIONS} wilayah · ${courseCountText.current}`;
  }
  schedule();

  return {
    deploy: () => {
      if (reduced || (deploy && !deploy.done)) return;
      launch(frontmost());
    },
    destroy: () => {
      destroyed = true;
      view.cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      intersection.disconnect();
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerdown", onDown);
      root.removeEventListener("pointerup", onUp);
      root.removeEventListener("pointercancel", onUp);
      root.removeEventListener("pointerleave", onLeave);
      root.style.cursor = "";
      root.style.removeProperty("user-select");
      root.style.removeProperty("-webkit-user-select");
      nodeGeometry.dispose();
      lineGeometry.dispose();
      lineMaterial.dispose();
      nodeMaterial.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}

const sequence = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09, delayChildren: 0.1 } },
};

const rise = {
  hidden: { opacity: 0, y: 14, filter: "blur(6px)" },
  show: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.9, ease: [0.16, 1, 0.3, 1] },
  },
};

export function Hero26Globe({ courseCount = "..." }) {
  const reduceMotion = useReducedMotion();
  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const copyRef = useRef(null);
  const labelsRef = useRef(null);
  const statusRef = useRef(null);
  const dotRef = useRef(null);
  const globeRef = useRef(null);
  const courseCountTextRef = useRef(`${courseCount} paket tersedia`);

  useEffect(() => {
    courseCountTextRef.current =
      courseCount === "..." ? "Memuat paket..." : `${courseCount} paket tersedia`;
  }, [courseCount]);

  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    const copy = copyRef.current;
    const labels = labelsRef.current;
    const status = statusRef.current;
    const dot = dotRef.current;
    if (!section || !stage || !copy || !labels || !status || !dot) return;

    const globe = createGlobe(
      section,
      stage,
      copy,
      Array.from(labels.children),
      status,
      dot,
      courseCountTextRef
    );
    globeRef.current = globe;
    return () => {
      globe?.destroy();
      globeRef.current = null;
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      aria-label="Header Program Kelas"
      className="relative isolate flex min-h-screen w-full touch-pan-y items-start overflow-hidden bg-[#0a0a0a] px-4 pt-28 pb-16 text-[#fafafa] sm:px-6 lg:items-center lg:px-8 lg:py-24"
    >
      <div
        ref={stageRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
      />

      {/* Subtle bottom fade into next section */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#0a0a0a] to-transparent z-[3]"
      />

      <div
        ref={labelsRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[5]"
      >
        {CITIES.map((city) => (
          <div
            key={city.name}
            data-side="right"
            className="absolute top-0 left-0 -mt-2 -ml-[3px] flex items-center gap-2 text-xs whitespace-nowrap opacity-0 will-change-transform [text-shadow:0_0_10px_#0a0a0a,0_0_3px_#0a0a0a] data-[side=left]:flex-row-reverse"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-white shadow-[0_0_0_3px_rgba(255,255,255,0.12)]" />
            <span className="font-medium text-neutral-200">{city.name}</span>
            <span
              data-latency=""
              className="text-[#B19EEF] opacity-0 tabular-nums transition-opacity duration-500"
            />
          </div>
        ))}
      </div>

      <div className="relative z-10 mx-auto w-full max-w-[1440px] sm:px-2 lg:px-8">
        <motion.div
          ref={copyRef}
          variants={sequence}
          initial={reduceMotion ? false : "hidden"}
          animate="show"
          className="max-w-[35rem]"
        >
          <motion.div
            variants={rise}
            className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-neutral-300 backdrop-blur-md"
          >
            <span
              className="h-1.5 w-1.5 rounded-full bg-[#B19EEF] shadow-[0_0_8px_#B19EEF]"
              aria-hidden
            />
            <span>Akademi Catur &middot; Online &amp; Offline</span>
          </motion.div>

          <motion.h1
            variants={rise}
            className="font-instrument-serif font-normal text-[3.25rem] leading-[0.98] tracking-[-0.025em] text-[#fafafa] sm:text-6xl lg:text-[5rem]"
          >
            Belajar catur.
            <br />
            <span className="italic text-[#B19EEF]">Dari mana saja.</span>
          </motion.h1>

          <motion.p
            variants={rise}
            className="mt-6 max-w-[29rem] text-[15px] leading-relaxed text-pretty text-[#a3a3a3] sm:text-lg"
          >
            Kelas catur online &amp; offline bersama{" "}
            <span className="font-medium text-[#fafafa]">
              CM Dziththauly Ramadhan
            </span>{" "}
            — terhubung dengan murid dari {REGIONS} kota &amp; wilayah dengan
            kurikulum terstruktur.
          </motion.p>

          <motion.div
            variants={rise}
            className="mt-9 flex flex-col gap-3 sm:flex-row"
          >
            <a
              href="#daftar-kelas"
              onPointerEnter={() => globeRef.current?.deploy()}
              onFocus={() => globeRef.current?.deploy()}
              className="group inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#fafafa] px-6 text-[15px] font-medium text-[#0a0a0a] transition-colors duration-200 hover:bg-neutral-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Jelajahi Paket Kelas
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            </a>
            <a
              href="#jalur-level"
              className="inline-flex h-12 cursor-pointer items-center justify-center rounded-full bg-white/[0.07] px-6 text-[15px] font-medium text-[#fafafa] transition-colors duration-200 hover:bg-white/[0.12] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Pilih Jalur Level
            </a>
          </motion.div>

          <motion.div
            variants={rise}
            aria-hidden="true"
            className="mt-10 inline-flex max-w-full items-center gap-2.5 rounded-full bg-white/[0.05] py-2 pr-4 pl-3 text-[13px] text-[#a3a3a3] tabular-nums"
          >
            <span
              ref={dotRef}
              data-state="live"
              className="h-1.5 w-1.5 shrink-0 rounded-full bg-neutral-500 transition-colors duration-300 data-[state=deploying]:bg-[#B19EEF] data-[state=live]:bg-white"
            />
            <span ref={statusRef} className="truncate">
              Kelas aktif di {REGIONS} wilayah &middot;{" "}
              {courseCount === "..."
                ? "Memuat paket..."
                : `${courseCount} paket tersedia`}
            </span>
          </motion.div>
        </motion.div>

        <div aria-hidden="true" className="h-[min(28rem,110vw)] lg:hidden" />
      </div>
    </section>
  );
}

export default Hero26Globe;
