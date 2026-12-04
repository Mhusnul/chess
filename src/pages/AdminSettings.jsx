import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Check,
  Download,
  Eye,
  EyeOff,
  HelpCircle,
  Loader2,
  Mail,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Search,
  Settings,
  Trash2,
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
  RB_PANEL_FOOT,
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
  RbToggle,
} from "../components/admin/FormKit";
import { supabase } from "../utils/supabase";
import {
  DEFAULT_SETTINGS,
  refreshSiteSettingsCache,
} from "../hooks/useSiteSettings";

const EMPTY_FAQ = {
  question: "",
  answer: "",
  is_active: true,
  sort_order: 0,
};

const fmtDate = (iso) =>
  new Date(iso).toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

const AdminSettings = () => {
  const [tab, setTab] = useState("general"); // 'general' | 'faq' | 'subscribers'
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [loadingSettings, setLoadingSettings] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const [faqs, setFaqs] = useState([]);
  const [loadingFaqs, setLoadingFaqs] = useState(true);
  const [faqSearch, setFaqSearch] = useState("");
  const [faqForm, setFaqForm] = useState(null);
  const [savingFaq, setSavingFaq] = useState(false);

  const [subscribers, setSubscribers] = useState([]);
  const [loadingSubscribers, setLoadingSubscribers] = useState(true);
  const [subSearch, setSubSearch] = useState("");

  const [deleteTarget, setDeleteTarget] = useState(null); // { kind: 'faq' | 'subscriber', row }
  const [deletingItem, setDeletingItem] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadSettings = useCallback(async () => {
    setLoadingSettings(true);
    const { data, error: err } = await supabase
      .from("site_settings")
      .select("*")
      .eq("id", 1)
      .maybeSingle();
    if (err) setError(err.message);
    else if (data) setSettings({ ...DEFAULT_SETTINGS, ...data });
    setLoadingSettings(false);
  }, []);

  const loadFaqs = useCallback(async () => {
    setLoadingFaqs(true);
    const { data, error: err } = await supabase
      .from("faqs")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("id", { ascending: true });
    if (err) setError(err.message);
    else setFaqs(data || []);
    setLoadingFaqs(false);
  }, []);

  const loadSubscribers = useCallback(async () => {
    setLoadingSubscribers(true);
    const { data, error: err } = await supabase
      .from("newsletter_subscribers")
      .select("*")
      .order("created_at", { ascending: false });
    if (err) setError(err.message);
    else setSubscribers(data || []);
    setLoadingSubscribers(false);
  }, []);

  const refreshAll = useCallback(async () => {
    setRefreshing(true);
    setError("");
    await Promise.all([loadSettings(), loadFaqs(), loadSubscribers()]);
    setRefreshing(false);
  }, [loadSettings, loadFaqs, loadSubscribers]);

  useEffect(() => {
    loadSettings();
    loadFaqs();
    loadSubscribers();
  }, [loadSettings, loadFaqs, loadSubscribers]);

  const activeFaqCount = useMemo(
    () => faqs.filter((f) => f.is_active).length,
    [faqs],
  );

  const filledSocialCount = useMemo(
    () =>
      [
        settings.youtube_url,
        settings.instagram_url,
        settings.twitch_url,
        settings.tiktok_url,
        settings.saweria_url,
      ].filter((v) => String(v || "").trim().length > 0).length,
    [settings],
  );

  const filteredFaqs = useMemo(() => {
    const q = faqSearch.trim().toLowerCase();
    if (!q) return faqs;
    return faqs.filter((f) =>
      `${f.question} ${f.answer}`.toLowerCase().includes(q),
    );
  }, [faqs, faqSearch]);

  const filteredSubscribers = useMemo(() => {
    const q = subSearch.trim().toLowerCase();
    if (!q) return subscribers;
    return subscribers.filter((s) =>
      String(s.email || "").toLowerCase().includes(q),
    );
  }, [subscribers, subSearch]);

  const setField = (k, v) => setSettings((s) => ({ ...s, [k]: v }));

  const saveGeneral = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    setError("");
    const payload = {
      whatsapp_number: (settings.whatsapp_number || "").replace(/\D/g, ""),
      contact_email: (settings.contact_email || "").trim(),
      location: (settings.location || "").trim(),
      business_hours_weekday: (settings.business_hours_weekday || "").trim(),
      business_hours_weekend: (settings.business_hours_weekend || "").trim(),
      registration_open: settings.registration_open !== false,
      registration_label:
        (settings.registration_label || "").trim() ||
        (settings.registration_open !== false
          ? "Pendaftaran Kelas Dibuka"
          : "Pendaftaran Ditutup"),
      saweria_url: (settings.saweria_url || "").trim(),
      youtube_url: (settings.youtube_url || "").trim(),
      youtube_handle: (settings.youtube_handle || "").trim(),
      instagram_url: (settings.instagram_url || "").trim(),
      instagram_handle: (settings.instagram_handle || "").trim(),
      twitch_url: (settings.twitch_url || "").trim(),
      twitch_handle: (settings.twitch_handle || "").trim(),
      tiktok_url: (settings.tiktok_url || "").trim(),
      tiktok_handle: (settings.tiktok_handle || "").trim(),
    };
    const { error: err } = await supabase
      .from("site_settings")
      .update(payload)
      .eq("id", 1);
    setSavingSettings(false);
    if (err) return setError(err.message);
    setSettings((s) => ({ ...s, ...payload }));
    refreshSiteSettingsCache(payload);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const saveFaq = async (e) => {
    e.preventDefault();
    setSavingFaq(true);
    setError("");
    const payload = {
      question: faqForm.question.trim(),
      answer: faqForm.answer.trim(),
      is_active: faqForm.is_active,
      sort_order: Number(faqForm.sort_order) || 0,
    };
    const { error: err } = faqForm.id
      ? await supabase.from("faqs").update(payload).eq("id", faqForm.id)
      : await supabase.from("faqs").insert(payload);
    setSavingFaq(false);
    if (err) return setError(err.message);
    setFaqForm(null);
    loadFaqs();
  };

  const toggleFaqActive = async (row) => {
    setError("");
    const { error: err } = await supabase
      .from("faqs")
      .update({ is_active: !row.is_active })
      .eq("id", row.id);
    if (err) return setError(err.message);
    setFaqs((rs) =>
      rs.map((r) => (r.id === row.id ? { ...r, is_active: !r.is_active } : r)),
    );
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeletingItem(true);
    const table =
      deleteTarget.kind === "subscriber" ? "newsletter_subscribers" : "faqs";
    const { error: err } = await supabase
      .from(table)
      .delete()
      .eq("id", deleteTarget.row.id);
    setDeletingItem(false);
    const kind = deleteTarget.kind;
    setDeleteTarget(null);
    if (err) return setError(err.message);
    if (kind === "subscriber") loadSubscribers();
    else loadFaqs();
  };

  const exportSubscribersCsv = () => {
    if (subscribers.length === 0) return;
    const esc = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;
    const rowsCsv = [
      ["id", "email", "created_at"].join(","),
      ...subscribers.map((s) =>
        [s.id, esc(s.email), esc(s.created_at)].join(","),
      ),
    ].join("\n");
    const blob = new Blob([rowsCsv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "dziths-subscribers.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const registrationOpen = settings.registration_open !== false;

  return (
    <AdminLayout>
      <AdminPageHeader
        eyebrow="Konfigurasi & Operasional"
        icon={Settings}
        title="Pengaturan, FAQ & Subscriber"
        subtitle="Atur kontak resmi, status pendaftaran di Footer, tautan media sosial, daftar FAQ, dan subscriber update."
        actions={
          <button
            type="button"
            disabled={refreshing}
            onClick={refreshAll}
            className={`${RB_SECONDARY_BTN} h-9`}
          >
            <RefreshCw
              className={`h-3.5 w-3.5 text-[#B19EEF] ${
                refreshing ? "animate-spin" : ""
              }`}
            />
            <span>{refreshing ? "Memuat…" : "Refresh"}</span>
          </button>
        }
      />

      {/* 4-Column KPI Strip */}
      <SpotlightCard
        spotlightColor="rgba(177, 158, 239, 0.14)"
        className="mb-5 rounded-2xl border-white/[0.09] bg-[#111116]"
      >
        <div className="relative z-10 grid grid-cols-2 divide-y divide-white/[0.07] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          <div className="p-4 sm:p-5">
            <span className="text-xs text-neutral-400">Status Pendaftaran</span>
            <p
              className={`mt-1.5 font-instrument-serif text-3xl ${
                registrationOpen ? "text-emerald-300" : "text-red-300"
              }`}
            >
              {registrationOpen ? "Dibuka" : "Ditutup"}
            </p>
          </div>
          <div className="p-4 sm:p-5">
            <span className="text-xs text-neutral-400">FAQ Aktif</span>
            <p className="mt-1.5 font-instrument-serif text-3xl tabular-nums text-[#fafafa]">
              <CountUp to={activeFaqCount} duration={0.7} />
              <span className="ml-1 text-base text-neutral-500">
                / {faqs.length}
              </span>
            </p>
          </div>
          <div className="p-4 sm:p-5">
            <span className="text-xs text-neutral-400">Subscriber Update</span>
            <p className="mt-1.5 font-instrument-serif text-3xl tabular-nums text-[#B19EEF]">
              <CountUp to={subscribers.length} duration={0.7} />
            </p>
          </div>
          <div className="p-4 sm:p-5">
            <span className="text-xs text-neutral-400">Kanal Terhubung</span>
            <p className="mt-1.5 font-instrument-serif text-3xl tabular-nums text-amber-300">
              <CountUp to={filledSocialCount} duration={0.7} />
              <span className="ml-1 text-base text-neutral-500">/ 5</span>
            </p>
          </div>
        </div>
      </SpotlightCard>

      {/* Tab Switcher */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className={RB_SEG_TRACK}>
          <button
            type="button"
            onClick={() => setTab("general")}
            className={RB_SEG_ITEM(tab === "general")}
          >
            <Settings className="h-3.5 w-3.5" />
            <span>Pengaturan Situs</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("faq")}
            className={RB_SEG_ITEM(tab === "faq")}
          >
            <HelpCircle className="h-3.5 w-3.5" />
            <span>Daftar FAQ ({faqs.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("subscribers")}
            className={RB_SEG_ITEM(tab === "subscribers")}
          >
            <Mail className="h-3.5 w-3.5" />
            <span>Subscriber ({subscribers.length})</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-red-400/35 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {error}
        </div>
      )}

      {tab === "general" ? (
        <form onSubmit={saveGeneral} className={RB_PANEL}>
          <div className={RB_PANEL_HEAD}>
            <div>
              <h2 className="text-sm font-semibold text-[#fafafa]">
                Konfigurasi Situs Publik
              </h2>
              <p className="text-xs text-neutral-400">
                Perubahan langsung disinkronkan ke halaman Kontak &amp; Footer.
              </p>
            </div>
            {savedNotice && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-xs font-medium text-emerald-200">
                <Check className="h-3.5 w-3.5" /> Tersimpan
              </span>
            )}
          </div>

          <div className={`${RB_PANEL_BODY} divide-y divide-white/[0.07] p-5 sm:p-6`}>
            {loadingSettings ? (
              <div className="space-y-4">
                <div className="h-5 w-44 animate-pulse rounded-lg bg-white/[0.06]" />
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="h-11 w-full animate-pulse rounded-lg bg-white/[0.05]" />
                  <div className="h-11 w-full animate-pulse rounded-lg bg-white/[0.05]" />
                  <div className="h-11 w-full animate-pulse rounded-lg bg-white/[0.05]" />
                  <div className="h-11 w-full animate-pulse rounded-lg bg-white/[0.05]" />
                </div>
              </div>
            ) : (
              <>
                <div className="pb-6">
                  <RbSection title="Kontak & Operasional">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <RbField
                        label="Nomor WhatsApp Admin"
                        required
                        hint="Awali dengan 62"
                      >
                        <input
                          required
                          className={`${RB_INPUT} font-mono`}
                          placeholder="6282340875540"
                          value={settings.whatsapp_number}
                          onChange={(e) =>
                            setField("whatsapp_number", e.target.value)
                          }
                        />
                      </RbField>
                      <RbField label="Email Kontak" required>
                        <input
                          required
                          type="email"
                          className={RB_INPUT}
                          value={settings.contact_email}
                          onChange={(e) =>
                            setField("contact_email", e.target.value)
                          }
                        />
                      </RbField>
                      <RbField label="Lokasi">
                        <input
                          className={RB_INPUT}
                          value={settings.location}
                          onChange={(e) => setField("location", e.target.value)}
                        />
                      </RbField>
                      <RbField label="Jam Operasional (Hari Kerja)">
                        <input
                          className={RB_INPUT}
                          value={settings.business_hours_weekday}
                          onChange={(e) =>
                            setField("business_hours_weekday", e.target.value)
                          }
                        />
                      </RbField>
                      <div className="sm:col-span-2">
                        <RbField label="Jam Operasional (Akhir Pekan)">
                          <input
                            className={RB_INPUT}
                            value={settings.business_hours_weekend}
                            onChange={(e) =>
                              setField("business_hours_weekend", e.target.value)
                            }
                          />
                        </RbField>
                      </div>
                    </div>
                  </RbSection>
                </div>

                <div className="py-6">
                  <RbSection title="Status Pendaftaran">
                    <RbToggle
                      checked={registrationOpen}
                      onChange={(v) => {
                        setField("registration_open", v);
                        if (
                          settings.registration_label ===
                            "Pendaftaran Kelas Dibuka" ||
                          settings.registration_label ===
                            "Pendaftaran Ditutup" ||
                          !settings.registration_label
                        ) {
                          setField(
                            "registration_label",
                            v
                              ? "Pendaftaran Kelas Dibuka"
                              : "Pendaftaran Ditutup",
                          );
                        }
                      }}
                      label="Pendaftaran Kelas Dibuka"
                      description="Mengatur indikator status pendaftaran kelas di Footer halaman public"
                    />
                    <RbField label="Label Status di Footer">
                      <input
                        className={RB_INPUT}
                        placeholder="Pendaftaran Kelas Dibuka"
                        value={settings.registration_label || ""}
                        onChange={(e) =>
                          setField("registration_label", e.target.value)
                        }
                      />
                    </RbField>
                  </RbSection>
                </div>

                <div className="py-6">
                  <RbSection title="Donasi">
                    <RbField label="Link Saweria">
                      <input
                        className={RB_INPUT}
                        value={settings.saweria_url || ""}
                        onChange={(e) =>
                          setField("saweria_url", e.target.value)
                        }
                      />
                    </RbField>
                  </RbSection>
                </div>

                <div className="pt-6">
                  <RbSection title="Media Sosial">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <RbField label="Channel YouTube (URL)">
                        <input
                          className={RB_INPUT}
                          value={settings.youtube_url || ""}
                          onChange={(e) =>
                            setField("youtube_url", e.target.value)
                          }
                        />
                      </RbField>
                      <RbField label="Handle YouTube">
                        <input
                          className={RB_INPUT}
                          placeholder="@dzithschess"
                          value={settings.youtube_handle || ""}
                          onChange={(e) =>
                            setField("youtube_handle", e.target.value)
                          }
                        />
                      </RbField>
                      <RbField label="Instagram (URL)">
                        <input
                          className={RB_INPUT}
                          value={settings.instagram_url || ""}
                          onChange={(e) =>
                            setField("instagram_url", e.target.value)
                          }
                        />
                      </RbField>
                      <RbField label="Handle Instagram">
                        <input
                          className={RB_INPUT}
                          placeholder="@dzithschess"
                          value={settings.instagram_handle || ""}
                          onChange={(e) =>
                            setField("instagram_handle", e.target.value)
                          }
                        />
                      </RbField>
                      <RbField label="Twitch (URL)">
                        <input
                          className={RB_INPUT}
                          value={settings.twitch_url || ""}
                          onChange={(e) =>
                            setField("twitch_url", e.target.value)
                          }
                        />
                      </RbField>
                      <RbField label="Handle Twitch">
                        <input
                          className={RB_INPUT}
                          placeholder="cmdziths"
                          value={settings.twitch_handle || ""}
                          onChange={(e) =>
                            setField("twitch_handle", e.target.value)
                          }
                        />
                      </RbField>
                      <RbField label="TikTok (URL)">
                        <input
                          className={RB_INPUT}
                          value={settings.tiktok_url || ""}
                          onChange={(e) =>
                            setField("tiktok_url", e.target.value)
                          }
                        />
                      </RbField>
                      <RbField label="Handle TikTok">
                        <input
                          className={RB_INPUT}
                          placeholder="@dziths"
                          value={settings.tiktok_handle || ""}
                          onChange={(e) =>
                            setField("tiktok_handle", e.target.value)
                          }
                        />
                      </RbField>
                    </div>
                  </RbSection>
                </div>
              </>
            )}
          </div>

          <div className={RB_PANEL_FOOT}>
            <span className="font-mono text-[11px] text-neutral-500">
              table: site_settings (id=1)
            </span>
            <div className="flex items-center gap-3">
              {savedNotice && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-xs font-medium text-emerald-200">
                  <Check className="h-3.5 w-3.5" /> Tersimpan
                </span>
              )}
              <button
                type="submit"
                disabled={savingSettings || loadingSettings}
                className={`${RB_PRIMARY_BTN} h-9 px-5`}
              >
                {savingSettings ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5" />
                )}
                <span>Simpan Pengaturan</span>
              </button>
            </div>
          </div>
        </form>
      ) : tab === "faq" ? (
        <div className={RB_PANEL}>
          <div className={RB_PANEL_HEAD}>
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-neutral-500" />
              <input
                value={faqSearch}
                onChange={(e) => setFaqSearch(e.target.value)}
                placeholder="Cari pertanyaan atau jawaban…"
                className={RB_SEARCH_INPUT}
              />
            </div>

            <button
              type="button"
              onClick={() =>
                setFaqForm({ ...EMPTY_FAQ, sort_order: faqs.length + 1 })
              }
              className={`${RB_PRIMARY_BTN} h-9`}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Tambah FAQ</span>
            </button>
          </div>

          <div className={RB_PANEL_BODY}>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[740px] text-left text-sm">
                <thead className="border-b border-white/[0.07] bg-[#111116]/60 font-mono text-[11px] uppercase tracking-wider text-neutral-400">
                  <tr>
                    <th className="px-4 py-3 font-medium">#</th>
                    <th className="px-4 py-3 font-medium">Pertanyaan</th>
                    <th className="px-4 py-3 font-medium">Jawaban</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 text-right font-medium">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {loadingFaqs ? (
                    <RbTableSkeleton cols={5} rows={4} />
                  ) : filteredFaqs.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-4 py-12 text-center text-sm text-neutral-500"
                      >
                        Belum ada FAQ yang sesuai.
                      </td>
                    </tr>
                  ) : (
                    filteredFaqs.map((r) => (
                      <tr
                        key={r.id}
                        className="transition hover:bg-white/[0.025]"
                      >
                        <td className="px-4 py-3.5 font-mono text-xs text-neutral-500">
                          #{r.sort_order}
                        </td>
                        <td className="max-w-xs px-4 py-3.5 font-medium text-[#fafafa]">
                          {r.question}
                        </td>
                        <td className="max-w-md px-4 py-3.5 text-xs text-neutral-400">
                          <p className="line-clamp-2 leading-relaxed">
                            {r.answer}
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                              r.is_active
                                ? "border border-emerald-400/30 bg-emerald-500/15 text-emerald-200"
                                : "border border-white/[0.1] bg-white/[0.04] text-neutral-400"
                            }`}
                          >
                            {r.is_active ? "Aktif" : "Disembunyikan"}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex justify-end gap-1.5">
                            <button
                              type="button"
                              title={r.is_active ? "Sembunyikan" : "Tampilkan"}
                              onClick={() => toggleFaqActive(r)}
                              className={`${RB_SECONDARY_BTN} h-7 w-7 px-0`}
                            >
                              {r.is_active ? (
                                <Eye className="h-3.5 w-3.5 text-emerald-300" />
                              ) : (
                                <EyeOff className="h-3.5 w-3.5 text-neutral-400" />
                              )}
                            </button>
                            <button
                              type="button"
                              title="Edit"
                              onClick={() => setFaqForm(r)}
                              className={`${RB_SECONDARY_BTN} h-7 w-7 px-0`}
                            >
                              <Pencil className="h-3.5 w-3.5 text-[#B19EEF]" />
                            </button>
                            <button
                              type="button"
                              title="Hapus"
                              onClick={() =>
                                setDeleteTarget({ kind: "faq", row: r })
                              }
                              className={`${RB_DANGER_BTN} h-7 w-7 px-0`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className={RB_PANEL}>
          <div className={RB_PANEL_HEAD}>
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-neutral-500" />
              <input
                value={subSearch}
                onChange={(e) => setSubSearch(e.target.value)}
                placeholder="Cari email subscriber…"
                className={RB_SEARCH_INPUT}
              />
            </div>

            <button
              type="button"
              disabled={subscribers.length === 0}
              onClick={exportSubscribersCsv}
              className={`${RB_PRIMARY_BTN} h-9`}
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV</span>
            </button>
          </div>

          <div className={RB_PANEL_BODY}>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead className="border-b border-white/[0.07] bg-[#111116]/60 font-mono text-[11px] uppercase tracking-wider text-neutral-400">
                  <tr>
                    <th className="px-4 py-3 font-medium">#</th>
                    <th className="px-4 py-3 font-medium">Email</th>
                    <th className="px-4 py-3 font-medium">Tanggal Daftar</th>
                    <th className="px-4 py-3 text-right font-medium">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {loadingSubscribers ? (
                    <RbTableSkeleton cols={4} rows={5} />
                  ) : filteredSubscribers.length === 0 ? (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-4 py-12 text-center text-sm text-neutral-500"
                      >
                        Belum ada subscriber yang sesuai.
                      </td>
                    </tr>
                  ) : (
                    filteredSubscribers.map((s, idx) => (
                      <tr
                        key={s.id}
                        className="transition hover:bg-white/[0.025]"
                      >
                        <td className="px-4 py-3.5 font-mono text-xs text-neutral-500">
                          {idx + 1}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-xs font-medium text-[#fafafa]">
                          {s.email}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-xs text-neutral-400">
                          {fmtDate(s.created_at)}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex justify-end">
                            <button
                              type="button"
                              title="Hapus"
                              onClick={() =>
                                setDeleteTarget({ kind: "subscriber", row: s })
                              }
                              className={`${RB_DANGER_BTN} h-7 w-7 px-0`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className={RB_PANEL_FOOT}>
            <span className="text-xs text-neutral-400">
              Email pengunjung yang mendaftar lewat form update di Footer.
            </span>
            <span className="font-mono text-[11px] text-neutral-500">
              Total: {filteredSubscribers.length}
            </span>
          </div>
        </div>
      )}

      <RbConfirmModal
        open={!!deleteTarget}
        title={
          deleteTarget?.kind === "subscriber"
            ? "Hapus Subscriber?"
            : "Hapus Pertanyaan FAQ?"
        }
        message={
          deleteTarget?.kind === "subscriber"
            ? `Email "${deleteTarget.row.email}" akan dihapus permanen dari daftar subscriber.`
            : deleteTarget
              ? `Pertanyaan "${deleteTarget.row.question}" akan dihapus permanen.`
              : ""
        }
        loading={deletingItem}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />

      {faqForm && (
        <RbDrawer
          title={faqForm.id ? "Edit FAQ" : "Tambah FAQ"}
          subtitle={
            faqForm.id
              ? `ID #${faqForm.id}`
              : "Pertanyaan umum di halaman Contact"
          }
          onClose={() => setFaqForm(null)}
          onSubmit={saveFaq}
          saving={savingFaq}
        >
          <RbSection title="Konten FAQ">
            <RbField label="Pertanyaan" required>
              <input
                required
                className={RB_INPUT}
                placeholder="mis. Bagaimana cara mendaftar kelas?"
                value={faqForm.question}
                onChange={(e) =>
                  setFaqForm((f) => ({ ...f, question: e.target.value }))
                }
              />
            </RbField>
            <RbField label="Jawaban" required>
              <textarea
                required
                rows={5}
                className={`${RB_INPUT} leading-relaxed`}
                value={faqForm.answer}
                onChange={(e) =>
                  setFaqForm((f) => ({ ...f, answer: e.target.value }))
                }
              />
            </RbField>
            <RbField label="Urutan tampil" hint="Kecil tampil duluan">
              <input
                type="number"
                className={RB_INPUT}
                value={faqForm.sort_order}
                onChange={(e) =>
                  setFaqForm((f) => ({ ...f, sort_order: e.target.value }))
                }
              />
            </RbField>
          </RbSection>

          <RbSection title="Visibilitas">
            <RbToggle
              checked={faqForm.is_active}
              onChange={(v) => setFaqForm((f) => ({ ...f, is_active: v }))}
              label="Tampilkan di halaman Contact"
              description="Matikan untuk menyembunyikan FAQ ini sementara"
            />
          </RbSection>
        </RbDrawer>
      )}
    </AdminLayout>
  );
};

export default AdminSettings;
