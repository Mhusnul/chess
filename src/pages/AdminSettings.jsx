import { useEffect, useState } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  Loader2,
  Check,
  Save,
} from "lucide-react";
import AdminLayout from "../components/admin/AdminLayout";
import {
  Drawer,
  Field,
  Section,
  Toggle,
  TableSkeleton,
  ConfirmModal,
  Skeleton,
  inputCls,
} from "../components/admin/FormKit";
import { supabase } from "../utils/supabase";
import {
  DEFAULT_SETTINGS,
  toYoutubeEmbed,
  refreshSiteSettingsCache,
} from "../hooks/useSiteSettings";

const EMPTY_FAQ = {
  question: "",
  answer: "",
  is_active: true,
  sort_order: 0,
};

const AdminSettings = () => {
  const [tab, setTab] = useState("general"); // 'general' | 'faq'
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [loadingSettings, setLoadingSettings] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const [faqs, setFaqs] = useState([]);
  const [loadingFaqs, setLoadingFaqs] = useState(true);
  const [faqForm, setFaqForm] = useState(null);
  const [savingFaq, setSavingFaq] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deletingFaq, setDeletingFaq] = useState(false);

  const [error, setError] = useState("");

  const loadSettings = async () => {
    setLoadingSettings(true);
    const { data, error: err } = await supabase
      .from("site_settings")
      .select("*")
      .eq("id", 1)
      .maybeSingle();
    if (err) setError(err.message);
    else if (data) setSettings({ ...DEFAULT_SETTINGS, ...data });
    setLoadingSettings(false);
  };

  const loadFaqs = async () => {
    setLoadingFaqs(true);
    const { data, error: err } = await supabase
      .from("faqs")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("id", { ascending: true });
    if (err) setError(err.message);
    else setFaqs(data || []);
    setLoadingFaqs(false);
  };

  useEffect(() => {
    loadSettings();
    loadFaqs();
  }, []);

  const setField = (k, v) => setSettings((s) => ({ ...s, [k]: v }));

  const saveGeneral = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    setError("");
    const payload = {
      whatsapp_number: settings.whatsapp_number.replace(/\D/g, ""),
      contact_email: settings.contact_email.trim(),
      location: settings.location.trim(),
      business_hours_weekday: settings.business_hours_weekday.trim(),
      business_hours_weekend: settings.business_hours_weekend.trim(),
      youtube_embed_url: toYoutubeEmbed(settings.youtube_embed_url),
      saweria_url: settings.saweria_url.trim(),
      sociabuzz_url: settings.sociabuzz_url.trim(),
      youtube_url: settings.youtube_url.trim(),
      instagram_url: settings.instagram_url.trim(),
      twitch_url: settings.twitch_url.trim(),
      tiktok_url: settings.tiktok_url.trim(),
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
    const { error: err } = await supabase
      .from("faqs")
      .update({ is_active: !row.is_active })
      .eq("id", row.id);
    if (err) return setError(err.message);
    setFaqs((rs) =>
      rs.map((r) => (r.id === row.id ? { ...r, is_active: !r.is_active } : r)),
    );
  };

  const confirmDeleteFaq = async () => {
    if (!deleteTarget) return;
    setDeletingFaq(true);
    const { error: err } = await supabase
      .from("faqs")
      .delete()
      .eq("id", deleteTarget.id);
    setDeletingFaq(false);
    setDeleteTarget(null);
    if (err) return setError(err.message);
    loadFaqs();
  };

  return (
    <AdminLayout>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h1 className="text-3xl font-bold">Pengaturan & FAQ</h1>
          <p className="text-sm text-neutral-500">
            Atur kontak, link sosial/donasi, dan daftar pertanyaan umum
          </p>
        </div>

        <div className="flex items-center gap-1 bg-white p-1 rounded-full shadow-sm">
          <button
            type="button"
            onClick={() => setTab("general")}
            className={`px-4 py-2 rounded-full text-sm font-medium transition ${
              tab === "general"
                ? "bg-neutral-900 text-white"
                : "text-neutral-600 hover:bg-neutral-100"
            }`}
          >
            Pengaturan Situs
          </button>
          <button
            type="button"
            onClick={() => setTab("faq")}
            className={`px-4 py-2 rounded-full text-sm font-medium transition ${
              tab === "faq"
                ? "bg-neutral-900 text-white"
                : "text-neutral-600 hover:bg-neutral-100"
            }`}
          >
            Daftar FAQ ({faqs.length})
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm px-3 py-2">
          {error}
        </div>
      )}

      {tab === "general" ? (
        <form
          onSubmit={saveGeneral}
          className="bg-white rounded-3xl shadow-sm p-6 sm:p-8 space-y-8"
        >
          {loadingSettings ? (
            <div className="space-y-4">
              <Skeleton className="w-40 h-5" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Skeleton className="h-11 w-full" />
                <Skeleton className="h-11 w-full" />
                <Skeleton className="h-11 w-full" />
                <Skeleton className="h-11 w-full" />
              </div>
            </div>
          ) : (
            <>
              <Section title="Kontak & Operasional">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field
                    label="Nomor WhatsApp Admin"
                    required
                    hint="Awali dengan 62"
                  >
                    <input
                      required
                      className={inputCls}
                      placeholder="6282340875540"
                      value={settings.whatsapp_number}
                      onChange={(e) => setField("whatsapp_number", e.target.value)}
                    />
                  </Field>
                  <Field label="Email Kontak" required>
                    <input
                      required
                      type="email"
                      className={inputCls}
                      value={settings.contact_email}
                      onChange={(e) => setField("contact_email", e.target.value)}
                    />
                  </Field>
                  <Field label="Lokasi">
                    <input
                      className={inputCls}
                      value={settings.location}
                      onChange={(e) => setField("location", e.target.value)}
                    />
                  </Field>
                  <Field label="Jam Operasional (Hari Kerja)">
                    <input
                      className={inputCls}
                      value={settings.business_hours_weekday}
                      onChange={(e) =>
                        setField("business_hours_weekday", e.target.value)
                      }
                    />
                  </Field>
                  <div className="sm:col-span-2">
                    <Field label="Jam Operasional (Akhir Pekan)">
                      <input
                        className={inputCls}
                        value={settings.business_hours_weekend}
                        onChange={(e) =>
                          setField("business_hours_weekend", e.target.value)
                        }
                      />
                    </Field>
                  </div>
                </div>
              </Section>

              <Section title="Video Utama & Donasi">
                <Field
                  label="Link Video YouTube Unggulan (Home & Contact)"
                  hint="Bisa tempel link YouTube biasa atau link /embed/"
                >
                  <input
                    className={inputCls}
                    placeholder="https://www.youtube.com/watch?v=..."
                    value={settings.youtube_embed_url}
                    onChange={(e) => setField("youtube_embed_url", e.target.value)}
                  />
                </Field>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label="Link Saweria">
                    <input
                      className={inputCls}
                      value={settings.saweria_url}
                      onChange={(e) => setField("saweria_url", e.target.value)}
                    />
                  </Field>
                  <Field label="Link Sociabuzz">
                    <input
                      className={inputCls}
                      value={settings.sociabuzz_url}
                      onChange={(e) => setField("sociabuzz_url", e.target.value)}
                    />
                  </Field>
                </div>
              </Section>

              <Section title="Media Sosial">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label="Channel YouTube">
                    <input
                      className={inputCls}
                      value={settings.youtube_url}
                      onChange={(e) => setField("youtube_url", e.target.value)}
                    />
                  </Field>
                  <Field label="Instagram">
                    <input
                      className={inputCls}
                      value={settings.instagram_url}
                      onChange={(e) => setField("instagram_url", e.target.value)}
                    />
                  </Field>
                  <Field label="Twitch">
                    <input
                      className={inputCls}
                      value={settings.twitch_url}
                      onChange={(e) => setField("twitch_url", e.target.value)}
                    />
                  </Field>
                  <Field label="TikTok">
                    <input
                      className={inputCls}
                      value={settings.tiktok_url}
                      onChange={(e) => setField("tiktok_url", e.target.value)}
                    />
                  </Field>
                </div>
              </Section>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-neutral-100">
                {savedNotice && (
                  <span className="inline-flex items-center gap-1.5 text-sm text-green-700 bg-green-50 px-3.5 py-1.5 rounded-full">
                    <Check className="w-4 h-4" /> Tersimpan
                  </span>
                )}
                <button
                  type="submit"
                  disabled={savingSettings}
                  className="flex items-center gap-2 bg-neutral-900 hover:bg-neutral-700 disabled:opacity-60 text-white font-semibold rounded-full px-6 py-2.5 text-sm"
                >
                  {savingSettings ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  Simpan Pengaturan
                </button>
              </div>
            </>
          )}
        </form>
      ) : (
        <>
          <div className="flex justify-end mb-4">
            <button
              onClick={() =>
                setFaqForm({ ...EMPTY_FAQ, sort_order: faqs.length + 1 })
              }
              className="flex items-center gap-2 bg-neutral-900 hover:bg-neutral-700 text-white font-semibold rounded-full px-5 py-2.5 text-sm"
            >
              <Plus className="w-4 h-4" /> Tambah FAQ
            </button>
          </div>

          <div className="overflow-x-auto bg-white rounded-3xl shadow-sm p-3">
            <table className="w-full text-sm">
              <thead className="text-left text-neutral-500 bg-neutral-50">
                <tr>
                  <th className="p-3 rounded-l-xl font-medium">#</th>
                  <th className="p-3 font-medium">Pertanyaan</th>
                  <th className="p-3 font-medium">Jawaban</th>
                  <th className="p-3 font-medium">Status</th>
                  <th className="p-3 text-right rounded-r-xl font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {loadingFaqs ? (
                  <TableSkeleton cols={5} rows={4} />
                ) : faqs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-neutral-500">
                      Belum ada FAQ.
                    </td>
                  </tr>
                ) : (
                  faqs.map((r) => (
                    <tr
                      key={r.id}
                      className="border-b border-neutral-100 last:border-0 hover:bg-neutral-50"
                    >
                      <td className="p-3 text-neutral-400">{r.sort_order}</td>
                      <td className="p-3 font-semibold max-w-xs">{r.question}</td>
                      <td className="p-3 text-neutral-500 max-w-md">
                        <p className="line-clamp-2">{r.answer}</p>
                      </td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs ${
                            r.is_active
                              ? "bg-green-100 text-green-700"
                              : "bg-neutral-100 text-neutral-500"
                          }`}
                        >
                          {r.is_active ? "Aktif" : "Disembunyikan"}
                        </span>
                      </td>
                      <td className="p-3">
                        <div className="flex justify-end gap-1">
                          <button
                            title={r.is_active ? "Sembunyikan" : "Tampilkan"}
                            onClick={() => toggleFaqActive(r)}
                            className="p-2 rounded-lg hover:bg-neutral-100"
                          >
                            {r.is_active ? (
                              <Eye className="w-4 h-4" />
                            ) : (
                              <EyeOff className="w-4 h-4" />
                            )}
                          </button>
                          <button
                            title="Edit"
                            onClick={() => setFaqForm(r)}
                            className="p-2 rounded-lg hover:bg-neutral-100"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            title="Hapus"
                            onClick={() => setDeleteTarget(r)}
                            className="p-2 rounded-lg hover:bg-red-50 text-red-500"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      <ConfirmModal
        open={!!deleteTarget}
        title="Hapus Pertanyaan FAQ?"
        message={
          deleteTarget
            ? `Pertanyaan "${deleteTarget.question}" akan dihapus permanen.`
            : ""
        }
        loading={deletingFaq}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDeleteFaq}
      />

      {faqForm && (
        <Drawer
          title={faqForm.id ? "Edit FAQ" : "Tambah FAQ"}
          subtitle={
            faqForm.id ? `ID #${faqForm.id}` : "Pertanyaan umum di halaman Contact"
          }
          onClose={() => setFaqForm(null)}
          onSubmit={saveFaq}
          saving={savingFaq}
        >
          <Section title="Konten FAQ">
            <Field label="Pertanyaan" required>
              <input
                required
                className={inputCls}
                placeholder="mis. Bagaimana cara mendaftar kelas?"
                value={faqForm.question}
                onChange={(e) =>
                  setFaqForm((f) => ({ ...f, question: e.target.value }))
                }
              />
            </Field>
            <Field label="Jawaban" required>
              <textarea
                required
                rows={5}
                className={`${inputCls} leading-relaxed`}
                value={faqForm.answer}
                onChange={(e) =>
                  setFaqForm((f) => ({ ...f, answer: e.target.value }))
                }
              />
            </Field>
            <Field label="Urutan tampil" hint="Kecil tampil duluan">
              <input
                type="number"
                className={inputCls}
                value={faqForm.sort_order}
                onChange={(e) =>
                  setFaqForm((f) => ({ ...f, sort_order: e.target.value }))
                }
              />
            </Field>
          </Section>

          <Section title="Visibilitas">
            <Toggle
              checked={faqForm.is_active}
              onChange={(v) => setFaqForm((f) => ({ ...f, is_active: v }))}
              label="Tampilkan di halaman Contact"
              description="Matikan untuk menyembunyikan FAQ ini sementara"
            />
          </Section>
        </Drawer>
      )}
    </AdminLayout>
  );
};

export default AdminSettings;
