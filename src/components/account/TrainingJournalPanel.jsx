import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  Compass,
  Crown,
  Download,
  ExternalLink,
  MessageSquareText,
  Search,
  Swords,
  Trophy,
} from "lucide-react";
import SpotlightCard from "../reactbits/SpotlightCard";
import CountUp from "../reactbits/CountUp";
import {
  RB_PANEL,
  RB_PANEL_BODY,
  RB_PANEL_HEAD,
  RB_SEARCH_INPUT,
  RB_SECONDARY_BTN,
  RB_SEG_ITEM,
  RB_SEG_TRACK,
} from "../admin/FormKit";
import {
  computeJournalStats,
  entryMatchesSearch,
  exportJournalCsv,
  formatJournalDate,
  groupEntriesByPackage,
  hasGameAnalysisContent,
  hasPillarContent,
  isSafeHttpUrl,
  normalizeGameAnalysis,
  normalizePillar,
  normalizeRepertoire,
} from "../../utils/trainingJournal";

const STATUS_FILTERS = [
  { key: "all", label: "Semua" },
  { key: "active", label: "Berjalan" },
  { key: "completed", label: "Selesai" },
];

const SELECT_CLS =
  "h-9 rounded-lg border border-white/[0.1] bg-[#0a0a0e] px-2.5 text-xs text-[#fafafa] transition hover:border-white/20 focus:border-[#B19EEF] focus:outline-none [color-scheme:dark]";

const PILLAR_META = [
  {
    key: "fundamental",
    label: "Fundamental",
    icon: BookOpen,
    cls: "border-sky-400/25 bg-sky-500/[0.06] text-sky-200",
    iconCls: "text-sky-300",
  },
  {
    key: "strategy",
    label: "Strategy",
    icon: Compass,
    cls: "border-[#B19EEF]/25 bg-[#B19EEF]/[0.06] text-[#e5dbff]",
    iconCls: "text-[#B19EEF]",
  },
  {
    key: "tactics",
    label: "Taktik / Kalkulasi",
    icon: Swords,
    cls: "border-amber-400/25 bg-amber-500/[0.06] text-amber-100",
    iconCls: "text-amber-300",
  },
  {
    key: "endgame",
    label: "Endgame",
    icon: Crown,
    cls: "border-emerald-400/25 bg-emerald-500/[0.06] text-emerald-100",
    iconCls: "text-emerald-300",
  },
];

const TrainingJournalPanel = ({
  entries = [],
  loading = false,
  studentName = "siswa",
  highlightId = null,
}) => {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [viaFilter, setViaFilter] = useState("all");
  const [packageFilter, setPackageFilter] = useState("all");

  useEffect(() => {
    if (highlightId != null) {
      setStatusFilter("all");
      setViaFilter("all");
      setPackageFilter("all");
      setSearch("");
    }
  }, [highlightId]);

  const stats = useMemo(() => computeJournalStats(entries), [entries]);

  const statusCounts = useMemo(() => {
    let active = 0;
    let completed = 0;
    for (const entry of entries) {
      if (entry.package_status === "completed") completed += 1;
      else active += 1;
    }
    return { all: entries.length, active, completed };
  }, [entries]);

  const packageOptions = useMemo(() => {
    const seen = new Set();
    const list = [];
    for (const entry of entries) {
      const label = String(entry.package_label || "").trim() || "Sesi Latihan Umum";
      if (!seen.has(label)) {
        seen.add(label);
        list.push(label);
      }
    }
    return list;
  }, [entries]);

  const filtered = useMemo(() => {
    return entries.filter((entry) => {
      if (!entryMatchesSearch(entry, search)) return false;
      if (statusFilter === "active" && entry.package_status === "completed") {
        return false;
      }
      if (statusFilter === "completed" && entry.package_status !== "completed") {
        return false;
      }
      if (viaFilter !== "all") {
        const entryVia = entry.via === "Offline" ? "Offline" : "Online";
        if (entryVia !== viaFilter) return false;
      }
      if (packageFilter !== "all") {
        const label = String(entry.package_label || "").trim() || "Sesi Latihan Umum";
        if (label !== packageFilter) return false;
      }
      return true;
    });
  }, [entries, search, statusFilter, viaFilter, packageFilter]);

  const resetFilters = () => {
    setStatusFilter("all");
    setViaFilter("all");
    setPackageFilter("all");
    setSearch("");
  };

  const groups = useMemo(() => groupEntriesByPackage(filtered), [filtered]);

  const handleExport = () => {
    const safeName = String(studentName || "siswa")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    exportJournalCsv(filtered, `jurnal-${safeName || "dziths"}`);
  };

  return (
    <div className="space-y-5">
      {/* 4-Column Summary KPI Strip */}
      <SpotlightCard
        spotlightColor="rgba(177, 158, 239, 0.14)"
        className="rounded-2xl border-white/[0.09] bg-[#111116]"
      >
        <div className="relative z-10 grid grid-cols-2 divide-y divide-white/[0.07] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          <div className="p-4 sm:p-5">
            <span className="text-xs text-neutral-400">Total Pertemuan</span>
            <p className="mt-1.5 font-instrument-serif text-3xl tabular-nums text-[#fafafa]">
              <CountUp to={stats.totalSessions} duration={0.7} />
            </p>
          </div>
          <div className="p-4 sm:p-5">
            <span className="text-xs text-neutral-400">Online / Offline</span>
            <p className="mt-1.5 font-instrument-serif text-2xl tabular-nums text-sky-200 sm:text-3xl">
              {stats.onlineCount}
              <span className="mx-1.5 text-base text-neutral-500">/</span>
              <span className="text-amber-200">{stats.offlineCount}</span>
            </p>
          </div>
          <div className="p-4 sm:p-5">
            <span className="text-xs text-neutral-400">Repertoar Putih</span>
            <p className="mt-1.5 font-instrument-serif text-3xl tabular-nums text-[#fafafa]">
              <CountUp to={stats.whiteCount} duration={0.7} />
            </p>
          </div>
          <div className="p-4 sm:p-5">
            <span className="text-xs text-neutral-400">Repertoar Hitam</span>
            <p className="mt-1.5 font-instrument-serif text-3xl tabular-nums text-[#B19EEF]">
              <CountUp to={stats.blackCount} duration={0.7} />
            </p>
          </div>
        </div>
      </SpotlightCard>

      {/* Main Journal Panel */}
      <section className={RB_PANEL}>
        <div className={RB_PANEL_HEAD}>
          <div className="flex flex-wrap items-center gap-2">
            <div className={RB_SEG_TRACK}>
              {STATUS_FILTERS.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusFilter(tab.key)}
                  className={RB_SEG_ITEM(statusFilter === tab.key)}
                >
                  <span>{tab.label}</span>
                  <span className="rounded bg-white/[0.08] px-1.5 py-0.5 font-mono text-[10px] leading-none tabular-nums text-neutral-300">
                    {statusCounts[tab.key]}
                  </span>
                </button>
              ))}
            </div>

            <select
              aria-label="Filter metode latihan"
              value={viaFilter}
              onChange={(e) => setViaFilter(e.target.value)}
              className={SELECT_CLS}
            >
              <option value="all">Semua Via</option>
              <option value="Online">Online</option>
              <option value="Offline">Offline</option>
            </select>

            {packageOptions.length > 1 && (
              <select
                aria-label="Filter paket kelas"
                value={packageFilter}
                onChange={(e) => setPackageFilter(e.target.value)}
                className={`${SELECT_CLS} max-w-[220px] truncate`}
              >
                <option value="all">Semua Paket</option>
                {packageOptions.map((pkg) => (
                  <option key={pkg} value={pkg}>
                    {pkg}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex w-full items-center gap-2 sm:w-auto">
            <div className="relative flex-1 sm:w-64">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-neutral-500" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari opening, taktik, turnamen…"
                className={RB_SEARCH_INPUT}
              />
            </div>
            <button
              type="button"
              disabled={filtered.length === 0}
              onClick={handleExport}
              className={`${RB_SECONDARY_BTN} h-9`}
            >
              <Download className="h-3.5 w-3.5 text-[#B19EEF]" />
              <span className="hidden sm:inline">CSV</span>
            </button>
          </div>
        </div>

        <div className={`${RB_PANEL_BODY} p-4 sm:p-5`}>
          {loading ? (
            <div className="space-y-3">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="h-28 animate-pulse rounded-xl bg-white/[0.04]"
                />
              ))}
            </div>
          ) : entries.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#B19EEF]/25 bg-[#B19EEF]/10 text-[#B19EEF]">
                <ClipboardList className="h-5 w-5" />
              </div>
              <h3 className="font-instrument-serif text-2xl text-[#fafafa]">
                Belum Ada Jurnal Latihan
              </h3>
              <p className="mt-1.5 max-w-md text-xs leading-relaxed text-neutral-400">
                Setelah setiap sesi latihan selesai, Coach CM Dziths akan
                mencatat materi repertoar pembukaan, fundamental, strategi,
                taktik, endgame, dan analisa game kamu di sini.
              </p>
            </div>
          ) : groups.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-12 text-center text-sm text-neutral-500">
              <span>
                Tidak ada catatan latihan yang cocok dengan filter / pencarian.
              </span>
              <button
                type="button"
                onClick={resetFilters}
                className={`${RB_SECONDARY_BTN} h-8`}
              >
                Reset Filter
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {groups.map((group) => (
                <div key={group.label} className="space-y-3">
                  {/* Package Group Header */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] pb-2.5">
                    <div className="flex items-center gap-2.5">
                      <span className="h-2 w-2 rounded-full bg-[#B19EEF]" />
                      <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#fafafa]">
                        {group.label}
                      </h3>
                      <span className="font-mono text-[11px] text-neutral-500">
                        ({group.items.length} sesi)
                      </span>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-medium ${
                        group.status === "completed"
                          ? "border border-emerald-400/30 bg-emerald-500/15 text-emerald-200"
                          : "border border-[#B19EEF]/30 bg-[#B19EEF]/12 text-[#d8ccff]"
                      }`}
                    >
                      {group.status === "completed" ? (
                        <>
                          <CheckCircle2 className="h-3 w-3" />
                          Paket Selesai
                        </>
                      ) : (
                        "Berjalan"
                      )}
                    </span>
                  </div>

                  {/* Session Cards */}
                  <div className="space-y-3">
                    {group.items.map((entry) => {
                      const reps = normalizeRepertoire(entry.repertoire);
                      const ga = normalizeGameAnalysis(entry.game_analysis);
                      const filledPillars = PILLAR_META.map((m) => ({
                        ...m,
                        data: normalizePillar(entry[m.key]),
                      })).filter((m) => hasPillarContent(m.data));
                      const hasGame = hasGameAnalysisContent(ga);
                      const safeLink = isSafeHttpUrl(ga.link) ? ga.link : "";

                      return (
                        <article
                          key={entry.id}
                          id={`journal-entry-${entry.id}`}
                          className={`rounded-xl border bg-[#111116] p-4 transition sm:p-5 ${
                            highlightId === entry.id
                              ? "border-[#B19EEF] ring-2 ring-[#B19EEF]/35"
                              : "border-white/[0.08] hover:border-white/[0.16]"
                          }`}
                        >
                          {/* Session Header Row */}
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-3">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="inline-flex items-center rounded-md border border-[#B19EEF]/35 bg-[#B19EEF]/15 px-2 py-0.5 font-mono text-xs font-semibold text-[#e9e0ff]">
                                #{entry.session_number || "-"}
                              </span>
                              <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[#fafafa]">
                                <Calendar className="h-3.5 w-3.5 text-neutral-400" />
                                {formatJournalDate(entry.session_date)}
                              </span>
                              {entry.session_time && (
                                <span className="inline-flex items-center gap-1 font-mono text-xs text-neutral-400">
                                  <Clock className="h-3.5 w-3.5" />
                                  {entry.session_time}
                                </span>
                              )}
                            </div>

                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                                entry.via === "Offline"
                                  ? "border border-amber-400/30 bg-amber-500/15 text-amber-200"
                                  : "border border-sky-400/30 bg-sky-500/15 text-sky-200"
                              }`}
                            >
                              {entry.via || "Online"}
                            </span>
                          </div>

                          {/* Repertoire Rows */}
                          {reps.length > 0 && (
                            <div className="mt-3.5">
                              <p className="mb-2 font-mono text-[10px] uppercase tracking-wider text-neutral-500">
                                Repertoar Pembukaan
                              </p>
                              <div className="flex flex-wrap gap-2">
                                {reps.map((r, idx) => (
                                  <div
                                    key={idx}
                                    className="inline-flex flex-wrap items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#0a0a0e] px-2.5 py-1.5 text-xs"
                                  >
                                    {r.move && (
                                      <span className="font-mono text-[11px] text-[#B19EEF]">
                                        {r.move}
                                      </span>
                                    )}
                                    <span className="font-medium text-[#fafafa]">
                                      {r.opening || "Repertoar"}
                                    </span>
                                    {r.side !== "-" && (
                                      <span
                                        className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-medium ${
                                          r.side === "White"
                                            ? "bg-white text-[#111116]"
                                            : "border border-white/20 bg-white/[0.08] text-neutral-200"
                                        }`}
                                      >
                                        {r.side}
                                      </span>
                                    )}
                                    {r.variation && (
                                      <span className="text-[11px] text-neutral-400">
                                        · {r.variation}
                                      </span>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* 4 Training Pillars + Game Analysis */}
                          {(filledPillars.length > 0 || hasGame) && (
                            <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                              {filledPillars.map((m) => {
                                const Icon = m.icon;
                                return (
                                  <div
                                    key={m.key}
                                    className={`rounded-lg border p-3 ${m.cls}`}
                                  >
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider">
                                        <Icon className={`h-3.5 w-3.5 ${m.iconCls}`} />
                                        {m.label}
                                      </span>
                                      <div className="flex items-center gap-1.5 font-mono text-[10px] text-neutral-300/80">
                                        {m.data.page && (
                                          <span className="rounded bg-black/25 px-1.5 py-0.5">
                                            Hal {m.data.page}
                                          </span>
                                        )}
                                        {m.data.diagram && (
                                          <span className="rounded bg-black/25 px-1.5 py-0.5">
                                            {m.data.diagram}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                    {m.data.topic && (
                                      <p className="mt-1.5 whitespace-pre-line text-xs leading-relaxed text-[#fafafa]">
                                        {m.data.topic}
                                      </p>
                                    )}
                                  </div>
                                );
                              })}

                              {hasGame && (
                                <div className="rounded-lg border border-rose-400/25 bg-rose-500/[0.06] p-3 text-rose-100 sm:col-span-2">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider">
                                      <Trophy className="h-3.5 w-3.5 text-rose-300" />
                                      Analisa Game &amp; Turnamen
                                    </span>
                                    {safeLink && (
                                      <a
                                        href={safeLink}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-black/30 px-2 py-0.5 text-[11px] font-medium text-[#fafafa] transition hover:bg-black/50"
                                      >
                                        <span>Buka Analisa</span>
                                        <ExternalLink className="h-3 w-3" />
                                      </a>
                                    )}
                                  </div>
                                  <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                                    {ga.game && (
                                      <span>
                                        <strong className="text-rose-200/80">
                                          Game:
                                        </strong>{" "}
                                        {ga.game}
                                      </span>
                                    )}
                                    {ga.tournament && (
                                      <span>
                                        <strong className="text-rose-200/80">
                                          Turnamen:
                                        </strong>{" "}
                                        {ga.tournament}
                                      </span>
                                    )}
                                  </div>
                                  {ga.analysis && (
                                    <p className="mt-1.5 whitespace-pre-line text-xs leading-relaxed text-[#fafafa]">
                                      {ga.analysis}
                                    </p>
                                  )}
                                </div>
                              )}
                            </div>
                          )}

                          {/* Coach Notes / Homework */}
                          {entry.coach_notes && (
                            <div className="mt-3.5 flex items-start gap-2.5 rounded-lg border border-white/[0.08] bg-[#0a0a0e] p-3 text-xs">
                              <MessageSquareText className="mt-0.5 h-4 w-4 shrink-0 text-[#B19EEF]" />
                              <div>
                                <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
                                  Catatan / PR Coach
                                </span>
                                <p className="mt-0.5 whitespace-pre-line leading-relaxed text-neutral-200">
                                  {entry.coach_notes}
                                </p>
                              </div>
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default TrainingJournalPanel;
