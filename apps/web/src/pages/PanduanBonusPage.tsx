import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  BonusSlugSchema,
  type BonusDetailResponse,
  type BonusListResponse,
  type BonusSlug,
  type ChecklistBonusContent,
  type ElectronicsGuideBonusContent,
  type HouseRulesBonusContent,
} from "@bantukos/shared";
import {
  ArrowLeft,
  BookOpenText,
  Check,
  Copy,
  Download,
  Lock,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { ReadOnlyBanner } from "../components/ReadOnlyBanner";
import {
  ConfirmDialog,
  EmptyState,
  Field,
  SkeletonBlock,
  useToast,
} from "../components/ui";
import {
  ApiError,
  fetchBonusDetail,
  fetchBonusList,
  getBonusPdfUrl,
  resetBonusContent,
  saveBonusContent,
} from "../lib/api";

function makeClientId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function PanduanBonusPage() {
  const { slug: rawSlug } = useParams<{ slug?: string }>();
  const navigate = useNavigate();

  const validSlug = useMemo(() => {
    if (!rawSlug) return null;
    const parsed = BonusSlugSchema.safeParse(rawSlug);
    return parsed.success ? parsed.data : null;
  }, [rawSlug]);

  if (rawSlug && !validSlug) {
    return (
      <div className="space-y-4">
        <EmptyState
          icon={<BookOpenText className="h-6 w-6" />}
          title="Panduan bonus tidak ditemukan."
          actionLabel="Kembali ke Daftar Panduan"
          onAction={() => navigate("/panduan")}
        />
      </div>
    );
  }

  if (validSlug) {
    return <BonusEditorView slug={validSlug} />;
  }

  return <BonusListView />;
}

function BonusListView() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [data, setData] = useState<BonusListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadList = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchBonusList();
      setData(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat daftar panduan bonus."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = "3 Panduan Bonus — BantuKos";
    void loadList();
  }, [loadList]);

  return (
    <div className="space-y-4 md:space-y-5">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate("/akun")}
          className="glass-pill inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-sm font-semibold text-ink-primary hover:bg-bg-card"
        >
          <ArrowLeft className="h-4 w-4" />
          Akun
        </button>
      </div>

      <header className="px-1">
        <h1 className="font-display text-[28px] font-bold leading-tight tracking-[-0.025em] text-ink-primary md:text-[32px]">
          3 Panduan Bonus Pemilik Kos
        </h1>
        <p className="mt-1 text-sm font-medium text-ink-secondary">
          Sesuaikan isi dokumen sesuai aturan kos Anda lalu unduh PDF siap cetak.
        </p>
      </header>

      {loading ? (
        <div className="space-y-3">
          <SkeletonBlock className="h-32 w-full rounded-[26px]" />
          <SkeletonBlock className="h-32 w-full rounded-[26px]" />
          <SkeletonBlock className="h-32 w-full rounded-[26px]" />
        </div>
      ) : error || !data ? (
        <EmptyState
          icon={<BookOpenText className="h-6 w-6" />}
          title={error || "Daftar panduan bonus belum bisa dimuat."}
          actionLabel="Coba Lagi"
          onAction={() => void loadList()}
        />
      ) : !data.eligible ? (
        <section className="glass-card rounded-[26px] p-6 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-status-warning-bg text-status-warning">
            <Lock className="h-6 w-6" />
          </span>
          <h2 className="font-display mt-3 text-xl font-bold text-ink-primary">
            Khusus Paket 6 Bulan &amp; Paket 1 Tahun
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-ink-secondary">
            Akun Anda saat ini memakai Paket 1 Bulan. Perpanjang ke Paket 6 Bulan atau 1 Tahun di menu Akun untuk membuka dan menyesuaikan seluruh panduan.
          </p>
          <button
            type="button"
            onClick={() => navigate("/akun")}
            className="mt-5 inline-flex min-h-11 items-center justify-center rounded-full bg-brand-forest px-6 text-sm font-semibold text-white hover:bg-brand-forest-hover"
          >
            Perpanjang di Menu Akun
          </button>
        </section>
      ) : (
        <>
          {data.isReadOnly ? <ReadOnlyBanner /> : null}
          <div className="space-y-3">
            {data.items.map((item) => (
              <article
                key={item.slug}
                className="glass-card flex flex-col justify-between gap-4 rounded-[26px] p-5 md:flex-row md:items-center"
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        item.isCustomized
                          ? "bg-brand-forest-soft text-brand-forest ring-1 ring-brand-forest-border"
                          : "bg-bg-page text-ink-secondary"
                      }`}
                    >
                      {item.isCustomized ? "Sudah Disesuaikan" : "Draf Bawaan"}
                    </span>
                    <span className="text-xs font-semibold text-ink-secondary">
                      {item.valueLabel}
                    </span>
                  </div>
                  <h2 className="font-display text-lg font-bold text-ink-primary">
                    {item.number}. {item.title}
                  </h2>
                  <p className="text-sm text-ink-secondary">{item.shortDescription}</p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <a
                    href={getBonusPdfUrl(item.slug, true)}
                    download={`BantuKos-${item.slug}.pdf`}
                    onClick={() =>
                      showToast(`Mengunduh PDF ${item.title}.`, "success")
                    }
                    className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-bg-page px-4 text-sm font-semibold text-ink-primary hover:bg-bg-surface"
                  >
                    <Download className="h-4 w-4" />
                    PDF
                  </a>
                  <button
                    type="button"
                    onClick={() => navigate(`/panduan/${item.slug}`)}
                    className="inline-flex min-h-11 items-center justify-center rounded-full bg-brand-forest px-5 text-sm font-semibold text-white hover:bg-brand-forest-hover"
                  >
                    Buka &amp; Sesuaikan
                  </button>
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function BonusEditorView({ slug }: { slug: BonusSlug }) {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [detail, setDetail] = useState<BonusDetailResponse | null>(null);
  const [draft, setDraft] = useState<BonusDetailResponse["content"] | null>(null);
  const [savedJson, setSavedJson] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lockedMessage, setLockedMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetting, setResetting] = useState(false);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError(null);
    setLockedMessage(null);
    try {
      const res = await fetchBonusDetail(slug);
      setDetail(res);
      setDraft(res.content);
      setSavedJson(JSON.stringify(res.content));
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) {
        setLockedMessage(err.message);
      } else {
        setError(err instanceof Error ? err.message : "Gagal memuat panduan bonus.");
      }
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  useEffect(() => {
    if (detail?.title) {
      document.title = `${detail.title} — BantuKos`;
    }
  }, [detail?.title]);

  const isDirty = Boolean(draft && JSON.stringify(draft) !== savedJson);

  const handleSave = async () => {
    if (!draft) return;
    setSaving(true);
    try {
      const res = await saveBonusContent(slug, draft);
      setDetail(res.document);
      setDraft(res.document.content);
      setSavedJson(JSON.stringify(res.document.content));
      showToast(res.message, "success");
    } catch (err) {
      showToast(
        err instanceof ApiError
          ? err.message
          : "Gagal menyimpan perubahan. Periksa isian yang masih kosong.",
        "warning"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmReset = async () => {
    setResetting(true);
    try {
      const res = await resetBonusContent(slug);
      setResetOpen(false);
      setDetail(res.document);
      setDraft(res.document.content);
      setSavedJson(JSON.stringify(res.document.content));
      showToast(res.message, "info");
    } catch (err) {
      showToast(
        err instanceof ApiError
          ? err.message
          : "Gagal mengembalikan ke draf bawaan.",
        "warning"
      );
    } finally {
      setResetting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <SkeletonBlock className="h-11 w-32 rounded-full" />
        <SkeletonBlock className="h-24 w-full rounded-[26px]" />
        <SkeletonBlock className="h-64 w-full rounded-[26px]" />
      </div>
    );
  }

  if (lockedMessage) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => navigate("/panduan")}
          className="glass-pill inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-sm font-semibold text-ink-primary hover:bg-bg-card"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali
        </button>
        <section className="glass-card rounded-[26px] p-6 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-status-warning-bg text-status-warning">
            <Lock className="h-6 w-6" />
          </span>
          <h1 className="font-display mt-3 text-xl font-bold text-ink-primary">
            Panduan Bonus Terkunci
          </h1>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-ink-secondary">
            {lockedMessage}
          </p>
          <button
            type="button"
            onClick={() => navigate("/akun")}
            className="mt-5 inline-flex min-h-11 items-center justify-center rounded-full bg-brand-forest px-6 text-sm font-semibold text-white hover:bg-brand-forest-hover"
          >
            Buka Menu Akun
          </button>
        </section>
      </div>
    );
  }

  if (error || !detail || !draft) {
    return (
      <div className="space-y-4">
        <EmptyState
          icon={<BookOpenText className="h-6 w-6" />}
          title={error || "Isi panduan tidak dapat ditampilkan."}
          actionLabel="Kembali ke Daftar Panduan"
          onAction={() => navigate("/panduan")}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4 md:space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => navigate("/panduan")}
          className="glass-pill inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-sm font-semibold text-ink-primary hover:bg-bg-card"
        >
          <ArrowLeft className="h-4 w-4" />
          3 Panduan Bonus
        </button>

        <span
          className={`rounded-full px-3 py-1 text-xs font-bold ${
            detail.isCustomized
              ? "bg-brand-forest-soft text-brand-forest ring-1 ring-brand-forest-border"
              : "bg-bg-card text-ink-secondary ring-1 ring-border-strong"
          }`}
        >
          {detail.isCustomized ? "Sudah Disesuaikan" : "Draf Bawaan"}
        </span>
      </div>

      <header className="px-1">
        <h1 className="font-display text-[26px] font-bold leading-tight tracking-[-0.025em] text-ink-primary md:text-[30px]">
          {detail.title}
        </h1>
        <p className="mt-1 text-sm font-medium text-ink-secondary">
          {detail.kos.name} · Siap disesuaikan dan diunduh menjadi PDF
        </p>
      </header>

      {detail.isReadOnly ? <ReadOnlyBanner /> : null}

      {/* Bilah Aksi Cepat */}
      <section className="glass-card flex flex-wrap items-center gap-2.5 rounded-[24px] p-4">
        <button
          type="button"
          disabled={!isDirty || saving || detail.isReadOnly}
          onClick={() => void handleSave()}
          className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-brand-forest px-5 text-sm font-semibold text-white hover:bg-brand-forest-hover disabled:opacity-50"
        >
          <Check className="h-4 w-4" />
          {saving ? "Menyimpan..." : "Simpan Perubahan"}
        </button>

        <a
          href={getBonusPdfUrl(slug, true)}
          download={`BantuKos-${slug}.pdf`}
          onClick={() => {
            if (isDirty) {
              showToast(
                "PDF memakai isi yang terakhir disimpan. Tekan Simpan Perubahan dulu jika ada editan baru.",
                "info"
              );
            } else {
              showToast(`Mengunduh PDF ${detail.title}.`, "success");
            }
          }}
          className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-bg-page px-5 text-sm font-semibold text-ink-primary hover:bg-bg-surface"
        >
          <Download className="h-4 w-4" />
          Unduh PDF Siap Cetak
        </a>

        <button
          type="button"
          disabled={!detail.isCustomized || resetting || detail.isReadOnly}
          onClick={() => setResetOpen(true)}
          className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-border-strong bg-bg-card px-4 text-sm font-semibold text-ink-secondary hover:bg-bg-page disabled:opacity-45"
        >
          <RotateCcw className="h-4 w-4" />
          Reset Bawaan
        </button>
      </section>

      {slug === "checklist-serah-terima-kamar" ? (
        <ChecklistBonusEditor
          value={draft as ChecklistBonusContent}
          disabled={detail.isReadOnly}
          onChange={setDraft}
        />
      ) : slug === "tata-tertib-perjanjian-kos" ? (
        <HouseRulesBonusEditor
          value={draft as HouseRulesBonusContent}
          disabled={detail.isReadOnly}
          onChange={setDraft}
        />
      ) : (
        <ElectronicsGuideBonusEditor
          value={draft as ElectronicsGuideBonusContent}
          disabled={detail.isReadOnly}
          onChange={setDraft}
          onCopyWa={(title, msg) => {
            void navigator.clipboard
              .writeText(msg)
              .then(() => showToast(`Pesan "${title}" disalin.`, "success"))
              .catch(() =>
                showToast("Gagal menyalin otomatis. Silakan salin manual.", "warning")
              );
          }}
        />
      )}

      <ConfirmDialog
        open={resetOpen}
        title="Kembalikan Isi ke Bawaan?"
        confirmLabel="Ya, Kembalikan"
        cancelLabel="Batal"
        loading={resetting}
        onConfirm={() => void handleConfirmReset()}
        onClose={() => setResetOpen(false)}
      >
        <p className="text-sm text-ink-secondary">
          Seluruh penyesuaian pada panduan ini akan diganti kembali dengan draf awal BantuKos.
        </p>
      </ConfirmDialog>
    </div>
  );
}

function ChecklistBonusEditor({
  value,
  disabled,
  onChange,
}: {
  value: ChecklistBonusContent;
  disabled: boolean;
  onChange: (next: ChecklistBonusContent) => void;
}) {
  return (
    <div className="space-y-4">
      <section className="glass-card rounded-[26px] p-5">
        <Field
          label="Batas Hari Kabar Pindah Keluar"
          hint="Contoh: 14 hari atau 30 hari"
        >
          {(props) => (
            <input
              {...props}
              type="text"
              disabled={disabled}
              value={value.noticeDaysLabel}
              onChange={(e) =>
                onChange({ ...value, noticeDaysLabel: e.target.value })
              }
              className="min-h-11 w-full rounded-2xl border border-border-strong bg-bg-card px-4 text-base text-ink-primary disabled:opacity-60"
            />
          )}
        </Field>
      </section>

      <section className="glass-card space-y-3 rounded-[26px] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-ink-primary">
            Daftar Perlengkapan Kamar ({value.checklistItems.length})
          </h2>
          <button
            type="button"
            disabled={disabled}
            onClick={() =>
              onChange({
                ...value,
                checklistItems: [
                  ...value.checklistItems,
                  {
                    id: makeClientId("chk"),
                    name: "",
                    defaultCondition: "Baik",
                    notePlaceholder: "",
                  },
                ],
              })
            }
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-brand-forest-soft px-4 text-sm font-semibold text-brand-forest hover:bg-brand-forest hover:text-white disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Tambah Perlengkapan
          </button>
        </div>

        <div className="space-y-3">
          {value.checklistItems.map((item, idx) => (
            <div
              key={item.id}
              className="space-y-2.5 rounded-2xl border border-border-ledger bg-bg-page/70 p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-num text-xs font-bold text-ink-secondary">
                  Item #{idx + 1}
                </span>
                {value.checklistItems.length > 1 ? (
                  <button
                    type="button"
                    disabled={disabled}
                    aria-label={`Hapus item ${idx + 1}`}
                    onClick={() =>
                      onChange({
                        ...value,
                        checklistItems: value.checklistItems.filter(
                          (row) => row.id !== item.id
                        ),
                      })
                    }
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full text-status-danger hover:bg-status-danger-bg disabled:opacity-45"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                ) : null}
              </div>

              <input
                type="text"
                disabled={disabled}
                placeholder="Nama perlengkapan (misal: AC & Remote)"
                value={item.name}
                onChange={(e) =>
                  onChange({
                    ...value,
                    checklistItems: value.checklistItems.map((row) =>
                      row.id === item.id ? { ...row, name: e.target.value } : row
                    ),
                  })
                }
                className="min-h-11 w-full rounded-xl border border-border-strong bg-bg-card px-3.5 text-sm font-medium text-ink-primary disabled:opacity-60"
              />

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <input
                  type="text"
                  disabled={disabled}
                  placeholder="Kondisi patokan (misal: Baik / Bersih)"
                  value={item.defaultCondition}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      checklistItems: value.checklistItems.map((row) =>
                        row.id === item.id
                          ? { ...row, defaultCondition: e.target.value }
                          : row
                      ),
                    })
                  }
                  className="min-h-11 w-full rounded-xl border border-border-strong bg-bg-card px-3.5 text-sm text-ink-primary disabled:opacity-60"
                />
                <input
                  type="text"
                  disabled={disabled}
                  placeholder="Catatan kecil (opsional)"
                  value={item.notePlaceholder}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      checklistItems: value.checklistItems.map((row) =>
                        row.id === item.id
                          ? { ...row, notePlaceholder: e.target.value }
                          : row
                      ),
                    })
                  }
                  className="min-h-11 w-full rounded-xl border border-border-strong bg-bg-card px-3.5 text-sm text-ink-primary disabled:opacity-60"
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="glass-card space-y-3 rounded-[26px] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-ink-primary">
            Barang Elektronik Tambahan ({value.extraElectronics.length})
          </h2>
          <button
            type="button"
            disabled={disabled}
            onClick={() =>
              onChange({
                ...value,
                extraElectronics: [
                  ...value.extraElectronics,
                  {
                    id: makeClientId("elec"),
                    name: "",
                    feeHint: "Rp50.000/bln",
                  },
                ],
              })
            }
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-bg-page px-4 text-sm font-semibold text-ink-primary hover:bg-bg-surface disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Tambah Elektronik
          </button>
        </div>

        {value.extraElectronics.length === 0 ? (
          <p className="text-sm text-ink-secondary">
            Tidak ada daftar barang elektronik tambahan.
          </p>
        ) : (
          <div className="space-y-2.5">
            {value.extraElectronics.map((elec, idx) => (
              <div
                key={elec.id}
                className="flex flex-col gap-2 rounded-2xl border border-border-ledger bg-bg-page/70 p-3.5 sm:flex-row sm:items-center"
              >
                <input
                  type="text"
                  disabled={disabled}
                  placeholder="Nama perangkat (misal: Kulkas kecil)"
                  value={elec.name}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      extraElectronics: value.extraElectronics.map((row) =>
                        row.id === elec.id ? { ...row, name: e.target.value } : row
                      ),
                    })
                  }
                  className="min-h-11 flex-1 rounded-xl border border-border-strong bg-bg-card px-3.5 text-sm text-ink-primary disabled:opacity-60"
                />
                <input
                  type="text"
                  disabled={disabled}
                  placeholder="Cas (misal: Rp50.000/bln)"
                  value={elec.feeHint}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      extraElectronics: value.extraElectronics.map((row) =>
                        row.id === elec.id
                          ? { ...row, feeHint: e.target.value }
                          : row
                      ),
                    })
                  }
                  className="min-h-11 w-full rounded-xl border border-border-strong bg-bg-card px-3.5 text-sm text-ink-primary disabled:opacity-60 sm:w-44"
                />
                <button
                  type="button"
                  disabled={disabled}
                  aria-label={`Hapus elektronik ${idx + 1}`}
                  onClick={() =>
                    onChange({
                      ...value,
                      extraElectronics: value.extraElectronics.filter(
                        (row) => row.id !== elec.id
                      ),
                    })
                  }
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-status-danger hover:bg-status-danger-bg disabled:opacity-45"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="glass-card space-y-3 rounded-[26px] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-ink-primary">
            Kesepakatan Pengembalian Deposit ({value.depositTerms.length})
          </h2>
          <button
            type="button"
            disabled={disabled}
            onClick={() =>
              onChange({
                ...value,
                depositTerms: [...value.depositTerms, ""],
              })
            }
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-bg-page px-4 text-sm font-semibold text-ink-primary hover:bg-bg-surface disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Tambah Poin
          </button>
        </div>

        <div className="space-y-2.5">
          {value.depositTerms.map((term, idx) => (
            <div
              key={idx}
              className="flex items-start gap-2 rounded-2xl border border-border-ledger bg-bg-page/70 p-3.5"
            >
              <span className="font-num pt-2 text-xs font-bold text-ink-secondary">
                {idx + 1}.
              </span>
              <textarea
                rows={3}
                disabled={disabled}
                value={term}
                onChange={(e) =>
                  onChange({
                    ...value,
                    depositTerms: value.depositTerms.map((t, i) =>
                      i === idx ? e.target.value : t
                    ),
                  })
                }
                className="w-full rounded-xl border border-border-strong bg-bg-card px-3.5 py-2.5 text-sm text-ink-primary disabled:opacity-60"
              />
              {value.depositTerms.length > 1 ? (
                <button
                  type="button"
                  disabled={disabled}
                  aria-label={`Hapus poin ${idx + 1}`}
                  onClick={() =>
                    onChange({
                      ...value,
                      depositTerms: value.depositTerms.filter((_, i) => i !== idx),
                    })
                  }
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-status-danger hover:bg-status-danger-bg disabled:opacity-45"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              ) : null}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function HouseRulesBonusEditor({
  value,
  disabled,
  onChange,
}: {
  value: HouseRulesBonusContent;
  disabled: boolean;
  onChange: (next: HouseRulesBonusContent) => void;
}) {
  return (
    <div className="space-y-4">
      <section className="glass-card grid grid-cols-1 gap-3.5 rounded-[26px] p-5 sm:grid-cols-2">
        <Field label="Kota Penandatanganan" hint="Contoh: Yogyakarta">
          {(props) => (
            <input
              {...props}
              type="text"
              disabled={disabled}
              value={value.cityName}
              onChange={(e) => onChange({ ...value, cityName: e.target.value })}
              className="min-h-11 w-full rounded-2xl border border-border-strong bg-bg-card px-4 text-base text-ink-primary disabled:opacity-60"
            />
          )}
        </Field>

        <Field label="Jam Tenang Malam" hint="Contoh: 22.00 WIB">
          {(props) => (
            <input
              {...props}
              type="text"
              disabled={disabled}
              value={value.quietHour}
              onChange={(e) => onChange({ ...value, quietHour: e.target.value })}
              className="min-h-11 w-full rounded-2xl border border-border-strong bg-bg-card px-4 text-base text-ink-primary disabled:opacity-60"
            />
          )}
        </Field>

        <Field label="Batas Jam Tamu" hint="Contoh: 21.30 WIB">
          {(props) => (
            <input
              {...props}
              type="text"
              disabled={disabled}
              value={value.guestCurfew}
              onChange={(e) => onChange({ ...value, guestCurfew: e.target.value })}
              className="min-h-11 w-full rounded-2xl border border-border-strong bg-bg-card px-4 text-base text-ink-primary disabled:opacity-60"
            />
          )}
        </Field>

        <Field label="Biaya Tamu Menginap" hint="Contoh: Rp25.000 / malam atau Gratis">
          {(props) => (
            <input
              {...props}
              type="text"
              disabled={disabled}
              value={value.overnightFee}
              onChange={(e) => onChange({ ...value, overnightFee: e.target.value })}
              className="min-h-11 w-full rounded-2xl border border-border-strong bg-bg-card px-4 text-base text-ink-primary disabled:opacity-60"
            />
          )}
        </Field>

        <Field label="Batas Kabar Pindah" hint="Contoh: 14 hari atau 30 hari">
          {(props) => (
            <input
              {...props}
              type="text"
              disabled={disabled}
              value={value.noticeDaysLabel}
              onChange={(e) =>
                onChange({ ...value, noticeDaysLabel: e.target.value })
              }
              className="min-h-11 w-full rounded-2xl border border-border-strong bg-bg-card px-4 text-base text-ink-primary disabled:opacity-60"
            />
          )}
        </Field>
      </section>

      <section className="glass-card space-y-3 rounded-[26px] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-ink-primary">
            Pasal Tata Tertib Kos ({value.rules.length})
          </h2>
          <button
            type="button"
            disabled={disabled}
            onClick={() =>
              onChange({
                ...value,
                rules: [
                  ...value.rules,
                  {
                    id: makeClientId("rule"),
                    title: "",
                    body: "",
                  },
                ],
              })
            }
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-brand-forest-soft px-4 text-sm font-semibold text-brand-forest hover:bg-brand-forest hover:text-white disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Tambah Pasal
          </button>
        </div>

        <div className="space-y-3">
          {value.rules.map((rule, idx) => (
            <div
              key={rule.id}
              className="space-y-2.5 rounded-2xl border border-border-ledger bg-bg-page/70 p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-num text-xs font-bold text-ink-secondary">
                  Pasal {idx + 1}
                </span>
                {value.rules.length > 1 ? (
                  <button
                    type="button"
                    disabled={disabled}
                    aria-label={`Hapus pasal ${idx + 1}`}
                    onClick={() =>
                      onChange({
                        ...value,
                        rules: value.rules.filter((row) => row.id !== rule.id),
                      })
                    }
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full text-status-danger hover:bg-status-danger-bg disabled:opacity-45"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                ) : null}
              </div>

              <input
                type="text"
                disabled={disabled}
                placeholder="Judul pasal (misal: Parkir Sepeda Motor)"
                value={rule.title}
                onChange={(e) =>
                  onChange({
                    ...value,
                    rules: value.rules.map((row) =>
                      row.id === rule.id ? { ...row, title: e.target.value } : row
                    ),
                  })
                }
                className="min-h-11 w-full rounded-xl border border-border-strong bg-bg-card px-3.5 text-sm font-semibold text-ink-primary disabled:opacity-60"
              />

              <textarea
                rows={3}
                disabled={disabled}
                placeholder="Isi aturan lengkap untuk penghuni..."
                value={rule.body}
                onChange={(e) =>
                  onChange({
                    ...value,
                    rules: value.rules.map((row) =>
                      row.id === rule.id ? { ...row, body: e.target.value } : row
                    ),
                  })
                }
                className="w-full rounded-xl border border-border-strong bg-bg-card px-3.5 py-2.5 text-sm text-ink-primary disabled:opacity-60"
              />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function ElectronicsGuideBonusEditor({
  value,
  disabled,
  onChange,
  onCopyWa,
}: {
  value: ElectronicsGuideBonusContent;
  disabled: boolean;
  onChange: (next: ElectronicsGuideBonusContent) => void;
  onCopyWa: (title: string, message: string) => void;
}) {
  return (
    <div className="space-y-4">
      <section className="glass-card rounded-[26px] p-5">
        <Field label="Catatan Acuan Tarif PLN Kos">
          {(props) => (
            <textarea
              {...props}
              rows={3}
              disabled={disabled}
              value={value.tariffReferenceNote}
              onChange={(e) =>
                onChange({ ...value, tariffReferenceNote: e.target.value })
              }
              className="w-full rounded-2xl border border-border-strong bg-bg-card px-4 py-2.5 text-sm text-ink-primary disabled:opacity-60"
            />
          )}
        </Field>
      </section>

      <section className="glass-card space-y-3 rounded-[26px] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-ink-primary">
            Tabel Patokan Cas Elektronik ({value.electronicFees.length})
          </h2>
          <button
            type="button"
            disabled={disabled}
            onClick={() =>
              onChange({
                ...value,
                electronicFees: [
                  ...value.electronicFees,
                  {
                    id: makeClientId("fee"),
                    device: "",
                    usageEstimate: "",
                    recommendedFee: "",
                  },
                ],
              })
            }
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-brand-forest-soft px-4 text-sm font-semibold text-brand-forest hover:bg-brand-forest hover:text-white disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Tambah Perangkat
          </button>
        </div>

        <div className="space-y-3">
          {value.electronicFees.map((fee, idx) => (
            <div
              key={fee.id}
              className="space-y-2 rounded-2xl border border-border-ledger bg-bg-page/70 p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-num text-xs font-bold text-ink-secondary">
                  Perangkat #{idx + 1}
                </span>
                {value.electronicFees.length > 1 ? (
                  <button
                    type="button"
                    disabled={disabled}
                    aria-label={`Hapus perangkat ${idx + 1}`}
                    onClick={() =>
                      onChange({
                        ...value,
                        electronicFees: value.electronicFees.filter(
                          (row) => row.id !== fee.id
                        ),
                      })
                    }
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full text-status-danger hover:bg-status-danger-bg disabled:opacity-45"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                ) : null}
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <input
                  type="text"
                  disabled={disabled}
                  placeholder="Nama perangkat"
                  value={fee.device}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      electronicFees: value.electronicFees.map((row) =>
                        row.id === fee.id ? { ...row, device: e.target.value } : row
                      ),
                    })
                  }
                  className="min-h-11 w-full rounded-xl border border-border-strong bg-bg-card px-3.5 text-sm font-medium text-ink-primary disabled:opacity-60"
                />
                <input
                  type="text"
                  disabled={disabled}
                  placeholder="Perkiraan pemakaian"
                  value={fee.usageEstimate}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      electronicFees: value.electronicFees.map((row) =>
                        row.id === fee.id
                          ? { ...row, usageEstimate: e.target.value }
                          : row
                      ),
                    })
                  }
                  className="min-h-11 w-full rounded-xl border border-border-strong bg-bg-card px-3.5 text-sm text-ink-primary disabled:opacity-60"
                />
                <input
                  type="text"
                  disabled={disabled}
                  placeholder="Tarif cas (misal: Rp50.000/bln)"
                  value={fee.recommendedFee}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      electronicFees: value.electronicFees.map((row) =>
                        row.id === fee.id
                          ? { ...row, recommendedFee: e.target.value }
                          : row
                      ),
                    })
                  }
                  className="min-h-11 w-full rounded-xl border border-border-strong bg-bg-card px-3.5 text-sm font-semibold text-brand-forest disabled:opacity-60"
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="glass-card space-y-3 rounded-[26px] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-ink-primary">
            Contoh Pesan WhatsApp ({value.waTemplates.length})
          </h2>
        </div>

        <div className="space-y-3">
          {value.waTemplates.map((tpl) => (
            <div
              key={tpl.id}
              className="space-y-2.5 rounded-2xl border border-border-ledger bg-bg-page/70 p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <input
                  type="text"
                  disabled={disabled}
                  value={tpl.title}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      waTemplates: value.waTemplates.map((row) =>
                        row.id === tpl.id ? { ...row, title: e.target.value } : row
                      ),
                    })
                  }
                  className="min-h-11 flex-1 rounded-xl border border-border-strong bg-bg-card px-3.5 text-sm font-semibold text-ink-primary disabled:opacity-60"
                />
                <button
                  type="button"
                  onClick={() => onCopyWa(tpl.title, tpl.message)}
                  className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-brand-forest-soft px-4 text-sm font-semibold text-brand-forest hover:bg-brand-forest hover:text-white"
                >
                  <Copy className="h-4 w-4" />
                  Salin Pesan
                </button>
              </div>

              <textarea
                rows={5}
                disabled={disabled}
                value={tpl.message}
                onChange={(e) =>
                  onChange({
                    ...value,
                    waTemplates: value.waTemplates.map((row) =>
                      row.id === tpl.id
                        ? { ...row, message: e.target.value }
                        : row
                    ),
                  })
                }
                className="w-full rounded-xl border border-border-strong bg-bg-card px-3.5 py-2.5 text-sm leading-relaxed text-ink-primary disabled:opacity-60"
              />
            </div>
          ))}
        </div>
      </section>

      <section className="glass-card space-y-3 rounded-[26px] p-5">
        <h2 className="font-display text-lg font-bold text-ink-primary">
          Tips Penyesuaian Tarif ({value.tips.length})
        </h2>
        <div className="space-y-2.5">
          {value.tips.map((tip, idx) => (
            <div
              key={tip.id}
              className="space-y-2 rounded-2xl border border-border-ledger bg-bg-page/70 p-4"
            >
              <input
                type="text"
                disabled={disabled}
                placeholder={`Judul tips ${idx + 1}`}
                value={tip.title}
                onChange={(e) =>
                  onChange({
                    ...value,
                    tips: value.tips.map((row) =>
                      row.id === tip.id ? { ...row, title: e.target.value } : row
                    ),
                  })
                }
                className="min-h-11 w-full rounded-xl border border-border-strong bg-bg-card px-3.5 text-sm font-semibold text-ink-primary disabled:opacity-60"
              />
              <textarea
                rows={2}
                disabled={disabled}
                value={tip.detail}
                onChange={(e) =>
                  onChange({
                    ...value,
                    tips: value.tips.map((row) =>
                      row.id === tip.id ? { ...row, detail: e.target.value } : row
                    ),
                  })
                }
                className="w-full rounded-xl border border-border-strong bg-bg-card px-3.5 py-2 text-sm text-ink-primary disabled:opacity-60"
              />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
