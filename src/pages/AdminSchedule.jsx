import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Calendar as CalendarIcon,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  ClipboardList,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Lock,
  MapPin,
  MessageCircle,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  Unlock,
  Video,
} from "lucide-react";
import AdminLayout from "../components/admin/AdminLayout";
import SpotlightCard from "../components/reactbits/SpotlightCard";
import CountUp from "../components/reactbits/CountUp";
import {
  AdminPageHeader,
  RB_ACCENT_BTN,
  RB_DANGER_BTN,
  RB_INPUT,
  RB_PANEL,
  RB_PANEL_BODY,
  RB_PANEL_HEAD,
  RB_PRIMARY_BTN,
  RB_SECONDARY_BTN,
  RB_SEG_ITEM,
  RB_SEG_TRACK,
  RbConfirmModal,
  RbDrawer,
  RbField,
  RbSection,
  RbToggle,
} from "../components/admin/FormKit";
import { supabase } from "../utils/supabase";
import JournalContentFields from "../components/admin/JournalContentFields";
import {
  EMPTY_GAME_ANALYSIS,
  EMPTY_PILLAR,
  EMPTY_REPERTOIRE_ITEM,
  hasJournalMaterials,
  normalizeGameAnalysis,
  normalizePillar,
  normalizeRepertoire,
} from "../utils/trainingJournal";
import {
  buildGoogleCalendarUrl,
  downloadIcsFile,
  formatDateId,
  formatTimeShort,
  getMonthGrid,
  toIsoDate,
} from "../utils/calendarSync";

const DAY_HEADERS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
const WEEKDAY_CHOICES = [
  { day: 1, label: "Sen" },
  { day: 2, label: "Sel" },
  { day: 3, label: "Rab" },
  { day: 4, label: "Kam" },
  { day: 5, label: "Jum" },
  { day: 6, label: "Sab" },
  { day: 0, label: "Min" },
];

const BOOKING_STATUS_OPTIONS = [
  {
    value: "scheduled",
    label: "Terjadwal",
    badge: "border-[#B19EEF]/40 bg-[#B19EEF]/15 text-[#e9e0ff]",
  },
  {
    value: "completed",
    label: "Selesai",
    badge: "border-emerald-400/35 bg-emerald-400/10 text-emerald-200",
  },
  {
    value: "cancelled",
    label: "Dibatalkan",
    badge: "border-white/10 bg-white/[0.04] text-neutral-400",
  },
];

const cleanPhone = (p = "") => {
  const d = String(p).replace(/\D/g, "");
  return d.startsWith("0") ? `62${d.slice(1)}` : d;
};

export default function AdminSchedule() {
  const todayStr = useMemo(() => toIsoDate(new Date()), []);
  const [calMonth, setCalMonth] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [selectedDate, setSelectedDate] = useState(() => toIsoDate(new Date()));

  const [slots, setSlots] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [journalsByBookingId, setJournalsByBookingId] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Google Calendar Feed Sync Config
  const [syncToken, setSyncToken] = useState("");
  const [copiedFeed, setCopiedFeed] = useState(false);
  const [resettingToken, setResettingToken] = useState(false);

  // Add / Edit Slot Drawer
  const [slotDrawer, setSlotDrawer] = useState(null);
  const [savingSlot, setSavingSlot] = useState(false);

  // Manage Booked Session Drawer
  const [bookingDrawer, setBookingDrawer] = useState(null);
  const [savingBooking, setSavingBooking] = useState(false);

  // Delete Slot Modal
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const feedUrl = useMemo(() => {
    const base = String(import.meta.env.VITE_SUPABASE_URL || "").replace(
      /\/+$/,
      "",
    );
    if (!base || !syncToken) return "";
    return `${base}/functions/v1/calendar-ics?token=${syncToken}`;
  }, [syncToken]);

  const loadConfig = useCallback(async () => {
    const { data, error: err } = await supabase
      .from("admin_calendar_config")
      .select("sync_token")
      .eq("id", 1)
      .maybeSingle();
    if (!err && data?.sync_token) {
      setSyncToken(data.sync_token);
    }
  }, []);

  const loadMonth = useCallback(async () => {
    setLoading(true);
    setError("");
    const first = new Date(calMonth.year, calMonth.month, 1);
    const last = new Date(calMonth.year, calMonth.month + 1, 0);
    const fromDate = toIsoDate(first);
    const toDate = toIsoDate(last);

    const { data: slotRows, error: slotErr } = await supabase
      .from("coach_slots")
      .select("*")
      .gte("slot_date", fromDate)
      .lte("slot_date", toDate)
      .order("slot_date", { ascending: true })
      .order("start_time", { ascending: true });

    if (slotErr) {
      setError(slotErr.message);
      setLoading(false);
      return;
    }

    const list = slotRows || [];
    setSlots(list);

    const slotIds = list.map((s) => s.id);
    if (slotIds.length > 0) {
      const { data: bookingRows, error: bookErr } = await supabase
        .from("class_bookings")
        .select("*")
        .in("slot_id", slotIds)
        .neq("status", "cancelled")
        .order("id", { ascending: true });
      if (bookErr) {
        setError(bookErr.message);
      } else {
        const bList = bookingRows || [];
        setBookings(bList);
        const bookingIds = bList.map((b) => b.id);
        if (bookingIds.length > 0) {
          const { data: jRows } = await supabase
            .from("training_journals")
            .select("*")
            .in("booking_id", bookingIds);
          const jMap = {};
          for (const jr of jRows || []) {
            if (jr.booking_id != null) jMap[jr.booking_id] = jr;
          }
          setJournalsByBookingId(jMap);
        } else {
          setJournalsByBookingId({});
        }
      }
    } else {
      setBookings([]);
      setJournalsByBookingId({});
    }
    setLoading(false);
  }, [calMonth]);

  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  useEffect(() => {
    loadMonth();
  }, [loadMonth]);

  const bookingBySlotId = useMemo(() => {
    const map = new Map();
    for (const b of bookings) {
      map.set(b.slot_id, b);
    }
    return map;
  }, [bookings]);

  const slotsByDate = useMemo(() => {
    const map = {};
    for (const s of slots) {
      if (!map[s.slot_date]) map[s.slot_date] = [];
      map[s.slot_date].push(s);
    }
    return map;
  }, [slots]);

  const openSlotsCount = useMemo(
    () =>
      slots.filter((s) => !s.is_blocked && !bookingBySlotId.has(s.id)).length,
    [slots, bookingBySlotId],
  );

  const monthCells = useMemo(
    () => getMonthGrid(calMonth.year, calMonth.month),
    [calMonth],
  );

  const monthLabel = useMemo(() => {
    const d = new Date(calMonth.year, calMonth.month, 1);
    return d.toLocaleDateString("id-ID", { month: "long", year: "numeric" });
  }, [calMonth]);

  const daySlots = slotsByDate[selectedDate] || [];

  const handleCopyFeed = async () => {
    if (!feedUrl) return;
    try {
      await navigator.clipboard.writeText(feedUrl);
      setCopiedFeed(true);
      setTimeout(() => setCopiedFeed(false), 2200);
    } catch {
      setError("Gagal menyalin link. Silakan salin manual.");
    }
  };

  const handleResetToken = async () => {
    setResettingToken(true);
    const nextToken = crypto.randomUUID().replace(/-/g, "");
    const { error: err } = await supabase
      .from("admin_calendar_config")
      .update({ sync_token: nextToken, updated_at: new Date().toISOString() })
      .eq("id", 1);
    setResettingToken(false);
    if (err) {
      setError(err.message);
      return;
    }
    setSyncToken(nextToken);
  };

  const openAddDrawer = (modeType = "single") => {
    setSlotDrawer({
      modeType,
      slot_date: selectedDate,
      start_time: "19:00",
      end_time: "20:00",
      mode: "online",
      location_or_link: "",
      notes: "",
      is_blocked: false,
      weeks: 4,
      days: [1, 3, 5],
    });
  };

  const openEditDrawer = (slot) => {
    setSlotDrawer({
      modeType: "single",
      id: slot.id,
      slot_date: slot.slot_date,
      start_time: formatTimeShort(slot.start_time),
      end_time: formatTimeShort(slot.end_time),
      mode: slot.mode || "online",
      location_or_link: slot.location_or_link || "",
      notes: slot.notes || "",
      is_blocked: Boolean(slot.is_blocked),
      weeks: 4,
      days: [1, 3, 5],
    });
  };

  const saveSlot = async (e) => {
    e.preventDefault();
    if (!slotDrawer) return;
    setError("");

    if (slotDrawer.end_time <= slotDrawer.start_time) {
      setError("Jam selesai harus lebih besar dari jam mulai.");
      return;
    }

    setSavingSlot(true);

    if (slotDrawer.id) {
      const payload = {
        slot_date: slotDrawer.slot_date,
        start_time: slotDrawer.start_time,
        end_time: slotDrawer.end_time,
        mode: slotDrawer.mode,
        location_or_link: slotDrawer.location_or_link.trim(),
        notes: slotDrawer.notes.trim(),
        is_blocked: Boolean(slotDrawer.is_blocked),
        updated_at: new Date().toISOString(),
      };
      const { error: err } = await supabase
        .from("coach_slots")
        .update(payload)
        .eq("id", slotDrawer.id);
      setSavingSlot(false);
      if (err) return setError(err.message);
      setSlotDrawer(null);
      loadMonth();
      return;
    }

    if (slotDrawer.modeType === "single") {
      const payload = {
        slot_date: slotDrawer.slot_date,
        start_time: slotDrawer.start_time,
        end_time: slotDrawer.end_time,
        mode: slotDrawer.mode,
        location_or_link: slotDrawer.location_or_link.trim(),
        notes: slotDrawer.notes.trim(),
        is_blocked: Boolean(slotDrawer.is_blocked),
      };
      const { error: err } = await supabase
        .from("coach_slots")
        .insert(payload);
      setSavingSlot(false);
      if (err) return setError(err.message);
      setSelectedDate(slotDrawer.slot_date);
      setSlotDrawer(null);
      loadMonth();
      return;
    }

    // Bulk weekly generation
    const pickedDays = new Set(slotDrawer.days || []);
    if (pickedDays.size === 0) {
      setSavingSlot(false);
      return setError("Pilih minimal 1 hari untuk generator slot mingguan.");
    }

    const weeks = Math.min(8, Math.max(1, Number(slotDrawer.weeks) || 1));
    const startDt = new Date(`${slotDrawer.slot_date}T00:00:00`);
    const rowsToInsert = [];

    for (let offset = 0; offset < weeks * 7; offset++) {
      const d = new Date(startDt);
      d.setDate(startDt.getDate() + offset);
      if (!pickedDays.has(d.getDay())) continue;
      rowsToInsert.push({
        slot_date: toIsoDate(d),
        start_time: slotDrawer.start_time,
        end_time: slotDrawer.end_time,
        mode: slotDrawer.mode,
        location_or_link: slotDrawer.location_or_link.trim(),
        notes: slotDrawer.notes.trim(),
        is_blocked: false,
      });
    }

    if (rowsToInsert.length === 0) {
      setSavingSlot(false);
      return setError("Tidak ada tanggal yang cocok dengan pilihan hari.");
    }

    const { error: err } = await supabase.from("coach_slots").upsert(rowsToInsert, {
      onConflict: "slot_date,start_time,end_time",
      ignoreDuplicates: true,
    });
    setSavingSlot(false);
    if (err) return setError(err.message);
    setSlotDrawer(null);
    loadMonth();
  };

  const toggleBlockSlot = async (slot) => {
    const { error: err } = await supabase
      .from("coach_slots")
      .update({
        is_blocked: !slot.is_blocked,
        updated_at: new Date().toISOString(),
      })
      .eq("id", slot.id);
    if (err) return setError(err.message);
    loadMonth();
  };

  const confirmDeleteSlot = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const { error: err } = await supabase
      .from("coach_slots")
      .delete()
      .eq("id", deleteTarget.id);
    setDeleting(false);
    setDeleteTarget(null);
    if (err) return setError(err.message);
    loadMonth();
  };

  const openBookingDrawer = (booked, slot, overrideStatus = null) => {
    const existing = journalsByBookingId[booked.id] || null;
    setBookingDrawer({
      id: booked.id,
      user_id: booked.user_id,
      student_name: booked.student_name,
      course_title: booked.course_title,
      status: overrideStatus || booked.status,
      meeting_link: booked.meeting_link || slot.location_or_link || "",
      coach_notes: booked.coach_notes || existing?.coach_notes || "",
      slot,
      journal: {
        id: existing?.id || null,
        package_label: existing?.package_label || booked.course_title || "",
        package_status:
          existing?.package_status === "completed" ? "completed" : "active",
        session_number: existing?.session_number || "",
        repertoire: existing
          ? normalizeRepertoire(existing.repertoire, true)
          : [{ ...EMPTY_REPERTOIRE_ITEM }],
        fundamental: existing
          ? normalizePillar(existing.fundamental)
          : { ...EMPTY_PILLAR },
        strategy: existing
          ? normalizePillar(existing.strategy)
          : { ...EMPTY_PILLAR },
        tactics: existing
          ? normalizePillar(existing.tactics)
          : { ...EMPTY_PILLAR },
        endgame: existing
          ? normalizePillar(existing.endgame)
          : { ...EMPTY_PILLAR },
        game_analysis: existing
          ? normalizeGameAnalysis(existing.game_analysis)
          : { ...EMPTY_GAME_ANALYSIS },
      },
    });
  };

  const saveBookingDetail = async (e) => {
    e.preventDefault();
    if (!bookingDrawer) return;
    setSavingBooking(true);
    setError("");

    const trimmedNotes = (bookingDrawer.coach_notes || "").trim();
    const { error: err } = await supabase
      .from("class_bookings")
      .update({
        status: bookingDrawer.status,
        meeting_link: (bookingDrawer.meeting_link || "").trim(),
        coach_notes: trimmedNotes,
        updated_at: new Date().toISOString(),
      })
      .eq("id", bookingDrawer.id);

    if (err) {
      setSavingBooking(false);
      return setError(err.message);
    }

    // Sinkronkan detail materi ke training_journals saat Selesai (atau jika sudah ada jurnal tertaut)
    const shouldSyncJournal =
      bookingDrawer.status === "completed" || Boolean(bookingDrawer.journal?.id);

    if (shouldSyncJournal) {
      const j = bookingDrawer.journal || {};
      const jPayload = {
        booking_id: bookingDrawer.id,
        user_id: bookingDrawer.user_id,
        student_name: (bookingDrawer.student_name || "").trim() || "Siswa",
        package_label:
          (j.package_label || bookingDrawer.course_title || "").trim() ||
          "Kelas Catur",
        package_status:
          j.package_status === "completed" ? "completed" : "active",
        session_date: bookingDrawer.slot?.slot_date || todayStr,
        session_time: bookingDrawer.slot?.start_time
          ? formatTimeShort(bookingDrawer.slot.start_time)
          : "",
        via: bookingDrawer.slot?.mode === "offline" ? "Offline" : "Online",
        repertoire: normalizeRepertoire(j.repertoire, false),
        fundamental: normalizePillar(j.fundamental),
        strategy: normalizePillar(j.strategy),
        tactics: normalizePillar(j.tactics),
        endgame: normalizePillar(j.endgame),
        game_analysis: normalizeGameAnalysis(j.game_analysis),
        coach_notes: trimmedNotes,
        updated_at: new Date().toISOString(),
      };
      if (String(j.session_number || "").trim()) {
        jPayload.session_number = String(j.session_number).trim();
      }

      const { data: existingRow } = await supabase
        .from("training_journals")
        .select("id")
        .eq("booking_id", bookingDrawer.id)
        .maybeSingle();

      const { error: jErr } = existingRow?.id
        ? await supabase
            .from("training_journals")
            .update(jPayload)
            .eq("id", existingRow.id)
        : await supabase.from("training_journals").insert({
            ...jPayload,
            session_number: jPayload.session_number || "1",
          });

      if (jErr) {
        setSavingBooking(false);
        return setError("Status tersimpan, tapi jurnal gagal disinkronkan: " + jErr.message);
      }
    }

    setSavingBooking(false);
    setBookingDrawer(null);
    loadMonth();
  };

  const exportMonthIcs = () => {
    const slotMap = new Map(slots.map((s) => [s.id, s]));
    const events = bookings
      .filter((b) => slotMap.has(b.slot_id))
      .map((b) => {
        const s = slotMap.get(b.slot_id);
        return {
          uid: `booking-${b.id}`,
          title: `[Dziths Chess] ${b.course_title} - ${b.student_name || "Murid"}`,
          date: s.slot_date,
          startTime: s.start_time,
          endTime: s.end_time,
          location: b.meeting_link || s.location_or_link || "Online",
          description: [
            `Murid: ${b.student_name || "-"}`,
            `WA: ${b.student_phone || "-"}`,
            b.student_notes ? `Catatan Murid: ${b.student_notes}` : "",
            b.coach_notes ? `Catatan Coach: ${b.coach_notes}` : "",
          ]
            .filter(Boolean)
            .join("\n"),
        };
      });
    downloadIcsFile(
      events,
      `dziths-jadwal-${calMonth.year}-${String(calMonth.month + 1).padStart(2, "0")}.ics`,
    );
  };

  return (
    <AdminLayout>
      <AdminPageHeader
        eyebrow="Manajemen Jadwal Pelatih"
        icon={CalendarDays}
        title="Jadwal Ngajar & Kalender"
        subtitle="Kelola slot ketersediaan pelatih, pantau booking murid, dan sinkronkan ke Google Calendar."
        actions={
          <>
            <button
              type="button"
              disabled={bookings.length === 0}
              onClick={exportMonthIcs}
              className={`${RB_SECONDARY_BTN} h-9`}
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export .ics Bulan Ini</span>
            </button>
            <button
              type="button"
              onClick={() => openAddDrawer("bulk")}
              className={`${RB_SECONDARY_BTN} h-9`}
            >
              <CalendarIcon className="h-3.5 w-3.5 text-[#B19EEF]" />
              <span>Generate Mingguan</span>
            </button>
            <button
              type="button"
              onClick={() => openAddDrawer("single")}
              className={`${RB_PRIMARY_BTN} h-9 px-4`}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Tambah Slot</span>
            </button>
          </>
        }
      />

      {/* 3-Column KPI Strip */}
      <SpotlightCard
        spotlightColor="rgba(177, 158, 239, 0.14)"
        className="mb-5 rounded-2xl border-white/[0.09] bg-[#111116]"
      >
        <div className="relative z-10 grid grid-cols-1 divide-y divide-white/[0.07] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="p-4 sm:p-5">
            <span className="text-xs text-neutral-400">
              Total Slot ({monthLabel})
            </span>
            <p className="mt-1.5 font-instrument-serif text-3xl tabular-nums text-[#fafafa]">
              <CountUp to={slots.length} duration={0.7} />
            </p>
          </div>
          <div className="p-4 sm:p-5">
            <span className="text-xs text-neutral-400">Sesi Terbooking</span>
            <p className="mt-1.5 font-instrument-serif text-3xl tabular-nums text-[#B19EEF]">
              <CountUp to={bookings.length} duration={0.7} />
            </p>
          </div>
          <div className="p-4 sm:p-5">
            <span className="text-xs text-neutral-400">Slot Tersedia</span>
            <p className="mt-1.5 font-instrument-serif text-3xl tabular-nums text-emerald-300">
              <CountUp to={openSlotsCount} duration={0.7} />
            </p>
          </div>
        </div>
      </SpotlightCard>

      {/* Google Calendar Sync Nested Panel */}
      <section className={`${RB_PANEL} mb-5`}>
        <div className={RB_PANEL_HEAD}>
          <div className="flex items-center gap-2">
            <CalendarIcon className="h-4 w-4 text-[#B19EEF]" />
            <h2 className="text-sm font-medium text-[#fafafa]">
              Sinkronisasi Otomatis Google Calendar (Feed iCal Live)
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!feedUrl}
              onClick={handleCopyFeed}
              className={`${RB_PRIMARY_BTN} h-8`}
            >
              {copiedFeed ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  <span>URL Tersalin!</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Salin URL Feed</span>
                </>
              )}
            </button>
            <button
              type="button"
              disabled={resettingToken}
              onClick={handleResetToken}
              className={`${RB_SECONDARY_BTN} h-8`}
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${resettingToken ? "animate-spin" : ""}`}
              />
              <span>Reset Token</span>
            </button>
          </div>
        </div>

        <div className={`${RB_PANEL_BODY} gap-3 p-4 sm:p-5`}>
          <p className="text-xs leading-relaxed text-neutral-400">
            Tempel URL feed ini ke Google Calendar (
            <em className="text-neutral-200">Other calendars → + → From URL</em>)
            agar setiap booking murid yang terjadwal otomatis tersinkron ke
            kalender pribadi Coach.
          </p>
          {feedUrl && (
            <div className="break-all rounded-lg border border-white/[0.08] bg-[#14141c] px-3.5 py-2.5 font-mono text-[11px] text-[#d8ccff]">
              {feedUrl}
            </div>
          )}
        </div>
      </section>

      {error && (
        <div className="mb-4 rounded-xl border border-red-400/35 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {error}
        </div>
      )}

      {/* Split Monthly Calendar & Daily Agenda (React Bits Pro scheduling-1) */}
      <section className={RB_PANEL}>
        <div className={RB_PANEL_HEAD}>
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="font-instrument-serif text-2xl capitalize text-[#fafafa]">
              {monthLabel}
            </h2>
            <div className="hidden items-center gap-3 text-[11px] text-neutral-400 md:flex">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#B19EEF]" />
                Terbooking
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                Tersedia
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-neutral-600" />
                Diblokir
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Bulan sebelumnya"
              onClick={() =>
                setCalMonth((m) =>
                  m.month === 0
                    ? { year: m.year - 1, month: 11 }
                    : { year: m.year, month: m.month - 1 },
                )
              }
              className={`${RB_SECONDARY_BTN} h-8 w-8 px-0`}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                const now = new Date();
                setCalMonth({ year: now.getFullYear(), month: now.getMonth() });
                setSelectedDate(toIsoDate(now));
              }}
              className={`${RB_SECONDARY_BTN} h-8`}
            >
              Hari Ini
            </button>
            <button
              type="button"
              aria-label="Bulan berikutnya"
              onClick={() =>
                setCalMonth((m) =>
                  m.month === 11
                    ? { year: m.year + 1, month: 0 }
                    : { year: m.year, month: m.month + 1 },
                )
              }
              className={`${RB_SECONDARY_BTN} h-8 w-8 px-0`}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className={RB_PANEL_BODY}>
          <div className="grid grid-cols-1 divide-y divide-white/[0.07] lg:grid-cols-[410px_1fr] lg:divide-x lg:divide-y-0">
            {/* Left Calendar Grid */}
            <div className="p-4 sm:p-5">
              <div className="grid grid-cols-7 gap-1 text-center font-mono text-[10px] uppercase text-neutral-500">
                {DAY_HEADERS.map((d) => (
                  <div key={d} className="py-1.5">
                    {d}
                  </div>
                ))}
              </div>

              <div className="mt-1 grid grid-cols-7 gap-1">
                {monthCells.map((dateStr, idx) => {
                  if (!dateStr) {
                    return <div key={`empty-${idx}`} className="h-14" />;
                  }
                  const dayNum = Number(dateStr.slice(8, 10));
                  const list = slotsByDate[dateStr] || [];
                  let bookedCount = 0;
                  let openCount = 0;
                  for (const s of list) {
                    if (bookingBySlotId.has(s.id)) bookedCount++;
                    else if (!s.is_blocked) openCount++;
                  }
                  const isSelected = dateStr === selectedDate;
                  const isToday = dateStr === todayStr;

                  return (
                    <button
                      key={dateStr}
                      type="button"
                      onClick={() => setSelectedDate(dateStr)}
                      className={`relative flex h-14 cursor-pointer flex-col items-center justify-center rounded-lg border p-1 text-xs transition ${
                        isSelected
                          ? "border-[#B19EEF] bg-[#B19EEF]/18 text-white shadow-[0_0_16px_-4px_rgba(177,158,239,0.5)]"
                          : "border-white/[0.06] bg-white/[0.02] text-neutral-200 hover:border-white/20 hover:bg-white/[0.05]"
                      }`}
                    >
                      {isToday && (
                        <span
                          aria-hidden="true"
                          className="absolute right-1.5 top-1.5 h-1 w-1 rounded-full bg-[#B19EEF]"
                        />
                      )}
                      <span
                        className={`font-medium tabular-nums ${
                          isToday && !isSelected ? "text-[#B19EEF]" : ""
                        }`}
                      >
                        {dayNum}
                      </span>
                      {(bookedCount > 0 || openCount > 0) && (
                        <div className="mt-1 flex items-center gap-1 font-mono text-[9px] font-medium">
                          {bookedCount > 0 && (
                            <span className="rounded bg-[#B19EEF]/25 px-1 text-[#e9e0ff]">
                              {bookedCount}s
                            </span>
                          )}
                          {openCount > 0 && (
                            <span className="rounded bg-emerald-400/20 px-1 text-emerald-300">
                              {openCount}
                            </span>
                          )}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Daily Slots & Bookings */}
            <div className="flex min-w-0 flex-col">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] px-4 py-3.5 sm:px-5">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[#B19EEF]">
                    Agenda Tanggal
                  </p>
                  <h3 className="mt-0.5 font-instrument-serif text-2xl text-[#fafafa]">
                    {formatDateId(selectedDate)}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => openAddDrawer("single")}
                  className={`${RB_PRIMARY_BTN} h-8`}
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Slot Baru</span>
                </button>
              </div>

              {loading ? (
                <div className="space-y-2 p-4 sm:p-5">
                  <div className="h-20 animate-pulse rounded-lg bg-white/[0.04]" />
                  <div className="h-20 animate-pulse rounded-lg bg-white/[0.04]" />
                </div>
              ) : daySlots.length === 0 ? (
                <div className="flex flex-1 flex-col items-center justify-center px-6 py-14 text-center">
                  <Clock className="mb-2 h-6 w-6 text-neutral-600" />
                  <p className="text-sm text-neutral-400">
                    Belum ada slot pada tanggal ini.
                  </p>
                  <p className="mt-1 text-xs text-neutral-500">
                    Klik <strong className="text-neutral-300">Slot Baru</strong>{" "}
                    atau{" "}
                    <strong className="text-neutral-300">
                      Generate Mingguan
                    </strong>{" "}
                    untuk membuka jadwal ngajar.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-white/[0.06]">
                  {daySlots.map((slot) => {
                    const booked = bookingBySlotId.get(slot.id);
                    const statusInfo = booked
                      ? BOOKING_STATUS_OPTIONS.find(
                          (o) => o.value === booked.status,
                        )
                      : null;
                    const gcalUrl = booked
                      ? buildGoogleCalendarUrl({
                          title: `[Dziths Chess] ${booked.course_title} - ${booked.student_name || "Murid"}`,
                          date: slot.slot_date,
                          startTime: slot.start_time,
                          endTime: slot.end_time,
                          location:
                            booked.meeting_link ||
                            slot.location_or_link ||
                            "Online",
                          description: [
                            `Murid: ${booked.student_name || "-"}`,
                            `WA: ${booked.student_phone || "-"}`,
                            booked.student_notes
                              ? `Catatan Murid: ${booked.student_notes}`
                              : "",
                          ]
                            .filter(Boolean)
                            .join("\n"),
                        })
                      : null;

                    return (
                      <div
                        key={slot.id}
                        className={`p-4 transition-colors sm:px-5 ${
                          booked
                            ? "bg-[#151421]/60 hover:bg-[#191728]"
                            : slot.is_blocked
                              ? "opacity-65 hover:bg-white/[0.02]"
                              : "hover:bg-white/[0.025]"
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1.5 font-mono text-sm font-semibold tabular-nums text-[#fafafa]">
                              <Clock className="h-3.5 w-3.5 text-[#B19EEF]" />
                              {formatTimeShort(slot.start_time)} –{" "}
                              {formatTimeShort(slot.end_time)} WIB
                            </span>
                            <span className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] font-medium uppercase text-neutral-300">
                              {slot.mode === "offline" ? (
                                <MapPin className="h-3 w-3 text-[#B19EEF]" />
                              ) : (
                                <Video className="h-3 w-3 text-[#B19EEF]" />
                              )}
                              {slot.mode === "offline" ? "Tatap Muka" : "Online"}
                            </span>
                          </div>

                          {booked ? (
                            <span
                              className={`rounded-full border px-2.5 py-0.5 text-[10px] font-medium ${
                                statusInfo?.badge ||
                                "border-[#B19EEF]/40 bg-[#B19EEF]/15 text-[#e9e0ff]"
                              }`}
                            >
                              {statusInfo?.label || "Terjadwal"}
                            </span>
                          ) : slot.is_blocked ? (
                            <span className="rounded-full border border-white/10 bg-white/[0.05] px-2.5 py-0.5 text-[10px] font-medium text-neutral-400">
                              Diblokir
                            </span>
                          ) : (
                            <span className="rounded-full border border-emerald-400/35 bg-emerald-400/10 px-2.5 py-0.5 text-[10px] font-medium text-emerald-200">
                              Tersedia
                            </span>
                          )}
                        </div>

                        {booked ? (
                          <div className="mt-3 space-y-2.5 border-t border-white/[0.07] pt-3 text-xs">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <p className="font-semibold text-[#fafafa]">
                                  {booked.student_name || "Murid"} ·{" "}
                                  <span className="capitalize text-[#d8ccff]">
                                    {booked.course_title}
                                  </span>
                                </p>
                                {booked.student_notes && (
                                  <p className="mt-0.5 text-neutral-400">
                                    Catatan murid: {booked.student_notes}
                                  </p>
                                )}
                              </div>
                              {booked.student_phone && (
                                <a
                                  href={`https://wa.me/${cleanPhone(booked.student_phone)}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 rounded-md border border-emerald-400/25 bg-emerald-400/10 px-2.5 py-1 font-mono text-[11px] font-medium text-emerald-200 hover:bg-emerald-400/20"
                                >
                                  <MessageCircle className="h-3 w-3" />
                                  {booked.student_phone}
                                </a>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              {gcalUrl && (
                                <a
                                  href={gcalUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className={`${RB_ACCENT_BTN} h-7 px-2.5 text-[11px]`}
                                >
                                  <span>+ Google Calendar</span>
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              )}
                              {(() => {
                                const linkedJournal =
                                  journalsByBookingId[booked.id];
                                const filled =
                                  hasJournalMaterials(linkedJournal);
                                if (filled) {
                                  return (
                                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-medium text-emerald-200">
                                      <ClipboardCheck className="h-3 w-3" />
                                      Jurnal Tercatat
                                    </span>
                                  );
                                }
                                if (booked.status === "completed") {
                                  return (
                                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-medium text-amber-200">
                                      <ClipboardList className="h-3 w-3" />
                                      Perlu Isi Materi
                                    </span>
                                  );
                                }
                                return null;
                              })()}
                              <div className="ml-auto flex flex-wrap items-center gap-1.5">
                                {booked.status === "scheduled" ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      openBookingDrawer(
                                        booked,
                                        slot,
                                        "completed",
                                      )
                                    }
                                    className={`${RB_SECONDARY_BTN} h-7 border-emerald-400/30 bg-emerald-500/10 px-2.5 text-[11px] text-emerald-200 hover:bg-emerald-500/20`}
                                  >
                                    <ClipboardCheck className="h-3 w-3" />
                                    <span>Selesai &amp; Catat</span>
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      openBookingDrawer(booked, slot)
                                    }
                                    className={`${RB_SECONDARY_BTN} h-7 px-2.5 text-[11px]`}
                                  >
                                    <ClipboardList className="h-3 w-3 text-[#B19EEF]" />
                                    <span>Isi / Edit Jurnal</span>
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => openBookingDrawer(booked, slot)}
                                  className={`${RB_PRIMARY_BTN} h-7 px-3 text-[11px]`}
                                >
                                  <Pencil className="h-3 w-3" />
                                  <span>Kelola Sesi</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="mt-2.5 flex items-center justify-between gap-2 text-xs text-neutral-400">
                            <span className="truncate">
                              {slot.location_or_link ||
                                slot.notes ||
                                "Siap dibooking murid"}
                            </span>
                            <div className="flex shrink-0 items-center gap-1">
                              <button
                                type="button"
                                title={
                                  slot.is_blocked ? "Buka slot" : "Blokir slot"
                                }
                                onClick={() => toggleBlockSlot(slot)}
                                className={`${RB_SECONDARY_BTN} h-7 w-7 px-0`}
                              >
                                {slot.is_blocked ? (
                                  <Unlock className="h-3.5 w-3.5 text-emerald-300" />
                                ) : (
                                  <Lock className="h-3.5 w-3.5" />
                                )}
                              </button>
                              <button
                                type="button"
                                title="Edit"
                                onClick={() => openEditDrawer(slot)}
                                className={`${RB_SECONDARY_BTN} h-7 w-7 px-0`}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                title="Hapus"
                                onClick={() => setDeleteTarget(slot)}
                                className={`${RB_DANGER_BTN} h-7 w-7 px-0`}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Add / Edit Slot Drawer */}
      {slotDrawer && (
        <RbDrawer
          title={
            slotDrawer.id
              ? "Edit Slot Jadwal"
              : slotDrawer.modeType === "bulk"
                ? "Generate Slot Mingguan"
                : "Tambah Slot Jadwal"
          }
          subtitle={
            slotDrawer.modeType === "bulk"
              ? "Buat slot rutin sekaligus untuk beberapa minggu ke depan"
              : `Tanggal ${formatDateId(slotDrawer.slot_date)}`
          }
          onClose={() => setSlotDrawer(null)}
          onSubmit={saveSlot}
          saving={savingSlot}
        >
          {!slotDrawer.id && (
            <div className={`${RB_SEG_TRACK} w-full`}>
              <button
                type="button"
                onClick={() =>
                  setSlotDrawer((s) => ({ ...s, modeType: "single" }))
                }
                className={`${RB_SEG_ITEM(slotDrawer.modeType === "single")} flex-1 justify-center py-2`}
              >
                1 Slot Tanggal
              </button>
              <button
                type="button"
                onClick={() =>
                  setSlotDrawer((s) => ({ ...s, modeType: "bulk" }))
                }
                className={`${RB_SEG_ITEM(slotDrawer.modeType === "bulk")} flex-1 justify-center py-2`}
              >
                Generate Mingguan
              </button>
            </div>
          )}

          <RbSection title="Waktu Pelatihan">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <RbField
                label={
                  slotDrawer.modeType === "bulk" ? "Mulai Tanggal" : "Tanggal"
                }
                required
              >
                <input
                  type="date"
                  required
                  className={RB_INPUT}
                  value={slotDrawer.slot_date}
                  onChange={(e) =>
                    setSlotDrawer((s) => ({ ...s, slot_date: e.target.value }))
                  }
                />
              </RbField>
              {slotDrawer.modeType === "bulk" && (
                <RbField label="Durasi Generate (Minggu)" hint="Maks 8 minggu">
                  <input
                    type="number"
                    min="1"
                    max="8"
                    className={RB_INPUT}
                    value={slotDrawer.weeks}
                    onChange={(e) =>
                      setSlotDrawer((s) => ({ ...s, weeks: e.target.value }))
                    }
                  />
                </RbField>
              )}
            </div>

            {slotDrawer.modeType === "bulk" && (
              <div>
                <p className="mb-2 text-xs font-medium text-neutral-300">
                  Pilih Hari Mengajar
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {WEEKDAY_CHOICES.map((w) => {
                    const active = slotDrawer.days.includes(w.day);
                    return (
                      <button
                        type="button"
                        key={w.day}
                        onClick={() =>
                          setSlotDrawer((s) => ({
                            ...s,
                            days: active
                              ? s.days.filter((d) => d !== w.day)
                              : [...s.days, w.day],
                          }))
                        }
                        className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                          active
                            ? "border-[#B19EEF]/50 bg-[#1e1c2e] text-[#fafafa] ring-1 ring-[#B19EEF]/35"
                            : "border-white/[0.1] bg-[#0a0a0e] text-neutral-400 hover:text-white"
                        }`}
                      >
                        {w.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <RbField label="Jam Mulai (WIB)" required>
                <input
                  type="time"
                  required
                  className={RB_INPUT}
                  value={slotDrawer.start_time}
                  onChange={(e) =>
                    setSlotDrawer((s) => ({ ...s, start_time: e.target.value }))
                  }
                />
              </RbField>
              <RbField label="Jam Selesai (WIB)" required>
                <input
                  type="time"
                  required
                  className={RB_INPUT}
                  value={slotDrawer.end_time}
                  onChange={(e) =>
                    setSlotDrawer((s) => ({ ...s, end_time: e.target.value }))
                  }
                />
              </RbField>
            </div>
          </RbSection>

          <RbSection title="Detail Pertemuan">
            <RbField label="Mode Kelas">
              <select
                className={RB_INPUT}
                value={slotDrawer.mode}
                onChange={(e) =>
                  setSlotDrawer((s) => ({ ...s, mode: e.target.value }))
                }
              >
                <option value="online">Online (Zoom / Google Meet)</option>
                <option value="offline">Tatap Muka (Offline)</option>
              </select>
            </RbField>
            <RbField label="Link Meeting / Lokasi" hint="Opsional">
              <input
                className={RB_INPUT}
                placeholder="https://meet.google.com/... atau lokasi tatap muka"
                value={slotDrawer.location_or_link}
                onChange={(e) =>
                  setSlotDrawer((s) => ({
                    ...s,
                    location_or_link: e.target.value,
                  }))
                }
              />
            </RbField>
            <RbField label="Catatan Slot" hint="Opsional">
              <input
                className={RB_INPUT}
                placeholder="mis. Khusus private atau evaluasi turnamen"
                value={slotDrawer.notes}
                onChange={(e) =>
                  setSlotDrawer((s) => ({ ...s, notes: e.target.value }))
                }
              />
            </RbField>
            {slotDrawer.modeType === "single" && (
              <RbToggle
                checked={slotDrawer.is_blocked}
                onChange={(v) =>
                  setSlotDrawer((s) => ({ ...s, is_blocked: v }))
                }
                label="Blokir slot sementara"
                description="Murid tidak dapat melihat atau memilih slot ini"
              />
            )}
          </RbSection>
        </RbDrawer>
      )}

      {/* Manage Booked Session Drawer */}
      {bookingDrawer && (
        <RbDrawer
          wide
          title="Kelola Sesi & Jurnal Latihan"
          subtitle={`${bookingDrawer.student_name || "Murid"} · ${bookingDrawer.course_title}`}
          onClose={() => setBookingDrawer(null)}
          onSubmit={saveBookingDetail}
          saving={savingBooking}
          submitLabel={
            bookingDrawer.status === "completed"
              ? "Simpan Sesi & Jurnal"
              : "Simpan Perubahan"
          }
        >
          <RbSection title="Status Sesi">
            <div className="grid grid-cols-3 gap-2">
              {BOOKING_STATUS_OPTIONS.map((opt) => (
                <button
                  type="button"
                  key={opt.value}
                  onClick={() =>
                    setBookingDrawer((b) => ({ ...b, status: opt.value }))
                  }
                  className={`cursor-pointer rounded-xl border px-3 py-2.5 text-xs font-medium transition ${
                    bookingDrawer.status === opt.value
                      ? "border-[#B19EEF]/50 bg-[#1e1c2e] text-[#fafafa] ring-1 ring-[#B19EEF]/35"
                      : "border-white/[0.08] bg-[#0a0a0e] text-neutral-400 hover:border-white/20 hover:text-neutral-200"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            {bookingDrawer.status === "completed" && (
              <p className="rounded-xl border border-emerald-400/25 bg-emerald-500/[0.07] px-3.5 py-2.5 text-xs text-emerald-200">
                Status <strong>Selesai</strong> otomatis membuat &amp; menyambungkan
                catatan ke <strong>Jurnal Latihan</strong> di CMS dan akun murid.
              </p>
            )}
          </RbSection>

          <RbSection title="Link Meeting & Catatan Pelatih">
            <RbField label="Link Zoom / Google Meet / Lokasi">
              <input
                className={RB_INPUT}
                placeholder="https://meet.google.com/..."
                value={bookingDrawer.meeting_link}
                onChange={(e) =>
                  setBookingDrawer((b) => ({
                    ...b,
                    meeting_link: e.target.value,
                  }))
                }
              />
            </RbField>
            <RbField
              label="Catatan / PR Coach untuk Murid"
              hint="Tampil di Jadwal & Jurnal Latihan murid"
            >
              <textarea
                rows={3}
                className={RB_INPUT}
                placeholder="PR taktik, evaluasi singkat, atau target pertemuan berikutnya..."
                value={bookingDrawer.coach_notes}
                onChange={(e) =>
                  setBookingDrawer((b) => ({
                    ...b,
                    coach_notes: e.target.value,
                  }))
                }
              />
            </RbField>
          </RbSection>

          {(bookingDrawer.status === "completed" ||
            bookingDrawer.journal?.id) && (
            <>
              <RbSection title="Identitas Jurnal Pertemuan">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <RbField label="No. Sesi" hint="Kosong = otomatis">
                    <input
                      className={`${RB_INPUT} font-mono`}
                      placeholder="otomatis"
                      value={bookingDrawer.journal?.session_number || ""}
                      onChange={(e) =>
                        setBookingDrawer((b) => ({
                          ...b,
                          journal: {
                            ...b.journal,
                            session_number: e.target.value,
                          },
                        }))
                      }
                    />
                  </RbField>
                  <RbField label="Label Paket">
                    <input
                      className={RB_INPUT}
                      value={bookingDrawer.journal?.package_label || ""}
                      onChange={(e) =>
                        setBookingDrawer((b) => ({
                          ...b,
                          journal: {
                            ...b.journal,
                            package_label: e.target.value,
                          },
                        }))
                      }
                    />
                  </RbField>
                  <RbField label="Status Paket">
                    <select
                      className={RB_INPUT}
                      value={bookingDrawer.journal?.package_status || "active"}
                      onChange={(e) =>
                        setBookingDrawer((b) => ({
                          ...b,
                          journal: {
                            ...b.journal,
                            package_status: e.target.value,
                          },
                        }))
                      }
                    >
                      <option value="active">Berjalan</option>
                      <option value="completed">Paket Selesai</option>
                    </select>
                  </RbField>
                </div>
              </RbSection>

              <JournalContentFields
                journal={bookingDrawer.journal}
                onChange={(nextJournal) =>
                  setBookingDrawer((b) => ({ ...b, journal: nextJournal }))
                }
              />
            </>
          )}
        </RbDrawer>
      )}

      <RbConfirmModal
        open={!!deleteTarget}
        title="Hapus Slot Jadwal?"
        message={
          deleteTarget
            ? `Slot ${formatDateId(deleteTarget.slot_date)} jam ${formatTimeShort(deleteTarget.start_time)} akan dihapus.`
            : ""
        }
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDeleteSlot}
      />
    </AdminLayout>
  );
}
