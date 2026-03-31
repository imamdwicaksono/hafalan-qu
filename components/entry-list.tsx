"use client";

import { useMemo, useState } from "react";
import { deleteEntry } from "@/app/actions";
import { MushafReaderDialog } from "@/components/mushaf-reader-dialog";
import type { HafalanEntry } from "@/lib/types";

function formatDate(date: string) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium"
  }).format(new Date(date));
}

function formatDateInput(date: Date) {
  return date.toISOString().slice(0, 10);
}

function getBadgeClass(status: string) {
  if (status === "Selesai") {
    return "badge selesai";
  }

  return "badge murajaah";
}

function getTargetBadgeClass(targetType: string) {
  if (targetType === "Murajaah") {
    return "badge murajaah";
  }

  return "badge target-baru";
}

export function EntryList({ entries }: { entries: HafalanEntry[] }) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("Semua");
  const [dateFilter, setDateFilter] = useState("Semua");
  const [selectedEntry, setSelectedEntry] = useState<HafalanEntry | null>(null);
  const today = formatDateInput(new Date());

  const filteredEntries = useMemo(() => {
    return entries.filter((entry) => {
      const matchesQuery =
        entry.surah_name.toLowerCase().includes(query.toLowerCase()) ||
        (entry.notes ?? "").toLowerCase().includes(query.toLowerCase());
      const matchesStatus =
        statusFilter === "Semua" ||
        entry.status === statusFilter ||
        entry.target_type === statusFilter;
      const matchesDate =
        dateFilter === "Semua" ||
        (dateFilter === "Hari ini" && entry.murajaah_date === today) ||
        (dateFilter === "Terlambat" && entry.murajaah_date < today && entry.status !== "Selesai") ||
        (dateFilter === "Mendatang" && entry.murajaah_date > today);

      return matchesQuery && matchesStatus && matchesDate;
    });
  }, [dateFilter, entries, query, statusFilter, today]);

  return (
    <>
      <section className="table-card">
        <div className="table-head">
          <div>
            <h2 className="section-title">Riwayat Hafalan</h2>
            <p className="section-subtitle">
              Semua catatan tersusun dari jadwal terbaru agar progres harian lebih mudah dipantau.
            </p>
          </div>
          <p className="result-summary">{filteredEntries.length} catatan tampil</p>
        </div>

        <div className="toolbar">
          <input
            className="toolbar-input"
            type="search"
            placeholder="Cari surat atau catatan..."
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <select
            className="toolbar-select"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="Semua">Semua Status</option>
            <option value="Selesai">Selesai</option>
            <option value="Murajaah">Murajaah</option>
            <option value="Target Baru">Target Baru</option>
          </select>
          <select
            className="toolbar-select"
            value={dateFilter}
            onChange={(event) => setDateFilter(event.target.value)}
          >
            <option value="Semua">Semua Tanggal</option>
            <option value="Hari ini">Hari Ini</option>
            <option value="Terlambat">Terlambat</option>
            <option value="Mendatang">Mendatang</option>
          </select>
        </div>

        <div className="table-wrapper">
          <table className="entry-table">
            <thead>
              <tr>
                <th>Surat</th>
                <th>Ayat</th>
                <th>Jenis</th>
                <th>Status</th>
                <th>Tanggal</th>
                <th>Catatan</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filteredEntries.length > 0 ? (
                filteredEntries.map((entry) => (
                  <tr key={entry.id}>
                    <td data-label="Surat">
                      <button
                        type="button"
                        className="entry-open-button"
                        onClick={() => setSelectedEntry(entry)}
                      >
                        {entry.surah_name}
                      </button>
                    </td>
                    <td data-label="Ayat">
                      {entry.ayah_start} - {entry.ayah_end}
                    </td>
                    <td data-label="Jenis">
                      <span className={getTargetBadgeClass(entry.target_type)}>
                        {entry.target_type}
                      </span>
                    </td>
                    <td data-label="Status">
                      <span className={getBadgeClass(entry.status)}>{entry.status}</span>
                    </td>
                    <td data-label="Tanggal">{formatDate(entry.murajaah_date)}</td>
                    <td data-label="Catatan">{entry.notes || "-"}</td>
                    <td data-label="Aksi">
                      <div className="table-actions">
                        <button
                          type="button"
                          className="table-action table-action-soft"
                          onClick={() => setSelectedEntry(entry)}
                        >
                          Mushaf
                        </button>
                        <form action={deleteEntry}>
                          <input type="hidden" name="id" value={entry.id} />
                          <button className="table-action" type="submit">
                            Hapus
                          </button>
                        </form>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="empty-table-state">
                    Tidak ada catatan yang cocok dengan filter. Coba ubah pencarian atau tambah progres
                    baru.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <MushafReaderDialog entry={selectedEntry} onClose={() => setSelectedEntry(null)} />
    </>
  );
}
