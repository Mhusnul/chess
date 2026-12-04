import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

const DIADEM_PROFILE = [
  [1.42, -0.56],
  [1.54, -0.52],
  [1.52, -0.38],
  [1.42, -0.26],
  [1.38, -0.04],
  [1.48, 0.16],
  [1.66, 0.3],
  [1.78, 0.38],
  [1.68, 0.42],
  [1.5, 0.35],
  [1.36, 0.14],
  [1.32, -0.18],
  [1.36, -0.44],
  [1.42, -0.56],
];

const HALO_VERT = `
  varying vec3 vNormalDir;
  varying vec3 vViewDir;
  void main() {
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vNormalDir = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const HALO_FRAG = `
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uOpacity;
  varying vec3 vNormalDir;
  varying vec3 vViewDir;
  void main() {
    float ndv = abs(dot(normalize(vNormalDir), normalize(vViewDir)));
    float rim = pow(clamp(1.0 - ndv, 0.0, 1.0), 1.45);
    float core = smoothstep(0.15, 0.95, ndv);
    vec3 col = mix(uColorA, uColorB, core);
    float alpha = (0.35 + rim * 0.65) * uOpacity;
    gl_FragColor = vec4(col, alpha);
  }
`;

function createSoftBeadTexture() {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    0,
    size / 2,
    size / 2,
    size / 2
  );
  grad.addColorStop(0.0, "rgba(255, 255, 255, 1.0)");
  grad.addColorStop(0.28, "rgba(214, 198, 255, 0.75)");
  grad.addColorStop(0.65, "rgba(177, 158, 239, 0.2)");
  grad.addColorStop(1.0, "rgba(177, 158, 239, 0.0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createChessCrownModel(resources) {
  const crownGroup = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: "#16102b",
    emissive: "#2b1963",
    emissiveIntensity: 0.6,
    metalness: 0.68,
    roughness: 0.22,
    transparent: true,
    opacity: 0.92,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });

  const domeMat = new THREE.MeshStandardMaterial({
    color: "#1a1433",
    emissive: "#351e7a",
    emissiveIntensity: 0.5,
    metalness: 0.55,
    roughness: 0.28,
    transparent: true,
    opacity: 0.42,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });

  const wireMat = new THREE.LineBasicMaterial({
    color: "#B19EEF",
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const brightWireMat = new THREE.LineBasicMaterial({
    color: "#ffffff",
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const ringMat = new THREE.MeshBasicMaterial({
    color: "#ffffff",
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const beadTex = createSoftBeadTexture();
  if (beadTex) resources.textures.push(beadTex);

  const dustMat = new THREE.PointsMaterial({
    color: "#d8cbff",
    size: 0.14,
    map: beadTex || undefined,
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  resources.materials.push(
    bodyMat,
    domeMat,
    wireMat,
    brightWireMat,
    ringMat,
    dustMat
  );

  // 1. Diadem Band (LatheGeometry + wireframe + 3 glowing accent torus rings)
  const pts = DIADEM_PROFILE.map(([x, y]) => new THREE.Vector2(x, y));
  const bandGeo = new THREE.LatheGeometry(pts, 36);
  const bandWireGeo = new THREE.WireframeGeometry(bandGeo);
  resources.geometries.push(bandGeo, bandWireGeo);

  crownGroup.add(new THREE.Mesh(bandGeo, bodyMat));
  crownGroup.add(new THREE.LineSegments(bandWireGeo, wireMat));

  [
    { y: -0.5, r: 1.53 },
    { y: -0.04, r: 1.4 },
    { y: 0.36, r: 1.76 },
  ].forEach(({ y, r }) => {
    const tGeo = new THREE.TorusGeometry(r, 0.014, 8, 48);
    resources.geometries.push(tGeo);
    const ring = new THREE.Mesh(tGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = y;
    crownGroup.add(ring);
  });

  // 2. 8 Radial Coronet Prongs alternating tall & medium + glowing pearl tips
  const tallConeGeo = new THREE.ConeGeometry(0.18, 0.82, 8);
  const tallConeWireGeo = new THREE.WireframeGeometry(tallConeGeo);
  const shortConeGeo = new THREE.ConeGeometry(0.15, 0.62, 8);
  const shortConeWireGeo = new THREE.WireframeGeometry(shortConeGeo);
  const pearlGeo = new THREE.SphereGeometry(0.105, 14, 12);
  const pearlWireGeo = new THREE.WireframeGeometry(pearlGeo);

  resources.geometries.push(
    tallConeGeo,
    tallConeWireGeo,
    shortConeGeo,
    shortConeWireGeo,
    pearlGeo,
    pearlWireGeo
  );

  const tiltOut = (14 * Math.PI) / 180;
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2;
    const isTall = i % 2 === 0;
    const prongHeight = isTall ? 0.82 : 0.62;
    const coneGeo = isTall ? tallConeGeo : shortConeGeo;
    const coneWireGeo = isTall ? tallConeWireGeo : shortConeWireGeo;

    const prongPivot = new THREE.Group();
    prongPivot.rotation.y = angle;

    const prongHolder = new THREE.Group();
    prongHolder.position.set(1.62, 0.32, 0);
    prongHolder.rotation.z = -tiltOut;

    const coneMesh = new THREE.Mesh(coneGeo, bodyMat);
    coneMesh.position.y = prongHeight * 0.5;
    const coneWire = new THREE.LineSegments(coneWireGeo, wireMat);
    coneWire.position.y = prongHeight * 0.5;

    const pearlMesh = new THREE.Mesh(pearlGeo, bodyMat);
    pearlMesh.position.y = prongHeight + 0.06;
    const pearlWire = new THREE.LineSegments(pearlWireGeo, brightWireMat);
    pearlWire.position.y = prongHeight + 0.06;

    prongHolder.add(coneMesh, coneWire, pearlMesh, pearlWire);
    prongPivot.add(prongHolder);
    crownGroup.add(prongPivot);
  }

  // 3. Inner Semi-Transparent Dome + King Staunton Cross Finial (y ~ 0.95..1.55)
  const innerDomeGeo = new THREE.SphereGeometry(
    1.34,
    24,
    14,
    0,
    Math.PI * 2,
    0,
    Math.PI * 0.48
  );
  const innerDomeWireGeo = new THREE.WireframeGeometry(innerDomeGeo);
  resources.geometries.push(innerDomeGeo, innerDomeWireGeo);

  const innerDome = new THREE.Mesh(innerDomeGeo, domeMat);
  innerDome.scale.set(1, 0.72, 1);
  innerDome.position.y = 0.05;
  crownGroup.add(innerDome);

  const innerDomeWire = new THREE.LineSegments(innerDomeWireGeo, wireMat);
  innerDomeWire.scale.set(1, 0.72, 1);
  innerDomeWire.position.y = 0.05;
  crownGroup.add(innerDomeWire);

  const orbGeo = new THREE.SphereGeometry(0.14, 14, 12);
  const orbWireGeo = new THREE.WireframeGeometry(orbGeo);
  const crossVGeo = new THREE.BoxGeometry(0.11, 0.44, 0.11);
  const crossVWireGeo = new THREE.WireframeGeometry(crossVGeo);
  const crossHGeo = new THREE.BoxGeometry(0.34, 0.11, 0.11);
  const crossHWireGeo = new THREE.WireframeGeometry(crossHGeo);

  resources.geometries.push(
    orbGeo,
    orbWireGeo,
    crossVGeo,
    crossVWireGeo,
    crossHGeo,
    crossHWireGeo
  );

  const orbMesh = new THREE.Mesh(orbGeo, bodyMat);
  orbMesh.position.y = 1.04;
  const orbWire = new THREE.LineSegments(orbWireGeo, brightWireMat);
  orbWire.position.y = 1.04;

  const crossVMesh = new THREE.Mesh(crossVGeo, bodyMat);
  crossVMesh.position.y = 1.35;
  const crossVWire = new THREE.LineSegments(crossVWireGeo, brightWireMat);
  crossVWire.position.y = 1.35;

  const crossHMesh = new THREE.Mesh(crossHGeo, bodyMat);
  crossHMesh.position.y = 1.39;
  const crossHWire = new THREE.LineSegments(crossHWireGeo, brightWireMat);
  crossHWire.position.y = 1.39;

  crownGroup.add(
    orbMesh,
    orbWire,
    crossVMesh,
    crossVWire,
    crossHMesh,
    crossHWire
  );

  // 4. 2 Glowing Halo Rings rotating in opposite directions
  const halo1Mat = new THREE.ShaderMaterial({
    vertexShader: HALO_VERT,
    fragmentShader: HALO_FRAG,
    uniforms: {
      uColorA: { value: new THREE.Color("#B19EEF") },
      uColorB: { value: new THREE.Color("#ffffff") },
      uOpacity: { value: 0.42 },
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
      uColorA: { value: new THREE.Color("#5227FF") },
      uColorB: { value: new THREE.Color("#B19EEF") },
      uOpacity: { value: 0.34 },
    },
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const halo1Geo = new THREE.TorusGeometry(2.45, 0.022, 12, 84);
  const halo2Geo = new THREE.TorusGeometry(2.95, 0.018, 12, 96);
  resources.materials.push(halo1Mat, halo2Mat);
  resources.geometries.push(halo1Geo, halo2Geo);

  const halo1 = new THREE.Mesh(halo1Geo, halo1Mat);
  halo1.position.y = 0.2;
  halo1.rotation.set(Math.PI * 0.42, 0.24, 0.16);

  const halo2 = new THREE.Mesh(halo2Geo, halo2Mat);
  halo2.position.y = 0.18;
  halo2.rotation.set(Math.PI * 0.56, -0.32, -0.22);

  crownGroup.add(halo1, halo2);

  // 5. ~70 Stardust Particles around the crown
  const dustCount = 70;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i += 1) {
    const theta = (i * 2.39996) % (Math.PI * 2);
    const radius = 2.05 + ((i * 37) % 100) * 0.016;
    const py = -0.9 + ((i * 53) % 100) * 0.028;
    dustPos[i * 3] = Math.cos(theta) * radius;
    dustPos[i * 3 + 1] = py;
    dustPos[i * 3 + 2] = Math.sin(theta) * radius;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  resources.geometries.push(dustGeo);

  const dustPoints = new THREE.Points(dustGeo, dustMat);
  crownGroup.add(dustPoints);

  return { crownGroup, halo1, halo2, dustPoints };
}

function getReducedMotion() {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function smoothstep(t) {
  return t * t * (3 - 2 * t);
}

export function ScrollChessCrown({ className = "" }) {
  const hostRef = useRef(null);
  const [reducedMotion, setReducedMotion] = useState(getReducedMotion);
  const [webglReady, setWebglReady] = useState(true);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return undefined;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (e) => setReducedMotion(e.matches);
    setReducedMotion(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        premultipliedAlpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglReady(false);
      return undefined;
    }

    setWebglReady(true);
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    const canvas = renderer.domElement;
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    canvas.style.pointerEvents = "none";
    canvas.style.opacity = reducedMotion ? "0.92" : "0";
    host.appendChild(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    camera.position.set(0, 0.3, 6.6);
    camera.lookAt(0, 0.22, 0);

    const ambient = new THREE.AmbientLight("#ffffff", 0.95);
    const keyLight = new THREE.DirectionalLight("#ffffff", 2.2);
    keyLight.position.set(3.5, 5.0, 4.5);
    const rimPurple = new THREE.PointLight("#B19EEF", 4.0, 22);
    rimPurple.position.set(-3.8, 2.5, -2.5);
    const fillViolet = new THREE.PointLight("#5227FF", 3.5, 20);
    fillViolet.position.set(3.4, -2.0, 2.5);
    scene.add(ambient, keyLight, rimPurple, fillViolet);

    const resources = {
      geometries: [],
      materials: [],
      textures: [],
    };

    const { crownGroup, halo1, halo2, dustPoints } =
      createChessCrownModel(resources);
    scene.add(crownGroup);

    const updateSize = () => {
      const rect = host.getBoundingClientRect();
      const width = Math.max(1, rect.width || 640);
      const height = Math.max(1, rect.height || 360);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(host);

    let contextLost = false;
    const onContextLost = (e) => {
      e.preventDefault();
      contextLost = true;
    };
    const onContextRestored = () => {
      contextLost = false;
      updateSize();
      if (reducedMotion) {
        renderer.render(scene, camera);
      }
    };
    canvas.addEventListener("webglcontextlost", onContextLost);
    canvas.addEventListener("webglcontextrestored", onContextRestored);

    if (reducedMotion) {
      crownGroup.position.y = 0.12;
      crownGroup.scale.setScalar(1.05);
      crownGroup.rotation.set(0.22, 0.35, 0);
      canvas.style.opacity = "0.92";
      renderer.render(scene, camera);

      return () => {
        ro.disconnect();
        canvas.removeEventListener("webglcontextlost", onContextLost);
        canvas.removeEventListener("webglcontextrestored", onContextRestored);
        resources.geometries.forEach((g) => g.dispose());
        resources.materials.forEach((m) => m.dispose());
        resources.textures.forEach((t) => t.dispose());
        renderer.dispose();
        if (canvas.parentNode === host) host.removeChild(canvas);
      };
    }

    let smoothReveal = 0;
    let smoothScroll = 0.5;
    let lastTime = performance.now();
    let rafId = 0;

    const animate = (now) => {
      rafId = requestAnimationFrame(animate);
      if (contextLost) return;

      const dt = Math.min((now - lastTime) * 0.001, 0.05);
      lastTime = now;

      const rect = host.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      if (rect.bottom < -120 || rect.top > vh + 120) {
        return;
      }

      const enterT = Math.max(0, Math.min(1, (vh * 1.05 - rect.top) / (vh * 0.82)));
      const exitT = Math.max(0, Math.min(1, (rect.bottom + 80) / (vh * 0.45)));
      const targetReveal = smoothstep(enterT) * smoothstep(exitT);
      const targetScroll = Math.max(
        0,
        Math.min(1, (vh - rect.top) / (vh + rect.height))
      );

      const damp = 1 - Math.exp(-7.5 * dt);
      smoothReveal += (targetReveal - smoothReveal) * damp;
      smoothScroll += (targetScroll - smoothScroll) * damp;

      crownGroup.position.y =
        -2.45 * (1 - smoothReveal) + 0.12 + Math.sin(now * 0.0018) * 0.07;
      crownGroup.scale.setScalar(0.65 + 0.4 * smoothReveal);
      crownGroup.rotation.x =
        0.46 - 0.24 * smoothReveal + (smoothScroll - 0.5) * 0.18;
      crownGroup.rotation.y = smoothScroll * Math.PI * 1.35 + now * 0.00042;

      halo1.rotation.z += dt * 0.28;
      halo2.rotation.z -= dt * 0.22;
      dustPoints.rotation.y -= dt * 0.14;

      canvas.style.opacity = String((smoothReveal * 0.92).toFixed(3));

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("webglcontextrestored", onContextRestored);

      resources.geometries.forEach((g) => g.dispose());
      resources.materials.forEach((m) => m.dispose());
      resources.textures.forEach((t) => t.dispose());
      renderer.dispose();
      if (canvas.parentNode === host) {
        host.removeChild(canvas);
      }
    };
  }, [reducedMotion]);

  if (!webglReady) {
    return null;
  }

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className={`pointer-events-none select-none [mask-image:radial-gradient(ellipse_78%_76%_at_50%_46%,black_52%,transparent_100%)] ${className}`}
    />
  );
}

export default ScrollChessCrown;
