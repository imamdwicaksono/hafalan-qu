import { createSupabaseAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import type { QuranAyah } from "@/lib/types";

const QURAN_API_BASE_URL = "https://api.quran.com/api/v4";
const VERSES_PER_PAGE = 50;

type RemoteWord = {
  char_type_name: string;
  transliteration?: {
    text: string | null;
  };
};

type RemoteVerse = {
  verse_number: number;
  text_uthmani?: string;
  text_uthmani_tajweed?: string;
  page_number: number;
  juz_number: number;
  words?: RemoteWord[];
  translations?: Array<{
    text: string;
  }>;
};

type RemoteResponse = {
  verses?: RemoteVerse[];
  pagination?: {
    next_page: number | null;
  };
};

type QuranAyahRow = {
  surah_number: number;
  ayah_number: number;
  arabic: string;
  arabic_tajweed: string;
  transliteration: string;
  translation: string;
  page_number: number;
  juz_number: number;
  word_count: number;
  updated_at?: string;
};

function stripHtmlTags(value: string) {
  return value.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function buildTransliteration(words: RemoteWord[] = []) {
  return words
    .filter((word) => word.char_type_name === "word")
    .map((word) => word.transliteration?.text?.trim())
    .filter((value): value is string => Boolean(value))
    .join(" ");
}

function mapRowToAyah(row: QuranAyahRow): QuranAyah {
  return {
    number: row.ayah_number,
    arabic: row.arabic,
    arabic_tajweed: row.arabic_tajweed,
    transliteration: row.transliteration,
    translation: row.translation,
    page_number: row.page_number,
    juz_number: row.juz_number,
    word_count: row.word_count
  };
}

async function fetchVersePage(surah: number, page: number) {
  const response = await fetch(
    `${QURAN_API_BASE_URL}/verses/by_chapter/${surah}?words=true&translations=33&fields=text_uthmani,text_uthmani_tajweed&page=${page}&per_page=${VERSES_PER_PAGE}`,
    {
      headers: {
        Accept: "application/json"
      },
      next: { revalidate: 86400 }
    }
  );

  if (!response.ok) {
    throw new Error("Gagal memuat ayat dari sumber bacaan.");
  }

  return (await response.json()) as RemoteResponse;
}

function mapRemoteVerseToRow(surah: number, verse: RemoteVerse): QuranAyahRow {
  return {
    surah_number: surah,
    ayah_number: verse.verse_number,
    arabic: verse.text_uthmani ?? "",
    arabic_tajweed: verse.text_uthmani_tajweed ?? verse.text_uthmani ?? "",
    transliteration: buildTransliteration(verse.words),
    translation: stripHtmlTags(verse.translations?.[0]?.text ?? ""),
    page_number: verse.page_number,
    juz_number: verse.juz_number,
    word_count: verse.words?.filter((word) => word.char_type_name === "word").length ?? 0,
    updated_at: new Date().toISOString()
  };
}

async function fetchRemoteRange(surah: number, start: number, end: number) {
  const startPage = Math.floor((start - 1) / VERSES_PER_PAGE) + 1;
  const endPage = Math.floor((end - 1) / VERSES_PER_PAGE) + 1;
  const responses = await Promise.all(
    Array.from({ length: endPage - startPage + 1 }, (_, index) => fetchVersePage(surah, startPage + index))
  );

  return responses
    .flatMap((payload) => payload.verses ?? [])
    .filter((verse) => verse.verse_number >= start && verse.verse_number <= end)
    .map((verse) => mapRemoteVerseToRow(surah, verse));
}

async function fetchEntireSurah(surah: number) {
  const ayahs: QuranAyahRow[] = [];
  let nextPage: number | null = 1;

  while (nextPage) {
    const payload = await fetchVersePage(surah, nextPage);

    ayahs.push(...(payload.verses ?? []).map((verse) => mapRemoteVerseToRow(surah, verse)));
    nextPage = payload.pagination?.next_page ?? null;
  }

  return ayahs;
}

async function getCachedRange(surah: number, start: number, end: number) {
  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase
    .from("quran_ayahs")
    .select(
      "surah_number, ayah_number, arabic, arabic_tajweed, transliteration, translation, page_number, juz_number, word_count"
    )
    .eq("surah_number", surah)
    .gte("ayah_number", start)
    .lte("ayah_number", end)
    .order("ayah_number", { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []) as QuranAyahRow[];
}

export async function syncSurahToDatabase(surah: number) {
  if (!isSupabaseAdminConfigured()) {
    return [] as QuranAyah[];
  }

  const rows = await fetchEntireSurah(surah);
  const supabase = createSupabaseAdminClient();
  const { error } = await supabase
    .from("quran_ayahs")
    .upsert(rows, { onConflict: "surah_number,ayah_number" });

  if (error) {
    throw new Error(error.message);
  }

  return rows.map(mapRowToAyah);
}

export async function getQuranAyahsRange(options: { surah: number; start: number; end: number }) {
  const { surah, start, end } = options;
  const expectedCount = end - start + 1;

  if (isSupabaseAdminConfigured()) {
    try {
      const cachedAyahs = await getCachedRange(surah, start, end);

      if (cachedAyahs.length === expectedCount) {
        return cachedAyahs.map(mapRowToAyah);
      }

      await syncSurahToDatabase(surah);

      const hydratedAyahs = await getCachedRange(surah, start, end);
      if (hydratedAyahs.length === expectedCount) {
        return hydratedAyahs.map(mapRowToAyah);
      }
    } catch {
      // Fall back to the remote source if the database cache is unavailable.
    }
  }

  return (await fetchRemoteRange(surah, start, end)).map(mapRowToAyah);
}