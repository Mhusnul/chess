export const EMPTY_REPERTOIRE_ITEM = {
  move: "",
  opening: "",
  side: "White",
  variation: "",
};

export const EMPTY_PILLAR = {
  topic: "",
  page: "",
  diagram: "",
};

export const EMPTY_GAME_ANALYSIS = {
  game: "",
  analysis: "",
  tournament: "",
  link: "",
};

export const normalizeRepertoire = (val, keepEmpty = false) => {
  if (!Array.isArray(val)) return keepEmpty ? [{ ...EMPTY_REPERTOIRE_ITEM }] : [];
  const mapped = val.map((item) => ({
    move: String(item?.move || "").trim(),
    opening: String(item?.opening || "").trim(),
    side:
      item?.side === "Black" || item?.side === "-" ? item.side : "White",
    variation: String(item?.variation || "").trim(),
  }));
  if (keepEmpty) {
    return mapped.length > 0 ? mapped : [{ ...EMPTY_REPERTOIRE_ITEM }];
  }
  return mapped.filter((r) => r.move || r.opening || r.variation);
};

export const normalizePillar = (val) => ({
  topic: String(val?.topic || "").trim(),
  page: String(val?.page || "").trim(),
  diagram: String(val?.diagram || "").trim(),
});

export const hasPillarContent = (pillar) =>
  Boolean(
    pillar &&
      (String(pillar.topic || "").trim() ||
        String(pillar.page || "").trim() ||
        String(pillar.diagram || "").trim()),
  );

export const normalizeGameAnalysis = (val) => ({
  game: String(val?.game || "").trim(),
  analysis: String(val?.analysis || "").trim(),
  tournament: String(val?.tournament || "").trim(),
  link: String(val?.link || "").trim(),
});

export const hasGameAnalysisContent = (ga) =>
  Boolean(
    ga &&
      (String(ga.game || "").trim() ||
        String(ga.analysis || "").trim() ||
        String(ga.tournament || "").trim() ||
        String(ga.link || "").trim()),
  );

export const hasJournalMaterials = (entry) => {
  if (!entry) return false;
  return (
    normalizeRepertoire(entry.repertoire).length > 0 ||
    hasPillarContent(normalizePillar(entry.fundamental)) ||
    hasPillarContent(normalizePillar(entry.strategy)) ||
    hasPillarContent(normalizePillar(entry.tactics)) ||
    hasPillarContent(normalizePillar(entry.endgame)) ||
    hasGameAnalysisContent(normalizeGameAnalysis(entry.game_analysis)) ||
    Boolean(String(entry.coach_notes || "").trim())
  );
};

export const isSafeHttpUrl = (url) => /^https?:\/\//i.test(String(url || "").trim());

export const formatJournalDate = (isoDate) => {
  if (!isoDate) return "-";
  const d = new Date(`${String(isoDate).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(d.getTime())) return String(isoDate);
  return d.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

export const computeJournalStats = (entries = []) => {
  let onlineCount = 0;
  let offlineCount = 0;
  let whiteCount = 0;
  let blackCount = 0;
  const studentSet = new Set();

  for (const row of entries) {
    if (row.via === "Offline") offlineCount += 1;
    else onlineCount += 1;
    if (row.user_id) studentSet.add(row.user_id);

    const reps = normalizeRepertoire(row.repertoire);
    for (const r of reps) {
      if (r.side === "White") whiteCount += 1;
      else if (r.side === "Black") blackCount += 1;
    }
  }

  return {
    totalSessions: entries.length,
    onlineCount,
    offlineCount,
    whiteCount,
    blackCount,
    uniqueStudents: studentSet.size,
  };
};

export const groupEntriesByPackage = (entries = []) => {
  const map = new Map();
  for (const entry of entries) {
    const label = String(entry.package_label || "").trim() || "Sesi Latihan Umum";
    if (!map.has(label)) {
      map.set(label, {
        label,
        status: entry.package_status === "completed" ? "completed" : "active",
        items: [],
      });
    }
    const group = map.get(label);
    if (entry.package_status === "completed") group.status = "completed";
    group.items.push(entry);
  }
  return Array.from(map.values());
};

const fmtPillarCsv = (pillar) => {
  const p = normalizePillar(pillar);
  if (!hasPillarContent(p)) return "";
  const parts = [];
  if (p.topic) parts.push(p.topic);
  if (p.page) parts.push(`Hal: ${p.page}`);
  if (p.diagram) parts.push(`Diag: ${p.diagram}`);
  return parts.join(" | ");
};

const fmtRepertoireCsv = (reps) =>
  normalizeRepertoire(reps)
    .map((r) =>
      [r.move, r.opening, r.side !== "-" ? `(${r.side})` : "", r.variation]
        .filter(Boolean)
        .join(" "),
    )
    .join(" ; ");

export const exportJournalCsv = (entries = [], filenamePrefix = "jurnal-latihan") => {
  if (!entries.length) return;
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;

  const headers = [
    "Siswa",
    "Paket",
    "Status Paket",
    "No",
    "Tanggal",
    "Jam",
    "Via",
    "Repertoar",
    "Fundamental",
    "Strategy",
    "Taktik",
    "Endgame",
    "Game",
    "Analisa Game",
    "Turnamen",
    "Link Analisa",
    "Catatan Coach",
  ];

  const rows = entries.map((e) => {
    const ga = normalizeGameAnalysis(e.game_analysis);
    return [
      e.student_name || "",
      e.package_label || "",
      e.package_status === "completed" ? "Selesai" : "Berjalan",
      e.session_number || "",
      e.session_date || "",
      e.session_time || "",
      e.via || "",
      fmtRepertoireCsv(e.repertoire),
      fmtPillarCsv(e.fundamental),
      fmtPillarCsv(e.strategy),
      fmtPillarCsv(e.tactics),
      fmtPillarCsv(e.endgame),
      ga.game,
      ga.analysis,
      ga.tournament,
      ga.link,
      e.coach_notes || "",
    ]
      .map(esc)
      .join(",");
  });

  const csv = "\uFEFF" + [headers.map(esc).join(","), ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${filenamePrefix}-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
};

export const entryMatchesSearch = (entry, rawQuery) => {
  const q = String(rawQuery || "").trim().toLowerCase();
  if (!q) return true;
  const reps = normalizeRepertoire(entry.repertoire)
    .map((r) => `${r.move} ${r.opening} ${r.side} ${r.variation}`)
    .join(" ");
  const f = normalizePillar(entry.fundamental);
  const s = normalizePillar(entry.strategy);
  const t = normalizePillar(entry.tactics);
  const eg = normalizePillar(entry.endgame);
  const ga = normalizeGameAnalysis(entry.game_analysis);
  const haystack = [
    entry.student_name,
    entry.package_label,
    entry.session_number,
    entry.session_date,
    entry.via,
    reps,
    f.topic,
    f.page,
    f.diagram,
    s.topic,
    s.page,
    s.diagram,
    t.topic,
    t.page,
    t.diagram,
    eg.topic,
    eg.page,
    eg.diagram,
    ga.game,
    ga.analysis,
    ga.tournament,
    entry.coach_notes,
  ]
    .join(" ")
    .toLowerCase();
  return haystack.includes(q);
};
