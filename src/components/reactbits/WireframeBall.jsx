import { useCallback, useEffect, useRef } from "react";
import * as THREE from "three";

const strandVertex = `
attribute vec2 corner;
attribute vec3 aHead;
attribute vec3 aTail;

uniform mat3 uFrame;
uniform vec2 uProject;
uniform float uReach;

varying vec2 vPoint;
varying vec2 vHead;
varying vec2 vTail;
varying float vSlab;

void main() {
  vec3 head = uFrame * aHead;
  vec3 tail = uFrame * aTail;

  vec2 a = head.xy;
  vec2 b = tail.xy;
  vec2 run = b - a;
  float span = length(run);
  vec2 along = span > 1e-6 ? run / span : vec2(1.0, 0.0);
  vec2 side = vec2(-along.y, along.x);

  float u = corner.x;
  float v = corner.y * 2.0 - 1.0;
  vec2 seat = a + along * (u * span + (u * 2.0 - 1.0) * uReach) + side * v * uReach;

  vPoint = seat;
  vHead = a;
  vTail = b;
  vSlab = (head.z + tail.z) * 0.5;

  gl_Position = vec4(seat * uProject, 0.0, 1.0);
}
`;

const strandFragment = `
precision highp float;

uniform vec3 uInk;
uniform vec3 uDepthInk;
uniform float uYield;
uniform float uCore;
uniform float uTint;
uniform float uRecede;
uniform float uShell;

varying vec2 vPoint;
varying vec2 vHead;
varying vec2 vTail;
varying float vSlab;

void main() {
  vec2 rel = vPoint - vHead;
  vec2 run = vTail - vHead;
  float t = clamp(dot(rel, run) / max(dot(run, run), 1e-8), 0.0, 1.0);
  float gap = length(rel - run * t);

  float lift = uYield / (uCore + gap);

  float depth = clamp(vSlab / uShell * 0.5 + 0.5, 0.0, 1.0);
  lift *= mix(1.0, depth, uRecede);

  vec3 hue = mix(uInk, uDepthInk, uTint * (1.0 - depth));

  gl_FragColor = vec4(hue * lift, lift);
}
`;

const nodeVertex = `
attribute vec2 corner;
attribute vec3 aSeat;
attribute float aWeight;

uniform mat3 uFrame;
uniform vec2 uProject;
uniform float uReach;

varying vec2 vOffset;
varying float vWeight;
varying float vSlab;

void main() {
  vec3 seat = uFrame * aSeat;
  vec2 pull = (corner * 2.0 - 1.0) * uReach;

  vOffset = pull;
  vWeight = aWeight;
  vSlab = seat.z;

  gl_Position = vec4((seat.xy + pull) * uProject, 0.0, 1.0);
}
`;

const nodeFragment = `
precision highp float;

uniform vec3 uInk;
uniform vec3 uDepthInk;
uniform float uGrain;
uniform float uYield;
uniform float uTint;
uniform float uRecede;
uniform float uShell;

varying vec2 vOffset;
varying float vWeight;
varying float vSlab;

void main() {
  float bead = smoothstep(uGrain, 0.0, length(vOffset));
  if (bead <= 0.0) discard;

  float depth = clamp(vSlab / uShell * 0.5 + 0.5, 0.0, 1.0);
  float lift = bead * vWeight * uYield * mix(1.0, depth, uRecede);

  vec3 hue = mix(uInk, uDepthInk, uTint * (1.0 - depth));

  gl_FragColor = vec4(hue * lift, lift);
}
`;

const GOLD = (1 + Math.sqrt(5)) / 2;
const HOUSE_RADIUS = Math.hypot(1.28, 1);
const EDGE_CUTOFF = 0.0035;

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

const readHex = (hex, fallback) => {
  const tone = new THREE.Color();
  try {
    tone.set(hex);
  } catch {
    tone.set(fallback);
  }
  return tone;
};

const seedPoints = (shape, stretch) => {
  if (shape === "tetrahedron") {
    return [
      [1, 1, 1],
      [-1, -1, 1],
      [-1, 1, -1],
      [1, -1, -1],
    ];
  }

  if (shape === "cube") {
    const out = [];
    for (let x = -1; x <= 1; x += 2) {
      for (let y = -1; y <= 1; y += 2) {
        for (let z = -1; z <= 1; z += 2) out.push([x, y, z]);
      }
    }
    return out;
  }

  if (shape === "octahedron") {
    return [
      [1, 0, 0],
      [-1, 0, 0],
      [0, 1, 0],
      [0, -1, 0],
      [0, 0, 1],
      [0, 0, -1],
    ];
  }

  if (shape === "dodecahedron") {
    const out = [];
    for (let x = -1; x <= 1; x += 2) {
      for (let y = -1; y <= 1; y += 2) {
        for (let z = -1; z <= 1; z += 2) out.push([x, y, z]);
      }
    }
    const short = 1 / GOLD;
    for (let a = -1; a <= 1; a += 2) {
      for (let b = -1; b <= 1; b += 2) {
        out.push([0, a * short, b * GOLD]);
        out.push([a * short, b * GOLD, 0]);
        out.push([a * GOLD, 0, b * short]);
      }
    }
    return out;
  }

  const out = [];
  for (let a = -1; a <= 1; a += 2) {
    for (let b = -1; b <= 1; b += 2) {
      out.push([a * stretch, b, 0]);
      out.push([0, a * stretch, b]);
      out.push([b, 0, a * stretch]);
    }
  }
  return out;
};

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

const norm = (a) => Math.hypot(a[0], a[1], a[2]);

const hullRings = (pts) => {
  const total = pts.length;
  const claimed = new Set();
  const rings = [];

  for (let i = 0; i < total; i++) {
    for (let j = i + 1; j < total; j++) {
      for (let k = j + 1; k < total; k++) {
        const raw = cross(sub(pts[j], pts[i]), sub(pts[k], pts[i]));
        const mag = norm(raw);
        if (mag < 1e-6) continue;

        let axis = [raw[0] / mag, raw[1] / mag, raw[2] / mag];
        let plane = dot3(axis, pts[i]);
        if (plane < 0) {
          axis = [-axis[0], -axis[1], -axis[2]];
          plane = -plane;
        }
        if (plane < 1e-6) continue;

        const flat = [];
        let outside = false;
        for (let m = 0; m < total && !outside; m++) {
          const gap = dot3(axis, pts[m]) - plane;
          if (gap > 1e-6) outside = true;
          else if (gap > -1e-6) flat.push(m);
        }
        if (outside || flat.length < 3) continue;

        const tag = flat.join("_");
        if (claimed.has(tag)) continue;
        claimed.add(tag);

        const hub = [0, 0, 0];
        flat.forEach((m) => {
          hub[0] += pts[m][0] / flat.length;
          hub[1] += pts[m][1] / flat.length;
          hub[2] += pts[m][2] / flat.length;
        });

        const spoke = sub(pts[flat[0]], hub);
        const sLen = norm(spoke);
        const ex = [spoke[0] / sLen, spoke[1] / sLen, spoke[2] / sLen];
        const ey = cross(axis, ex);

        rings.push(
          flat
            .map((m) => {
              const d = sub(pts[m], hub);
              return { m, a: Math.atan2(dot3(d, ey), dot3(d, ex)) };
            })
            .sort((x, y) => x.a - y.a)
            .map((x) => x.m),
        );
      }
    }
  }

  return rings;
};

const buildLattice = (shape, detail, stretch) => {
  const seeds = seedPoints(shape, stretch);
  const rings = hullRings(seeds);
  const shell = norm(seeds[0]) || 1;

  const pts = seeds.map((p) => p.slice());
  const pairs = new Set();
  const link = (a, b) => pairs.add(a < b ? `${a}:${b}` : `${b}:${a}`);

  if (detail <= 0) {
    rings.forEach((ring) => {
      for (let i = 0; i < ring.length; i++) {
        link(ring[i], ring[(i + 1) % ring.length]);
      }
    });
  } else {
    const onShell = (p) => {
      const len = norm(p) || 1;
      return [(p[0] / len) * shell, (p[1] / len) * shell, (p[2] / len) * shell];
    };

    let tris = [];
    rings.forEach((ring) => {
      if (ring.length === 3) {
        tris.push([ring[0], ring[1], ring[2]]);
        return;
      }
      const hub = [0, 0, 0];
      ring.forEach((m) => {
        hub[0] += pts[m][0] / ring.length;
        hub[1] += pts[m][1] / ring.length;
        hub[2] += pts[m][2] / ring.length;
      });
      const hubIndex = pts.push(onShell(hub)) - 1;
      for (let i = 0; i < ring.length; i++) {
        tris.push([hubIndex, ring[i], ring[(i + 1) % ring.length]]);
      }
    });

    for (let pass = 0; pass < detail; pass++) {
      const cut = new Map();
      const halve = (a, b) => {
        const tag = a < b ? `${a}:${b}` : `${b}:${a}`;
        const hit = cut.get(tag);
        if (hit !== undefined) return hit;
        const mid = onShell([
          (pts[a][0] + pts[b][0]) / 2,
          (pts[a][1] + pts[b][1]) / 2,
          (pts[a][2] + pts[b][2]) / 2,
        ]);
        const made = pts.push(mid) - 1;
        cut.set(tag, made);
        return made;
      };

      const next = [];
      tris.forEach(([a, b, c]) => {
        const ab = halve(a, b);
        const bc = halve(b, c);
        const ca = halve(c, a);
        next.push([a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]);
      });
      tris = next;
    }

    tris.forEach(([a, b, c]) => {
      link(a, b);
      link(b, c);
      link(c, a);
    });
  }

  const live = new Map();
  const heads = [];
  const tails = [];
  const degree = new Map();

  pairs.forEach((tag) => {
    const [a, b] = tag.split(":").map(Number);
    [a, b].forEach((m) => {
      if (!live.has(m)) live.set(m, live.size);
      degree.set(m, (degree.get(m) ?? 0) + 1);
    });
    heads.push(a);
    tails.push(b);
  });

  const gain = HOUSE_RADIUS / shell;
  const seats = new Float32Array(live.size * 3);
  const weights = new Float32Array(live.size);
  live.forEach((slot, m) => {
    seats[slot * 3] = pts[m][0] * gain;
    seats[slot * 3 + 1] = pts[m][1] * gain;
    seats[slot * 3 + 2] = pts[m][2] * gain;
    weights[slot] = degree.get(m) ?? 0;
  });

  const head = new Float32Array(heads.length * 3);
  const tail = new Float32Array(heads.length * 3);
  heads.forEach((m, i) => {
    const s = live.get(m) * 3;
    head[i * 3] = seats[s];
    head[i * 3 + 1] = seats[s + 1];
    head[i * 3 + 2] = seats[s + 2];
  });
  tails.forEach((m, i) => {
    const s = live.get(m) * 3;
    tail[i * 3] = seats[s];
    tail[i * 3 + 1] = seats[s + 1];
    tail[i * 3 + 2] = seats[s + 2];
  });

  return {
    seats,
    weights,
    head,
    tail,
    nodeCount: live.size,
    edgeCount: heads.length,
  };
};

const quadCorners = () => {
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute(
    "corner",
    new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2),
  );
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Infinity);
  return geo;
};

export function WireframeBall({
  shape = "icosahedron",
  detail = 0,
  stretch = 1.28,
  zoom = 1,
  speed = 1,
  wobble = 0,
  showEdges = true,
  edgeColor = "#B19EEF",
  edgeGlow = 1,
  edgeThickness = 0.02,
  showVertices = true,
  vertexColor = "#fafafa",
  vertexSize = 0.032,
  vertexGlow = 0.148,
  depthColor = "#5227FF",
  depthTint = 0,
  depthFade = 0,
  backgroundColor = "transparent",
  brightness = 1,
  opacity = 1,
  cursorInteraction = true,
  cursorTilt = 0.35,
  dragToSpin = true,
  spinFriction = 0.94,
  adaptiveQuality = true,
  targetFps = 60,
  dpr = 2,
  paused = false,
  className = "",
  style,
  children,
}) {
  const rootRef = useRef(null);
  const stageRef = useRef(null);
  const grip = useRef({ active: false, x: 0, y: 0, id: -1 });
  const drift = useRef({
    yaw: 0,
    pitch: 0,
    yawRate: 0,
    pitchRate: 0,
    tiltX: 0,
    tiltY: 0,
    aimX: 0,
    aimY: 0,
    dragging: false,
    friction: spinFriction,
  });

  const propsRef = useRef({
    shape,
    detail,
    stretch,
    zoom,
    speed,
    wobble,
    showEdges,
    edgeColor,
    edgeGlow,
    edgeThickness,
    showVertices,
    vertexColor,
    vertexSize,
    vertexGlow,
    depthColor,
    depthTint,
    depthFade,
    brightness,
    opacity,
    adaptiveQuality,
    targetFps,
    dpr,
    paused,
  });

  propsRef.current = {
    shape,
    detail,
    stretch,
    zoom,
    speed,
    wobble,
    showEdges,
    edgeColor,
    edgeGlow,
    edgeThickness,
    showVertices,
    vertexColor,
    vertexSize,
    vertexGlow,
    depthColor,
    depthTint,
    depthFade,
    brightness,
    opacity,
    adaptiveQuality,
    targetFps,
    dpr,
    paused,
  };

  const latticeCtlRef = useRef(null);

  useEffect(() => {
    drift.current.friction = spinFriction;
  }, [spinFriction]);

  useEffect(() => {
    latticeCtlRef.current?.rebuild(shape, detail, stretch);
  }, [shape, detail, stretch]);

  useEffect(() => {
    const root = rootRef.current;
    const stage = stageRef.current;
    if (!root || !stage) return;

    const doc = root.ownerDocument;
    const view = doc.defaultView ?? window;
    const canvas = doc.createElement("canvas");
    canvas.style.cssText =
      "position:absolute;inset:0;width:100%;height:100%;display:block";

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: false,
        premultipliedAlpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    stage.appendChild(canvas);
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const strandUniforms = {
      uFrame: { value: new THREE.Matrix3() },
      uProject: { value: new THREE.Vector2(1, 1) },
      uReach: { value: 0.2 },
      uInk: { value: new THREE.Color("#ffffff") },
      uDepthInk: { value: new THREE.Color("#7aa2ff") },
      uYield: { value: 0.0008 },
      uCore: { value: 0.02 },
      uTint: { value: 0 },
      uRecede: { value: 0 },
      uShell: { value: HOUSE_RADIUS },
    };

    const nodeUniforms = {
      uFrame: { value: new THREE.Matrix3() },
      uProject: { value: new THREE.Vector2(1, 1) },
      uReach: { value: 0.032 },
      uInk: { value: new THREE.Color("#ffffff") },
      uDepthInk: { value: new THREE.Color("#7aa2ff") },
      uGrain: { value: 0.032 },
      uYield: { value: 0.148 },
      uTint: { value: 0 },
      uRecede: { value: 0 },
      uShell: { value: HOUSE_RADIUS },
    };

    const strandMaterial = new THREE.ShaderMaterial({
      vertexShader: strandVertex,
      fragmentShader: strandFragment,
      uniforms: strandUniforms,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneFactor,
      blendSrcAlpha: THREE.OneFactor,
      blendDstAlpha: THREE.OneFactor,
    });

    const nodeMaterial = new THREE.ShaderMaterial({
      vertexShader: nodeVertex,
      fragmentShader: nodeFragment,
      uniforms: nodeUniforms,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneFactor,
      blendSrcAlpha: THREE.OneFactor,
      blendDstAlpha: THREE.OneFactor,
    });

    let strandGeo = quadCorners();
    let nodeGeo = quadCorners();

    const strandMesh = new THREE.Mesh(strandGeo, strandMaterial);
    strandMesh.frustumCulled = false;
    strandMesh.renderOrder = 0;

    const nodeMesh = new THREE.Mesh(nodeGeo, nodeMaterial);
    nodeMesh.frustumCulled = false;
    nodeMesh.renderOrder = 1;

    scene.add(strandMesh);
    scene.add(nodeMesh);

    const rebuildLattice = (nextShape, nextDetail, nextStretch) => {
      const lattice = buildLattice(
        nextShape,
        clamp(Math.round(nextDetail), 0, 3),
        nextStretch,
      );

      const nextStrand = quadCorners();
      nextStrand.setAttribute(
        "aHead",
        new THREE.InstancedBufferAttribute(lattice.head, 3),
      );
      nextStrand.setAttribute(
        "aTail",
        new THREE.InstancedBufferAttribute(lattice.tail, 3),
      );
      nextStrand.instanceCount = lattice.edgeCount;

      const nextNode = quadCorners();
      nextNode.setAttribute(
        "aSeat",
        new THREE.InstancedBufferAttribute(lattice.seats, 3),
      );
      nextNode.setAttribute(
        "aWeight",
        new THREE.InstancedBufferAttribute(lattice.weights, 1),
      );
      nextNode.instanceCount = lattice.nodeCount;

      strandGeo.dispose();
      nodeGeo.dispose();
      strandGeo = nextStrand;
      nodeGeo = nextNode;
      strandMesh.geometry = strandGeo;
      nodeMesh.geometry = nodeGeo;
    };

    const initialProps = propsRef.current;
    rebuildLattice(
      initialProps.shape,
      initialProps.detail,
      initialProps.stretch,
    );
    latticeCtlRef.current = { rebuild: rebuildLattice };

    const motionQuery = view.matchMedia("(prefers-reduced-motion: reduce)");
    let reduced = motionQuery.matches;
    const onMotionChange = () => {
      reduced = motionQuery.matches;
    };
    motionQuery.addEventListener("change", onMotionChange);

    let width = 1;
    let height = 1;
    let baseDpr = 1;
    const budget = {
      since: 0,
      frames: 0,
      scale: 1,
      roof: Infinity,
      good: 0,
      warm: 0,
    };

    const syncSize = () => {
      const nextWidth = Math.max(1, Math.round(root.clientWidth));
      const nextHeight = Math.max(1, Math.round(root.clientHeight));
      const nextBaseDpr = clamp(
        Math.min(view.devicePixelRatio || 1, propsRef.current.dpr),
        0.5,
        2,
      );
      if (
        nextWidth === width &&
        nextHeight === height &&
        nextBaseDpr === baseDpr
      ) {
        return;
      }
      width = nextWidth;
      height = nextHeight;
      baseDpr = nextBaseDpr;
      renderer.setPixelRatio(baseDpr * budget.scale);
      renderer.setSize(width, height, false);
    };

    syncSize();
    const resizeObserver = new ResizeObserver(syncSize);
    resizeObserver.observe(root);

    let visible = false;
    let destroyed = false;
    let lost = false;
    let raf = 0;
    let last = 0;
    let clock = 0.8;

    const frame = (now) => {
      raf = 0;
      if (destroyed || lost || !visible) return;

      const step =
        last && now - last < 100
          ? Math.min(Math.max((now - last) / 1000, 0), 0.05)
          : 1 / 60;
      last = now;

      const cfg = propsRef.current;
      if (!cfg.paused && !reduced) clock += step * cfg.speed;

      const t = clock;
      const px = Math.sin(t / 3.14);
      const py = Math.sin(t / 1.28);
      const pz = Math.sin(t / 5.12);
      const pLen = Math.hypot(px, py, pz);
      const p =
        pLen < 1e-5
          ? [0.577, 0.577, 0.577]
          : [px / pLen, py / pLen, pz / pLen];
      const guide = [1, 1, 1];
      let q = cross(p, guide);
      let qLen = norm(q);
      if (qLen < 1e-5) {
        q = cross(p, [0, 1, 0]);
        qLen = norm(q) || 1;
      }
      q = [q[0] / qLen, q[1] / qLen, q[2] / qLen];
      const r = cross(q, p);

      const d = drift.current;
      if (!d.dragging) {
        d.yaw += d.yawRate * step * 60;
        d.pitch += d.pitchRate * step * 60;
        const decay = Math.pow(clamp(d.friction, 0.5, 0.999), step * 60);
        d.yawRate *= decay;
        d.pitchRate *= decay;
      }
      const ease = 1 - Math.pow(0.001, step);
      d.tiltX += (d.aimX - d.tiltX) * ease;
      d.tiltY += (d.aimY - d.tiltY) * ease;

      const yaw = d.yaw + d.tiltX;
      const pitch = d.pitch + d.tiltY;
      const sy = Math.sin(yaw);
      const cy = Math.cos(yaw);
      const sp = Math.sin(pitch);
      const cp = Math.cos(pitch);

      const spin = (v) => {
        const x = v[0] * cy + v[2] * sy;
        const z = -v[0] * sy + v[2] * cy;
        const y = v[1] * cp - z * sp;
        return [x, y, v[1] * sp + z * cp];
      };

      const P = spin(p);
      const Q = spin(q);
      const R = spin(r);

      const breathe = 1 + Math.sin(t * 0.37) * cfg.wobble;
      const shell = HOUSE_RADIUS * breathe;
      const span = 6 / Math.max(cfg.zoom, 0.05);
      const floor = Math.min(width, height) || 1;
      const projX = (2 * floor) / (Math.max(width, 1) * span);
      const projY = (2 * floor) / (Math.max(height, 1) * span);

      const gain = cfg.brightness * cfg.opacity * breathe;
      const k = 0.0008 * cfg.edgeGlow * gain;
      const reach = clamp(k / EDGE_CUTOFF - cfg.edgeThickness, 0.03, 2.5);

      strandMesh.visible = cfg.showEdges;
      nodeMesh.visible = cfg.showVertices;

      strandUniforms.uFrame.value.set(
        P[0] * breathe,
        Q[0] * breathe,
        R[0] * breathe,
        P[1] * breathe,
        Q[1] * breathe,
        R[1] * breathe,
        P[2] * breathe,
        Q[2] * breathe,
        R[2] * breathe,
      );
      nodeUniforms.uFrame.value.copy(strandUniforms.uFrame.value);

      strandUniforms.uProject.value.set(projX, projY);
      nodeUniforms.uProject.value.set(projX, projY);

      strandUniforms.uReach.value = reach;
      strandUniforms.uYield.value = k;
      strandUniforms.uCore.value = Math.max(cfg.edgeThickness, 1e-4);
      strandUniforms.uTint.value = cfg.depthTint;
      strandUniforms.uRecede.value = cfg.depthFade;
      strandUniforms.uShell.value = shell;
      strandUniforms.uInk.value.copy(readHex(cfg.edgeColor, "#ffffff"));
      strandUniforms.uDepthInk.value.copy(readHex(cfg.depthColor, "#5227FF"));

      nodeUniforms.uReach.value = Math.max(cfg.vertexSize, 1e-4);
      nodeUniforms.uGrain.value = Math.max(cfg.vertexSize, 1e-4);
      nodeUniforms.uYield.value = cfg.vertexGlow * gain;
      nodeUniforms.uTint.value = cfg.depthTint;
      nodeUniforms.uRecede.value = cfg.depthFade;
      nodeUniforms.uShell.value = shell;
      nodeUniforms.uInk.value.copy(readHex(cfg.vertexColor, "#ffffff"));
      nodeUniforms.uDepthInk.value.copy(strandUniforms.uDepthInk.value);

      if (cfg.adaptiveQuality) {
        budget.warm += step;
        if (budget.warm > 0.5) {
          budget.frames += 1;
          budget.since += step;
          if (budget.since >= 0.75) {
            const fps = budget.frames / budget.since;
            if (fps < cfg.targetFps * 0.85 && budget.scale > 0.5) {
              budget.roof = Math.min(budget.roof, budget.scale);
              budget.scale = Math.max(0.5, budget.scale * 0.75);
              budget.good = 0;
              renderer.setPixelRatio(baseDpr * budget.scale);
            } else if (fps > cfg.targetFps * 0.95) {
              budget.good += 1;
              const lift = Math.min(1, budget.scale * 1.25);
              if (budget.good >= 3 && lift < budget.roof && budget.scale < 1) {
                budget.scale = lift;
                budget.good = 0;
                renderer.setPixelRatio(baseDpr * budget.scale);
              }
            }
            budget.frames = 0;
            budget.since = 0;
          }
        }
      }

      renderer.render(scene, camera);
      raf = view.requestAnimationFrame(frame);
    };

    const schedule = () => {
      if (destroyed || lost || !visible || raf) return;
      raf = view.requestAnimationFrame(frame);
    };

    const intersection = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible) {
          last = 0;
          schedule();
        } else if (raf) {
          view.cancelAnimationFrame(raf);
          raf = 0;
        }
      },
      { rootMargin: "200px" },
    );
    intersection.observe(root);

    const onLost = (event) => {
      event.preventDefault();
      lost = true;
      if (raf) {
        view.cancelAnimationFrame(raf);
        raf = 0;
      }
    };
    const onRestored = () => {
      lost = false;
      last = 0;
      schedule();
    };

    canvas.addEventListener("webglcontextlost", onLost);
    canvas.addEventListener("webglcontextrestored", onRestored);

    return () => {
      destroyed = true;
      latticeCtlRef.current = null;
      if (raf) view.cancelAnimationFrame(raf);
      motionQuery.removeEventListener("change", onMotionChange);
      resizeObserver.disconnect();
      intersection.disconnect();
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      strandGeo.dispose();
      nodeGeo.dispose();
      strandMaterial.dispose();
      nodeMaterial.dispose();
      renderer.dispose();
      canvas.remove();
    };
  }, []);

  const aimAt = useCallback(
    (event) => {
      const node = rootRef.current;
      if (!node) return;
      const box = node.getBoundingClientRect();
      const nx = (event.clientX - box.left) / Math.max(box.width, 1) - 0.5;
      const ny = (event.clientY - box.top) / Math.max(box.height, 1) - 0.5;
      const d = drift.current;

      if (grip.current.active) {
        const dx = event.clientX - grip.current.x;
        const dy = event.clientY - grip.current.y;
        grip.current.x = event.clientX;
        grip.current.y = event.clientY;
        const yawStep = (dx / Math.max(box.width, 1)) * Math.PI * 2;
        const pitchStep = (dy / Math.max(box.height, 1)) * Math.PI * 2;
        d.yaw += yawStep;
        d.pitch += pitchStep;
        d.yawRate = yawStep * 0.5;
        d.pitchRate = pitchStep * 0.5;
        return;
      }

      if (!cursorInteraction) return;
      d.aimX = nx * cursorTilt;
      d.aimY = ny * cursorTilt;
    },
    [cursorInteraction, cursorTilt],
  );

  const release = useCallback(() => {
    drift.current.aimX = 0;
    drift.current.aimY = 0;
  }, []);

  const seize = useCallback(
    (event) => {
      if (!dragToSpin) return;
      grip.current = {
        active: true,
        x: event.clientX,
        y: event.clientY,
        id: event.pointerId,
      };
      drift.current.dragging = true;
      drift.current.yawRate = 0;
      drift.current.pitchRate = 0;
      event.currentTarget.setPointerCapture?.(event.pointerId);
    },
    [dragToSpin],
  );

  const loosen = useCallback((event) => {
    if (!grip.current.active) return;
    grip.current.active = false;
    drift.current.dragging = false;
    event.currentTarget.releasePointerCapture?.(grip.current.id);
  }, []);

  return (
    <div
      ref={rootRef}
      className={["relative overflow-hidden cursor-grab active:cursor-grabbing", className]
        .filter(Boolean)
        .join(" ")}
      style={{
        backgroundColor,
        touchAction: dragToSpin ? "none" : undefined,
        ...style,
      }}
      onPointerMove={aimAt}
      onPointerLeave={release}
      onPointerDown={seize}
      onPointerUp={loosen}
      onPointerCancel={loosen}
    >
      <div ref={stageRef} className="absolute inset-0" />
      {children ? (
        <div className="relative z-10 h-full w-full pointer-events-none">
          {children}
        </div>
      ) : null}
    </div>
  );
}

export default WireframeBall;
