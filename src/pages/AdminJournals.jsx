import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Calendar,
  ClipboardList,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Trophy,
} from "lucide-react";
import AdminLayout from "../components/admin/AdminLayout";
import SpotlightCard from "../components/reactbits/SpotlightCard";
import CountUp from "../components/reactbits/CountUp";
import {
  AdminPageHeader,
  RB_DANGER_BTN,
  RB_INPUT,
  RB_PANEL,
  RB_PANEL_BODY,
  RB_PANEL_HEAD,
  RB_PRIMARY_BTN,
  RB_SEARCH_INPUT,
  RB_SECONDARY_BTN,
  RB_SEG_ITEM,
  RB_SEG_TRACK,
  RbConfirmModal,
  RbDrawer,
  RbField,
  RbSection,
  RbTableSkeleton,
} from "../components/admin/FormKit";
import { supabase } from "../utils/supabase";
import JournalContentFields, {
  PILLAR_FIELDS,
} from "../components/admin/JournalContentFields";
import {
  EMPTY_GAME_ANALYSIS,
  EMPTY_PILLAR,
  EMPTY_REPERTOIRE_ITEM,
  computeJournalStats,
  entryMatchesSearch,
  exportJournalCsv,
  formatJournalDate,
  hasGameAnalysisContent,
  hasJournalMaterials,
  hasPillarContent,
  isSafeHttpUrl,
  normalizeGameAnalysis,
  normalizePillar,
  normalizeRepertoire,
} from "../utils/trainingJournal";

const VIA_TABS = [
  { key: "all", label: "Semua" },
  { key: "Online", label: "Online" },
  { key: "Offline", label: "Offline" },
];

const todayIso = () => {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

const nextSessionNumber = (entriesForStudent = []) => {
  let maxNum = 0;
  for (const e of entriesForStudent) {
    const matches = String(e.session_number || "").match(/\d+/g);
    if (!matches) continue;
    for (const m of matches) {
      const n = Number(m);
      if (Number.isFinite(n) && n > maxNum) maxNum = n;
    }
  }
  return String(maxNum + 1);
};

const buildEmptyForm = (member, existingEntries = []) => {
  const studentEntries = member
    ? existingEntries.filter((e) => e.user_id === member.user_id)
    : [];
  const latest = studentEntries[0];

  return {
    user_id: member?.user_id || "",
    student_name:
      member?.full_name || member?.email?.split("@")[0] || latest?.student_name || "",
    package_label: latest?.package_label || "",
    package_status: latest?.package_status || "active",
    session_number: member ? nextSessionNumber(studentEntries) : "1",
    session_date: todayIso(),
    session_time: latest?.session_time || "",
    via: latest?.via || "Online",
    repertoire: [{ ...EMPTY_REPERTOIRE_ITEM }],
    fundamental: { ...EMPTY_PILLAR },
    strategy: { ...EMPTY_PILLAR },
    tactics: { ...EMPTY_PILLAR },
    endgame: { ...EMPTY_PILLAR },
    game_analysis: { ...EMPTY_GAME_ANALYSIS },
    coach_notes: "",
  };
};

const AdminJournals = () => {
  const [rows, setRows] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [studentFilter, setStudentFilter] = useState("all");
  const [viaFilter, setViaFilter] = useState("all");
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError("");

    const [journalRes, memberRes] = await Promise.all([
      supabase
        .from("training_journals")
        .select("*")
        .order("session_date", { ascending: false })
        .order("id", { ascending: false }),
      supabase.rpc("get_admin_users_overview"),
    ]);

    if (journalRes.error) setError(journalRes.error.message);
    else setRows(journalRes.data || []);

    if (!memberRes.error && Array.isArray(memberRes.data)) {
      setMembers(memberRes.data);
    }

    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    load(false);
  }, [load]);

  const membersById = useMemo(() => {
    const map = {};
    for (const m of members) map[m.user_id] = m;
    return map;
  }, [members]);

  const packageSuggestions = useMemo(
    () => [
      ...new Set(rows.map((r) => String(r.package_label || "").trim()).filter(Boolean)),
    ],
    [rows],
  );

  const studentScopedRows = useMemo(
    () =>
      studentFilter === "all"
        ? rows
        : rows.filter((r) => r.user_id === studentFilter),
    [rows, studentFilter],
  );

  const stats = useMemo(
    () => computeJournalStats(studentScopedRows),
    [studentScopedRows],
  );

  const filtered = useMemo(
    () =>
      studentScopedRows.filter((r) => {
        if (viaFilter !== "all" && r.via !== viaFilter) return false;
        return entryMatchesSearch(r, search);
      }),
    [studentScopedRows, viaFilter, search],
  );

  const openCreate = () => {
    const selectedMember =
      studentFilter !== "all"
        ? membersById[studentFilter] || null
        : members[0] || null;
    setForm(buildEmptyForm(selectedMember, rows));
  };

  const openEdit = (row) => {
    setForm({
      id: row.id,
      user_id: row.user_id || "",
      student_name: row.student_name || "",
      package_label: row.package_label || "",
      package_status: row.package_status === "completed" ? "completed" : "active",
      session_number: row.session_number || "1",
      session_date: row.session_date ? String(row.session_date).slice(0, 10) : todayIso(),
      session_time: row.session_time || "",
      via: row.via === "Offline" ? "Offline" : "Online",
      repertoire: normalizeRepertoire(row.repertoire, true),
      fundamental: normalizePillar(row.fundamental),
      strategy: normalizePillar(row.strategy),
      tactics: normalizePillar(row.tactics),
      endgame: normalizePillar(row.endgame),
      game_analysis: normalizeGameAnalysis(row.game_analysis),
      coach_notes: row.coach_notes || "",
    });
  };

  const openDuplicate = (row) => {
    const studentEntries = rows.filter((r) => r.user_id === row.user_id);
    setForm({
      user_id: row.user_id || "",
      student_name: row.student_name || "",
      package_label: row.package_label || "",
      package_status: "active",
      session_number: nextSessionNumber(studentEntries),
      session_date: todayIso(),
      session_time: row.session_time || "",
      via: row.via === "Offline" ? "Offline" : "Online",
      repertoire: normalizeRepertoire(row.repertoire, true),
      fundamental: { ...EMPTY_PILLAR },
      strategy: { ...EMPTY_PILLAR },
      tactics: { ...EMPTY_PILLAR },
      endgame: { ...EMPTY_PILLAR },
      game_analysis: { ...EMPTY_GAME_ANALYSIS },
      coach_notes: "",
    });
  };

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const handleSelectStudent = (userId) => {
    const m = membersById[userId];
    const studentEntries = rows.filter((e) => e.user_id === userId);
    const latest = studentEntries[0];
    setForm((f) => ({
      ...f,
      user_id: userId,
      student_name: m?.full_name || m?.email?.split("@")[0] || f.student_name || "",
      package_label: f.id ? f.package_label : latest?.package_label || f.package_label,
      session_number: f.id ? f.session_number : nextSessionNumber(studentEntries),
    }));
  };

  const updateRepRow = (idx, key, val) => {
    setForm((f) => ({
      ...f,
      repertoire: f.repertoire.map((item, i) =>
        i === idx ? { ...item, [key]: val } : item,
      ),
    }));
  };

  const addRepRow = () => {
    setForm((f) => ({
      ...f,
      repertoire: [...f.repertoire, { ...EMPTY_REPERTOIRE_ITEM }],
    }));
  };

  const removeRepRow = (idx) => {
    setForm((f) => ({
      ...f,
      repertoire:
        f.repertoire.length <= 1
          ? [{ ...EMPTY_REPERTOIRE_ITEM }]
          : f.repertoire.filter((_, i) => i !== idx),
    }));
  };

  const updatePillar = (pillarKey, field, val) => {
    setForm((f) => ({
      ...f,
      [pillarKey]: { ...f[pillarKey], [field]: val },
    }));
  };

  const updateGameAnalysis = (field, val) => {
    setForm((f) => ({
      ...f,
      game_analysis: { ...f.game_analysis, [field]: val },
    }));
  };

  const save = async (e) => {
    e.preventDefault();
    if (!form.user_id) {
      return setError("Pilih akun siswa terlebih dahulu.");
    }
    setSaving(true);
    setError("");

    const payload = {
      user_id: form.user_id,
      student_name:
        (form.student_name || "").trim() ||
        membersById[form.user_id]?.full_name ||
        membersById[form.user_id]?.email?.split("@")[0] ||
        "Siswa",
      package_label: (form.package_label || "").trim(),
      package_status: form.package_status === "completed" ? "completed" : "active",
      session_number: (form.session_number || "1").trim(),
      session_date: form.session_date || todayIso(),
      session_time: (form.session_time || "").trim(),
      via: form.via === "Offline" ? "Offline" : "Online",
      repertoire: normalizeRepertoire(form.repertoire, false),
      fundamental: normalizePillar(form.fundamental),
      strategy: normalizePillar(form.strategy),
      tactics: normalizePillar(form.tactics),
      endgame: normalizePillar(form.endgame),
      game_analysis: normalizeGameAnalysis(form.game_analysis),
      coach_notes: (form.coach_notes || "").trim(),
      updated_at: new Date().toISOString(),
    };

    const { error: err } = form.id
      ? await supabase.from("training_journals").update(payload).eq("id", form.id)
      : await supabase.from("training_journals").insert(payload);

    setSaving(false);
    if (err) return setError(err.message);
    setForm(null);
    load(false);
  };

  const confirmRemove = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const { error: err } = await supabase
      .from("training_journals")
      .delete()
      .eq("id", deleteTarget.id);
    setDeleting(false);
    setDeleteTarget(null);
    if (err) return setError(err.message);
    load(false);
  };

  return (
    <AdminLayout>
      <AdminPageHeader
        eyebrow="Catatan Progres Siswa"
        icon={ClipboardList}
        title="Jurnal Latihan"
        subtitle="Catat progres tiap pertemuan (Repertoar, Fundamental, Strategy, Taktik, Endgame & Analisa Game) langsung terhubung ke akun siswa."
        actions={
          <>
            <button
              type="button"
              disabled={refreshing}
              onClick={() => load(true)}
              className={`${RB_SECONDARY_BTN} h-9`}
            >
              <RefreshCw
                className={`h-3.5 w-3.5 text-[#B19EEF] ${
                  refreshing ? "animate-spin" : ""
                }`}
              />
              <span>{refreshing ? "Memuat…" : "Refresh"}</span>
            </button>
            <button
              type="button"
              disabled={filtered.length === 0}
              onClick={() => exportJournalCsv(filtered, "jurnal-latihan-dziths")}
              className={`${RB_SECONDARY_BTN} h-9`}
            >
              <Download className="h-3.5 w-3.5 text-[#B19EEF]" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={openCreate}
              className={`${RB_PRIMARY_BTN} h-9`}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Catat Pertemuan</span>
            </button>
          </>
        }
      />

      {/* 4-Column KPI Strip */}
      <SpotlightCard
        spotlightColor="rgba(177, 158, 239, 0.14)"
        className="mb-5 rounded-2xl border-white/[0.09] bg-[#111116]"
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
            <span className="text-xs text-neutral-400">Repertoar Putih / Hitam</span>
            <p className="mt-1.5 font-instrument-serif text-2xl tabular-nums text-[#fafafa] sm:text-3xl">
              {stats.whiteCount}
              <span className="mx-1.5 text-base text-neutral-500">/</span>
              <span className="text-[#B19EEF]">{stats.blackCount}</span>
            </p>
          </div>
          <div className="p-4 sm:p-5">
            <span className="text-xs text-neutral-400">Siswa Tercatat</span>
            <p className="mt-1.5 font-instrument-serif text-3xl tabular-nums text-emerald-300">
              <CountUp to={stats.uniqueStudents} duration={0.7} />
            </p>
          </div>
        </div>
      </SpotlightCard>

      {error && (
        <div className="mb-4 rounded-xl border border-red-400/35 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {error}
        </div>
      )}

      <div className={RB_PANEL}>
        <div className={RB_PANEL_HEAD}>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter siswa"
              value={studentFilter}
              onChange={(e) => setStudentFilter(e.target.value)}
              className="h-9 max-w-[240px] rounded-lg border border-white/[0.1] bg-[#0a0a0e] px-2.5 text-xs font-medium text-[#fafafa] [color-scheme:dark] transition hover:border-white/20 focus:border-[#B19EEF] focus:outline-none"
            >
              <option value="all">Semua Siswa ({rows.length})</option>
              {members.map((m) => (
                <option key={m.user_id} value={m.user_id}>
                  {m.full_name || m.email}
                </option>
              ))}
            </select>

            <div className={RB_SEG_TRACK}>
              {VIA_TABS.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setViaFilter(t.key)}
                  className={RB_SEG_ITEM(viaFilter === t.key)}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-neutral-500" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari siswa, opening, taktik, turnamen…"
              className={RB_SEARCH_INPUT}
            />
          </div>
        </div>

        <div className={RB_PANEL_BODY}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-left text-sm">
              <thead className="border-b border-white/[0.07] bg-[#111116]/60 font-mono text-[11px] uppercase tracking-wider text-neutral-400">
                <tr>
                  <th className="px-4 py-3 font-medium">Siswa &amp; Paket</th>
                  <th className="px-4 py-3 font-medium">Sesi &amp; Jadwal</th>
                  <th className="px-4 py-3 font-medium">Repertoar</th>
                  <th className="px-4 py-3 font-medium">Materi Pilar</th>
                  <th className="px-4 py-3 text-right font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {loading ? (
                  <RbTableSkeleton cols={5} rows={6} />
                ) : filtered.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-12 text-center text-sm text-neutral-500"
                    >
                      Belum ada catatan jurnal latihan. Klik{" "}
                      <strong className="text-neutral-300">
                        + Catat Pertemuan
                      </strong>{" "}
                      untuk mulai mencatat progres siswa.
                    </td>
                  </tr>
                ) : (
                  filtered.map((r) => {
                    const reps = normalizeRepertoire(r.repertoire);
                    const ga = normalizeGameAnalysis(r.game_analysis);
                    const activePillars = PILLAR_FIELDS.filter((pf) =>
                      hasPillarContent(normalizePillar(r[pf.key])),
                    );
                    const hasGame = hasGameAnalysisContent(ga);
                    const safeLink = isSafeHttpUrl(ga.link) ? ga.link : "";

                    return (
                      <tr
                        key={r.id}
                        className="align-top transition hover:bg-white/[0.025]"
                      >
                        <td className="px-4 py-3.5">
                          <div className="font-medium text-[#fafafa]">
                            {r.student_name ||
                              membersById[r.user_id]?.full_name ||
                              "Siswa"}
                          </div>
                          <div className="mt-0.5 text-[11px] text-neutral-400">
                            {r.package_label || "Sesi Latihan Umum"}
                          </div>
                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                            <span
                              className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-medium ${
                                r.package_status === "completed"
                                  ? "border border-emerald-400/30 bg-emerald-500/15 text-emerald-200"
                                  : "border border-[#B19EEF]/30 bg-[#B19EEF]/12 text-[#d8ccff]"
                              }`}
                            >
                              {r.package_status === "completed"
                                ? "Paket Selesai"
                                : "Berjalan"}
                            </span>
                            {r.booking_id && (
                              <span className="inline-flex rounded-full border border-sky-400/30 bg-sky-500/12 px-2 py-0.5 text-[10px] font-medium text-sky-200">
                                Dari Jadwal
                              </span>
                            )}
                            {!hasJournalMaterials(r) && (
                              <span className="inline-flex rounded-full border border-amber-400/30 bg-amber-500/12 px-2 py-0.5 text-[10px] font-medium text-amber-200">
                                Belum Diisi Materi
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="px-4 py-3.5 text-xs">
                          <div className="flex items-center gap-1.5">
                            <span className="rounded border border-[#B19EEF]/35 bg-[#B19EEF]/15 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#e9e0ff]">
                              #{r.session_number || "-"}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                                r.via === "Offline"
                                  ? "border border-amber-400/30 bg-amber-500/15 text-amber-200"
                                  : "border border-sky-400/30 bg-sky-500/15 text-sky-200"
                              }`}
                            >
                              {r.via}
                            </span>
                          </div>
                          <div className="mt-1.5 flex items-center gap-1 text-neutral-300">
                            <Calendar className="h-3 w-3 text-neutral-500" />
                            <span>{formatJournalDate(r.session_date)}</span>
                          </div>
                          {r.session_time && (
                            <div className="mt-0.5 flex items-center gap-1 font-mono text-[11px] text-neutral-400">
                              <Clock className="h-3 w-3" />
                              <span>{r.session_time}</span>
                            </div>
                          )}
                        </td>

                        <td className="max-w-xs px-4 py-3.5">
                          {reps.length === 0 ? (
                            <span className="text-xs text-neutral-600">-</span>
                          ) : (
                            <div className="flex flex-wrap gap-1.5">
                              {reps.slice(0, 4).map((rep, idx) => (
                                <span
                                  key={idx}
                                  className="inline-flex items-center gap-1 rounded-md border border-white/[0.08] bg-[#0a0a0e] px-2 py-0.5 text-[11px]"
                                >
                                  {rep.move && (
                                    <span className="font-mono text-[#B19EEF]">
                                      {rep.move}
                                    </span>
                                  )}
                                  <span className="text-[#fafafa]">
                                    {rep.opening}
                                  </span>
                                  {rep.side !== "-" && (
                                    <span
                                      className={`rounded px-1 font-mono text-[9px] ${
                                        rep.side === "White"
                                          ? "bg-white text-[#111116]"
                                          : "bg-white/[0.12] text-neutral-200"
                                      }`}
                                    >
                                      {rep.side === "White" ? "W" : "B"}
                                    </span>
                                  )}
                                </span>
                              ))}
                              {reps.length > 4 && (
                                <span className="font-mono text-[10px] text-neutral-500">
                                  +{reps.length - 4} lagi
                                </span>
                              )}
                            </div>
                          )}
                        </td>

                        <td className="max-w-xs px-4 py-3.5">
                          <div className="flex flex-wrap gap-1">
                            {activePillars.map((pf) => (
                              <span
                                key={pf.key}
                                className="rounded-full border border-white/[0.1] bg-white/[0.05] px-2 py-0.5 text-[10px] text-neutral-200"
                              >
                                {pf.label.split(" /")[0]}
                              </span>
                            ))}
                            {hasGame && (
                              <span className="inline-flex items-center gap-1 rounded-full border border-rose-400/30 bg-rose-500/12 px-2 py-0.5 text-[10px] text-rose-200">
                                <Trophy className="h-2.5 w-2.5" />
                                Analisa Game
                              </span>
                            )}
                            {safeLink && (
                              <a
                                href={safeLink}
                                target="_blank"
                                rel="noreferrer"
                                title="Buka link analisa"
                                className="inline-flex items-center gap-0.5 rounded-full border border-white/15 bg-white/[0.04] px-2 py-0.5 text-[10px] text-sky-300 hover:bg-white/10"
                              >
                                Link <ExternalLink className="h-2.5 w-2.5" />
                              </a>
                            )}
                          </div>
                          {(ga.tournament || r.coach_notes) && (
                            <p className="mt-1.5 line-clamp-1 text-[11px] text-neutral-400">
                              {ga.tournament || r.coach_notes}
                            </p>
                          )}
                        </td>

                        <td className="px-4 py-3.5">
                          <div className="flex justify-end gap-1.5">
                            <button
                              type="button"
                              title="Duplikat untuk sesi berikutnya"
                              onClick={() => openDuplicate(r)}
                              className={`${RB_SECONDARY_BTN} h-7 w-7 px-0`}
                            >
                              <Copy className="h-3.5 w-3.5 text-neutral-300" />
                            </button>
                            <button
                              type="button"
                              title="Edit"
                              onClick={() => openEdit(r)}
                              className={`${RB_SECONDARY_BTN} h-7 w-7 px-0`}
                            >
                              <Pencil className="h-3.5 w-3.5 text-[#B19EEF]" />
                            </button>
                            <button
                              type="button"
                              title="Hapus"
                              onClick={() => setDeleteTarget(r)}
                              className={`${RB_DANGER_BTN} h-7 w-7 px-0`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <RbConfirmModal
        open={!!deleteTarget}
        title="Hapus Catatan Latihan?"
        message={
          deleteTarget
            ? `Catatan pertemuan #${deleteTarget.session_number} milik "${deleteTarget.student_name}" (${formatJournalDate(deleteTarget.session_date)}) akan dihapus permanen.`
            : ""
        }
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmRemove}
      />

      {form && (
        <RbDrawer
          wide
          title={form.id ? "Edit Catatan Latihan" : "Catat Pertemuan Baru"}
          subtitle={
            form.id
              ? `ID #${form.id} · ${form.student_name}`
              : "Format mengikuti Jurnal Dziths Chess Course"
          }
          onClose={() => setForm(null)}
          onSubmit={save}
          saving={saving}
        >
          <RbSection title="Siswa & Detail Pertemuan">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <RbField label="Akun Siswa" required>
                <select
                  required
                  className={RB_INPUT}
                  value={form.user_id}
                  onChange={(e) => handleSelectStudent(e.target.value)}
                >
                  <option value="">-- Pilih Siswa --</option>
                  {members.map((m) => (
                    <option key={m.user_id} value={m.user_id}>
                      {m.full_name || m.email} ({m.email})
                    </option>
                  ))}
                </select>
              </RbField>

              <RbField label="Nama Tampilan Siswa" required>
                <input
                  required
                  className={RB_INPUT}
                  placeholder="mis. Zach"
                  value={form.student_name}
                  onChange={(e) => set("student_name", e.target.value)}
                />
              </RbField>

              <RbField label="Nama Paket" hint="Kelompokkan sesi per paket">
                <input
                  list="journal-packages"
                  className={RB_INPUT}
                  placeholder="mis. Paket 24x Pertemuan 1 Jam 30 Menit"
                  value={form.package_label}
                  onChange={(e) => set("package_label", e.target.value)}
                />
                <datalist id="journal-packages">
                  {packageSuggestions.map((pkg) => (
                    <option key={pkg} value={pkg} />
                  ))}
                </datalist>
              </RbField>

              <RbField label="Status Paket">
                <select
                  className={RB_INPUT}
                  value={form.package_status}
                  onChange={(e) => set("package_status", e.target.value)}
                >
                  <option value="active">Berjalan</option>
                  <option value="completed">Paket Selesai</option>
                </select>
              </RbField>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <RbField label="No. Sesi" hint="mis. 1 / 4 & 5">
                <input
                  className={`${RB_INPUT} font-mono`}
                  placeholder="1"
                  value={form.session_number}
                  onChange={(e) => set("session_number", e.target.value)}
                />
              </RbField>
              <RbField label="Tanggal" required>
                <input
                  required
                  type="date"
                  className={RB_INPUT}
                  value={form.session_date}
                  onChange={(e) => set("session_date", e.target.value)}
                />
              </RbField>
              <RbField label="Jam" hint="mis. 15:30 / 3:30 PM">
                <input
                  className={RB_INPUT}
                  placeholder="15:30"
                  value={form.session_time}
                  onChange={(e) => set("session_time", e.target.value)}
                />
              </RbField>
              <RbField label="Via">
                <select
                  className={RB_INPUT}
                  value={form.via}
                  onChange={(e) => set("via", e.target.value)}
                >
                  <option value="Online">Online</option>
                  <option value="Offline">Offline</option>
                </select>
              </RbField>
            </div>
          </RbSection>

          <JournalContentFields
            journal={form}
            onChange={(next) => setForm(next)}
          />

          <RbSection title="Catatan Coach">
            <RbField label="Catatan / PR untuk Siswa (Opsional)">
              <textarea
                rows={3}
                className={`${RB_INPUT} leading-relaxed`}
                placeholder="Pesan evaluasi atau tugas latihan untuk pertemuan berikutnya..."
                value={form.coach_notes}
                onChange={(e) => set("coach_notes", e.target.value)}
              />
            </RbField>
          </RbSection>
        </RbDrawer>
      )}
    </AdminLayout>
  );
};

export default AdminJournals;
