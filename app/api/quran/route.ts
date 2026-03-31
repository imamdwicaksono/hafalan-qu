import { NextResponse } from "next/server";

type RemoteAyah = {
  numberInSurah: number;
  text: string;
};

type RemoteEdition = {
  edition: {
    identifier: string;
  };
  ayahs: RemoteAyah[];
};

type RemoteResponse = {
  data: RemoteEdition[];
};

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const surah = Number(requestUrl.searchParams.get("surah"));
  const start = Number(requestUrl.searchParams.get("start"));
  const end = Number(requestUrl.searchParams.get("end"));

  if (!Number.isInteger(surah) || !Number.isInteger(start) || !Number.isInteger(end)) {
    return NextResponse.json({ error: "Parameter ayat tidak valid." }, { status: 400 });
  }

  if (surah < 1 || surah > 114 || start < 1 || end < start) {
    return NextResponse.json({ error: "Rentang ayat tidak valid." }, { status: 400 });
  }

  try {
    const response = await fetch(
      `https://api.alquran.cloud/v1/surah/${surah}/editions/quran-uthmani,id.indonesian`,
      {
        next: { revalidate: 86400 }
      }
    );

    if (!response.ok) {
      return NextResponse.json({ error: "Gagal memuat ayat dari sumber bacaan." }, { status: 502 });
    }

    const payload = (await response.json()) as RemoteResponse;
    const arabicEdition = payload.data.find(
      (edition) => edition.edition.identifier === "quran-uthmani"
    );
    const translationEdition = payload.data.find(
      (edition) => edition.edition.identifier === "id.indonesian"
    );

    if (!arabicEdition || !translationEdition) {
      return NextResponse.json({ error: "Teks ayat belum tersedia." }, { status: 502 });
    }

    const ayahs = arabicEdition.ayahs
      .filter((ayah) => ayah.numberInSurah >= start && ayah.numberInSurah <= end)
      .map((ayah) => ({
        number: ayah.numberInSurah,
        arabic: ayah.text,
        translation:
          translationEdition.ayahs.find(
            (translationAyah) => translationAyah.numberInSurah === ayah.numberInSurah
          )?.text ?? ""
      }));

    if (ayahs.length === 0) {
      return NextResponse.json({ error: "Rentang ayat tidak ditemukan." }, { status: 404 });
    }

    return NextResponse.json(
      { ayahs },
      {
        headers: {
          "Cache-Control": "s-maxage=86400, stale-while-revalidate=43200"
        }
      }
    );
  } catch {
    return NextResponse.json({ error: "Sumber bacaan sedang tidak tersedia." }, { status: 502 });
  }
}