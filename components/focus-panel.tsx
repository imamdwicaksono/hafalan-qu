"use client";

import { useState } from "react";
import { MushafReaderDialog } from "@/components/mushaf-reader-dialog";
import type { HafalanEntry } from "@/lib/types";

type FocusEntry = HafalanEntry & {
  urgency: string;
};

export function FocusPanel({ entries }: { entries: FocusEntry[] }) {
  const [selectedEntry, setSelectedEntry] = useState<FocusEntry | null>(null);

  return (
    <>
      <article className="card">
        <p className="eyebrow">Fokus Hari Ini</p>
        <h2 className="section-title">Prioritas yang perlu disentuh lebih dulu.</h2>
        <p className="section-subtitle">
          Pilih salah satu hafalan untuk membuka mode baca, lalu ganti tampilan sesuai cara murajaah
          yang paling nyaman.
        </p>

        <div className="preview-list">
          {entries.length > 0 ? (
            entries.map((entry) => (
              <button
                key={entry.id}
                type="button"
                className="preview-row preview-row-button"
                onClick={() => setSelectedEntry(entry)}
              >
                <div>
                  <p className="preview-title">{entry.surah_name}</p>
                  <p className="preview-meta">
                    Ayat {entry.ayah_start} - {entry.ayah_end}
                  </p>
                </div>
                <div>
                  <p className="preview-pill">{entry.urgency}</p>
                  <p className="preview-meta align-right">
                    {new Intl.DateTimeFormat("id-ID", { dateStyle: "medium" }).format(
                      new Date(entry.murajaah_date)
                    )}
                  </p>
                </div>
              </button>
            ))
          ) : (
            <div className="preview-row">
              <div>
                <p className="preview-title">Belum ada tugas aktif</p>
                <p className="preview-meta">
                  Semua hafalan yang ada sudah selesai, atau Anda belum menambahkan catatan baru.
                </p>
              </div>
            </div>
          )}
        </div>
      </article>

      <MushafReaderDialog entry={selectedEntry} onClose={() => setSelectedEntry(null)} />
    </>
  );
}