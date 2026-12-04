import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import * as THREE from "three";
import ChessPiece3D from "../reactbits/ChessPiece3D";

const VALUES = [
  {
    word: "kelas.",
    name: "Kelas",
    piece: "king",
    pieceLabel: "King · Kelas",
    line: "Program pelatihan catur online & offline terstruktur bersama CM Dziththauly Ramadhan untuk semua level.",
    href: "/class",
    cta: "Lihat kelas",
  },
  {
    word: "buku.",
    name: "E-Book",
    piece: "bishop",
    pieceLabel: "Bishop · E-Book",
    line: "Panduan opening, taktik middlegame, hingga pola endgame yang disusun dari pengalaman turnamen.",
    href: "/book",
    cta: "Jelajahi buku",
  },
  {
    word: "konten.",
    name: "Konten",
    piece: "queen",
    pieceLabel: "Queen · Konten",
    line: "Artikel blog, bedah partai penting, dan video edukasi rutin di YouTube serta Instagram Dziths Chess.",
    href: "/blog",
    cta: "Baca konten",
  },
  {
    word: "komunitas.",
    name: "Komunitas",
    piece: "rook",
    pieceLabel: "Rook · Komunitas",
    line: "Ruang sparring rutin, diskusi posisi, dan bertumbuh bersama ratusan pecatur aktif di Indonesia.",
    href: "/community",
    cta: "Gabung komunitas",
  },
];

const FLASH_DARK = "#ffffff";
const INTERVAL = 3.6;
const DURATION = 1.1;
const STAGGER = 0.25;
const TRAVEL = 0.5;
const GOO = 0.1;
const SWELL = 0.02;
const SOFTNESS = 0.8;
const ZOOM = 0.04;
const TINT = 0.45;
const MAX_GLYPHS = 64;

const spaNavigate = (e, href) => {
  e.preventDefault();
  if (window.location.pathname !== href) {
    window.history.pushState({}, "", href);
    window.dispatchEvent(new PopStateEvent("popstate"));
    window.scrollTo({ top: 0, behavior: "instant" });
  }
};

const vertexShader = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

const visit = (side, row) => `
  for (int i = 0; i < ${MAX_GLYPHS}; i++) {
    if (i >= uCount${side}) break;
    vec4 r = uRect${side}[i];
    vec2 q = (p - r.xy) / r.zw;
    if (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) continue;
    vec4 m = texelFetch(uGlyphs, ivec2(i, ${row}), 0);
    vec4 g = texelFetch(uGlyphs, ivec2(i, ${row + 1}), 0);
    vec2 f = textureLod(uAtlas${side}, m.xy + q * m.zw, 0.0).rg;
    float v = mix(f.r, f.g, g.y) * g.x + g.z;
    d${side} = min(d${side}, v);
    float k = exp(-max(v, 0.0) / uBand);
    w${side} += k;
    a${side} += k * g.w;
  }
`;

const fragmentShader = `
uniform sampler2D uAtlasA;
uniform sampler2D uAtlasB;
uniform sampler2D uGlyphs;
uniform vec4 uRectA[${MAX_GLYPHS}];
uniform vec4 uRectB[${MAX_GLYPHS}];
uniform int uCountA;
uniform int uCountB;
uniform float uCap;
uniform float uGoo;
uniform float uSwell;
uniform float uBand;
uniform vec2 uSize;
uniform vec3 uInk;
uniform float uInkAlpha;
uniform vec3 uTint;
uniform float uTintAmount;
varying vec2 vUv;

float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

void main() {
  vec2 p = vec2(vUv.x, 1.0 - vUv.y) * uSize;
  float dA = uCap;
  float wA = 0.0;
  float aA = 0.0;
  float dB = uCap;
  float wB = 0.0;
  float aB = 0.0;
  ${visit("A", 0)}
  ${visit("B", 2)}
  aA = wA > 0.0 ? aA / wA : 0.0;
  aB = wB > 0.0 ? aB / wB : 0.0;
  float act = mix(aA, aB, smoothstep(-uBand, uBand, dA - dB));
  float d = smin(dA, dB, max(uGoo * act, 0.0001)) - uSwell * act;
  float aa = max(fwidth(d), 0.0001) * 0.7;
  float alpha = clamp(0.5 - d / (2.0 * aa), 0.0, 1.0);
  vec3 color = mix(uInk, uTint, clamp(uTintAmount * act * act, 0.0, 1.0));
  float coverage = alpha * uInkAlpha;
  gl_FragColor = vec4(color * coverage, coverage);
}
`;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const smooth = (t) => {
  const x = clamp(t, 0, 1);
  return x * x * x * (x * (x * 6 - 15) + 10);
};

const ramp = (from, to, value) => {
  const x = clamp((value - from) / (to - from), 0, 1);
  return x * x * (3 - 2 * x);
};

const splitGraphemes = (value) => {
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
    return Array.from(segmenter.segment(value), (part) => part.segment);
  }
  return Array.from(value);
};

const edt = (grid, width, height) => {
  const n = Math.max(width, height);
  const f = new Float64Array(n);
  const z = new Float64Array(n + 1);
  const v = new Uint16Array(n);
  const pass = (offset, stride, length) => {
    for (let q = 0; q < length; q++) f[q] = grid[offset + q * stride];
    v[0] = 0;
    z[0] = -1e20;
    z[1] = 1e20;
    let k = 0;
    for (let q = 1; q < length; q++) {
      let s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      while (s <= z[k]) {
        k--;
        s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      }
      k++;
      v[k] = q;
      z[k] = s;
      z[k + 1] = 1e20;
    }
    k = 0;
    for (let q = 0; q < length; q++) {
      while (z[k + 1] < q) k++;
      const r = q - v[k];
      grid[offset + q * stride] = f[v[k]] + r * r;
    }
  };
  for (let x = 0; x < width; x++) pass(x, width, height);
  for (let y = 0; y < height; y++) pass(y * width, 1, width);
};

const boxBlur = (src, width, height, radius) => {
  const r = Math.max(1, Math.round(radius));
  const tmp = new Float32Array(src.length);
  const out = new Float32Array(src.length);
  const norm = 1 / (2 * r + 1);
  for (let y = 0; y < height; y++) {
    const row = y * width;
    let sum = 0;
    for (let k = -r; k <= r; k++) sum += src[row + clamp(k, 0, width - 1)];
    for (let x = 0; x < width; x++) {
      tmp[row + x] = sum * norm;
      sum +=
        src[row + Math.min(width - 1, x + r + 1)] -
        src[row + Math.max(0, x - r)];
    }
  }
  for (let x = 0; x < width; x++) {
    let sum = 0;
    for (let k = -r; k <= r; k++) sum += tmp[clamp(k, 0, height - 1) * width + x];
    for (let y = 0; y < height; y++) {
      out[y * width + x] = sum * norm;
      sum +=
        tmp[Math.min(height - 1, y + r + 1) * width + x] -
        tmp[Math.max(0, y - r) * width + x];
    }
  }
  return out;
};

const signedField = (alpha, width, height, scale) => {
  const size = width * height;
  const outer = new Float64Array(size);
  const inner = new Float64Array(size);
  for (let i = 0; i < size; i++) {
    const a = alpha[i * 4 + 3] / 255;
    if (a >= 1) {
      outer[i] = 0;
      inner[i] = 1e20;
    } else if (a <= 0) {
      outer[i] = 1e20;
      inner[i] = 0;
    } else {
      const d = 0.5 - a;
      outer[i] = d > 0 ? d * d : 0;
      inner[i] = d < 0 ? d * d : 0;
    }
  }
  edt(outer, width, height);
  edt(inner, width, height);
  const out = new Float32Array(size);
  for (let i = 0; i < size; i++) {
    out[i] = (Math.sqrt(outer[i]) - Math.sqrt(inner[i])) / scale;
  }
  return out;
};

const pairUp = (a, b, reach) => {
  const n = a.length;
  const m = b.length;
  const stride = m + 1;
  const length = new Int16Array((n + 1) * stride);
  const cost = new Float32Array((n + 1) * stride);
  const choice = new Uint8Array((n + 1) * stride);
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      const at = i * stride + j;
      let bestLength = length[at + stride];
      let bestCost = cost[at + stride];
      let best = 0;
      if (
        length[at + 1] > bestLength ||
        (length[at + 1] === bestLength && cost[at + 1] < bestCost)
      ) {
        bestLength = length[at + 1];
        bestCost = cost[at + 1];
        best = 1;
      }
      if (a[i].text === b[j].text && Math.abs(a[i].ax - b[j].ax) <= reach) {
        const nextLength = length[at + stride + 1] + 1;
        const nextCost = cost[at + stride + 1] + Math.abs(a[i].ax - b[j].ax);
        if (
          nextLength > bestLength ||
          (nextLength === bestLength && nextCost < bestCost)
        ) {
          bestLength = nextLength;
          bestCost = nextCost;
          best = 2;
        }
      }
      length[at] = bestLength;
      cost[at] = bestCost;
      choice[at] = best;
    }
  }
  const pairs = new Int16Array(n).fill(-1);
  const taken = new Uint8Array(m);
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    const pick = choice[i * stride + j];
    if (pick === 2) {
      pairs[i] = j;
      taken[j] = 1;
      i++;
      j++;
    } else if (pick === 0) i++;
    else j++;
  }
  return { pairs, taken };
};

function createMorph(root, settingsRef) {
  const doc = root.ownerDocument;
  const view = doc.defaultView ?? window;
  const canvas = doc.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText =
    "position:absolute;pointer-events:none;display:block";
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
    });
  } catch {
    return null;
  }
  if (!renderer.capabilities.isWebGL2) {
    renderer.dispose();
    return null;
  }
  root.appendChild(canvas);
  renderer.setClearColor(0x000000, 0);
  const S = () => settingsRef.current;
  const now = () => view.performance.now() / 1000;
  const mask = doc.createElement("canvas");
  const mctx = mask.getContext("2d", { willReadFrequently: true });
  const probe = doc
    .createElement("canvas")
    .getContext("2d", { willReadFrequently: true });
  const limit = Math.max(
    512,
    Math.min(4096, renderer.capabilities.maxTextureSize),
  );

  const far = THREE.DataUtils.toHalfFloat(4000);
  const empty = new THREE.DataTexture(
    new Uint16Array([far, far]),
    1,
    1,
    THREE.RGFormat,
    THREE.HalfFloatType,
  );
  empty.needsUpdate = true;
  const glyphData = new Float32Array(MAX_GLYPHS * 4 * 4);
  const glyphTexture = new THREE.DataTexture(
    glyphData,
    MAX_GLYPHS,
    4,
    THREE.RGBAFormat,
    THREE.FloatType,
  );
  glyphTexture.magFilter = THREE.NearestFilter;
  glyphTexture.minFilter = THREE.NearestFilter;
  glyphTexture.generateMipmaps = false;
  glyphTexture.needsUpdate = true;
  const slots = () =>
    Array.from({ length: MAX_GLYPHS }, () => new THREE.Vector4(0, 0, 1, 1));
  const uniforms = {
    uAtlasA: { value: empty },
    uAtlasB: { value: empty },
    uGlyphs: { value: glyphTexture },
    uRectA: { value: slots() },
    uRectB: { value: slots() },
    uCountA: { value: 0 },
    uCountB: { value: 0 },
    uCap: { value: 8 },
    uGoo: { value: 8 },
    uSwell: { value: 2 },
    uBand: { value: 4 },
    uSize: { value: new THREE.Vector2(1, 1) },
    uInk: { value: new THREE.Color(1, 1, 1) },
    uInkAlpha: { value: 1 },
    uTint: { value: new THREE.Color(1, 1, 1) },
    uTintAmount: { value: TINT },
  };
  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  material.blending = THREE.CustomBlending;
  material.blendSrc = THREE.OneFactor;
  material.blendDst = THREE.OneMinusSrcAlphaFactor;
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(quad);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  let words = [];
  let fieldKey = "";
  let generation = 0;
  let planKey = "";
  let plan = null;
  let width = 1;
  let height = 1;
  let padX = 0;
  let padY = 0;
  let ratio = 1;
  let fontPx = 16;
  let cap = 8;
  let rtl = false;
  let current = 0;
  let target = 0;
  let from = -1;
  let morphAt = -1;
  let lastSwitch = 0;
  let raf = 0;
  let timer = 0;
  let visible = false;
  let started = false;
  let wasHeld = false;
  let destroyed = false;
  let lost = false;

  const readColor = (value) => {
    if (!probe || !value) return null;
    probe.clearRect(0, 0, 1, 1);
    probe.fillStyle = "#000";
    probe.fillStyle = value;
    probe.fillRect(0, 0, 1, 1);
    const data = probe.getImageData(0, 0, 1, 1).data;
    return [data[0] / 255, data[1] / 255, data[2] / 255, data[3] / 255];
  };

  const measure = (sizer, origin, range) => {
    const parts = [];
    const node = sizer.firstChild;
    if (!node || node.nodeType !== 3) return parts;
    const text = node.data;
    let offset = 0;
    for (const part of splitGraphemes(text)) {
      const length = part.length;
      if (/\S/.test(part)) {
        range.setStart(node, offset);
        range.setEnd(node, offset + length);
        const box = range.getClientRects()[0];
        if (box && box.width > 0) {
          parts.push({
            text: part,
            left: box.left - origin.left + padX,
            top: box.top - origin.top + padY,
            right: box.right - origin.left + padX,
            bottom: box.bottom - origin.top + padY,
          });
        }
      }
      offset += length;
    }
    return parts;
  };

  const rasterize = (parts, font, ascent) => {
    const field = {
      glyphs: [],
      texture: null,
      left: width / 2,
      right: width / 2,
      depth: 1,
    };
    if (!mctx || parts.length === 0) return field;
    const margin = Math.ceil(fontPx * 0.25);
    const size = Math.ceil(parts.length / MAX_GLYPHS);
    const cells = [];
    for (let i = 0; i < parts.length; i += size) {
      const group = parts.slice(i, i + size);
      cells.push({
        parts: group,
        left: Math.min(...group.map((part) => part.left)),
        top: Math.min(...group.map((part) => part.top)),
        right: Math.max(...group.map((part) => part.right)),
        bottom: Math.max(...group.map((part) => part.bottom)),
        ax: 0,
        ay: 0,
      });
    }
    const row = limit / ratio;
    let x = 0;
    let y = 0;
    let line = 0;
    let atlasWidth = 0;
    for (const cell of cells) {
      const w = cell.right - cell.left + margin * 2;
      const h = cell.bottom - cell.top + margin * 2;
      if (x > 0 && x + w > row) {
        x = 0;
        y += line;
        line = 0;
      }
      cell.ax = x;
      cell.ay = y;
      x += w;
      line = Math.max(line, h);
      atlasWidth = Math.max(atlasWidth, x);
    }
    const atlasHeight = y + line;
    const r =
      ratio *
      Math.min(
        1,
        limit / Math.max(1, atlasWidth * ratio),
        limit / Math.max(1, atlasHeight * ratio),
      );
    const cw = Math.max(1, Math.ceil(atlasWidth * r));
    const ch = Math.max(1, Math.ceil(atlasHeight * r));
    mask.width = cw;
    mask.height = ch;
    mctx.setTransform(1, 0, 0, 1, 0, 0);
    mctx.clearRect(0, 0, cw, ch);
    mctx.setTransform(r, 0, 0, r, 0, 0);
    mctx.font = font;
    mctx.fillStyle = "#fff";
    mctx.textBaseline = "alphabetic";
    for (const cell of cells) {
      for (const part of cell.parts) {
        mctx.fillText(
          part.text,
          cell.ax + margin + part.left - cell.left,
          cell.ay + margin + part.top - cell.top + ascent,
        );
      }
    }
    const sharp = signedField(
      mctx.getImageData(0, 0, cw, ch).data,
      cw,
      ch,
      r,
    );
    const ceiling = margin * 0.92;
    let depth = 1;
    for (let i = 0; i < sharp.length; i++) {
      if (-sharp[i] > depth) depth = -sharp[i];
      if (sharp[i] > ceiling) sharp[i] = ceiling;
    }
    const radius = Math.max(1, fontPx * r * 0.05);
    const soft = boxBlur(
      boxBlur(boxBlur(sharp, cw, ch, radius), cw, ch, radius),
      cw,
      ch,
      radius,
    );
    const data = new Uint16Array(cw * ch * 2);
    for (let i = 0; i < cw * ch; i++) {
      data[i * 2] = THREE.DataUtils.toHalfFloat(sharp[i]);
      data[i * 2 + 1] = THREE.DataUtils.toHalfFloat(soft[i]);
    }
    const texture = new THREE.DataTexture(
      data,
      cw,
      ch,
      THREE.RGFormat,
      THREE.HalfFloatType,
    );
    texture.flipY = false;
    texture.magFilter = THREE.LinearFilter;
    texture.minFilter = THREE.LinearFilter;
    texture.generateMipmaps = false;
    texture.needsUpdate = true;
    field.texture = texture;
    field.depth = depth;
    field.left = Math.min(...cells.map((cell) => cell.left));
    field.right = Math.max(...cells.map((cell) => cell.right));
    field.glyphs = cells.map((cell) => {
      const w = cell.right - cell.left + margin * 2;
      const h = cell.bottom - cell.top + margin * 2;
      return {
        text: cell.parts.map((part) => part.text).join(""),
        x: cell.left - margin,
        y: cell.top - margin,
        w,
        h,
        cx: (cell.left + cell.right) / 2,
        ax: rtl ? cell.right : cell.left,
        ay: cell.top,
        u: (cell.ax * r) / cw,
        v: (cell.ay * r) / ch,
        du: (w * r) / cw,
        dv: (h * r) / ch,
      };
    });
    return field;
  };

  const build = (force) => {
    const rect = root.getBoundingClientRect();
    const style = view.getComputedStyle(root);
    fontPx = parseFloat(style.fontSize) || 16;
    const nextRatio = Math.min(view.devicePixelRatio || 1, 2);
    padX = Math.ceil(fontPx * 0.25);
    padY = Math.ceil(fontPx * 0.3);
    const nextWidth = Math.max(1, rect.width + padX * 2);
    const nextHeight = Math.max(1, rect.height + padY * 2);
    const font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const key = [
      nextWidth.toFixed(1),
      nextHeight.toFixed(1),
      nextRatio,
      font,
      style.letterSpacing,
      style.direction,
    ].join("|");
    if (!force && key === fieldKey) return;
    fieldKey = key;
    generation++;
    width = nextWidth;
    height = nextHeight;
    ratio = nextRatio;
    rtl = style.direction === "rtl";
    cap = Math.ceil(fontPx * 0.25) * 0.92;
    canvas.style.left = `${-padX}px`;
    canvas.style.top = `${-padY}px`;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    renderer.setPixelRatio(1);
    renderer.setSize(
      Math.max(1, Math.round(width * ratio)),
      Math.max(1, Math.round(height * ratio)),
      false,
    );
    uniforms.uSize.value.set(width, height);
    for (const word of words) word.texture?.dispose();
    words = [];
    if (!mctx) return;
    mctx.font = font;
    const ascent =
      mctx.measureText("Hxg").fontBoundingBoxAscent || fontPx * 0.92;
    const range = doc.createRange();
    const sizers = Array.from(root.querySelectorAll("[data-morph-word]"));
    const measured = sizers.map((sizer) => measure(sizer, rect, range));
    range.detach();
    words = measured.map((parts) => rasterize(parts, font, ascent));
  };

  const colours = () => {
    const ink = readColor(view.getComputedStyle(root).color) ?? [177 / 255, 158 / 255, 239 / 255, 1];
    uniforms.uInk.value.setRGB(
      ink[0],
      ink[1],
      ink[2],
      THREE.LinearSRGBColorSpace,
    );
    uniforms.uInkAlpha.value = ink[3];
    const tint = readColor(FLASH_DARK) ?? [1, 1, 1, 1];
    uniforms.uTint.value.setRGB(
      tint[0],
      tint[1],
      tint[2],
      THREE.LinearSRGBColorSpace,
    );
  };

  const wordAt = (index) =>
    words.length ? words[((index % words.length) + words.length) % words.length] : null;

  const carry = (value, low, high, toLow, toHigh) => {
    const span = high - low;
    return span > 0.001
      ? toLow + ((value - low) / span) * (toHigh - toLow)
      : (toLow + toHigh) / 2;
  };

  const along = (word, x) => {
    const span = word.right - word.left;
    const u = span > 0.001 ? clamp((x - word.left) / span, 0, 1) : 0.5;
    return rtl ? 1 - u : u;
  };

  const progress = (u, t) => smooth((t - u * STAGGER) / (1 - STAGGER));

  const write = (row, index, glyph, scale, a, b, act) => {
    const uv = (row * MAX_GLYPHS + index) * 4;
    glyphData[uv] = glyph.u;
    glyphData[uv + 1] = glyph.v;
    glyphData[uv + 2] = glyph.du;
    glyphData[uv + 3] = glyph.dv;
    const state = uv + MAX_GLYPHS * 4;
    glyphData[state] = scale;
    glyphData[state + 1] = a;
    glyphData[state + 2] = b;
    glyphData[state + 3] = act;
  };

  const put = (slot, glyph, dx, dy, scale) => {
    const mx = width / 2;
    const my = height / 2;
    slot.set(
      mx + (glyph.x + dx - mx) * scale,
      my + (glyph.y + dy - my) * scale,
      glyph.w * scale,
      glyph.h * scale,
    );
  };

  const layout = (a, b, t) => {
    if (a && b) {
      const key = `${generation}:${from}:${target}`;
      if (key !== planKey) {
        planKey = key;
        plan = pairUp(a.glyphs, b.glyphs, fontPx * 2.5);
      }
    } else {
      plan = null;
    }
    let countA = 0;
    if (a) {
      const reach = a.depth * 1.12 + 0.5;
      for (let i = 0; i < a.glyphs.length && countA < MAX_GLYPHS; i++) {
        const glyph = a.glyphs[i];
        const j = plan && b ? plan.pairs[i] : -1;
        const partner = j >= 0 && b ? b.glyphs[j] : null;
        if (partner && b) {
          const p = progress((along(a, glyph.cx) + along(b, partner.cx)) / 2, t);
          put(
            uniforms.uRectA.value[countA],
            glyph,
            (partner.ax - glyph.ax) * p,
            (partner.ay - glyph.ay) * p,
            1,
          );
          write(0, countA, glyph, 1, 0, 0, Math.sin(Math.PI * p) * 0.35);
        } else {
          const e = ramp(0, 0.62, progress(along(a, glyph.cx), t));
          const dx = b
            ? (carry(glyph.cx, a.left, a.right, b.left, b.right) - glyph.cx) *
              TRAVEL *
              e
            : 0;
          const scale = 1 + ZOOM * e;
          put(uniforms.uRectA.value[countA], glyph, dx, 0, scale);
          write(
            0,
            countA,
            glyph,
            scale,
            ramp(0, 0.6, e) * SOFTNESS,
            reach * Math.pow(e, 1.25),
            Math.sin(Math.PI * e),
          );
        }
        countA++;
      }
    }
    let countB = 0;
    if (b) {
      const reach = b.depth * 1.12 + 0.5;
      for (let j = 0; j < b.glyphs.length && countB < MAX_GLYPHS; j++) {
        if (plan && plan.taken[j]) continue;
        const glyph = b.glyphs[j];
        const p = progress(along(b, glyph.cx), t);
        const e = a ? ramp(0.38, 1, p) : p;
        const rest = 1 - e;
        const dx = a
          ? (carry(glyph.cx, b.left, b.right, a.left, a.right) - glyph.cx) *
            TRAVEL *
            rest
          : 0;
        const scale = 1 - ZOOM * rest;
        put(uniforms.uRectB.value[countB], glyph, dx, 0, scale);
        write(
          2,
          countB,
          glyph,
          scale,
          rest * SOFTNESS,
          reach * Math.pow(rest, 0.85),
          Math.sin(Math.PI * e),
        );
        countB++;
      }
    }
    uniforms.uCountA.value = countA;
    uniforms.uCountB.value = countB;
    glyphTexture.needsUpdate = true;
  };

  const render = (time) => {
    if (lost) return;
    let t = 1;
    if (morphAt >= 0) {
      t = clamp((time - morphAt) / DURATION, 0, 1);
      if (t >= 1) {
        morphAt = -1;
        current = target;
        from = -1;
      }
    }
    const active = morphAt >= 0;
    const a = active && from >= 0 ? wordAt(from) : null;
    const b = started ? wordAt(active ? target : current) : null;
    layout(a, b, active ? t : 1);
    uniforms.uTintAmount.value = a ? TINT : 0;
    uniforms.uAtlasA.value = a?.texture ?? empty;
    uniforms.uAtlasB.value = b?.texture ?? empty;
    uniforms.uGoo.value = GOO * fontPx;
    uniforms.uSwell.value = SWELL * fontPx;
    uniforms.uBand.value = Math.max(0.5, fontPx * 0.05);
    uniforms.uCap.value = cap;
    renderer.render(scene, camera);
  };

  const schedule = () => {
    if (destroyed || raf) return;
    raf = view.requestAnimationFrame(frame);
  };

  const begin = (next, fromIndex) => {
    if (words.length === 0) return;
    const index = ((next % words.length) + words.length) % words.length;
    S().onChange(index);
    if (S().reduced) {
      current = index;
      target = index;
      from = -1;
      morphAt = -1;
      lastSwitch = now();
      render(now());
      return;
    }
    from = fromIndex;
    target = index;
    morphAt = now();
    lastSwitch = morphAt;
    schedule();
  };

  const advance = () => {
    if (words.length < 2) return;
    const base = morphAt >= 0 ? target : current;
    if (morphAt >= 0) current = target;
    begin(base + 1, base);
  };

  function frame() {
    raf = 0;
    if (destroyed) return;
    const time = now();
    const waiting =
      started && !S().reduced && morphAt < 0 && words.length > 1;
    if (waiting && !S().held && visible && time - lastSwitch >= INTERVAL) {
      advance();
    }
    render(time);
    if (morphAt >= 0) schedule();
    else if (waiting && visible && !S().held) {
      if (timer) view.clearTimeout(timer);
      timer = view.setTimeout(() => {
        timer = 0;
        schedule();
      }, Math.max(16, (INTERVAL - (time - lastSwitch)) * 1000));
    }
  }

  const start = () => {
    if (started) return;
    started = true;
    if (!S().reduced) begin(0, -1);
    else {
      current = 0;
      lastSwitch = now();
      render(now());
    }
  };

  const resizer = new ResizeObserver(() => {
    build(false);
    render(now());
  });
  resizer.observe(root);
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible && !started) start();
    if (visible) schedule();
  });
  observer.observe(root);

  const onLost = (event) => {
    event.preventDefault();
    lost = true;
  };

  const onRestored = () => {
    lost = false;
    build(true);
    colours();
    render(now());
  };

  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", onRestored);

  colours();
  build(true);
  render(now());

  if (doc.fonts && doc.fonts.ready) {
    void doc.fonts.ready.then(() => {
      if (destroyed) return;
      build(true);
      render(now());
    });
  }

  return {
    goTo: (index) => {
      if (words.length === 0) return;
      const next = clamp(Math.round(index), 0, words.length - 1);
      const base = morphAt >= 0 ? target : current;
      if (next === base) return;
      if (morphAt >= 0) current = target;
      begin(next, base);
    },
    sync: () => {
      const held = S().held;
      if (wasHeld && !held) lastSwitch = now();
      wasHeld = held;
      schedule();
    },
    destroy: () => {
      destroyed = true;
      if (raf) view.cancelAnimationFrame(raf);
      if (timer) view.clearTimeout(timer);
      resizer.disconnect();
      observer.disconnect();
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      for (const word of words) word.texture?.dispose();
      empty.dispose();
      glyphTexture.dispose();
      material.dispose();
      quad.geometry.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}

const sequence = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08, delayChildren: 0.05 } },
};

const rise = {
  hidden: { opacity: 0, y: 14 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1] },
  },
};

export function About() {
  const reduceMotion = useReducedMotion();
  const wordRef = useRef(null);
  const morphRef = useRef(null);
  const settingsRef = useRef({ held: false, reduced: false, onChange: () => {} });
  const [active, setActive] = useState(0);
  const [held, setHeld] = useState(false);
  const [webglReady, setWebglReady] = useState(false);

  useEffect(() => {
    settingsRef.current.held = held;
    settingsRef.current.reduced = Boolean(reduceMotion);
    settingsRef.current.onChange = setActive;
    morphRef.current?.sync();
  }, [held, reduceMotion]);

  useEffect(() => {
    const root = wordRef.current;
    if (!root) return;
    const morph = createMorph(root, settingsRef);
    morphRef.current = morph;
    setWebglReady(Boolean(morph));
    return () => {
      morph?.destroy();
      morphRef.current = null;
      setWebglReady(false);
    };
  }, []);

  const stepQueenToPillar = (index, force = false) => {
    window.dispatchEvent(
      new CustomEvent("dziths:queen-step", { detail: { index, force } })
    );
  };

  const choose = (index) => {
    setHeld(true);
    setActive(index);
    morphRef.current?.goTo(index);
    stepQueenToPillar(index, true);
  };

  const still = held || Boolean(reduceMotion);

  return (
    <section
      id="about"
      data-active-pillar={active}
      aria-labelledby="about-heading"
      className="relative w-full overflow-hidden bg-[#0a0a0a] px-4 py-20 text-[#fafafa] sm:px-6 lg:px-8 lg:pt-44 lg:pb-28"
    >
      <motion.div
        variants={sequence}
        initial={reduceMotion ? false : "hidden"}
        whileInView="show"
        viewport={{ once: true, amount: "some" }}
        className="mx-auto w-full max-w-[1400px]"
      >
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:items-center lg:gap-12">
          <h2 id="about-heading" className="font-medium">
            <motion.span
              variants={rise}
              className="block text-[clamp(2rem,4.5vw,3.75rem)] leading-none tracking-[-0.04em] text-[#fafafa]"
            >
              <span data-queen-park="" className="inline-block">
                Dziths
              </span>{" "}
              Chess hadir lewat
            </motion.span>
            <span
              ref={wordRef}
              aria-hidden="true"
              className="relative -ml-[0.04em] mt-2 inline-grid align-baseline font-instrument-serif font-normal text-[clamp(3.2rem,11.5vw,11rem)] leading-[0.94] tracking-[-0.03em] text-[#B19EEF]"
            >
              {VALUES.map((value, index) => (
                <span
                  key={value.word}
                  data-morph-word=""
                  className={`whitespace-pre [grid-area:1/1] transition-opacity duration-300 ${
                    webglReady
                      ? "invisible"
                      : index === active
                        ? "opacity-100"
                        : "opacity-0"
                  }`}
                >
                  {value.word}
                </span>
              ))}
            </span>
            <span className="sr-only">{VALUES[active].word}</span>
          </h2>

          <div className="mx-auto flex flex-col items-center lg:ml-auto lg:mr-0">
            <div className="h-[240px] w-[240px] sm:h-[280px] sm:w-[280px] lg:h-[320px] lg:w-[320px]">
              <ChessPiece3D
                piece={VALUES[active].piece}
                speed={0.42}
                cursorInteraction={true}
                dragToSpin={true}
                className="h-full w-full"
              />
            </div>
            <span className="mt-1 font-mono text-[11px] uppercase tracking-[0.22em] text-neutral-400">
              {VALUES[active].pieceLabel}
            </span>
          </div>
        </div>

        <motion.ul
          variants={rise}
          aria-label="Pilar Dziths Chess"
          onPointerLeave={() => setHeld(false)}
          className="mt-16 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:mt-32 lg:grid-cols-4"
        >
          {VALUES.map((value, index) => {
            const on = index === active;
            return (
              <li key={value.name} className="flex flex-col">
                <button
                  type="button"
                  aria-pressed={on}
                  onPointerEnter={(event) => {
                    if (event.pointerType === "mouse") choose(index);
                  }}
                  onFocus={() => choose(index)}
                  onBlur={() => setHeld(false)}
                  onClick={() => choose(index)}
                  className="block w-full cursor-pointer rounded-sm text-left outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                >
                  <span
                    data-queen-pillar={index}
                    className="relative block h-px w-full overflow-hidden bg-neutral-800"
                  >
                    {on && (
                      <motion.span
                        key={`${index}-${still ? "still" : "run"}`}
                        className="absolute inset-0 origin-left bg-[#fafafa]"
                        initial={{ scaleX: still ? 1 : 0 }}
                        animate={{ scaleX: 1 }}
                        transition={{
                          duration: still ? 0 : INTERVAL,
                          ease: "linear",
                        }}
                      />
                    )}
                  </span>
                  <span
                    className={`mt-5 block text-xl font-medium tracking-[-0.02em] transition-colors duration-300 ${
                      on ? "text-[#fafafa]" : "text-neutral-600"
                    }`}
                  >
                    {value.name}
                  </span>
                  <span
                    className={`mt-2 block max-w-[32ch] text-sm leading-relaxed transition-colors duration-300 ${
                      on ? "text-[#a3a3a3]" : "text-neutral-500"
                    }`}
                  >
                    {value.line}
                  </span>
                </button>

                <a
                  href={value.href}
                  onClick={(e) => spaNavigate(e, value.href)}
                  className={`mt-4 inline-flex w-fit items-center gap-1.5 text-xs font-medium tracking-wide transition-colors duration-300 ${
                    on
                      ? "text-[#B19EEF] hover:text-white"
                      : "text-neutral-600 hover:text-neutral-300"
                  }`}
                >
                  <span>{value.cta}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
                </a>
              </li>
            );
          })}
        </motion.ul>
      </motion.div>
    </section>
  );
}

export default About;
