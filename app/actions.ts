"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";

type EntryFormState = {
  error: string;
  success: boolean;
};

function getString(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

export async function createEntry(
  _prevState: EntryFormState,
  formData: FormData
): Promise<EntryFormState> {
  if (!isSupabaseConfigured()) {
    return { error: "Supabase belum dikonfigurasi.", success: false };
  }

  const surahName = getString(formData, "surah_name");
  const ayahStart = Number(getString(formData, "ayah_start"));
  const ayahEnd = Number(getString(formData, "ayah_end"));
  const targetType = getString(formData, "target_type");
  const status = getString(formData, "status");
  const murajaahDate = getString(formData, "murajaah_date");
  const notes = getString(formData, "notes");

  if (!surahName || !ayahStart || !ayahEnd || !targetType || !status || !murajaahDate) {
    return { error: "Semua field utama wajib diisi.", success: false };
  }

  if (ayahEnd < ayahStart) {
    return { error: "Ayat akhir tidak boleh lebih kecil dari ayat awal.", success: false };
  }

  const supabase = createSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Sesi login tidak ditemukan. Silakan login ulang.", success: false };
  }

  const { error } = await supabase.from("hafalan_entries").insert({
    user_id: user.id,
    surah_name: surahName,
    ayah_start: ayahStart,
    ayah_end: ayahEnd,
    target_type: targetType,
    status,
    murajaah_date: murajaahDate,
    notes: notes || null
  });

  if (error) {
    return { error: error.message, success: false };
  }

  revalidatePath("/");
  return { error: "", success: true };
}

export async function deleteEntry(formData: FormData) {
  if (!isSupabaseConfigured()) {
    return;
  }

  const id = getString(formData, "id");
  if (!id) {
    return;
  }

  const supabase = createSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    return;
  }

  await supabase.from("hafalan_entries").delete().eq("id", id).eq("user_id", user.id);
  revalidatePath("/");
}
