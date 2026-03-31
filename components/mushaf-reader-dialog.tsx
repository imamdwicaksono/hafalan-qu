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
  translation: string;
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
const ayahCache = new Map<string, ApiAyah[]>();

function formatDate(date: string) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium"
  }).format(new Date(date));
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
  const [ayahs, setAyahs] = useState<Array<{ number: number; arabic: string; translation: string }>>([]);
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
  }, []);

  useEffect(() => {
    window.localStorage.setItem(MODE_STORAGE_KEY, mode);
  }, [mode]);

  useEffect(() => {
    window.localStorage.setItem(STYLE_STORAGE_KEY, mushafStyle);
  }, [mushafStyle]);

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
          `/api/quran?surah=${surahNumber}&start=${entry.ayah_start}&end=${entry.ayah_end}`,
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
        </div>

        <div className={`mushaf-sheet mushaf-theme-${mushafStyle}`}>
          <div className="mushaf-sheet-head">
            <span className="mushaf-marker">Surat dipilih</span>
            <span className="mushaf-range">
              {entry.surah_name} • {entry.ayah_start}-{entry.ayah_end}
            </span>
          </div>

          {mode === "ringkas" ? (
            <div className="mushaf-body">
              <p className="mushaf-basmala">Bismillahirrahmanirrahim</p>
              <p className="mushaf-instruction">
                Gunakan mode ringkas untuk melihat target bacaan, status hafalan, dan catatan yang perlu
                diperhatikan sebelum mulai murajaah.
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
              </div>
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
                      <p className="ayah-arabic">{ayah.arabic}</p>
                      <p className="ayah-translation">{ayah.translation}</p>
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
                  <p className="mushaf-basmala">Bismillahirrahmanirrahim</p>
                  <div className="mushaf-page">
                    <p className="mushaf-arabic-flow">{combinedArabic}</p>
                  </div>
                </>
              )}
            </div>
          ) : null}
        </div>

        <div className="mushaf-footer">
          <div className="mushaf-checklist">
            <p>Mulai dari ayat pembuka dengan tempo tenang.</p>
            <p>Ganti mode bila ingin melihat ayat satu per satu atau tampilan mushaf penuh.</p>
            <p>Pilih gaya mushaf yang paling nyaman untuk sesi murajaah Anda.</p>
          </div>
          <button type="button" className="submit-button" onClick={onClose}>
            Tutup dan Lanjutkan
          </button>
        </div>
      </section>
    </div>
  );
}