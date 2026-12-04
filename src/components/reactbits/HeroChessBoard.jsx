import { useEffect, useId, useMemo, useState } from "react";
import { LayoutGroup, motion, useReducedMotion } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
} from "lucide-react";

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"];
const RANKS = ["8", "7", "6", "5", "4", "3", "2", "1"];

const OPENINGS = [
  {
    id: "sicilian",
    label: "Sicilian",
    fullName: "Sicilian Najdorf",
    style: "Tajam & Dinamis",
    moves: [
      { san: "1. e4", from: "e2", to: "e4" },
      { san: "c5", from: "c7", to: "c5" },
      { san: "2. Nf3", from: "g1", to: "f3" },
      { san: "d6", from: "d7", to: "d6" },
      { san: "3. d4", from: "d2", to: "d4" },
      { san: "cxd4", from: "c5", to: "d4" },
      { san: "4. Nxd4", from: "f3", to: "d4" },
      { san: "Nf6", from: "g8", to: "f6" },
      { san: "5. Nc3", from: "b1", to: "c3" },
      { san: "a6", from: "a7", to: "a6" },
    ],
  },
  {
    id: "ruy",
    label: "Ruy Lopez",
    fullName: "Ruy Lopez",
    style: "Klasik & Posisional",
    moves: [
      { san: "1. e4", from: "e2", to: "e4" },
      { san: "e5", from: "e7", to: "e5" },
      { san: "2. Nf3", from: "g1", to: "f3" },
      { san: "Nc6", from: "b8", to: "c6" },
      { san: "3. Bb5", from: "f1", to: "b5" },
      { san: "a6", from: "a7", to: "a6" },
      { san: "4. Ba4", from: "b5", to: "a4" },
      { san: "Nf6", from: "g8", to: "f6" },
      {
        san: "5. O-O",
        from: "e1",
        to: "g1",
        extra: { from: "h1", to: "f1" },
      },
    ],
  },
  {
    id: "queens-gambit",
    label: "Queen's Gambit",
    fullName: "Queen's Gambit",
    style: "Kontrol Pusat",
    moves: [
      { san: "1. d4", from: "d2", to: "d4" },
      { san: "d5", from: "d7", to: "d5" },
      { san: "2. c4", from: "c2", to: "c4" },
      { san: "e6", from: "e7", to: "e6" },
      { san: "3. Nc3", from: "b1", to: "c3" },
      { san: "Nf6", from: "g8", to: "f6" },
      { san: "4. Bg5", from: "c1", to: "g5" },
      { san: "Be7", from: "f8", to: "e7" },
      { san: "5. e3", from: "e2", to: "e3" },
    ],
  },
];

const BACK_RANK = ["R", "N", "B", "Q", "K", "B", "N", "R"];

function createInitialBoard() {
  const board = {};
  FILES.forEach((file, idx) => {
    const backType = BACK_RANK[idx];
    board[`${file}8`] = { id: `b-${backType}-${file}`, type: backType, color: "b" };
    board[`${file}7`] = { id: `b-P-${file}`, type: "P", color: "b" };
    board[`${file}2`] = { id: `w-P-${file}`, type: "P", color: "w" };
    board[`${file}1`] = { id: `w-${backType}-${file}`, type: backType, color: "w" };
  });
  return board;
}

function computeBoardState(moves, stepCount) {
  const board = createInitialBoard();
  let lastMove = null;
  const clamped = Math.max(0, Math.min(stepCount, moves.length));

  for (let i = 0; i < clamped; i++) {
    const move = moves[i];
    const moving = board[move.from];
    if (moving) {
      delete board[move.from];
      board[move.to] = moving;
    }
    if (move.extra) {
      const rook = board[move.extra.from];
      if (rook) {
        delete board[move.extra.from];
        board[move.extra.to] = rook;
      }
    }
    lastMove = { from: move.from, to: move.to };
  }

  return { board, lastMove };
}

function PieceIcon({ type, color }) {
  const isWhite = color === "w";
  const fill = isWhite ? "#fafafa" : "#151028";
  const stroke = isWhite ? "#161129" : "#B19EEF";
  const detailStroke = isWhite ? "#161129" : "#fafafa";

  return (
    <svg
      viewBox="0 0 45 45"
      aria-hidden="true"
      className="h-[80%] w-[80%] drop-shadow-[0_2px_4px_rgba(0,0,0,0.65)]"
    >
      {type === "P" && (
        <path
          d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38-1.95 1.12-3.28 3.21-3.28 5.62 0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z"
          fill={fill}
          stroke={stroke}
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {type === "R" && (
        <g
          fill={fill}
          stroke={stroke}
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M9 39h27v-3H9v3zM12 36v-4h21v4H12zM11 14V9h4v2h5V9h5v2h5V9h4v5" />
          <path d="M34 14l-3 3H14l-3-3" />
          <path d="M31 17v12.5H14V17" />
          <path d="M31 29.5l1.5 2.5h-20l1.5-2.5" />
          <path d="M11 14h23" fill="none" stroke={detailStroke} strokeWidth="1.2" />
        </g>
      )}

      {type === "N" && (
        <g
          fill={fill}
          stroke={stroke}
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21" />
          <path d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3" />
          <circle cx="15" cy="15.5" r="1" fill={detailStroke} stroke="none" />
        </g>
      )}

      {type === "B" && (
        <g
          fill={fill}
          stroke={stroke}
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.354.49-2.323.47-3-.5 1.354-1.94 3-2 3-2z" />
          <path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z" />
          <circle cx="22.5" cy="8" r="2.2" />
          <path
            d="M17.5 26h10M15 30h15M22.5 15.5v5M20 18h5"
            fill="none"
            stroke={detailStroke}
            strokeWidth="1.2"
          />
        </g>
      )}

      {type === "Q" && (
        <g
          fill={fill}
          stroke={stroke}
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="6" cy="12" r="2.2" />
          <circle cx="14" cy="9" r="2.2" />
          <circle cx="22.5" cy="8" r="2.2" />
          <circle cx="31" cy="9" r="2.2" />
          <circle cx="39" cy="12" r="2.2" />
          <path d="M9 26c8.5-1.5 21-1.5 27 0l2.5-12.5L31 25l-.3-14.1-5.2 13.6-3-14.5-3 14.5-5.2-13.6L14 25 6.5 13.5 9 26z" />
          <path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z" />
        </g>
      )}

      {type === "K" && (
        <g
          fill={fill}
          stroke={stroke}
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M22.5 11.63V6M20 8h5" fill="none" stroke={stroke} strokeWidth="2" />
          <path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5" />
          <path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z" />
          <path
            d="M11.5 30c5.5-3 15.5-3 21 0M11.5 33.5c5.5-3 15.5-3 21 0M11.5 37c5.5-3 15.5-3 21 0"
            fill="none"
            stroke={detailStroke}
            strokeWidth="1.2"
          />
        </g>
      )}
    </svg>
  );
}

export function HeroChessBoard() {
  const boardId = useId();
  const reduce = useReducedMotion();
  const [openingIndex, setOpeningIndex] = useState(0);
  const [stepCount, setStepCount] = useState(4);
  const [playing, setPlaying] = useState(true);
  const [hovered, setHovered] = useState(false);

  const opening = OPENINGS[openingIndex] ?? OPENINGS[0];
  const { board, lastMove } = useMemo(
    () => computeBoardState(opening.moves, stepCount),
    [opening.moves, stepCount],
  );

  useEffect(() => {
    if (!playing || hovered || reduce) return;
    const timer = window.setInterval(() => {
      setStepCount((prev) => (prev >= opening.moves.length ? 0 : prev + 1));
    }, 1850);
    return () => window.clearInterval(timer);
  }, [playing, hovered, reduce, opening.moves.length]);

  const selectOpening = (idx) => {
    setOpeningIndex(idx);
    setStepCount(1);
  };

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onPointerDown={(e) => e.stopPropagation()}
      className="mx-auto w-full max-w-[540px] rounded-2xl border border-white/12 bg-[#0d0a18]/75 p-3.5 sm:p-4 backdrop-blur-xl shadow-[0_24px_80px_-20px_rgba(82,39,255,0.42)]"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        {/* 8x8 Animated Chessboard */}
        <LayoutGroup id={`hero-chess-${boardId}`}>
          <div
            role="img"
            aria-label={`Papan catur ${opening.fullName}, langkah ke-${stepCount}`}
            className="mx-auto sm:mx-0 grid h-[196px] w-[196px] shrink-0 grid-cols-8 grid-rows-8 overflow-hidden rounded-xl border border-white/15 bg-[#12101d] sm:h-[216px] sm:w-[216px]"
          >
            {RANKS.map((rank, rIdx) =>
              FILES.map((file, cIdx) => {
                const square = `${file}${rank}`;
                const isLight = (rIdx + cIdx) % 2 === 0;
                const piece = board[square];
                const isHighlighted =
                  lastMove &&
                  (lastMove.from === square || lastMove.to === square);

                return (
                  <div
                    key={square}
                    className={`relative flex items-center justify-center ${
                      isLight ? "bg-[#26203d]" : "bg-[#120f1e]"
                    }`}
                  >
                    {isHighlighted && (
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-[#5227FF]/45 ring-1 ring-inset ring-[#B19EEF]/40"
                      />
                    )}
                    {cIdx === 0 && (
                      <span className="pointer-events-none absolute left-0.5 top-0 text-[7px] font-mono leading-none text-white/30">
                        {rank}
                      </span>
                    )}
                    {rIdx === 7 && (
                      <span className="pointer-events-none absolute bottom-0 right-0.5 text-[7px] font-mono leading-none text-white/30">
                        {file}
                      </span>
                    )}
                    {piece && (
                      <motion.div
                        layoutId={`piece-${boardId}-${piece.id}`}
                        transition={
                          reduce
                            ? { duration: 0 }
                            : { type: "spring", stiffness: 360, damping: 30 }
                        }
                        className="relative z-10 flex h-full w-full items-center justify-center"
                      >
                        <PieceIcon type={piece.type} color={piece.color} />
                      </motion.div>
                    )}
                  </div>
                );
              }),
            )}
          </div>
        </LayoutGroup>

        {/* Controls & Opening Notation */}
        <div className="flex min-w-0 flex-1 flex-col text-left">
          <div className="flex flex-wrap gap-1.5">
            {OPENINGS.map((item, idx) => {
              const active = idx === openingIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectOpening(idx)}
                  className={`cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    active
                      ? "bg-[#fafafa] text-[#0a0a0a]"
                      : "bg-white/[0.06] text-neutral-300 hover:bg-white/[0.12] hover:text-white"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="mt-2.5 flex items-baseline justify-between gap-2">
            <span className="text-xs font-medium text-[#B19EEF]">
              {opening.style}
            </span>
            <span className="font-mono text-[11px] tabular-nums text-neutral-400">
              {stepCount} / {opening.moves.length}
            </span>
          </div>

          <div className="mt-2 flex flex-wrap gap-1">
            {opening.moves.map((m, idx) => {
              const isCurrent = idx + 1 === stepCount;
              const isPassed = idx + 1 < stepCount;
              return (
                <button
                  key={`${opening.id}-${idx}`}
                  type="button"
                  onClick={() => setStepCount(idx + 1)}
                  className={`cursor-pointer rounded px-1.5 py-0.5 font-mono text-[11px] transition-colors ${
                    isCurrent
                      ? "bg-[#5227FF] text-white"
                      : isPassed
                        ? "bg-white/[0.08] text-neutral-200 hover:bg-white/[0.14]"
                        : "bg-white/[0.03] text-neutral-500 hover:bg-white/[0.08] hover:text-neutral-300"
                  }`}
                >
                  {m.san}
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex items-center gap-1.5 pt-2 border-t border-white/[0.08]">
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              aria-label={playing ? "Jeda animasi pembukaan" : "Putar animasi pembukaan"}
              className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-full bg-white/[0.08] px-2.5 text-[11px] font-medium text-neutral-100 transition-colors hover:bg-white/[0.16]"
            >
              {playing ? (
                <>
                  <Pause className="h-3 w-3" aria-hidden />
                  <span>Jeda</span>
                </>
              ) : (
                <>
                  <Play className="h-3 w-3" aria-hidden />
                  <span>Putar</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setStepCount((s) => Math.max(0, s - 1))}
              disabled={stepCount <= 0}
              aria-label="Langkah sebelumnya"
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-white/[0.06] text-neutral-300 transition-colors hover:bg-white/[0.14] hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden />
            </button>

            <button
              type="button"
              onClick={() =>
                setStepCount((s) => Math.min(opening.moves.length, s + 1))
              }
              disabled={stepCount >= opening.moves.length}
              aria-label="Langkah berikutnya"
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-white/[0.06] text-neutral-300 transition-colors hover:bg-white/[0.14] hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
            >
              <ChevronRight className="h-3.5 w-3.5" aria-hidden />
            </button>

            <button
              type="button"
              onClick={() => setStepCount(0)}
              aria-label="Reset papan"
              className="ml-auto inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-white/[0.06] text-neutral-400 transition-colors hover:bg-white/[0.14] hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default HeroChessBoard;
