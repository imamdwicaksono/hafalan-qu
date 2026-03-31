export type HafalanEntry = {
  id: string;
  user_id: string;
  surah_name: string;
  ayah_start: number;
  ayah_end: number;
  target_type: "Target Baru" | "Murajaah";
  status: "Selesai" | "Murajaah";
  murajaah_date: string;
  notes: string | null;
  created_at: string;
};

export type QuranAyah = {
  number: number;
  arabic: string;
  arabic_tajweed: string;
  transliteration: string;
  translation: string;
  page_number: number;
  juz_number: number;
  word_count: number;
};
