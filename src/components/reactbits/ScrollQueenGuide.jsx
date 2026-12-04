import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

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

const ACCENT_RINGS = [
  { y: -1.36, r: 0.77 },
  { y: -1.16, r: 0.69 },
  { y: 0.51, r: 0.47 },
  { y: 1.15, r: 0.515 },
];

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
  grad.addColorStop(0.28, "rgba(214, 198, 255, 0.72)");
  grad.addColorStop(0.65, "rgba(177, 158, 239, 0.18)");
  grad.addColorStop(1.0, "rgba(177, 158, 239, 0.0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createStauntonQueen(resources) {
  const root = new THREE.Group();
  const queenBody = new THREE.Group();
  root.add(queenBody);

  const bodyMat = new THREE.MeshStandardMaterial({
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
  });

  const wireMat = new THREE.LineBasicMaterial({
    color: "#B19EEF",
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const crownWireMat = new THREE.LineBasicMaterial({
    color: "#ffffff",
    transparent: true,
    opacity: 0.9,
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
  const pointsMat = new THREE.PointsMaterial({
    color: "#ffffff",
    size: 0.085,
    map: beadTex || undefined,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  resources.materials.push(bodyMat, wireMat, crownWireMat, ringMat, pointsMat);
  if (beadTex) resources.textures.push(beadTex);

  const pts = QUEEN_PROFILE.map(([x, y]) => new THREE.Vector2(x, y));
  const latheGeo = new THREE.LatheGeometry(pts, 28);
  const wireGeo = new THREE.WireframeGeometry(latheGeo);
  resources.geometries.push(latheGeo, wireGeo);

  queenBody.add(new THREE.Mesh(latheGeo, bodyMat));
  queenBody.add(new THREE.LineSegments(wireGeo, wireMat));
  queenBody.add(new THREE.Points(latheGeo, pointsMat));

  ACCENT_RINGS.forEach(({ y, r }) => {
    const torusGeo = new THREE.TorusGeometry(r, 0.011, 8, 40);
    resources.geometries.push(torusGeo);
    const torus = new THREE.Mesh(torusGeo, ringMat);
    torus.rotation.x = Math.PI / 2;
    torus.position.y = y;
    queenBody.add(torus);
  });

  const domeGeo = new THREE.SphereGeometry(0.145, 16, 12);
  const domeWireGeo = new THREE.WireframeGeometry(domeGeo);
  const topPearlGeo = new THREE.SphereGeometry(0.06, 12, 10);
  const topPearlWireGeo = new THREE.WireframeGeometry(topPearlGeo);
  const radialPearlGeo = new THREE.SphereGeometry(0.068, 10, 8);
  const radialPearlWireGeo = new THREE.WireframeGeometry(radialPearlGeo);

  resources.geometries.push(
    domeGeo,
    domeWireGeo,
    topPearlGeo,
    topPearlWireGeo,
    radialPearlGeo,
    radialPearlWireGeo
  );

  const domeMesh = new THREE.Mesh(domeGeo, bodyMat);
  domeMesh.position.y = 1.24;
  queenBody.add(domeMesh);

  const domeWire = new THREE.LineSegments(domeWireGeo, crownWireMat);
  domeWire.position.y = 1.24;
  queenBody.add(domeWire);

  const topPearl = new THREE.Mesh(topPearlGeo, bodyMat);
  topPearl.position.y = 1.43;
  queenBody.add(topPearl);

  const topPearlWire = new THREE.LineSegments(topPearlWireGeo, crownWireMat);
  topPearlWire.position.y = 1.43;
  queenBody.add(topPearlWire);

  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2;
    const px = Math.cos(angle) * 0.48;
    const pz = Math.sin(angle) * 0.48;

    const pearl = new THREE.Mesh(radialPearlGeo, bodyMat);
    pearl.position.set(px, 1.21, pz);
    queenBody.add(pearl);

    const pearlWire = new THREE.LineSegments(radialPearlWireGeo, crownWireMat);
    pearlWire.position.set(px, 1.21, pz);
    queenBody.add(pearlWire);
  }

  return { root, queenBody };
}

function createLandingSquareAndRipple(resources) {
  const baseGroup = new THREE.Group();
  baseGroup.position.y = -1.62;

  const tileGeo = new THREE.PlaneGeometry(1.65, 1.65);
  const tileMat = new THREE.MeshBasicMaterial({
    color: "#140e29",
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const tileMesh = new THREE.Mesh(tileGeo, tileMat);
  tileMesh.rotation.x = -Math.PI / 2;
  baseGroup.add(tileMesh);

  const edgesGeo = new THREE.EdgesGeometry(tileGeo);
  const edgesMat = new THREE.LineBasicMaterial({
    color: "#B19EEF",
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const edgesMesh = new THREE.LineSegments(edgesGeo, edgesMat);
  edgesMesh.rotation.x = -Math.PI / 2;
  edgesMesh.position.y = 0.005;
  baseGroup.add(edgesMesh);

  const rippleGeo = new THREE.RingGeometry(0.88, 1.04, 48);
  const rippleMat = new THREE.MeshBasicMaterial({
    color: "#B19EEF",
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const rippleMesh = new THREE.Mesh(rippleGeo, rippleMat);
  rippleMesh.rotation.x = -Math.PI / 2;
  rippleMesh.position.y = 0.01;
  baseGroup.add(rippleMesh);

  resources.geometries.push(tileGeo, edgesGeo, rippleGeo);
  resources.materials.push(tileMat, edgesMat, rippleMat);

  return { baseGroup, tileMat, edgesMat, rippleMesh, rippleMat };
}

function getReducedMotion() {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function smoothstep(t) {
  return t * t * (3 - 2 * t);
}

export function ScrollQueenGuide() {
  const wrapperRef = useRef(null);
  const canvasHostRef = useRef(null);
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
    if (reducedMotion) return undefined;
    const wrapper = wrapperRef.current;
    const host = canvasHostRef.current;
    if (!wrapper || !host) return undefined;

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
    host.appendChild(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    camera.position.set(0, 0.08, 7.4);
    camera.lookAt(0, -0.08, 0);

    const ambient = new THREE.AmbientLight("#ffffff", 0.95);
    const keyLight = new THREE.DirectionalLight("#ffffff", 2.1);
    keyLight.position.set(3.2, 4.5, 4.0);
    const rimPurple = new THREE.PointLight("#B19EEF", 3.6, 18);
    rimPurple.position.set(-3.2, 2.2, -2.6);
    const fillViolet = new THREE.PointLight("#5227FF", 3.2, 16);
    fillViolet.position.set(2.8, -2.2, 2.2);
    scene.add(ambient, keyLight, rimPurple, fillViolet);

    const resources = {
      geometries: [],
      materials: [],
      textures: [],
    };

    const { root: queenGroup, queenBody } = createStauntonQueen(resources);
    scene.add(queenGroup);

    const {
      baseGroup,
      tileMat,
      edgesMat,
      rippleMesh,
      rippleMat,
    } = createLandingSquareAndRipple(resources);
    scene.add(baseGroup);

    let boxWidth = host.clientWidth || 120;
    let boxHeight = host.clientHeight || 138;

    const updateSize = () => {
      const rect = host.getBoundingClientRect();
      boxWidth = Math.max(1, rect.width || 120);
      boxHeight = Math.max(1, rect.height || 138);
      camera.aspect = boxWidth / boxHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(boxWidth, boxHeight, false);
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
    };
    canvas.addEventListener("webglcontextlost", onContextLost);
    canvas.addEventListener("webglcontextrestored", onContextRestored);

    let heroEl = document.getElementById("home");
    let aboutEl = document.getElementById("about");
    let parkEl = document.querySelector("[data-queen-park]");
    let smoothT = 0;
    let ripplePhase = 0;
    let lastTime = performance.now();
    let rafId = 0;

    let activeKey = "dziths";
    let lastSeenPillar = null;
    let stepProgress = 1;
    let stepStartDocX = 0;
    let stepStartDocY = 0;
    let stepSpin = 0;
    let lastVpX = 0;
    let lastVpY = 0;
    let hasLastVp = false;

    const resolveAboutTarget = (key) => {
      if (key === "dziths") {
        if (!parkEl || !parkEl.isConnected) {
          parkEl = document.querySelector("[data-queen-park]");
        }
        if (!parkEl) return null;
        const rect = parkEl.getBoundingClientRect();
        return {
          x: rect.left + rect.width * 0.5,
          y: rect.top - 6 - boxHeight * 0.34,
        };
      }

      const pillarEl = document.querySelector(`[data-queen-pillar="${key}"]`);
      if (!pillarEl) {
        return resolveAboutTarget("dziths");
      }
      const rect = pillarEl.getBoundingClientRect();
      return {
        x: rect.left + Math.min(72, rect.width * 0.35),
        y: rect.top - 8 - boxHeight * 0.34,
      };
    };

    const triggerStepTo = (nextKey) => {
      const k = String(nextKey);
      if (k === activeKey) return;

      const currentFallback = resolveAboutTarget(activeKey);
      const curX = hasLastVp ? lastVpX : (currentFallback?.x ?? 0);
      const curY = hasLastVp ? lastVpY : (currentFallback?.y ?? 0);

      stepStartDocX = curX + window.scrollX;
      stepStartDocY = curY + window.scrollY;
      activeKey = k;
      stepProgress = 0;
    };

    const onQueenStep = (e) => {
      const nextIdx = e?.detail?.index;
      if (nextIdx === undefined || nextIdx === null) return;
      const k = String(nextIdx);
      if (k === activeKey) return;

      if (e?.detail?.force || smoothT >= 0.65) {
        lastSeenPillar = k;
        triggerStepTo(k);
      }
    };

    window.addEventListener("dziths:queen-step", onQueenStep);

    const animate = (now) => {
      rafId = requestAnimationFrame(animate);
      if (contextLost) return;

      const dt = Math.min((now - lastTime) * 0.001, 0.05);
      lastTime = now;

      if (!heroEl || !heroEl.isConnected) {
        heroEl = document.getElementById("home");
      }
      if (!aboutEl || !aboutEl.isConnected) {
        aboutEl = document.getElementById("about");
      }
      if (!parkEl || !parkEl.isConnected) {
        parkEl = document.querySelector("[data-queen-park]");
      }
      if (!heroEl || !parkEl) {
        wrapper.style.opacity = "0";
        return;
      }

      const heroRect = heroEl.getBoundingClientRect();
      const parkRect = parkEl.getBoundingClientRect();

      const gap = Math.max(200, parkRect.top - heroRect.top);
      const travelDist = Math.max(200, gap - window.innerHeight * 0.42);
      const targetT = Math.max(0, Math.min(1, -heroRect.top / travelDist));

      const damp = 1 - Math.exp(-9.5 * dt);
      smoothT += (targetT - smoothT) * damp;
      if (targetT === 1 && 1 - smoothT < 0.002) smoothT = 1;
      if (targetT === 0 && smoothT < 0.002) smoothT = 0;

      const currentPillar = aboutEl?.dataset?.activePillar ?? null;
      if (smoothT < 0.15) {
        if (activeKey !== "dziths") {
          activeKey = "dziths";
          stepProgress = 1;
        }
        lastSeenPillar = currentPillar;
      } else if (smoothT >= 0.7 && currentPillar !== null) {
        if (lastSeenPillar === null) {
          lastSeenPillar = currentPillar;
        } else if (currentPillar !== lastSeenPillar) {
          lastSeenPillar = currentPillar;
          triggerStepTo(currentPillar);
        }
      }

      const startX = Math.min(
        window.innerWidth - boxWidth * 0.65,
        heroRect.right - boxWidth * 0.85
      );
      const startY = heroRect.top + heroRect.height * 0.46;

      const dest = resolveAboutTarget(activeKey) || {
        x: parkRect.left + parkRect.width * 0.5,
        y: parkRect.top - 6 - boxHeight * 0.34,
      };

      let aboutX = dest.x;
      let aboutY = dest.y;
      let stepArc = 0;
      let stepDir = 0;

      if (stepProgress < 1) {
        stepProgress = Math.min(1, stepProgress + dt / 0.68);
        const easeStep = smoothstep(stepProgress);
        const startVpX = stepStartDocX - window.scrollX;
        const startVpY = stepStartDocY - window.scrollY;
        stepArc = Math.sin(stepProgress * Math.PI);
        stepDir = Math.sign(dest.x - startVpX);
        aboutX = startVpX + (dest.x - startVpX) * easeStep;
        aboutY = startVpY + (dest.y - startVpY) * easeStep - stepArc * 44;
      }

      const easeT = smoothstep(smoothT);
      const vpX = startX + (aboutX - startX) * easeT;
      const vpY = startY + (aboutY - startY) * easeT;
      lastVpX = vpX;
      lastVpY = vpY;
      hasLastVp = true;

      const tx = vpX - boxWidth * 0.5;
      const ty = vpY - boxHeight * 0.5;
      wrapper.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(
        2
      )}px, 0)`;

      const isDesktop = window.innerWidth >= 1024;
      const topFade = vpY < 110 ? Math.max(0, (vpY - 30) / 80) : 1;
      const offscreen =
        vpY + boxHeight * 0.6 < 0 || vpY - boxHeight * 0.6 > window.innerHeight;

      wrapper.style.opacity = isDesktop && !offscreen ? String(topFade) : "0";

      if (!isDesktop || offscreen || topFade <= 0.01) {
        return;
      }

      const scrollArc = Math.sin(smoothT * Math.PI);
      const arc = Math.max(scrollArc, stepArc);
      const travelDir =
        stepProgress < 1 ? stepDir || 1 : Math.sign(aboutX - startX) || -1;
      const idleFloat = Math.sin(now * 0.0022) * 0.035;

      stepSpin += dt * stepArc * 3.6;
      queenGroup.position.y = arc * 0.55 + idleFloat;
      queenGroup.rotation.z = -travelDir * arc * 0.28;
      queenGroup.rotation.x = 0.08 + arc * 0.14;
      queenGroup.rotation.y = smoothT * Math.PI * 2.4 + stepSpin + now * 0.00055;

      const pulse = 0.5 + 0.5 * Math.sin(now * 0.003);
      tileMat.opacity = 0.62 - arc * 0.22;
      edgesMat.opacity = 0.68 + (1 - arc) * 0.22 + pulse * 0.08;
      baseGroup.rotation.y = now * 0.0003;

      if (arc < 0.22) {
        ripplePhase = (ripplePhase + dt * 1.15) % 1;
        const rScale = 0.85 + ripplePhase * 0.9;
        rippleMesh.scale.set(rScale, rScale, 1);
        rippleMat.opacity = (1 - ripplePhase) * (1 - arc / 0.22) * 0.65;
      } else {
        rippleMat.opacity = Math.max(0, rippleMat.opacity - dt * 2.5);
      }

      queenBody.rotation.z = Math.sin(now * 0.0014) * 0.03;

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("dziths:queen-step", onQueenStep);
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

  if (reducedMotion || !webglReady) {
    return null;
  }

  return (
    <div
      ref={wrapperRef}
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-20 hidden lg:block select-none will-change-transform"
      style={{ opacity: 0 }}
    >
      <div
        ref={canvasHostRef}
        className="w-[120px] h-[138px] xl:w-[136px] xl:h-[156px]"
      />
    </div>
  );
}

export default ScrollQueenGuide;
