"use client";

import { useEffect, useRef } from "react";
import { useFormState, useFormStatus } from "react-dom";
import { createEntry } from "@/app/actions";
import { SURAH_OPTIONS } from "@/lib/quran";

const initialState = {
  error: "",
  success: false
};

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button className="submit-button" type="submit" disabled={pending}>
      {pending ? "Menyimpan..." : "Simpan Catatan"}
    </button>
  );
}

export function EntryForm() {
  const [state, formAction] = useFormState(createEntry, initialState);
  const formRef = useRef<HTMLFormElement>(null);
  const today = new Date().toISOString().slice(0, 10);

  useEffect(() => {
    if (state.success) {
      formRef.current?.reset();
    }
  }, [state.success]);

  return (
    <section className="card">
      <h2 className="section-title">Tambah Progres Hafalan</h2>
      <p className="section-subtitle">
        Simpan catatan setoran baru, target berikutnya, atau jadwal murajaah yang perlu dikejar.
      </p>

      <form ref={formRef} action={formAction} className="form-grid">
        <div className="field">
          <label htmlFor="surah_name">Nama Surat</label>
          <input
            id="surah_name"
            name="surah_name"
            type="text"
            list="surah-options"
            placeholder="Ketik nama surat"
            autoComplete="off"
            required
          />
          <datalist id="surah-options">
            {SURAH_OPTIONS.map((surah) => (
              <option key={surah} value={surah}>
                {surah}
              </option>
            ))}
          </datalist>
        </div>

        <div className="form-row">
          <div className="field">
            <label htmlFor="ayah_start">Ayat Awal</label>
            <input id="ayah_start" name="ayah_start" type="number" min="1" required />
          </div>

          <div className="field">
            <label htmlFor="ayah_end">Ayat Akhir</label>
            <input id="ayah_end" name="ayah_end" type="number" min="1" required />
          </div>
        </div>

        <div className="form-row">
          <div className="field">
            <label htmlFor="target_type">Jenis Target</label>
            <select id="target_type" name="target_type" defaultValue="Target Baru" required>
              <option value="Target Baru">Target Baru</option>
              <option value="Murajaah">Murajaah</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="status">Status</label>
            <select id="status" name="status" defaultValue="Murajaah" required>
              <option value="Murajaah">Murajaah</option>
              <option value="Selesai">Selesai</option>
            </select>
          </div>
        </div>

        <div className="field">
          <label htmlFor="murajaah_date">Tanggal Target / Murajaah</label>
          <input id="murajaah_date" name="murajaah_date" type="date" defaultValue={today} required />
        </div>

        <div className="field">
          <label htmlFor="notes">Catatan</label>
          <textarea
            id="notes"
            name="notes"
            placeholder="Tulis evaluasi setoran, bagian yang masih lemah, atau target perbaikan."
          />
        </div>

        {state.error ? <p className="message error">{state.error}</p> : null}
        {state.success ? <p className="message success">Catatan berhasil disimpan.</p> : null}
        <p className="field-hint">
          Tips: pakai status <strong>Selesai</strong> untuk setoran yang sudah aman, dan
          <strong> Murajaah</strong> untuk hafalan yang masih perlu pengulangan.
        </p>

        <SubmitButton />
      </form>
    </section>
  );
}
