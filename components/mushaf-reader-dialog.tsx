"use client";

import { useEffect, useMemo, useState } from "react";
import { getSurahNumberByName } from "@/lib/quran";
import type { HafalanEntry } from "@/lib/types";

type ReaderMode = "ringkas" | "ayat" | "mushaf";
type MushafStyle = "madinah" | "indopak" | "nusantara" | "minimal";

type ReaderEntry = Pick<
  HafalanEntry,
  "id" | "surah_name" | "ayah_start" | "ayah_end" | "target_type" | "status" | "murajaah_date" | "notes"
> & {
  urgency?: string;
};

type ApiAyah = {
  number: number;
  arabic: string;
  arabic_tajweed: string;
  transliteration: string;
  translation: string;
  page_number: number;
  juz_number: number;
  word_count: number;
};

type ApiResponse = {
  ayahs?: ApiAyah[];
  error?: string;
};

const MODE_OPTIONS: Array<{ value: ReaderMode; label: string }> = [
  { value: "ringkas", label: "Ringkas" },
  { value: "ayat", label: "Ayat" },
  { value: "mushaf", label: "Mushaf" }
];

const STYLE_OPTIONS: Array<{ value: MushafStyle; label: string; caption: string }> = [
  { value: "madinah", label: "Madinah", caption: "Rapi dan lapang" },
  { value: "indopak", label: "IndoPak", caption: "Tebal dan kontras" },
  { value: "nusantara", label: "Nusantara", caption: "Hangat dan lembut" },
  { value: "minimal", label: "Minimal", caption: "Bersih dan fokus" }
];

const MODE_STORAGE_KEY = "hafalanq-mode";
const STYLE_STORAGE_KEY = "hafalanq-mushaf-style";
const LATIN_STORAGE_KEY = "hafalanq-show-latin";
const TRANSLATION_STORAGE_KEY = "hafalanq-show-translation";
const TAJWEED_STORAGE_KEY = "hafalanq-show-tajweed";
const ayahCache = new Map<string, ApiAyah[]>();

const TAJWEED_LABELS: Record<string, string> = {
  ham_wasl: "Hamzatul wasl",
  laam_shamsiyah: "Lam syamsiyah",
  madda_normal: "Mad thabi'i",
  madda_permissible: "Mad jaiz",
  madda_necessary: "Mad lazim",
  ghunnah: "Ghunnah",
  qalaqah: "Qalqalah",
  ikhafa: "Ikhfa",
  idgham_ghunnah: "Idgham ghunnah",
  idgham_wo_ghunnah: "Idgham bila ghunnah",
  iqlab: "Iqlab",
  ikhafa_shafawi: "Ikhfa syafawi",
  idgham_shafawi: "Idgham mimi"
};

function formatDate(date: string) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium"
  }).format(new Date(date));
}

function readBooleanPreference(key: string, fallbackValue: boolean) {
  const storedValue = window.localStorage.getItem(key);

  if (storedValue === "true") {
    return true;
  }

  if (storedValue === "false") {
    return false;
  }

  return fallbackValue;
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderTajweedMarkup(value: string) {
  return escapeHtml(value)
    .replace(/&lt;tajweed class=([a-z_]+)&gt;/g, '<span class="tajweed-mark tajweed-$1">')
    .replace(/&lt;\/tajweed&gt;/g, "</span>")
    .replace(/&lt;span class=end&gt;/g, '<span class="ayah-end-mark">')
    .replace(/&lt;\/span&gt;/g, "</span>");
}

function getTajweedClasses(value: string) {
  const matches = value.matchAll(/class=([a-z_]+)/g);
  const classes = new Set<string>();

  for (const match of matches) {
    if (match[1] && match[1] !== "end") {
      classes.add(match[1]);
    }
  }

  return [...classes];
}

export function MushafReaderDialog({
  entry,
  onClose
}: {
  entry: ReaderEntry | null;
  onClose: () => void;
}) {
  const [mode, setMode] = useState<ReaderMode>("mushaf");
  const [mushafStyle, setMushafStyle] = useState<MushafStyle>("madinah");
  const [showLatin, setShowLatin] = useState(true);
  const [showTranslation, setShowTranslation] = useState(true);
  const [showTajweed, setShowTajweed] = useState(true);
  const [ayahs, setAyahs] = useState<ApiAyah[]>([]);
  const [loadingState, setLoadingState] = useState<"idle" | "loading" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    const storedMode = window.localStorage.getItem(MODE_STORAGE_KEY);
    const storedStyle = window.localStorage.getItem(STYLE_STORAGE_KEY);

    if (storedMode === "ringkas" || storedMode === "ayat" || storedMode === "mushaf") {
      setMode(storedMode);
    }

    if (
      storedStyle === "madinah" ||
      storedStyle === "indopak" ||
      storedStyle === "nusantara" ||
      storedStyle === "minimal"
    ) {
      setMushafStyle(storedStyle);
    }

    setShowLatin(readBooleanPreference(LATIN_STORAGE_KEY, true));
    setShowTranslation(readBooleanPreference(TRANSLATION_STORAGE_KEY, true));
    setShowTajweed(readBooleanPreference(TAJWEED_STORAGE_KEY, true));
  }, []);

  useEffect(() => {
    window.localStorage.setItem(MODE_STORAGE_KEY, mode);
  }, [mode]);

  useEffect(() => {
    window.localStorage.setItem(STYLE_STORAGE_KEY, mushafStyle);
  }, [mushafStyle]);

  useEffect(() => {
    window.localStorage.setItem(LATIN_STORAGE_KEY, String(showLatin));
  }, [showLatin]);

  useEffect(() => {
    window.localStorage.setItem(TRANSLATION_STORAGE_KEY, String(showTranslation));
  }, [showTranslation]);

  useEffect(() => {
    window.localStorage.setItem(TAJWEED_STORAGE_KEY, String(showTajweed));
  }, [showTajweed]);

  useEffect(() => {
    if (!entry) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleEscape);
    };
  }, [entry, onClose]);

  useEffect(() => {
    if (!entry) {
      setAyahs([]);
      setLoadingState("idle");
      setErrorMessage("");
      return;
    }

    const surahNumber = getSurahNumberByName(entry.surah_name);
    if (!surahNumber) {
      setAyahs([]);
      setLoadingState("error");
      setErrorMessage("Surat yang dipilih belum dikenali.");
      return;
    }

    const cacheKey = `${surahNumber}:${entry.ayah_start}:${entry.ayah_end}`;
    const startAyah = entry.ayah_start;
    const endAyah = entry.ayah_end;
    const cachedAyahs = ayahCache.get(cacheKey);

    if (cachedAyahs) {
      setAyahs(cachedAyahs);
      setLoadingState("idle");
      setErrorMessage("");
      return;
    }

    const controller = new AbortController();

    async function loadAyahs() {
      setLoadingState("loading");
      setErrorMessage("");

      try {
        const response = await fetch(
          `/api/quran?surah=${surahNumber}&start=${startAyah}&end=${endAyah}`,
          { signal: controller.signal }
        );

        const payload = (await response.json()) as ApiResponse;

        if (!response.ok || !payload.ayahs || payload.ayahs.length === 0) {
          throw new Error(payload.error || "Gagal memuat ayat.");
        }

        const nextAyahs = payload.ayahs;

        ayahCache.set(cacheKey, nextAyahs);
        setAyahs(nextAyahs);
        setLoadingState(nextAyahs.length > 0 ? "idle" : "error");
      } catch (error) {
        if (!(error instanceof DOMException && error.name === "AbortError")) {
          setAyahs([]);
          setLoadingState("error");
          setErrorMessage(error instanceof Error ? error.message : "Ayat belum bisa dimuat.");
        }
      }
    }

    loadAyahs();

    return () => {
      controller.abort();
    };
  }, [entry, reloadToken]);

  const combinedArabic = useMemo(() => ayahs.map((ayah) => `${ayah.arabic} ۝${ayah.number}`).join(" "), [ayahs]);
  const combinedTajweedArabic = useMemo(() => ayahs.map((ayah) => ayah.arabic_tajweed).join(" "), [ayahs]);
  const combinedTajweedHtml = useMemo(
    () => renderTajweedMarkup(combinedTajweedArabic),
    [combinedTajweedArabic]
  );
  const ayahSummary = useMemo(() => {
    if (ayahs.length === 0) {
      return null;
    }

    const firstAyah = ayahs[0];
    const lastAyah = ayahs[ayahs.length - 1];
    const totalWords = ayahs.reduce((count, ayah) => count + ayah.word_count, 0);

    return {
      juz: firstAyah.juz_number === lastAyah.juz_number ? `Juz ${firstAyah.juz_number}` : `Juz ${firstAyah.juz_number}-${lastAyah.juz_number}`,
      page:
        firstAyah.page_number === lastAyah.page_number
          ? `Halaman ${firstAyah.page_number}`
          : `Halaman ${firstAyah.page_number}-${lastAyah.page_number}`,
      words: `${totalWords} kata`
    };
  }, [ayahs]);
  const tajweedGuide = useMemo(() => {
    const classNames = ayahs.flatMap((ayah) => getTajweedClasses(ayah.arabic_tajweed));
    return [...new Set(classNames)].map((className) => ({
      className,
      label: TAJWEED_LABELS[className] ?? className.replace(/_/g, " ")
    }));
  }, [ayahs]);
  const shouldShowBasmala = Boolean(
    entry && entry.ayah_start === 1 && entry.surah_name !== "At-Taubah" && entry.surah_name !== "Al-Fatihah"
  );

  if (!entry) {
    return null;
  }

  return (
    <div className="mushaf-overlay" role="presentation" onClick={onClose}>
      <section
        className="mushaf-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="mushaf-dialog-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mushaf-header">
          <div>
            <p className="eyebrow">Mode Mushaf</p>
            <h3 id="mushaf-dialog-title" className="mushaf-title">
              {entry.surah_name}
            </h3>
            <p className="mushaf-subtitle">
              Ayat {entry.ayah_start} - {entry.ayah_end}
            </p>
          </div>
          <button
            type="button"
            className="mushaf-close"
            onClick={onClose}
            aria-label="Tutup dialog mushaf"
          >
            Tutup
          </button>
        </div>

        <div className="mushaf-controls">
          <div className="mushaf-control-group">
            <span className="mushaf-control-label">Mode baca</span>
            <div className="mushaf-segmented">
              {MODE_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={mode === option.value ? "mushaf-chip is-active" : "mushaf-chip"}
                  onClick={() => setMode(option.value)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mushaf-control-group">
            <span className="mushaf-control-label">Gaya mushaf</span>
            <div className="mushaf-style-grid">
              {STYLE_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={
                    mushafStyle === option.value ? "mushaf-style-card is-active" : "mushaf-style-card"
                  }
                  onClick={() => setMushafStyle(option.value)}
                >
                  <span className="mushaf-style-title">{option.label}</span>
                  <span className="mushaf-style-caption">{option.caption}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="mushaf-control-group">
            <span className="mushaf-control-label">Bantuan baca</span>
            <div className="mushaf-segmented">
              <button
                type="button"
                className={showLatin ? "mushaf-chip is-active" : "mushaf-chip"}
                onClick={() => setShowLatin((current) => !current)}
              >
                Latin
              </button>
              <button
                type="button"
                className={showTranslation ? "mushaf-chip is-active" : "mushaf-chip"}
                onClick={() => setShowTranslation((current) => !current)}
              >
                Terjemah
              </button>
              <button
                type="button"
                className={showTajweed ? "mushaf-chip is-active" : "mushaf-chip"}
                onClick={() => setShowTajweed((current) => !current)}
              >
                Warna Tajwid
              </button>
            </div>
          </div>
        </div>

        <div className={`mushaf-sheet mushaf-theme-${mushafStyle}`}>
          <div className="mushaf-sheet-head">
            <span className="mushaf-marker">Surat dipilih</span>
            <div className="mushaf-head-meta">
              <span className="mushaf-range">
                {entry.surah_name} • {entry.ayah_start}-{entry.ayah_end}
              </span>
              {ayahSummary ? (
                <div className="mushaf-meta-row">
                  <span className="mushaf-meta-pill">{ayahSummary.juz}</span>
                  <span className="mushaf-meta-pill">{ayahSummary.page}</span>
                  <span className="mushaf-meta-pill">{ayahSummary.words}</span>
                </div>
              ) : null}
            </div>
          </div>

          {mode === "ringkas" ? (
            <div className="mushaf-body">
              {shouldShowBasmala ? <p className="mushaf-basmala">Bismillahirrahmanirrahim</p> : null}
              <p className="mushaf-instruction">
                Gunakan mode ringkas untuk melihat target bacaan, status hafalan, dan bantuan baca yang
                paling relevan sebelum mulai murajaah.
              </p>
              <div className="mushaf-columns">
                <div className="mushaf-block">
                  <p className="mushaf-block-label">Target bacaan</p>
                  <p className="mushaf-block-value">
                    {entry.surah_name} ayat {entry.ayah_start} - {entry.ayah_end}
                  </p>
                </div>
                <div className="mushaf-block">
                  <p className="mushaf-block-label">Jadwal</p>
                  <p className="mushaf-block-value">{formatDate(entry.murajaah_date)}</p>
                </div>
                <div className="mushaf-block">
                  <p className="mushaf-block-label">Jenis</p>
                  <p className="mushaf-block-value">{entry.target_type}</p>
                </div>
                <div className="mushaf-block">
                  <p className="mushaf-block-label">Status</p>
                  <p className="mushaf-block-value">{entry.urgency ?? entry.status}</p>
                </div>
                {ayahSummary ? (
                  <>
                    <div className="mushaf-block">
                      <p className="mushaf-block-label">Cakupan mushaf</p>
                      <p className="mushaf-block-value">
                        {ayahSummary.juz} • {ayahSummary.page}
                      </p>
                    </div>
                    <div className="mushaf-block">
                      <p className="mushaf-block-label">Kepadatan ayat</p>
                      <p className="mushaf-block-value">{ayahSummary.words}</p>
                    </div>
                  </>
                ) : null}
              </div>
              {showLatin && ayahs.length > 0 ? (
                <div className="mushaf-note-card">
                  <p className="mushaf-block-label">Latin cepat</p>
                  <p className="mushaf-support-copy">
                    {ayahs.map((ayah) => ayah.transliteration).filter(Boolean).join(" | ")}
                  </p>
                </div>
              ) : null}
              <div className="mushaf-note-card">
                <p className="mushaf-block-label">Catatan hafalan</p>
                <p className="mushaf-note-copy">
                  {entry.notes || "Belum ada catatan tambahan untuk sesi ini."}
                </p>
              </div>
            </div>
          ) : null}

          {mode === "ayat" ? (
            <div className="mushaf-body">
              {loadingState === "loading" ? (
                <div className="mushaf-loading-shell" aria-live="polite">
                  <p className="mushaf-loading">Sedang memuat ayat pilihan...</p>
                  <div className="mushaf-skeleton-list">
                    <div className="mushaf-skeleton-card" />
                    <div className="mushaf-skeleton-card" />
                  </div>
                </div>
              ) : loadingState === "error" ? (
                <div className="mushaf-state-card" role="status">
                  <p className="mushaf-loading">{errorMessage || "Teks ayat belum bisa dimuat untuk pilihan ini."}</p>
                  <button
                    type="button"
                    className="mushaf-retry"
                    onClick={() => setReloadToken((current) => current + 1)}
                  >
                    Coba Lagi
                  </button>
                </div>
              ) : (
                <div className="ayah-list">
                  {ayahs.map((ayah) => (
                    <article key={ayah.number} className="ayah-card">
                      <div className="ayah-card-head">
                        <span className="ayah-number">Ayat {ayah.number}</span>
                      </div>
                      {showTajweed ? (
                        <p
                          className="ayah-arabic ayah-arabic-tajweed"
                          dangerouslySetInnerHTML={{ __html: renderTajweedMarkup(ayah.arabic_tajweed) }}
                        />
                      ) : (
                        <p className="ayah-arabic">{ayah.arabic}</p>
                      )}
                      {showLatin && ayah.transliteration ? (
                        <p className="ayah-latin">{ayah.transliteration}</p>
                      ) : null}
                      {showTranslation && ayah.translation ? (
                        <p className="ayah-translation">{ayah.translation}</p>
                      ) : null}
                      <div className="ayah-detail-row">
                        <span className="ayah-detail-pill">Juz {ayah.juz_number}</span>
                        <span className="ayah-detail-pill">Hal. {ayah.page_number}</span>
                        <span className="ayah-detail-pill">{ayah.word_count} kata</span>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          ) : null}

          {mode === "mushaf" ? (
            <div className="mushaf-body">
              {loadingState === "loading" ? (
                <div className="mushaf-loading-shell" aria-live="polite">
                  <p className="mushaf-loading">Sedang menyiapkan tampilan mushaf...</p>
                  <div className="mushaf-skeleton-page" />
                </div>
              ) : loadingState === "error" ? (
                <div className="mushaf-state-card" role="status">
                  <p className="mushaf-loading">{errorMessage || "Tampilan mushaf belum tersedia untuk pilihan ini."}</p>
                  <button
                    type="button"
                    className="mushaf-retry"
                    onClick={() => setReloadToken((current) => current + 1)}
                  >
                    Coba Lagi
                  </button>
                </div>
              ) : (
                <>
                  {shouldShowBasmala ? <p className="mushaf-basmala">Bismillahirrahmanirrahim</p> : null}
                  {showTajweed && tajweedGuide.length > 0 ? (
                    <div className="tajweed-guide" aria-label="Panduan warna tajwid">
                      {tajweedGuide.map((item) => (
                        <span key={item.className} className="tajweed-legend-item">
                          <span className={`tajweed-swatch tajweed-${item.className}`} aria-hidden="true" />
                          {item.label}
                        </span>
                      ))}
                    </div>
                  ) : null}
                  <div className="mushaf-page">
                    {showTajweed ? (
                      <p
                        className="mushaf-arabic-flow mushaf-arabic-flow-tajweed"
                        dangerouslySetInnerHTML={{ __html: combinedTajweedHtml }}
                      />
                    ) : (
                      <p className="mushaf-arabic-flow">{combinedArabic}</p>
                    )}
                  </div>
                  {showLatin || showTranslation ? (
                    <div className="mushaf-support-list">
                      {ayahs.map((ayah) => (
                        <article key={ayah.number} className="mushaf-support-card">
                          <p className="mushaf-block-label">Ayat {ayah.number}</p>
                          {showLatin && ayah.transliteration ? (
                            <p className="mushaf-support-copy">{ayah.transliteration}</p>
                          ) : null}
                          {showTranslation && ayah.translation ? (
                            <p className="mushaf-translation-copy">{ayah.translation}</p>
                          ) : null}
                        </article>
                      ))}
                    </div>
                  ) : null}
                </>
              )}
            </div>
          ) : null}
        </div>

        <div className="mushaf-footer">
          <div className="mushaf-checklist">
            <p>Aktifkan Latin saat butuh jembatan baca, lalu matikan kembali agar tetap melatih hafalan.</p>
            <p>Gunakan warna tajwid untuk menonjolkan hukum bacaan yang sering terlewat saat murajaah.</p>
            <p>Pindah ke mode ayat bila ingin mengecek detail per ayat, halaman, dan jumlah kata.</p>
          </div>
          <button type="button" className="submit-button" onClick={onClose}>
            Tutup dan Lanjutkan
          </button>
        </div>
      </section>
    </div>
  );
}