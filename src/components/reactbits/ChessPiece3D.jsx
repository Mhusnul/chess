import { useCallback, useEffect, useRef } from "react";
import * as THREE from "three";

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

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

const beadVertexShader = `
uniform float uPixelRatio;
uniform float uSize;
void main() {
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  gl_PointSize = uSize * uPixelRatio * (6.0 / max(-mvPosition.z, 0.5));
}
`;

const beadFragmentShader = `
precision highp float;
uniform vec3 uColor;
uniform float uOpacity;
void main() {
  float d = length(gl_PointCoord - vec2(0.5));
  if (d > 0.5) discard;
  float glow = smoothstep(0.5, 0.05, d);
  float core = smoothstep(0.24, 0.0, d);
  float alpha = (glow * 0.55 + core * 0.75) * uOpacity;
  gl_FragColor = vec4(uColor * alpha, alpha);
}
`;

const haloVertexShader = `
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vViewDir;

void main() {
  vUv = uv;
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  vNormal = normalize(normalMatrix * normal);
  vViewDir = normalize(-mvPosition.xyz);
  gl_Position = projectionMatrix * mvPosition;
}
`;

const haloFragmentShader = `
precision highp float;

uniform vec3 uCoreColor;
uniform vec3 uGlowColor;
uniform float uTime;
uniform float uOpacity;
uniform float uPulseSpeed;

varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vViewDir;

void main() {
  float facing = clamp(abs(dot(normalize(vNormal), normalize(vViewDir))), 0.0, 1.0);
  float filament = pow(facing, 5.0);
  float aura = pow(facing, 1.45) * 0.55;
  float pulse = 0.72 + 0.45 * pow(0.5 + 0.5 * cos(vUv.x * 6.2831853 - uTime * uPulseSpeed), 4.0);
  float alpha = (filament + aura) * pulse * uOpacity;
  if (alpha < 0.002) discard;
  vec3 color = mix(uGlowColor, uCoreColor, clamp(filament * 1.4, 0.0, 1.0));
  gl_FragColor = vec4(color * alpha, alpha);
}
`;

function createLatheAndRings(
  profile,
  ringConfigs,
  beadProfileIndices,
  extraBeads,
  materials,
  track,
) {
  const group = new THREE.Group();
  const segments = 28;
  const { coreMat, wireMat, crossWireMat, beadMat } = materials;

  const lathePoints = profile.map(([r, y]) => new THREE.Vector2(r, y));
  const bodyGeo = track(new THREE.LatheGeometry(lathePoints, segments));
  const bodyWireGeo = track(new THREE.WireframeGeometry(bodyGeo));
  group.add(new THREE.Mesh(bodyGeo, coreMat));
  group.add(new THREE.LineSegments(bodyWireGeo, wireMat));

  ringConfigs.forEach((ring) => {
    const ringGeo = track(new THREE.TorusGeometry(ring.radius, ring.tube, 8, 56));
    const ringMat = track(
      new THREE.MeshBasicMaterial({
        color: ring.color,
        transparent: true,
        opacity: ring.opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = Math.PI / 2;
    ringMesh.position.y = ring.y;
    group.add(ringMesh);
  });

  const coords = [];
  for (const idx of beadProfileIndices) {
    const [r, y] = profile[idx];
    for (let s = 0; s < segments; s += 2) {
      const theta = (s / segments) * Math.PI * 2;
      coords.push(Math.cos(theta) * r, y, Math.sin(theta) * r);
    }
  }
  for (let i = 0; i < extraBeads.length; i++) {
    coords.push(extraBeads[i]);
  }

  const beadGeo = track(new THREE.BufferGeometry());
  beadGeo.setAttribute("position", new THREE.Float32BufferAttribute(coords, 3));
  group.add(new THREE.Points(beadGeo, beadMat));

  return { group, coreMat, crossWireMat };
}

function buildKingPiece(materials, track) {
  const { group, coreMat, crossWireMat } = createLatheAndRings(
    KING_PROFILE,
    [
      { y: -1.36, radius: 0.79, tube: 0.008, color: "#B19EEF", opacity: 0.55 },
      { y: -1.15, radius: 0.71, tube: 0.008, color: "#B19EEF", opacity: 0.65 },
      { y: 0.44, radius: 0.46, tube: 0.01, color: "#fafafa", opacity: 0.75 },
      { y: 1.07, radius: 0.465, tube: 0.009, color: "#fafafa", opacity: 0.7 },
    ],
    [2, 5, 12, 17, 19],
    [
      0, 1.68, 0,
      -0.18, 1.5, 0,
      0.18, 1.5, 0,
      0, 1.2, 0.115,
      0, 1.2, -0.115,
    ],
    materials,
    track,
  );

  const orbGeo = track(new THREE.SphereGeometry(0.115, 16, 12));
  const orbWireGeo = track(new THREE.WireframeGeometry(orbGeo));
  const orbMesh = new THREE.Mesh(orbGeo, coreMat);
  const orbWire = new THREE.LineSegments(orbWireGeo, crossWireMat);
  orbMesh.position.y = 1.2;
  orbWire.position.y = 1.2;
  group.add(orbMesh, orbWire);

  const vBeamGeo = track(new THREE.BoxGeometry(0.11, 0.48, 0.11));
  const vBeamEdgeGeo = track(new THREE.EdgesGeometry(vBeamGeo, 15));
  const vBeamMesh = new THREE.Mesh(vBeamGeo, coreMat);
  const vBeamWire = new THREE.LineSegments(vBeamEdgeGeo, crossWireMat);
  vBeamMesh.position.y = 1.44;
  vBeamWire.position.y = 1.44;
  group.add(vBeamMesh, vBeamWire);

  const hBeamGeo = track(new THREE.BoxGeometry(0.36, 0.11, 0.11));
  const hBeamEdgeGeo = track(new THREE.EdgesGeometry(hBeamGeo, 15));
  const hBeamMesh = new THREE.Mesh(hBeamGeo, coreMat);
  const hBeamWire = new THREE.LineSegments(hBeamEdgeGeo, crossWireMat);
  hBeamMesh.position.y = 1.5;
  hBeamWire.position.y = 1.5;
  group.add(hBeamMesh, hBeamWire);

  return group;
}

function buildQueenPiece(materials, track) {
  const pearlCoords = [];
  const pearlCount = 8;
  for (let i = 0; i < pearlCount; i++) {
    const theta = (i / pearlCount) * Math.PI * 2;
    pearlCoords.push(Math.cos(theta) * 0.48, 1.22, Math.sin(theta) * 0.48);
  }
  pearlCoords.push(0, 1.44, 0);

  const { group, coreMat, crossWireMat } = createLatheAndRings(
    QUEEN_PROFILE,
    [
      { y: -1.36, radius: 0.77, tube: 0.008, color: "#B19EEF", opacity: 0.55 },
      { y: -1.16, radius: 0.69, tube: 0.008, color: "#B19EEF", opacity: 0.65 },
      { y: 0.51, radius: 0.47, tube: 0.01, color: "#fafafa", opacity: 0.75 },
      { y: 1.15, radius: 0.515, tube: 0.01, color: "#fafafa", opacity: 0.75 },
    ],
    [2, 5, 12, 17],
    pearlCoords,
    materials,
    track,
  );

  // Crown dome & top finial pearl
  const domeGeo = track(new THREE.SphereGeometry(0.145, 16, 12));
  const domeWireGeo = track(new THREE.WireframeGeometry(domeGeo));
  const domeMesh = new THREE.Mesh(domeGeo, coreMat);
  const domeWire = new THREE.LineSegments(domeWireGeo, crossWireMat);
  domeMesh.position.y = 1.24;
  domeWire.position.y = 1.24;
  group.add(domeMesh, domeWire);

  const topPearlGeo = track(new THREE.SphereGeometry(0.06, 12, 10));
  const topPearlWireGeo = track(new THREE.WireframeGeometry(topPearlGeo));
  const topPearlMesh = new THREE.Mesh(topPearlGeo, coreMat);
  const topPearlWire = new THREE.LineSegments(topPearlWireGeo, crossWireMat);
  topPearlMesh.position.y = 1.43;
  topPearlWire.position.y = 1.43;
  group.add(topPearlMesh, topPearlWire);

  // 8 royal coronet points around rim
  const pearlGeo = track(new THREE.SphereGeometry(0.068, 10, 8));
  const pearlEdgeGeo = track(new THREE.WireframeGeometry(pearlGeo));
  for (let i = 0; i < pearlCount; i++) {
    const theta = (i / pearlCount) * Math.PI * 2;
    const x = Math.cos(theta) * 0.48;
    const z = Math.sin(theta) * 0.48;
    const pMesh = new THREE.Mesh(pearlGeo, coreMat);
    const pWire = new THREE.LineSegments(pearlEdgeGeo, crossWireMat);
    pMesh.position.set(x, 1.21, z);
    pWire.position.set(x, 1.21, z);
    group.add(pMesh, pWire);
  }

  return group;
}

function buildBishopPiece(materials, track) {
  const { group, coreMat, crossWireMat } = createLatheAndRings(
    BISHOP_PROFILE,
    [
      { y: -1.37, radius: 0.74, tube: 0.008, color: "#B19EEF", opacity: 0.55 },
      { y: -1.17, radius: 0.66, tube: 0.008, color: "#B19EEF", opacity: 0.65 },
      { y: 0.45, radius: 0.44, tube: 0.01, color: "#fafafa", opacity: 0.75 },
      { y: 0.88, radius: 0.445, tube: 0.008, color: "#B19EEF", opacity: 0.6 },
    ],
    [2, 5, 12, 16, 18],
    [0, 1.4, 0, 0.25, 1.06, 0, -0.25, 0.9, 0],
    materials,
    track,
  );

  // Pointed Bishop top finial pearl
  const finialGeo = track(new THREE.SphereGeometry(0.095, 14, 10));
  const finialWireGeo = track(new THREE.WireframeGeometry(finialGeo));
  const finialMesh = new THREE.Mesh(finialGeo, coreMat);
  const finialWire = new THREE.LineSegments(finialWireGeo, crossWireMat);
  finialMesh.position.y = 1.39;
  finialWire.position.y = 1.39;
  group.add(finialMesh, finialWire);

  // Diagonal luminous miter slash highlight across Bishop head
  const slashGeo = track(new THREE.BoxGeometry(0.04, 0.42, 0.44));
  const slashEdgeGeo = track(new THREE.EdgesGeometry(slashGeo, 15));
  const slashWire = new THREE.LineSegments(slashEdgeGeo, crossWireMat);
  slashWire.position.set(0.11, 0.98, 0);
  slashWire.rotation.z = -0.64;
  group.add(slashWire);

  return group;
}

function buildRookPiece(materials, track) {
  const merlonCount = 6;
  const merlonBeads = [];
  for (let i = 0; i < merlonCount; i++) {
    const theta = (i / merlonCount) * Math.PI * 2;
    merlonBeads.push(Math.cos(theta) * 0.49, 1.21, Math.sin(theta) * 0.49);
  }

  const { group, coreMat, crossWireMat } = createLatheAndRings(
    ROOK_PROFILE,
    [
      { y: -1.36, radius: 0.78, tube: 0.008, color: "#B19EEF", opacity: 0.55 },
      { y: -1.14, radius: 0.71, tube: 0.008, color: "#B19EEF", opacity: 0.65 },
      { y: 0.55, radius: 0.46, tube: 0.009, color: "#B19EEF", opacity: 0.6 },
      { y: 0.92, radius: 0.58, tube: 0.011, color: "#fafafa", opacity: 0.8 },
    ],
    [2, 5, 11, 13],
    merlonBeads,
    materials,
    track,
  );

  // 6 sculpted turret battlements (crenellations)
  const merlonGeo = track(new THREE.BoxGeometry(0.24, 0.28, 0.16));
  const merlonEdgeGeo = track(new THREE.EdgesGeometry(merlonGeo, 15));
  for (let i = 0; i < merlonCount; i++) {
    const theta = (i / merlonCount) * Math.PI * 2;
    const x = Math.cos(theta) * 0.47;
    const z = Math.sin(theta) * 0.47;
    const mMesh = new THREE.Mesh(merlonGeo, coreMat);
    const mWire = new THREE.LineSegments(merlonEdgeGeo, crossWireMat);
    mMesh.position.set(x, 1.05, z);
    mWire.position.set(x, 1.05, z);
    mMesh.rotation.y = -theta + Math.PI / 2;
    mWire.rotation.y = -theta + Math.PI / 2;
    group.add(mMesh, mWire);
  }

  return group;
}

function buildPawnPiece(materials, track) {
  const { group, coreMat, crossWireMat } = createLatheAndRings(
    PAWN_PROFILE,
    [
      { y: -1.36, radius: 0.72, tube: 0.008, color: "#B19EEF", opacity: 0.55 },
      { y: -1.16, radius: 0.65, tube: 0.008, color: "#B19EEF", opacity: 0.65 },
      { y: 0.47, radius: 0.45, tube: 0.01, color: "#fafafa", opacity: 0.75 },
    ],
    [2, 5, 11, 13],
    [0, 1.33, 0, 0.32, 0.92, 0, -0.32, 0.92, 0],
    materials,
    track,
  );

  const headGeo = track(new THREE.SphereGeometry(0.41, 20, 14));
  const headWireGeo = track(new THREE.WireframeGeometry(headGeo));
  const headMesh = new THREE.Mesh(headGeo, coreMat);
  const headWire = new THREE.LineSegments(headWireGeo, crossWireMat);
  headMesh.position.y = 0.92;
  headWire.position.y = 0.92;
  group.add(headMesh, headWire);

  return group;
}

export function ChessPiece3D({
  piece = "king",
  speed = 0.38,
  cursorInteraction = true,
  cursorTilt = 0.35,
  dragToSpin = true,
  spinFriction = 0.94,
  dpr = 2,
  paused = false,
  className = "",
  style,
}) {
  const rootRef = useRef(null);
  const stageRef = useRef(null);
  const grip = useRef({ active: false, x: 0, y: 0, id: -1 });
  const drift = useRef({
    yaw: -0.35,
    pitch: 0.1,
    yawRate: 0,
    pitchRate: 0,
    tiltX: 0,
    tiltY: 0,
    aimX: 0,
    aimY: 0,
    dragging: false,
    friction: spinFriction,
  });

  const propsRef = useRef({ piece, speed, dpr, paused });
  propsRef.current = { piece, speed, dpr, paused };

  useEffect(() => {
    drift.current.friction = spinFriction;
  }, [spinFriction]);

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
        antialias: true,
        premultipliedAlpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    stage.appendChild(canvas);
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    camera.position.set(0, 0.06, 6.85);
    camera.lookAt(0, 0.02, 0);

    // Studio rim lighting for obsidian + lavender highlights
    const ambientLight = new THREE.AmbientLight("#ffffff", 0.95);
    const keyLight = new THREE.DirectionalLight("#ffffff", 2.1);
    keyLight.position.set(3.2, 4.5, 4.0);
    const rimLight = new THREE.PointLight("#B19EEF", 3.6, 18);
    rimLight.position.set(-3.2, 2.2, -2.6);
    const fillLight = new THREE.PointLight("#5227FF", 3.2, 16);
    fillLight.position.set(2.8, -2.2, 2.2);
    scene.add(ambientLight, keyLight, rimLight, fillLight);

    const pieceRoot = new THREE.Group();
    pieceRoot.rotation.z = 0.14;
    pieceRoot.position.y = 0;
    scene.add(pieceRoot);

    const disposables = [];
    const track = (resource) => {
      disposables.push(resource);
      return resource;
    };

    const coreMat = track(
      new THREE.MeshStandardMaterial({
        color: "#1a1433",
        emissive: "#2b1963",
        emissiveIntensity: 0.55,
        metalness: 0.65,
        roughness: 0.24,
        transparent: true,
        opacity: 0.94,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1,
      }),
    );

    const wireMat = track(
      new THREE.LineBasicMaterial({
        color: "#B19EEF",
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );

    const crossWireMat = track(
      new THREE.LineBasicMaterial({
        color: "#ffffff",
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );

    const beadUniforms = {
      uPixelRatio: { value: 1 },
      uSize: { value: 6.5 },
      uColor: { value: new THREE.Color("#fafafa") },
      uOpacity: { value: 0.95 },
    };

    const beadMat = track(
      new THREE.ShaderMaterial({
        vertexShader: beadVertexShader,
        fragmentShader: beadFragmentShader,
        uniforms: beadUniforms,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );

    const sharedMaterials = { coreMat, wireMat, crossWireMat, beadMat };
    const pieceGroups = {
      king: buildKingPiece(sharedMaterials, track),
      queen: buildQueenPiece(sharedMaterials, track),
      bishop: buildBishopPiece(sharedMaterials, track),
      rook: buildRookPiece(sharedMaterials, track),
      pawn: buildPawnPiece(sharedMaterials, track),
    };

    const pieceKeys = Object.keys(pieceGroups);
    const initialPiece = pieceGroups[propsRef.current.piece]
      ? propsRef.current.piece
      : "king";
    const pieceScales = {};

    for (const key of pieceKeys) {
      const grp = pieceGroups[key];
      const isInitial = key === initialPiece;
      grp.visible = isInitial;
      pieceScales[key] = isInitial ? 1 : 0;
      grp.scale.setScalar(isInitial ? 1 : 0.001);
      pieceRoot.add(grp);
    }

    // Glowing Neon Orbital Halos
    const haloGeo = track(new THREE.TorusGeometry(1.28, 0.045, 24, 128));
    const haloUniforms = {
      uCoreColor: { value: new THREE.Color("#ffffff") },
      uGlowColor: { value: new THREE.Color("#7C6BFF") },
      uTime: { value: 0 },
      uOpacity: { value: 0.92 },
      uPulseSpeed: { value: 1.8 },
    };
    const haloMat = track(
      new THREE.ShaderMaterial({
        vertexShader: haloVertexShader,
        fragmentShader: haloFragmentShader,
        uniforms: haloUniforms,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    const haloMesh = new THREE.Mesh(haloGeo, haloMat);
    haloMesh.rotation.set(Math.PI * 0.42, 0.25, -0.2);
    scene.add(haloMesh);

    const haloSecondaryGeo = track(new THREE.TorusGeometry(1.4, 0.034, 24, 128));
    const haloSecondaryUniforms = {
      uCoreColor: { value: new THREE.Color("#B19EEF") },
      uGlowColor: { value: new THREE.Color("#5227FF") },
      uTime: { value: 0 },
      uOpacity: { value: 0.65 },
      uPulseSpeed: { value: -1.3 },
    };
    const haloSecondaryMat = track(
      new THREE.ShaderMaterial({
        vertexShader: haloVertexShader,
        fragmentShader: haloFragmentShader,
        uniforms: haloSecondaryUniforms,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    const haloSecondaryMesh = new THREE.Mesh(
      haloSecondaryGeo,
      haloSecondaryMat,
    );
    haloSecondaryMesh.rotation.set(-Math.PI * 0.38, -0.3, 0.28);
    scene.add(haloSecondaryMesh);

    const motionQuery = view.matchMedia("(prefers-reduced-motion: reduce)");
    let reduced = motionQuery.matches;
    const onMotionChange = () => {
      reduced = motionQuery.matches;
    };
    motionQuery.addEventListener("change", onMotionChange);

    let width = 1;
    let height = 1;
    let currentDpr = 1;

    const syncSize = () => {
      const nextWidth = Math.max(1, Math.round(root.clientWidth));
      const nextHeight = Math.max(1, Math.round(root.clientHeight));
      const nextDpr = clamp(
        Math.min(view.devicePixelRatio || 1, propsRef.current.dpr),
        0.5,
        2,
      );
      if (
        nextWidth === width &&
        nextHeight === height &&
        nextDpr === currentDpr
      ) {
        return;
      }
      width = nextWidth;
      height = nextHeight;
      currentDpr = nextDpr;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(currentDpr);
      renderer.setSize(width, height, false);
      beadUniforms.uPixelRatio.value = currentDpr;
    };

    syncSize();
    const resizeObserver = new ResizeObserver(syncSize);
    resizeObserver.observe(root);

    let visible = true;
    let destroyed = false;
    let lost = false;
    let raf = 0;
    let last = 0;
    let elapsed = 0;
    let lastRequestedPiece = initialPiece;

    const frame = (now) => {
      raf = 0;
      if (destroyed || lost || !visible) return;

      const step =
        last && now - last < 100
          ? Math.min(Math.max((now - last) / 1000, 0), 0.05)
          : 1 / 60;
      last = now;

      const cfg = propsRef.current;
      const targetPiece = pieceGroups[cfg.piece] ? cfg.piece : "king";
      const d = drift.current;

      if (targetPiece !== lastRequestedPiece) {
        lastRequestedPiece = targetPiece;
        if (!reduced && !d.dragging) {
          d.yawRate += 0.085;
        }
      }

      const scaleLerp = 1 - Math.exp(-step * 14);
      for (const key of pieceKeys) {
        const grp = pieceGroups[key];
        const targetScale = key === targetPiece ? 1 : 0;
        const nextScale = reduced
          ? targetScale
          : pieceScales[key] + (targetScale - pieceScales[key]) * scaleLerp;
        pieceScales[key] =
          Math.abs(targetScale - nextScale) < 0.002 ? targetScale : nextScale;
        grp.visible = pieceScales[key] > 0.01;
        grp.scale.setScalar(Math.max(pieceScales[key], 0.001));
      }

      if (!d.dragging) {
        if (!cfg.paused && !reduced) {
          elapsed += step;
          d.yaw += step * cfg.speed;
        }
        d.yaw += d.yawRate * step * 60;
        d.pitch += d.pitchRate * step * 60;
        const decay = Math.pow(clamp(d.friction, 0.5, 0.999), step * 60);
        d.yawRate *= decay;
        d.pitchRate *= decay;
      }

      const ease = 1 - Math.pow(0.001, step);
      d.tiltX += (d.aimX - d.tiltX) * ease;
      d.tiltY += (d.aimY - d.tiltY) * ease;

      pieceRoot.rotation.y = d.yaw + d.tiltX * 1.1;
      pieceRoot.rotation.x = clamp(d.pitch + d.tiltY * 0.9, -0.7, 0.7);
      pieceRoot.position.y = reduced
        ? 0
        : Math.sin(elapsed * 1.35) * 0.05;

      haloUniforms.uTime.value = reduced ? 0 : elapsed;
      haloSecondaryUniforms.uTime.value = reduced ? 0 : elapsed;
      haloMesh.rotation.z = -0.2 + elapsed * 0.16;
      haloSecondaryMesh.rotation.z = 0.28 - elapsed * 0.11;

      renderer.render(scene, camera);
      raf = view.requestAnimationFrame(frame);
    };

    const schedule = () => {
      if (destroyed || lost || !visible || raf) return;
      raf = view.requestAnimationFrame(frame);
    };

    schedule();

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
      if (raf) view.cancelAnimationFrame(raf);
      motionQuery.removeEventListener("change", onMotionChange);
      resizeObserver.disconnect();
      intersection.disconnect();
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      for (const item of disposables) item.dispose?.();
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
        const pitchStep = (dy / Math.max(box.height, 1)) * Math.PI * 1.4;
        d.yaw += yawStep;
        d.pitch = clamp(d.pitch + pitchStep, -0.65, 0.65);
        d.yawRate = yawStep * 0.5;
        d.pitchRate = pitchStep * 0.35;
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
      className={[
        "relative overflow-hidden cursor-grab active:cursor-grabbing",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      style={{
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
    </div>
  );
}

export default ChessPiece3D;
