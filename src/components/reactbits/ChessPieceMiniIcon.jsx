import { useEffect, useId, useRef, useState } from "react";
import * as THREE from "three";

const PAWN_PROFILE = [
  [0.0, -1.55],
  [0.78, -1.55],
  [0.78, -1.42],
  [0.7, -1.36],
  [0.74, -1.28],
  [0.64, -1.16],
  [0.54, -1.04],
  [0.44, -0.78],
  [0.34, -0.4],
  [0.26, 0.02],
  [0.24, 0.3],
  [0.36, 0.38],
  [0.44, 0.44],
  [0.44, 0.5],
  [0.28, 0.56],
  [0.2, 0.62],
  [0.0, 0.65],
];

const ROOK_PROFILE = [
  [0.0, -1.55],
  [0.84, -1.55],
  [0.84, -1.42],
  [0.76, -1.36],
  [0.8, -1.27],
  [0.7, -1.14],
  [0.6, -1.04],
  [0.54, -0.78],
  [0.49, -0.35],
  [0.46, 0.15],
  [0.44, 0.54],
  [0.53, 0.64],
  [0.57, 0.76],
  [0.57, 0.92],
  [0.41, 0.92],
  [0.41, 0.82],
  [0.0, 0.82],
];

const BISHOP_PROFILE = [
  [0.0, -1.55],
  [0.8, -1.55],
  [0.8, -1.43],
  [0.72, -1.37],
  [0.76, -1.29],
  [0.65, -1.17],
  [0.56, -1.07],
  [0.45, -0.86],
  [0.34, -0.52],
  [0.27, -0.12],
  [0.24, 0.25],
  [0.32, 0.35],
  [0.43, 0.42],
  [0.43, 0.48],
  [0.28, 0.55],
  [0.36, 0.7],
  [0.44, 0.88],
  [0.41, 1.06],
  [0.29, 1.2],
  [0.14, 1.29],
  [0.0, 1.32],
];

const QUEEN_PROFILE = [
  [0.0, -1.55],
  [0.84, -1.55],
  [0.84, -1.42],
  [0.75, -1.36],
  [0.79, -1.28],
  [0.68, -1.16],
  [0.59, -1.06],
  [0.47, -0.86],
  [0.35, -0.52],
  [0.28, -0.1],
  [0.25, 0.3],
  [0.33, 0.4],
  [0.46, 0.48],
  [0.46, 0.55],
  [0.31, 0.62],
  [0.29, 0.74],
  [0.38, 0.94],
  [0.51, 1.13],
  [0.49, 1.18],
  [0.34, 1.16],
  [0.2, 1.18],
  [0.0, 1.21],
];

const KING_PROFILE = [
  [0.0, -1.55],
  [0.86, -1.55],
  [0.86, -1.42],
  [0.78, -1.36],
  [0.82, -1.28],
  [0.72, -1.16],
  [0.64, -1.08],
  [0.52, -0.92],
  [0.39, -0.58],
  [0.31, -0.15],
  [0.27, 0.25],
  [0.34, 0.34],
  [0.45, 0.41],
  [0.45, 0.48],
  [0.32, 0.55],
  [0.3, 0.65],
  [0.36, 0.82],
  [0.46, 1.04],
  [0.45, 1.09],
  [0.36, 1.14],
  [0.21, 1.19],
  [0.0, 1.22],
];

const FALLBACK_GLYPH = {
  pawn: "♟",
  rook: "♜",
  bishop: "♝",
  queen: "♛",
  king: "♚",
};

const OFFSCREEN_SIZE = 144;

const HALO_VERT = `
  varying vec2 vUv;
  varying vec3 vNormalDir;
  varying vec3 vViewDir;
  void main() {
    vUv = uv;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vNormalDir = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const HALO_FRAG = `
  uniform float uTime;
  uniform float uOpacity;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  varying vec2 vUv;
  varying vec3 vNormalDir;
  varying vec3 vViewDir;
  void main() {
    float ndv = abs(dot(normalize(vNormalDir), normalize(vViewDir)));
    float rim = pow(clamp(ndv, 0.0, 1.0), 0.7);
    float pulse = 0.65 + 0.35 * sin(vUv.x * 6.28318 * 2.0 - uTime * 2.4);
    vec3 col = mix(uColorA, uColorB, pow(ndv, 1.4));
    float alpha = rim * pulse * uOpacity;
    gl_FragColor = vec4(col * alpha, alpha);
  }
`;

let sharedManager = null;

function buildPieceGroup(type, materials, geometries) {
  const group = new THREE.Group();
  const profileMap = {
    pawn: PAWN_PROFILE,
    rook: ROOK_PROFILE,
    bishop: BISHOP_PROFILE,
    queen: QUEEN_PROFILE,
    king: KING_PROFILE,
  };
  const profile = profileMap[type] || PAWN_PROFILE;

  const pts = profile.map(([x, y]) => new THREE.Vector2(x, y));
  const latheGeo = new THREE.LatheGeometry(pts, 20);
  const wireGeo = new THREE.WireframeGeometry(latheGeo);
  geometries.push(latheGeo, wireGeo);

  group.add(new THREE.Mesh(latheGeo, materials.body));
  group.add(new THREE.LineSegments(wireGeo, materials.wire));

  const ringDefs = {
    pawn: [
      { y: -1.36, r: 0.72 },
      { y: 0.47, r: 0.45 },
    ],
    rook: [
      { y: -1.36, r: 0.78 },
      { y: 0.64, r: 0.54 },
    ],
    bishop: [
      { y: -1.37, r: 0.74 },
      { y: 0.45, r: 0.44 },
    ],
    queen: [
      { y: -1.36, r: 0.77 },
      { y: 0.51, r: 0.47 },
      { y: 1.15, r: 0.515 },
    ],
    king: [
      { y: -1.36, r: 0.8 },
      { y: 0.44, r: 0.46 },
    ],
  };

  (ringDefs[type] || []).forEach(({ y, r }) => {
    const tGeo = new THREE.TorusGeometry(r, 0.014, 8, 32);
    geometries.push(tGeo);
    const ring = new THREE.Mesh(tGeo, materials.ring);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = y;
    group.add(ring);
  });

  if (type === "pawn") {
    const headGeo = new THREE.SphereGeometry(0.41, 16, 12);
    const headWireGeo = new THREE.WireframeGeometry(headGeo);
    geometries.push(headGeo, headWireGeo);

    const head = new THREE.Mesh(headGeo, materials.body);
    head.position.y = 0.92;
    const headWire = new THREE.LineSegments(headWireGeo, materials.crownWire);
    headWire.position.y = 0.92;
    group.add(head, headWire);
  } else if (type === "rook") {
    const merlonGeo = new THREE.BoxGeometry(0.19, 0.24, 0.14);
    const merlonWireGeo = new THREE.WireframeGeometry(merlonGeo);
    geometries.push(merlonGeo, merlonWireGeo);

    for (let i = 0; i < 6; i += 1) {
      const angle = (i / 6) * Math.PI * 2;
      const mx = Math.cos(angle) * 0.48;
      const mz = Math.sin(angle) * 0.48;

      const merlon = new THREE.Mesh(merlonGeo, materials.body);
      merlon.position.set(mx, 1.03, mz);
      merlon.rotation.y = -angle;

      const merlonWire = new THREE.LineSegments(
        merlonWireGeo,
        materials.crownWire
      );
      merlonWire.position.set(mx, 1.03, mz);
      merlonWire.rotation.y = -angle;

      group.add(merlon, merlonWire);
    }
  } else if (type === "bishop") {
    const finialGeo = new THREE.SphereGeometry(0.105, 12, 10);
    const finialWireGeo = new THREE.WireframeGeometry(finialGeo);
    const slashGeo = new THREE.TorusGeometry(0.32, 0.015, 8, 28);
    geometries.push(finialGeo, finialWireGeo, slashGeo);

    const finial = new THREE.Mesh(finialGeo, materials.body);
    finial.position.y = 1.4;
    const finialWire = new THREE.LineSegments(
      finialWireGeo,
      materials.crownWire
    );
    finialWire.position.y = 1.4;

    const slash = new THREE.Mesh(slashGeo, materials.ring);
    slash.position.set(0.05, 0.96, 0);
    slash.rotation.set(0.42, 0.2, -0.58);

    group.add(finial, finialWire, slash);
  } else if (type === "queen") {
    const domeGeo = new THREE.SphereGeometry(0.145, 14, 10);
    const domeWireGeo = new THREE.WireframeGeometry(domeGeo);
    const topGeo = new THREE.SphereGeometry(0.065, 10, 8);
    const topWireGeo = new THREE.WireframeGeometry(topGeo);
    const pearlGeo = new THREE.SphereGeometry(0.072, 10, 8);
    const pearlWireGeo = new THREE.WireframeGeometry(pearlGeo);
    geometries.push(
      domeGeo,
      domeWireGeo,
      topGeo,
      topWireGeo,
      pearlGeo,
      pearlWireGeo
    );

    const dome = new THREE.Mesh(domeGeo, materials.body);
    dome.position.y = 1.24;
    const domeWire = new THREE.LineSegments(domeWireGeo, materials.crownWire);
    domeWire.position.y = 1.24;

    const top = new THREE.Mesh(topGeo, materials.body);
    top.position.y = 1.43;
    const topWire = new THREE.LineSegments(topWireGeo, materials.crownWire);
    topWire.position.y = 1.43;

    group.add(dome, domeWire, top, topWire);

    for (let i = 0; i < 8; i += 1) {
      const angle = (i / 8) * Math.PI * 2;
      const px = Math.cos(angle) * 0.48;
      const pz = Math.sin(angle) * 0.48;

      const pMesh = new THREE.Mesh(pearlGeo, materials.body);
      pMesh.position.set(px, 1.21, pz);
      const pWire = new THREE.LineSegments(pearlWireGeo, materials.crownWire);
      pWire.position.set(px, 1.21, pz);
      group.add(pMesh, pWire);
    }
  } else {
    // King
    const orbGeo = new THREE.SphereGeometry(0.125, 12, 10);
    const orbWireGeo = new THREE.WireframeGeometry(orbGeo);
    const vGeo = new THREE.BoxGeometry(0.12, 0.46, 0.12);
    const vWireGeo = new THREE.WireframeGeometry(vGeo);
    const hGeo = new THREE.BoxGeometry(0.36, 0.12, 0.12);
    const hWireGeo = new THREE.WireframeGeometry(hGeo);
    geometries.push(orbGeo, orbWireGeo, vGeo, vWireGeo, hGeo, hWireGeo);

    const orb = new THREE.Mesh(orbGeo, materials.body);
    orb.position.y = 1.25;
    const orbWire = new THREE.LineSegments(orbWireGeo, materials.crownWire);
    orbWire.position.y = 1.25;

    const crossV = new THREE.Mesh(vGeo, materials.body);
    crossV.position.y = 1.54;
    const crossVWire = new THREE.LineSegments(vWireGeo, materials.crownWire);
    crossVWire.position.y = 1.54;

    const crossH = new THREE.Mesh(hGeo, materials.body);
    crossH.position.y = 1.58;
    const crossHWire = new THREE.LineSegments(hWireGeo, materials.crownWire);
    crossHWire.position.y = 1.58;

    group.add(orb, orbWire, crossV, crossVWire, crossH, crossHWire);
  }

  // Slight centered offset so tallest crowns and pawns sit balanced inside 144x144
  group.position.y = 0.05;
  return group;
}

function getSharedManager() {
  if (sharedManager) return sharedManager;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      premultipliedAlpha: true,
      powerPreference: "high-performance",
    });
  } catch {
    return null;
  }

  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(1);
  renderer.setSize(OFFSCREEN_SIZE, OFFSCREEN_SIZE, false);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 50);
  camera.position.set(0, 0.12, 6.85);
  camera.lookAt(0, 0.0, 0);

  const ambient = new THREE.AmbientLight("#ffffff", 1.0);
  const keyLight = new THREE.DirectionalLight("#ffffff", 2.2);
  keyLight.position.set(3.2, 4.5, 4.0);
  const rimPurple = new THREE.PointLight("#B19EEF", 3.8, 18);
  rimPurple.position.set(-3.2, 2.2, -2.6);
  const fillViolet = new THREE.PointLight("#5227FF", 3.4, 16);
  fillViolet.position.set(2.8, -2.2, 2.2);
  scene.add(ambient, keyLight, rimPurple, fillViolet);

  const materials = {
    body: new THREE.MeshStandardMaterial({
      color: "#1a1433",
      emissive: "#2b1963",
      emissiveIntensity: 0.58,
      metalness: 0.65,
      roughness: 0.24,
      transparent: true,
      opacity: 0.94,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    }),
    wire: new THREE.LineBasicMaterial({
      color: "#B19EEF",
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
    crownWire: new THREE.LineBasicMaterial({
      color: "#ffffff",
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
    ring: new THREE.MeshBasicMaterial({
      color: "#ffffff",
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  };

  const halo1Mat = new THREE.ShaderMaterial({
    vertexShader: HALO_VERT,
    fragmentShader: HALO_FRAG,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.78 },
      uColorA: { value: new THREE.Color("#B19EEF") },
      uColorB: { value: new THREE.Color("#ffffff") },
    },
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const halo2Mat = new THREE.ShaderMaterial({
    vertexShader: HALO_VERT,
    fragmentShader: HALO_FRAG,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.58 },
      uColorA: { value: new THREE.Color("#5227FF") },
      uColorB: { value: new THREE.Color("#B19EEF") },
    },
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  materials.halo1 = halo1Mat;
  materials.halo2 = halo2Mat;

  const halo1Geo = new THREE.TorusGeometry(1.36, 0.032, 12, 64);
  const halo2Geo = new THREE.TorusGeometry(1.56, 0.022, 12, 64);
  const geometries = [halo1Geo, halo2Geo];

  const halo1 = new THREE.Mesh(halo1Geo, halo1Mat);
  halo1.position.y = 0.02;
  halo1.rotation.set(Math.PI * 0.44, 0.34, 0.28);

  const halo2 = new THREE.Mesh(halo2Geo, halo2Mat);
  halo2.position.y = 0.02;
  halo2.rotation.set(Math.PI * 0.56, -0.38, -0.24);

  scene.add(halo1, halo2);

  const pieceTypes = ["pawn", "rook", "bishop", "queen", "king"];
  const models = {};
  pieceTypes.forEach((t) => {
    const g = buildPieceGroup(t, materials, geometries);
    g.visible = false;
    scene.add(g);
    models[t] = g;
  });

  const subscribers = new Map();
  let contextLost = false;
  let rafId = 0;

  const onContextLost = (e) => {
    e.preventDefault();
    contextLost = true;
    subscribers.forEach((sub) => sub.onFallback?.());
  };

  const onContextRestored = () => {
    contextLost = false;
  };

  const glCanvas = renderer.domElement;
  glCanvas.addEventListener("webglcontextlost", onContextLost);
  glCanvas.addEventListener("webglcontextrestored", onContextRestored);

  const renderSingle = (sub, now) => {
    if (contextLost || !sub.canvas || !sub.ctx) return;
    const model = models[sub.piece] || models.pawn;

    pieceTypes.forEach((t) => {
      models[t].visible = t === (models[sub.piece] ? sub.piece : "pawn");
    });

    if (sub.reducedMotion) {
      model.rotation.set(0.14, 0.55 + sub.phase, 0);
      halo1Mat.uniforms.uTime.value = sub.phase;
      halo2Mat.uniforms.uTime.value = sub.phase;
      halo1Mat.uniforms.uOpacity.value = 0.78;
      halo2Mat.uniforms.uOpacity.value = 0.58;
      halo1.rotation.set(Math.PI * 0.44, 0.34, 0.28 + sub.phase * 0.5);
      halo2.rotation.set(Math.PI * 0.56, -0.38, -0.24 - sub.phase * 0.4);
    } else {
      const hoverBoost = sub.hovered ? 2.4 : 1.0;
      const t = now * 0.0011 * hoverBoost + sub.phase;
      model.rotation.y = t;
      model.rotation.x = sub.hovered ? 0.22 : 0.14;
      model.rotation.z = sub.hovered ? Math.sin(now * 0.004) * 0.06 : 0;

      const ringT = now * 0.001 * (sub.hovered ? 1.8 : 1.0) + sub.phase;
      halo1Mat.uniforms.uTime.value = ringT;
      halo2Mat.uniforms.uTime.value = ringT;
      halo1Mat.uniforms.uOpacity.value = sub.hovered ? 0.96 : 0.78;
      halo2Mat.uniforms.uOpacity.value = sub.hovered ? 0.78 : 0.58;
      halo1.rotation.set(Math.PI * 0.44, 0.34, 0.28 + ringT * 0.55);
      halo2.rotation.set(Math.PI * 0.56, -0.38, -0.24 - ringT * 0.42);
    }

    renderer.render(scene, camera);

    const w = sub.canvas.width;
    const h = sub.canvas.height;
    sub.ctx.clearRect(0, 0, w, h);
    sub.ctx.drawImage(glCanvas, 0, 0, w, h);
  };

  const loop = (now) => {
    rafId = 0;
    let hasAnimatedVisible = false;

    subscribers.forEach((sub) => {
      if (!sub.visible) return;
      if (!sub.reducedMotion) {
        hasAnimatedVisible = true;
        renderSingle(sub, now);
      } else if (!sub.staticRendered) {
        renderSingle(sub, now);
        sub.staticRendered = true;
      }
    });

    if (hasAnimatedVisible) {
      rafId = requestAnimationFrame(loop);
    }
  };

  const ensureRunning = () => {
    let needsLoop = false;
    let needsStaticPass = false;
    subscribers.forEach((sub) => {
      if (!sub.visible) return;
      if (!sub.reducedMotion) needsLoop = true;
      else if (!sub.staticRendered) needsStaticPass = true;
    });

    if ((needsLoop || needsStaticPass) && !rafId) {
      rafId = requestAnimationFrame(loop);
    }
  };

  const dispose = () => {
    if (rafId) cancelAnimationFrame(rafId);
    glCanvas.removeEventListener("webglcontextlost", onContextLost);
    glCanvas.removeEventListener("webglcontextrestored", onContextRestored);
    geometries.forEach((g) => g.dispose());
    Object.values(materials).forEach((m) => m.dispose());
    renderer.dispose();
    sharedManager = null;
  };

  sharedManager = {
    register(id, sub) {
      subscribers.set(id, sub);
      ensureRunning();
    },
    update(id, patch) {
      const existing = subscribers.get(id);
      if (!existing) return;
      Object.assign(existing, patch);
      if (patch.piece || patch.reducedMotion) {
        existing.staticRendered = false;
      }
      ensureRunning();
    },
    unregister(id) {
      subscribers.delete(id);
      if (subscribers.size === 0) {
        dispose();
      }
    },
  };

  return sharedManager;
}

function getReducedMotion() {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function ChessPieceMiniIcon({
  piece = "pawn",
  hovered = false,
  className = "",
}) {
  const uid = useId();
  const canvasRef = useRef(null);
  const [reducedMotion, setReducedMotion] = useState(getReducedMotion);
  const [fallback, setFallback] = useState(false);

  const normalizedPiece = FALLBACK_GLYPH[piece] ? piece : "pawn";
  const phase = useRef(((uid.split("").reduce((a, c) => a + c.charCodeAt(0), 0) % 12) / 12) * Math.PI * 2);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return undefined;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (e) => setReducedMotion(e.matches);
    setReducedMotion(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    const manager = getSharedManager();
    if (!ctx || !manager) {
      setFallback(true);
      return undefined;
    }

    setFallback(false);
    const sub = {
      canvas,
      ctx,
      piece: normalizedPiece,
      hovered,
      reducedMotion,
      phase: phase.current,
      visible: true,
      staticRendered: false,
      onFallback: () => setFallback(true),
    };
    manager.register(uid, sub);

    let observer;
    if (typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        (entries) => {
          const isVisible = entries.some((entry) => entry.isIntersecting);
          manager.update(uid, { visible: isVisible });
        },
        { rootMargin: "80px" }
      );
      observer.observe(canvas);
    }

    return () => {
      observer?.disconnect();
      manager.unregister(uid);
    };
  }, [uid]);

  useEffect(() => {
    if (!sharedManager) return;
    sharedManager.update(uid, {
      piece: normalizedPiece,
      hovered,
      reducedMotion,
    });
  }, [uid, normalizedPiece, hovered, reducedMotion]);

  if (fallback) {
    return (
      <span
        aria-hidden="true"
        className={`flex h-full w-full items-center justify-center text-2xl text-[#B19EEF] ${className}`}
      >
        {FALLBACK_GLYPH[normalizedPiece]}
      </span>
    );
  }

  return (
    <canvas
      ref={canvasRef}
      width={128}
      height={128}
      aria-hidden="true"
      className={`pointer-events-none block h-full w-full ${className}`}
    />
  );
}

export default ChessPieceMiniIcon;
