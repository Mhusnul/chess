import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import {
  CheckCircle2,
  Eye,
  HelpCircle,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  Waves,
} from "lucide-react";

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"];

const PIECE_NAMES_ID = {
  P: "Pion",
  N: "Kuda",
  B: "Gajah",
  R: "Benteng",
  Q: "Menteri",
  K: "Raja",
};

const PUZZLES = [
  {
    id: "back-rank",
    title: "Back Rank Mate",
    difficulty: "Pemula",
    hint: "Manfaatkan barisan belakang Hitam yang tertutup pionnya sendiri dengan Benteng!",
    solution: { from: [7, 3], to: [0, 3] }, // Rd1 -> d8#
    pieces: [
      { r: 7, c: 6, color: "w", type: "K" },
      { r: 7, c: 3, color: "w", type: "R" },
      { r: 6, c: 5, color: "w", type: "P" },
      { r: 6, c: 6, color: "w", type: "P" },
      { r: 6, c: 7, color: "w", type: "P" },
      { r: 0, c: 6, color: "b", type: "K" },
      { r: 1, c: 5, color: "b", type: "P" },
      { r: 1, c: 6, color: "b", type: "P" },
      { r: 1, c: 7, color: "b", type: "P" },
    ],
  },
  {
    id: "queens-kiss",
    title: "Queen's Kiss",
    difficulty: "Menengah",
    hint: "Gajah di e5 menjaga petak g7 — hantarkan Menteri tepat di depan Raja lawan!",
    solution: { from: [3, 6], to: [1, 6] }, // Qg5 -> g7#
    pieces: [
      { r: 7, c: 6, color: "w", type: "K" },
      { r: 3, c: 6, color: "w", type: "Q" },
      { r: 3, c: 4, color: "w", type: "B" },
      { r: 0, c: 6, color: "b", type: "K" },
      { r: 0, c: 5, color: "b", type: "R" },
      { r: 1, c: 7, color: "b", type: "P" },
    ],
  },
  {
    id: "scholars-mate",
    title: "Serangan f7 Klasik",
    difficulty: "Pemula",
    hint: "Titik f7 hanya dijaga Raja Hitam. Gajah di c4 siap mendukung Menteri!",
    solution: { from: [3, 7], to: [1, 5] }, // Qh5 -> f7#
    pieces: [
      { r: 7, c: 4, color: "w", type: "K" },
      { r: 4, c: 2, color: "w", type: "B" },
      { r: 3, c: 7, color: "w", type: "Q" },
      { r: 4, c: 4, color: "w", type: "P" },
      { r: 0, c: 4, color: "b", type: "K" },
      { r: 0, c: 3, color: "b", type: "Q" },
      { r: 0, c: 5, color: "b", type: "B" },
      { r: 2, c: 2, color: "b", type: "N" },
      { r: 1, c: 3, color: "b", type: "P" },
      { r: 3, c: 4, color: "b", type: "P" },
      { r: 1, c: 6, color: "b", type: "P" },
      { r: 1, c: 7, color: "b", type: "P" },
    ],
  },
  {
    id: "arabian-mate",
    title: "Arabian Mate",
    difficulty: "Menengah",
    hint: "Kuda di f6 mengunci petak g8 sekaligus menjaga h7 untuk Benteng!",
    solution: { from: [1, 0], to: [1, 7] }, // Ra7 -> h7#
    pieces: [
      { r: 7, c: 6, color: "w", type: "K" },
      { r: 1, c: 0, color: "w", type: "R" },
      { r: 2, c: 5, color: "w", type: "N" },
      { r: 0, c: 7, color: "b", type: "K" },
    ],
  },
  {
    id: "smothered-mate",
    title: "Smothered Mate",
    difficulty: "Lanjutan",
    hint: "Raja Hitam terkepung oleh pasukannya sendiri. Lompatkan Kuda!",
    solution: { from: [3, 4], to: [1, 5] }, // Ne5 -> f7#
    pieces: [
      { r: 7, c: 6, color: "w", type: "K" },
      { r: 3, c: 4, color: "w", type: "N" },
      { r: 0, c: 7, color: "b", type: "K" },
      { r: 0, c: 6, color: "b", type: "R" },
      { r: 1, c: 6, color: "b", type: "P" },
      { r: 1, c: 7, color: "b", type: "P" },
    ],
  },
];

function squareName(r, c) {
  return `${FILES[c]}${8 - r}`;
}

function createInitialSandboxBoard() {
  const board = Array.from({ length: 8 }, () => Array(8).fill(null));
  const back = ["R", "N", "B", "Q", "K", "B", "N", "R"];
  let seq = 1;
  for (let c = 0; c < 8; c += 1) {
    board[0][c] = { id: `b-${seq++}`, color: "b", type: back[c], moved: false };
    board[1][c] = { id: `b-${seq++}`, color: "b", type: "P", moved: false };
    board[6][c] = { id: `w-${seq++}`, color: "w", type: "P", moved: false };
    board[7][c] = { id: `w-${seq++}`, color: "w", type: back[c], moved: false };
  }
  return board;
}

function createPuzzleBoard(puzzle) {
  const board = Array.from({ length: 8 }, () => Array(8).fill(null));
  puzzle.pieces.forEach((p, idx) => {
    board[p.r][p.c] = {
      id: `pz-${puzzle.id}-${idx}`,
      color: p.color,
      type: p.type,
      moved: true,
    };
  });
  return board;
}

function cloneBoard(board) {
  return board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

function inBounds(r, c) {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

function getPseudoMoves(board, r, c) {
  const piece = board[r][c];
  if (!piece) return [];
  const moves = [];
  const { color, type } = piece;

  const pushSlide = (dirs) => {
    for (const [dr, dc] of dirs) {
      let nr = r + dr;
      let nc = c + dc;
      while (inBounds(nr, nc)) {
        const target = board[nr][nc];
        if (!target) {
          moves.push([nr, nc]);
        } else {
          if (target.color !== color) moves.push([nr, nc]);
          break;
        }
        nr += dr;
        nc += dc;
      }
    }
  };

  if (type === "P") {
    const dir = color === "w" ? -1 : 1;
    const startRank = color === "w" ? 6 : 1;
    if (inBounds(r + dir, c) && !board[r + dir][c]) {
      moves.push([r + dir, c]);
      if (r === startRank && !board[r + dir * 2][c]) {
        moves.push([r + dir * 2, c]);
      }
    }
    for (const dc of [-1, 1]) {
      const nr = r + dir;
      const nc = c + dc;
      if (inBounds(nr, nc) && board[nr][nc] && board[nr][nc].color !== color) {
        moves.push([nr, nc]);
      }
    }
  } else if (type === "N") {
    const jumps = [
      [-2, -1],
      [-2, 1],
      [-1, -2],
      [-1, 2],
      [1, -2],
      [1, 2],
      [2, -1],
      [2, 1],
    ];
    for (const [dr, dc] of jumps) {
      const nr = r + dr;
      const nc = c + dc;
      if (inBounds(nr, nc) && (!board[nr][nc] || board[nr][nc].color !== color)) {
        moves.push([nr, nc]);
      }
    }
  } else if (type === "B") {
    pushSlide([
      [-1, -1],
      [-1, 1],
      [1, -1],
      [1, 1],
    ]);
  } else if (type === "R") {
    pushSlide([
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ]);
  } else if (type === "Q") {
    pushSlide([
      [-1, -1],
      [-1, 1],
      [1, -1],
      [1, 1],
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ]);
  } else if (type === "K") {
    for (let dr = -1; dr <= 1; dr += 1) {
      for (let dc = -1; dc <= 1; dc += 1) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr;
        const nc = c + dc;
        if (inBounds(nr, nc) && (!board[nr][nc] || board[nr][nc].color !== color)) {
          moves.push([nr, nc]);
        }
      }
    }
  }

  return moves;
}

function isInCheck(board, color) {
  let kr = -1;
  let kc = -1;
  for (let r = 0; r < 8; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      const p = board[r][c];
      if (p && p.color === color && p.type === "K") {
        kr = r;
        kc = c;
        break;
      }
    }
    if (kr !== -1) break;
  }
  if (kr === -1) return false;

  const opp = color === "w" ? "b" : "w";
  for (let r = 0; r < 8; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      const p = board[r][c];
      if (!p || p.color !== opp) continue;
      const moves = getPseudoMoves(board, r, c);
      if (moves.some(([mr, mc]) => mr === kr && mc === kc)) {
        return true;
      }
    }
  }
  return false;
}

function getLegalMoves(board, r, c) {
  const piece = board[r][c];
  if (!piece) return [];
  return getPseudoMoves(board, r, c).filter(([nr, nc]) => {
    const next = cloneBoard(board);
    next[nr][nc] = { ...piece, moved: true };
    next[r][c] = null;
    if (next[nr][nc].type === "P" && (nr === 0 || nr === 7)) {
      next[nr][nc].type = "Q";
    }
    return !isInCheck(next, piece.color);
  });
}

function hasAnyLegalMove(board, color) {
  for (let r = 0; r < 8; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      if (board[r][c]?.color === color && getLegalMoves(board, r, c).length > 0) {
        return true;
      }
    }
  }
  return false;
}

/* --- Procedural Staunton 3D Piece Builder (origin at base y=0) --- */
const MINI_PROFILES = {
  P: [
    [0.0, 0.0],
    [0.74, 0.0],
    [0.74, 0.12],
    [0.64, 0.2],
    [0.44, 0.55],
    [0.25, 1.15],
    [0.22, 1.55],
    [0.42, 1.65],
    [0.24, 1.75],
    [0.0, 1.78],
  ],
  R: [
    [0.0, 0.0],
    [0.8, 0.0],
    [0.8, 0.14],
    [0.68, 0.24],
    [0.52, 0.65],
    [0.44, 1.55],
    [0.56, 1.78],
    [0.56, 2.02],
    [0.36, 2.02],
    [0.36, 1.88],
    [0.0, 1.88],
  ],
  B: [
    [0.0, 0.0],
    [0.76, 0.0],
    [0.76, 0.13],
    [0.64, 0.22],
    [0.42, 0.6],
    [0.24, 1.4],
    [0.42, 1.54],
    [0.26, 1.66],
    [0.42, 2.05],
    [0.22, 2.38],
    [0.0, 2.45],
  ],
  Q: [
    [0.0, 0.0],
    [0.82, 0.0],
    [0.82, 0.14],
    [0.68, 0.25],
    [0.45, 0.68],
    [0.26, 1.52],
    [0.46, 1.68],
    [0.3, 1.82],
    [0.5, 2.45],
    [0.24, 2.48],
    [0.0, 2.52],
  ],
  K: [
    [0.0, 0.0],
    [0.84, 0.0],
    [0.84, 0.14],
    [0.7, 0.25],
    [0.46, 0.7],
    [0.28, 1.62],
    [0.48, 1.78],
    [0.3, 1.9],
    [0.48, 2.52],
    [0.24, 2.66],
    [0.0, 2.7],
  ],
  NBase: [
    [0.0, 0.0],
    [0.78, 0.0],
    [0.78, 0.14],
    [0.66, 0.24],
    [0.48, 0.56],
    [0.36, 0.72],
    [0.0, 0.75],
  ],
};

function createPiecePrototype(type, trackGeo) {
  const key = type === "N" ? "NBase" : type;
  const profile = MINI_PROFILES[key] || MINI_PROFILES.P;
  const pts = profile.map(([x, y]) => new THREE.Vector2(x, y));
  const lathe = trackGeo(new THREE.LatheGeometry(pts, 18));
  const wire = trackGeo(new THREE.WireframeGeometry(lathe));
  const extras = [];

  if (type === "P") {
    const head = trackGeo(new THREE.SphereGeometry(0.4, 14, 10));
    extras.push({ geo: head, wire: trackGeo(new THREE.WireframeGeometry(head)), pos: [0, 2.08, 0] });
  } else if (type === "R") {
    const mGeo = trackGeo(new THREE.BoxGeometry(0.2, 0.24, 0.14));
    const mWire = trackGeo(new THREE.WireframeGeometry(mGeo));
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      extras.push({
        geo: mGeo,
        wire: mWire,
        pos: [Math.cos(a) * 0.46, 2.14, Math.sin(a) * 0.46],
        rotY: -a,
      });
    }
  } else if (type === "B") {
    const tip = trackGeo(new THREE.SphereGeometry(0.11, 10, 8));
    extras.push({ geo: tip, wire: trackGeo(new THREE.WireframeGeometry(tip)), pos: [0, 2.55, 0] });
  } else if (type === "N") {
    const neckGeo = trackGeo(new THREE.BoxGeometry(0.46, 1.05, 0.56));
    const neckWire = trackGeo(new THREE.WireframeGeometry(neckGeo));
    const headGeo = trackGeo(new THREE.BoxGeometry(0.42, 0.46, 0.88));
    const headWire = trackGeo(new THREE.WireframeGeometry(headGeo));
    const earGeo = trackGeo(new THREE.ConeGeometry(0.12, 0.34, 6));
    const earWire = trackGeo(new THREE.WireframeGeometry(earGeo));
    extras.push(
      { geo: neckGeo, wire: neckWire, pos: [0, 1.24, 0.04], rotX: -0.22 },
      { geo: headGeo, wire: headWire, pos: [0, 1.85, -0.18], rotX: 0.36 },
      { geo: earGeo, wire: earWire, pos: [-0.14, 2.22, 0.08] },
      { geo: earGeo, wire: earWire, pos: [0.14, 2.22, 0.08] }
    );
  } else if (type === "Q") {
    const pearl = trackGeo(new THREE.SphereGeometry(0.08, 8, 6));
    const pearlWire = trackGeo(new THREE.WireframeGeometry(pearl));
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      extras.push({
        geo: pearl,
        wire: pearlWire,
        pos: [Math.cos(a) * 0.46, 2.55, Math.sin(a) * 0.46],
      });
    }
    const finial = trackGeo(new THREE.SphereGeometry(0.12, 10, 8));
    extras.push({
      geo: finial,
      wire: trackGeo(new THREE.WireframeGeometry(finial)),
      pos: [0, 2.66, 0],
    });
  } else if (type === "K") {
    const vGeo = trackGeo(new THREE.BoxGeometry(0.13, 0.46, 0.13));
    const hGeo = trackGeo(new THREE.BoxGeometry(0.36, 0.13, 0.13));
    extras.push(
      { geo: vGeo, wire: trackGeo(new THREE.WireframeGeometry(vGeo)), pos: [0, 2.94, 0] },
      { geo: hGeo, wire: trackGeo(new THREE.WireframeGeometry(hGeo)), pos: [0, 2.99, 0] }
    );
  }

  return { lathe, wire, extras };
}

function playChessTone(type, muted) {
  if (muted || typeof window === "undefined") return;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;

  try {
    if (!playChessTone.ctx) {
      playChessTone.ctx = new AudioCtx();
    }
    const ctx = playChessTone.ctx;
    if (ctx.state === "suspended") ctx.resume();

    const now = ctx.currentTime;
    if (type === "mate") {
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, now + idx * 0.07);
        gain.gain.setValueAtTime(0.08, now + idx * 0.07);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.07);
        osc.stop(now + idx * 0.07 + 0.36);
      });
    } else if (type === "capture") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(90, now + 0.12);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    } else {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.08);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.1);
    }
  } catch {
    // ignore audio failure
  }
}

export function CommunityChessArena3D() {
  const hostRef = useRef(null);

  const [mode, setMode] = useState("puzzle"); // "puzzle" | "sandbox"
  const [puzzleIdx, setPuzzleIdx] = useState(0);
  const [streak, setStreak] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [muted, setMuted] = useState(false);
  const [cameraPreset, setCameraPreset] = useState("iso"); // "iso" | "top"
  const [statusBanner, setStatusBanner] = useState({
    tone: "neutral",
    text: "Giliran Putih — temukan langkah skakmat dalam 1 langkah!",
  });
  const [moveLog, setMoveLog] = useState([]);
  const [puzzleSolved, setPuzzleSolved] = useState(false);
  const [webglReady, setWebglReady] = useState(true);

  const puzzle = PUZZLES[puzzleIdx] || PUZZLES[0];

  const gameRef = useRef({
    mode: "puzzle",
    board: createPuzzleBoard(PUZZLES[0]),
    turn: "w",
    selected: null,
    legalMoves: [],
    lastMove: null,
    solved: false,
    muted: false,
    cameraPreset: "iso",
    puzzleIdx: 0,
  });

  // Imperative hooks bridge into Three.js loop
  const sceneBridgeRef = useRef({
    syncPieces: () => {},
    animateMove: () => {},
    triggerWave: () => {},
    spawnBurst: () => {},
    setHintSquare: () => {},
    setCameraTarget: () => {},
  });

  useEffect(() => {
    gameRef.current.muted = muted;
  }, [muted]);

  const loadPuzzle = useCallback((idx) => {
    const nextPuzzle = PUZZLES[idx] || PUZZLES[0];
    const nextBoard = createPuzzleBoard(nextPuzzle);
    gameRef.current.mode = "puzzle";
    gameRef.current.puzzleIdx = idx;
    gameRef.current.board = nextBoard;
    gameRef.current.turn = "w";
    gameRef.current.selected = null;
    gameRef.current.legalMoves = [];
    gameRef.current.lastMove = null;
    gameRef.current.solved = false;

    setPuzzleIdx(idx);
    setPuzzleSolved(false);
    setShowHint(false);
    setStatusBanner({
      tone: "neutral",
      text: `Puzzle ${idx + 1}/5 (${nextPuzzle.title}) — Giliran Putih melangkah!`,
    });

    sceneBridgeRef.current.setHintSquare(null);
    sceneBridgeRef.current.syncPieces(nextBoard);
  }, []);

  const loadSandbox = useCallback(() => {
    const nextBoard = createInitialSandboxBoard();
    gameRef.current.mode = "sandbox";
    gameRef.current.board = nextBoard;
    gameRef.current.turn = "w";
    gameRef.current.selected = null;
    gameRef.current.legalMoves = [];
    gameRef.current.lastMove = null;
    gameRef.current.solved = false;

    setMoveLog([]);
    setShowHint(false);
    setPuzzleSolved(false);
    setStatusBanner({
      tone: "neutral",
      text: "Mode Bebas 3D aktif — klik bidak Putih untuk memulai!",
    });

    sceneBridgeRef.current.setHintSquare(null);
    sceneBridgeRef.current.syncPieces(nextBoard);
  }, []);

  const handleModeChange = (nextMode) => {
    setMode(nextMode);
    if (nextMode === "puzzle") {
      loadPuzzle(puzzleIdx);
    } else {
      loadSandbox();
    }
  };

  const handleToggleCamera = () => {
    const next = cameraPreset === "iso" ? "top" : "iso";
    setCameraPreset(next);
    gameRef.current.cameraPreset = next;
    sceneBridgeRef.current.setCameraTarget(next);
  };

  const handleTriggerWave = () => {
    sceneBridgeRef.current.triggerWave();
  };

  const handleToggleHint = () => {
    const next = !showHint;
    setShowHint(next);
    sceneBridgeRef.current.setHintSquare(
      next && mode === "puzzle" ? puzzle.solution.from : null
    );
  };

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
    canvas.style.touchAction = "none";
    host.appendChild(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 80);

    const ambient = new THREE.AmbientLight("#ffffff", 1.0);
    const keyLight = new THREE.DirectionalLight("#ffffff", 2.0);
    keyLight.position.set(5, 9, 6);
    const rimPurple = new THREE.PointLight("#B19EEF", 3.6, 26);
    rimPurple.position.set(-6, 5, -5);
    const fillViolet = new THREE.PointLight("#5227FF", 3.0, 24);
    fillViolet.position.set(6, 3, 5);
    scene.add(ambient, keyLight, rimPurple, fillViolet);

    const geometries = [];
    const materials = [];
    const trackGeo = (g) => {
      geometries.push(g);
      return g;
    };
    const trackMat = (m) => {
      materials.push(m);
      return m;
    };

    // Board base frame
    const frameGeo = trackGeo(new THREE.BoxGeometry(8.5, 0.36, 8.5));
    const frameMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: "#0c0818",
        metalness: 0.72,
        roughness: 0.3,
      })
    );
    const frameMesh = new THREE.Mesh(frameGeo, frameMat);
    frameMesh.position.y = -0.26;
    scene.add(frameMesh);

    const frameEdgeGeo = trackGeo(new THREE.EdgesGeometry(frameGeo));
    const frameEdgeMat = trackMat(
      new THREE.LineBasicMaterial({
        color: "#B19EEF",
        transparent: true,
        opacity: 0.55,
      })
    );
    const frameEdge = new THREE.LineSegments(frameEdgeGeo, frameEdgeMat);
    frameEdge.position.y = -0.26;
    scene.add(frameEdge);

    // 64 individual 3D tiles for hover lift & wave animation
    const tileGeo = trackGeo(new THREE.BoxGeometry(0.95, 0.16, 0.95));
    const lightTileMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: "#2b2348",
        emissive: "#16102d",
        emissiveIntensity: 0.35,
        metalness: 0.5,
        roughness: 0.32,
      })
    );
    const darkTileMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: "#120e21",
        emissive: "#080514",
        emissiveIntensity: 0.3,
        metalness: 0.55,
        roughness: 0.35,
      })
    );

    const tileMeshes = [];
    const tileGrid = Array.from({ length: 8 }, () => Array(8).fill(null));
    const tileLifts = Array.from({ length: 8 }, () => Array(8).fill(0));

    for (let r = 0; r < 8; r += 1) {
      for (let c = 0; c < 8; c += 1) {
        const isLight = (r + c) % 2 === 0;
        const tile = new THREE.Mesh(
          tileGeo,
          isLight ? lightTileMat : darkTileMat
        );
        tile.position.set(c - 3.5, 0, r - 3.5);
        tile.userData.square = { r, c };
        scene.add(tile);
        tileMeshes.push(tile);
        tileGrid[r][c] = tile;
      }
    }

    // Highlight markers
    const selRingGeo = trackGeo(new THREE.RingGeometry(0.32, 0.43, 32));
    const selRingMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: "#ffffff",
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const selMesh = new THREE.Mesh(selRingGeo, selRingMat);
    selMesh.rotation.x = -Math.PI / 2;
    selMesh.position.y = 0.092;
    selMesh.visible = false;
    scene.add(selMesh);

    const hintRingMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: "#f59e0b",
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const hintMesh = new THREE.Mesh(selRingGeo, hintRingMat);
    hintMesh.rotation.x = -Math.PI / 2;
    hintMesh.position.y = 0.094;
    hintMesh.visible = false;
    scene.add(hintMesh);

    const legalDotGeo = trackGeo(new THREE.CircleGeometry(0.16, 20));
    const legalRingGeo = trackGeo(new THREE.RingGeometry(0.3, 0.4, 24));
    const legalDotMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: "#B19EEF",
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const captureRingMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: "#ff5e9c",
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const markerPool = [];
    for (let i = 0; i < 28; i += 1) {
      const dot = new THREE.Mesh(legalDotGeo, legalDotMat);
      dot.rotation.x = -Math.PI / 2;
      dot.visible = false;
      const cap = new THREE.Mesh(legalRingGeo, captureRingMat);
      cap.rotation.x = -Math.PI / 2;
      cap.visible = false;
      scene.add(dot, cap);
      markerPool.push({ dot, cap });
    }

    // Piece materials
    const whiteBodyMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: "#efeaff",
        emissive: "#5227FF",
        emissiveIntensity: 0.24,
        metalness: 0.35,
        roughness: 0.22,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1,
      })
    );
    const whiteWireMat = trackMat(
      new THREE.LineBasicMaterial({
        color: "#B19EEF",
        transparent: true,
        opacity: 0.72,
      })
    );
    const blackBodyMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: "#17112e",
        emissive: "#2f1b75",
        emissiveIntensity: 0.48,
        metalness: 0.65,
        roughness: 0.26,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1,
      })
    );
    const blackWireMat = trackMat(
      new THREE.LineBasicMaterial({
        color: "#8b6eff",
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );

    const prototypes = {
      P: createPiecePrototype("P", trackGeo),
      N: createPiecePrototype("N", trackGeo),
      B: createPiecePrototype("B", trackGeo),
      R: createPiecePrototype("R", trackGeo),
      Q: createPiecePrototype("Q", trackGeo),
      K: createPiecePrototype("K", trackGeo),
    };

    const piecesGroup = new THREE.Group();
    scene.add(piecesGroup);
    const pieceMeshesMap = new Map(); // pieceId -> { group, square }
    const pickTargets = [...tileMeshes];

    const buildMeshForPiece = (piece, r, c) => {
      const proto = prototypes[piece.type] || prototypes.P;
      const bodyMat = piece.color === "w" ? whiteBodyMat : blackBodyMat;
      const wireMat = piece.color === "w" ? whiteWireMat : blackWireMat;

      const group = new THREE.Group();
      group.scale.setScalar(0.4);
      group.position.set(c - 3.5, 0.08, r - 3.5);

      const mainMesh = new THREE.Mesh(proto.lathe, bodyMat);
      mainMesh.userData.square = { r, c };
      const mainWire = new THREE.LineSegments(proto.wire, wireMat);
      group.add(mainMesh, mainWire);

      proto.extras.forEach((ext) => {
        const m = new THREE.Mesh(ext.geo, bodyMat);
        const w = new THREE.LineSegments(ext.wire, wireMat);
        m.position.set(...ext.pos);
        w.position.set(...ext.pos);
        if (ext.rotX) {
          m.rotation.x = ext.rotX;
          w.rotation.x = ext.rotX;
        }
        if (ext.rotY) {
          m.rotation.y = ext.rotY;
          w.rotation.y = ext.rotY;
        }
        m.userData.square = { r, c };
        group.add(m, w);
      });

      if (piece.type === "N" && piece.color === "b") {
        group.rotation.y = Math.PI;
      }

      return group;
    };

    const updatePickSquares = () => {
      pickTargets.length = 0;
      pickTargets.push(...tileMeshes);
      pieceMeshesMap.forEach((entry) => {
        entry.group.traverse((child) => {
          if (child.isMesh) {
            child.userData.square = entry.square;
            pickTargets.push(child);
          }
        });
      });
    };

    const syncPieces = (board) => {
      pieceMeshesMap.forEach((entry) => piecesGroup.remove(entry.group));
      pieceMeshesMap.clear();

      for (let r = 0; r < 8; r += 1) {
        for (let c = 0; c < 8; c += 1) {
          const piece = board[r][c];
          if (!piece) continue;
          const group = buildMeshForPiece(piece, r, c);
          piecesGroup.add(group);
          pieceMeshesMap.set(piece.id, { group, square: { r, c } });
        }
      }
      updatePickSquares();
    };

    // Active move animation & particle burst
    let activeAnim = null;
    let waveRemaining = 0;
    let hoverSquare = null;
    let hintSq = null;

    const particleGeo = trackGeo(new THREE.SphereGeometry(0.06, 6, 6));
    const particleMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: "#d4c4ff",
        transparent: true,
        opacity: 0.9,
      })
    );
    const particles = [];

    const spawnBurst = (r, c, count = 18, gold = false) => {
      for (let i = 0; i < count; i += 1) {
        const mesh = new THREE.Mesh(
          particleGeo,
          gold ? hintRingMat : particleMat
        );
        const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
        const speed = 1.4 + Math.random() * 2.2;
        mesh.position.set(c - 3.5, 0.35, r - 3.5);
        scene.add(mesh);
        particles.push({
          mesh,
          vx: Math.cos(angle) * speed,
          vy: 2.2 + Math.random() * 2.6,
          vz: Math.sin(angle) * speed,
          life: 1.0,
        });
      }
    };

    const refreshHighlightMeshes = () => {
      const { selected, legalMoves, board } = gameRef.current;
      if (selected) {
        selMesh.visible = true;
        selMesh.position.set(selected[1] - 3.5, 0.094, selected[0] - 3.5);
      } else {
        selMesh.visible = false;
      }

      if (hintSq) {
        hintMesh.visible = true;
        hintMesh.position.set(hintSq[1] - 3.5, 0.096, hintSq[0] - 3.5);
      } else {
        hintMesh.visible = false;
      }

      markerPool.forEach((slot, idx) => {
        if (idx < legalMoves.length) {
          const [mr, mc] = legalMoves[idx];
          const isCapture = Boolean(board[mr][mc]);
          slot.dot.visible = !isCapture;
          slot.cap.visible = isCapture;
          const x = mc - 3.5;
          const z = mr - 3.5;
          slot.dot.position.set(x, 0.095, z);
          slot.cap.position.set(x, 0.095, z);
        } else {
          slot.dot.visible = false;
          slot.cap.visible = false;
        }
      });
    };

    const animateMove = (pieceId, from, to, onArrive) => {
      const entry = pieceMeshesMap.get(pieceId);
      if (!entry) {
        onArrive?.();
        return;
      }
      entry.square = { r: to[0], c: to[1] };
      updatePickSquares();
      activeAnim = {
        group: entry.group,
        from,
        to,
        t: 0,
        duration: 0.38,
        onArrive,
      };
    };

    sceneBridgeRef.current = {
      syncPieces: (board) => {
        syncPieces(board);
        refreshHighlightMeshes();
      },
      animateMove,
      triggerWave: () => {
        waveRemaining = 1.6;
      },
      spawnBurst,
      setHintSquare: (sq) => {
        hintSq = sq;
        refreshHighlightMeshes();
      },
      setCameraTarget: (preset) => {
        if (preset === "top") {
          camTarget.azimuth = 0;
          camTarget.polar = 0.08;
          camTarget.dist = 13.8;
        } else {
          camTarget.azimuth = 0.32;
          camTarget.polar = 0.72;
          camTarget.dist = 13.6;
        }
      },
    };

    // Initial board sync
    syncPieces(gameRef.current.board);
    refreshHighlightMeshes();

    // Camera spherical state
    const camState = { azimuth: 0.32, polar: 0.72, dist: 13.6 };
    const camTarget = { azimuth: 0.32, polar: 0.72, dist: 13.6 };

    const updateSize = () => {
      const rect = host.getBoundingClientRect();
      const w = Math.max(1, rect.width || 640);
      const h = Math.max(1, rect.height || 440);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(host);

    // Raycaster & pointer interaction (click square vs drag orbit)
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const drag = { active: false, x: 0, y: 0, moved: 0, id: -1 };

    const pickSquare = (clientX, clientY) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -(((clientY - rect.top) / rect.height) * 2 - 1);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(pickTargets, false);
      return hits[0]?.object?.userData?.square || null;
    };

    const handleSquareClick = ({ r, c }) => {
      if (activeAnim) return;
      const g = gameRef.current;
      if (g.mode === "puzzle" && g.solved) return;

      const clickedPiece = g.board[r][c];
      const isLegalDest =
        g.selected &&
        g.legalMoves.some(([mr, mc]) => mr === r && mc === c);

      if (isLegalDest) {
        const [sr, sc] = g.selected;
        const movingPiece = g.board[sr][sc];
        if (!movingPiece) return;

        const captured = g.board[r][c];
        const nextBoard = cloneBoard(g.board);
        nextBoard[r][c] = { ...movingPiece, moved: true };
        nextBoard[sr][sc] = null;
        if (nextBoard[r][c].type === "P" && (r === 0 || r === 7)) {
          nextBoard[r][c].type = "Q";
        }

        // Remove captured mesh immediately when jump finishes
        const capturedId = captured?.id;
        g.selected = null;
        g.legalMoves = [];
        refreshHighlightMeshes();

        if (g.mode === "puzzle") {
          const activePuzzle = PUZZLES[g.puzzleIdx] || PUZZLES[0];
          const sol = activePuzzle.solution;
          const isCorrect =
            sr === sol.from[0] &&
            sc === sol.from[1] &&
            r === sol.to[0] &&
            c === sol.to[1];

          g.board = nextBoard;
          animateMove(movingPiece.id, [sr, sc], [r, c], () => {
            if (capturedId && pieceMeshesMap.has(capturedId)) {
              piecesGroup.remove(pieceMeshesMap.get(capturedId).group);
              pieceMeshesMap.delete(capturedId);
            }
            if (isCorrect) {
              g.solved = true;
              setPuzzleSolved(true);
              setStreak((s) => s + 1);
              setShowHint(false);
              sceneBridgeRef.current.setHintSquare(null);
              playChessTone("mate", g.muted);
              spawnBurst(r, c, 28, true);
              waveRemaining = 1.8;
              setStatusBanner({
                tone: "win",
                text: `Skakmat! ${PIECE_NAMES_ID[movingPiece.type]} ke ${squareName(
                  r,
                  c
                )}# — Lanjut puzzle berikutnya!`,
              });
            } else {
              playChessTone("move", g.muted);
              setStreak(0);
              setStatusBanner({
                tone: "warn",
                text: `Langkah ke ${squareName(r, c)} belum skakmat! Posisi direset.`,
              });
              setTimeout(() => {
                if (gameRef.current.mode === "puzzle" && !gameRef.current.solved) {
                  const resetBoard = createPuzzleBoard(
                    PUZZLES[gameRef.current.puzzleIdx]
                  );
                  gameRef.current.board = resetBoard;
                  syncPieces(resetBoard);
                  refreshHighlightMeshes();
                }
              }, 650);
            }
          });
          return;
        }

        // Sandbox mode move
        g.board = nextBoard;
        const nextTurn = g.turn === "w" ? "b" : "w";
        g.turn = nextTurn;
        const notation = `${
          movingPiece.type === "P" ? "" : movingPiece.type
        }${captured ? "x" : ""}${squareName(r, c)}`;

        animateMove(movingPiece.id, [sr, sc], [r, c], () => {
          if (capturedId && pieceMeshesMap.has(capturedId)) {
            piecesGroup.remove(pieceMeshesMap.get(capturedId).group);
            pieceMeshesMap.delete(capturedId);
          }
          if (movingPiece.type === "P" && (r === 0 || r === 7)) {
            syncPieces(g.board);
          }
          const oppInCheck = isInCheck(nextBoard, nextTurn);
          const oppHasMove = hasAnyLegalMove(nextBoard, nextTurn);

          if (oppInCheck && !oppHasMove) {
            playChessTone("mate", g.muted);
            spawnBurst(r, c, 28, true);
            waveRemaining = 1.8;
            setStatusBanner({
              tone: "win",
              text: `Skakmat! ${
                movingPiece.color === "w" ? "Putih" : "Hitam"
              } menang (${notation}#).`,
            });
          } else {
            playChessTone(captured ? "capture" : "move", g.muted);
            if (captured) spawnBurst(r, c, 14, false);
            setStatusBanner({
              tone: oppInCheck ? "warn" : "neutral",
              text: `${oppInCheck ? "Skak! " : ""}Giliran ${
                nextTurn === "w" ? "Putih" : "Hitam"
              } melangkah.`,
            });
          }
          setMoveLog((prev) => [
            ...prev.slice(-9),
            `${movingPiece.color === "w" ? "Putih" : "Hitam"}: ${notation}`,
          ]);
        });
        return;
      }

      // Select piece
      if (clickedPiece && clickedPiece.color === g.turn) {
        if (
          g.selected &&
          g.selected[0] === r &&
          g.selected[1] === c
        ) {
          g.selected = null;
          g.legalMoves = [];
        } else {
          g.selected = [r, c];
          g.legalMoves = getLegalMoves(g.board, r, c);
        }
        refreshHighlightMeshes();
      } else {
        g.selected = null;
        g.legalMoves = [];
        refreshHighlightMeshes();
      }
    };

    const onPointerDown = (e) => {
      if (e.button && e.button !== 0) return;
      drag.active = true;
      drag.x = e.clientX;
      drag.y = e.clientY;
      drag.moved = 0;
      drag.id = e.pointerId;
      canvas.setPointerCapture?.(e.pointerId);
    };

    const onPointerMove = (e) => {
      if (drag.active && e.pointerId === drag.id) {
        const dx = e.clientX - drag.x;
        const dy = e.clientY - drag.y;
        drag.moved += Math.hypot(dx, dy);
        drag.x = e.clientX;
        drag.y = e.clientY;
        if (drag.moved > 5) {
          camTarget.azimuth -= dx * 0.0075;
          camTarget.polar = Math.max(
            0.08,
            Math.min(1.18, camTarget.polar - dy * 0.0055)
          );
        }
      } else {
        hoverSquare = pickSquare(e.clientX, e.clientY);
        canvas.style.cursor = hoverSquare ? "pointer" : "grab";
      }
    };

    const onPointerUp = (e) => {
      if (!drag.active || e.pointerId !== drag.id) return;
      drag.active = false;
      canvas.releasePointerCapture?.(e.pointerId);
      if (drag.moved < 6) {
        const sq = pickSquare(e.clientX, e.clientY);
        if (sq) handleSquareClick(sq);
      }
    };

    const onPointerLeave = () => {
      hoverSquare = null;
    };

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointercancel", onPointerUp);
    canvas.addEventListener("pointerleave", onPointerLeave);

    let contextLost = false;
    const onLost = (e) => {
      e.preventDefault();
      contextLost = true;
    };
    const onRestored = () => {
      contextLost = false;
      updateSize();
    };
    canvas.addEventListener("webglcontextlost", onLost);
    canvas.addEventListener("webglcontextrestored", onRestored);

    let lastTime = performance.now();
    let rafId = 0;

    const animate = (now) => {
      rafId = requestAnimationFrame(animate);
      if (contextLost) return;

      const dt = Math.min((now - lastTime) * 0.001, 0.05);
      lastTime = now;

      // Smooth camera orbit damping
      const camDamp = 1 - Math.exp(-9 * dt);
      camState.azimuth += (camTarget.azimuth - camState.azimuth) * camDamp;
      camState.polar += (camTarget.polar - camState.polar) * camDamp;
      camState.dist += (camTarget.dist - camState.dist) * camDamp;

      const sinP = Math.sin(camState.polar);
      camera.position.set(
        Math.sin(camState.azimuth) * sinP * camState.dist,
        Math.cos(camState.polar) * camState.dist,
        Math.cos(camState.azimuth) * sinP * camState.dist
      );
      camera.lookAt(0, 0.25, 0);

      // Wave decay
      if (waveRemaining > 0) {
        waveRemaining = Math.max(0, waveRemaining - dt);
      }

      // Tile hover lift & wave motion
      const liftDamp = 1 - Math.exp(-12 * dt);
      for (let r = 0; r < 8; r += 1) {
        for (let c = 0; c < 8; c += 1) {
          const isHoveredTile =
            hoverSquare && hoverSquare.r === r && hoverSquare.c === c;
          const waveOffset =
            waveRemaining > 0
              ? Math.sin(now * 0.009 - (r + c) * 0.55) *
                0.24 *
                Math.min(1, waveRemaining)
              : 0;
          const targetLift = (isHoveredTile ? 0.09 : 0) + waveOffset;
          tileLifts[r][c] += (targetLift - tileLifts[r][c]) * liftDamp;
          tileGrid[r][c].position.y = tileLifts[r][c];
        }
      }

      // Sync non-animating pieces to their tile lift height
      pieceMeshesMap.forEach((entry) => {
        if (activeAnim && activeAnim.group === entry.group) return;
        const { r, c } = entry.square;
        entry.group.position.y = 0.08 + tileLifts[r][c];
      });

      // Animate parabolic jump
      if (activeAnim) {
        activeAnim.t = Math.min(1, activeAnim.t + dt / activeAnim.duration);
        const s = activeAnim.t * activeAnim.t * (3 - 2 * activeAnim.t);
        const fx = activeAnim.from[1] - 3.5;
        const fz = activeAnim.from[0] - 3.5;
        const tx = activeAnim.to[1] - 3.5;
        const tz = activeAnim.to[0] - 3.5;
        const arc = Math.sin(activeAnim.t * Math.PI) * 1.15;

        activeAnim.group.position.set(
          fx + (tx - fx) * s,
          0.08 + arc,
          fz + (tz - fz) * s
        );

        if (activeAnim.t >= 1) {
          const doneCb = activeAnim.onArrive;
          activeAnim = null;
          doneCb?.();
        }
      }

      // Update particles
      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const pt = particles[i];
        pt.life -= dt * 1.35;
        if (pt.life <= 0) {
          scene.remove(pt.mesh);
          particles.splice(i, 1);
          continue;
        }
        pt.vy -= 7.5 * dt;
        pt.mesh.position.x += pt.vx * dt;
        pt.mesh.position.y = Math.max(0.08, pt.mesh.position.y + pt.vy * dt);
        pt.mesh.position.z += pt.vz * dt;
        pt.mesh.scale.setScalar(pt.life);
      }

      if (hintMesh.visible) {
        const pulse = 0.88 + 0.14 * Math.sin(now * 0.008);
        hintMesh.scale.set(pulse, pulse, 1);
      }

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerUp);
      canvas.removeEventListener("pointerleave", onPointerLeave);
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);

      particles.forEach((p) => scene.remove(p.mesh));
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      renderer.dispose();
      if (canvas.parentNode === host) {
        host.removeChild(canvas);
      }
    };
  }, []);

  const nextPuzzle = () => {
    const nextIdx = (puzzleIdx + 1) % PUZZLES.length;
    loadPuzzle(nextIdx);
  };

  const bannerColors = useMemo(() => {
    if (statusBanner.tone === "win") {
      return "border-emerald-400/35 bg-emerald-500/10 text-emerald-200";
    }
    if (statusBanner.tone === "warn") {
      return "border-amber-400/35 bg-amber-500/10 text-amber-200";
    }
    return "border-white/10 bg-white/[0.04] text-neutral-200";
  }, [statusBanner.tone]);

  return (
    <div className="rounded-3xl border border-white/[0.08] bg-[#141414]/90 p-4 sm:p-6 shadow-[0_24px_80px_-24px_rgba(82,39,255,0.28)]">
      {/* Top Bar: Modes + Camera & Sound Controls */}
      <div className="flex flex-col gap-3 border-b border-white/[0.06] pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-full bg-neutral-900 p-1">
            <button
              type="button"
              onClick={() => handleModeChange("puzzle")}
              className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                mode === "puzzle"
                  ? "bg-[#fafafa] text-[#0a0a0a]"
                  : "text-neutral-400 hover:text-white"
              }`}
            >
              Tantangan Skakmat
            </button>
            <button
              type="button"
              onClick={() => handleModeChange("sandbox")}
              className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                mode === "sandbox"
                  ? "bg-[#fafafa] text-[#0a0a0a]"
                  : "text-neutral-400 hover:text-white"
              }`}
            >
              Mode Bebas 3D
            </button>
          </div>

          {mode === "puzzle" && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#B19EEF]/35 bg-[#B19EEF]/12 px-3 py-1 font-mono text-xs text-[#B19EEF]">
              <Trophy className="h-3.5 w-3.5" aria-hidden />
              <span>Streak: {streak}</span>
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleToggleCamera}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3 text-xs font-medium text-neutral-300 transition-colors hover:border-[#B19EEF]/40 hover:text-white"
          >
            <Eye className="h-3.5 w-3.5 text-[#B19EEF]" aria-hidden />
            <span>Kamera: {cameraPreset === "iso" ? "3D" : "Atas"}</span>
          </button>

          <button
            type="button"
            onClick={handleTriggerWave}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3 text-xs font-medium text-neutral-300 transition-colors hover:border-[#B19EEF]/40 hover:text-white"
          >
            <Waves className="h-3.5 w-3.5 text-[#B19EEF]" aria-hidden />
            <span>Gelombang Papan</span>
          </button>

          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? "Nyalakan suara" : "Bisukan suara"}
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-neutral-300 transition-colors hover:border-[#B19EEF]/40 hover:text-white"
          >
            {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* Main Arena Layout */}
      <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_310px] lg:items-stretch">
        {/* 3D Canvas Stage */}
        <div className="relative overflow-hidden rounded-2xl border border-white/[0.06] bg-[radial-gradient(ellipse_at_center,rgba(82,39,255,0.14)_0%,#0a0a0a_72%)]">
          {webglReady ? (
            <div
              ref={hostRef}
              className="h-[340px] w-full sm:h-[420px] lg:h-[470px]"
            />
          ) : (
            <div className="flex h-[340px] items-center justify-center p-6 text-center text-sm text-neutral-400 sm:h-[420px]">
              Browser Anda tidak mendukung WebGL untuk papan 3D interaktif.
            </div>
          )}

          <div className="pointer-events-none absolute bottom-3 left-3 rounded-full border border-white/10 bg-[#0a0a0a]/80 px-3 py-1 font-mono text-[11px] text-neutral-400 backdrop-blur-md">
            Drag untuk putar kamera · Klik bidak untuk melangkah
          </div>
        </div>

        {/* Right Companion Panel */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-white/[0.06] bg-[#0a0a0a]/80 p-5">
          <div>
            {/* Status Banner */}
            <div
              className={`rounded-xl border px-3.5 py-2.5 text-xs font-medium leading-relaxed ${bannerColors}`}
            >
              {statusBanner.text}
            </div>

            {mode === "puzzle" ? (
              <div className="mt-5 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-[#B19EEF]">
                    Puzzle {puzzleIdx + 1} dari {PUZZLES.length}
                  </span>
                  <span className="rounded-full bg-white/[0.06] px-2.5 py-0.5 text-[11px] text-neutral-300">
                    {puzzle.difficulty}
                  </span>
                </div>

                <div>
                  <h3 className="font-instrument-serif text-2xl text-[#fafafa]">
                    {puzzle.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#a3a3a3]">
                    Klik bidak Putih lalu arahkan ke petak yang membuat Raja
                    Hitam langsung skakmat dalam 1 langkah.
                  </p>
                </div>

                {showHint && (
                  <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-200">
                    {puzzle.hint}
                  </div>
                )}

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleToggleHint}
                    className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3.5 text-xs font-medium text-neutral-200 transition-colors hover:border-[#B19EEF]/40"
                  >
                    <HelpCircle className="h-3.5 w-3.5 text-[#B19EEF]" />
                    <span>{showHint ? "Tutup Petunjuk" : "Petunjuk"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => loadPuzzle(puzzleIdx)}
                    className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3.5 text-xs font-medium text-neutral-200 transition-colors hover:border-white/30"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Ulangi</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-5 space-y-4">
                <div>
                  <h3 className="font-instrument-serif text-2xl text-[#fafafa]">
                    Papan Bebas 3D
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#a3a3a3]">
                    Eksplorasi pembukaan atau main berdua secara bergantian
                    dengan validasi langkah catur standar.
                  </p>
                </div>

                <div>
                  <p className="mb-2 font-mono text-[11px] uppercase tracking-wider text-neutral-500">
                    Riwayat Langkah
                  </p>
                  <div className="max-h-40 space-y-1 overflow-y-auto rounded-xl border border-white/[0.06] bg-white/[0.02] p-3 font-mono text-xs text-neutral-300">
                    {moveLog.length === 0 ? (
                      <span className="text-neutral-500">
                        Belum ada langkah...
                      </span>
                    ) : (
                      moveLog.map((entry, idx) => (
                        <div key={idx}>{idx + 1}. {entry}</div>
                      ))
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={loadSandbox}
                  className="inline-flex h-9 w-full cursor-pointer items-center justify-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-4 text-xs font-medium text-neutral-200 transition-colors hover:border-[#B19EEF]/40"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset Papan</span>
                </button>
              </div>
            )}
          </div>

          {mode === "puzzle" && (
            <button
              type="button"
              onClick={nextPuzzle}
              className={`inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full text-xs font-semibold transition-all ${
                puzzleSolved
                  ? "bg-[#fafafa] text-[#0a0a0a] shadow-[0_0_24px_rgba(177,158,239,0.45)] hover:bg-neutral-200"
                  : "border border-white/15 bg-white/[0.06] text-white hover:bg-white/[0.12]"
              }`}
            >
              {puzzleSolved ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <span>Puzzle Berikutnya</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4 text-[#B19EEF]" />
                  <span>Lewati ke Puzzle Berikutnya</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default CommunityChessArena3D;
