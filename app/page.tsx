import { AuthForm } from "@/components/auth-form";
import { AppNavigation } from "../components/app-navigation";
import { EntryForm } from "@/components/entry-form";
import { FocusPanel } from "@/components/focus-panel";
import { EntryList } from "@/components/entry-list";
import { EmptyState } from "@/components/empty-state";
import { StatCard } from "@/components/stat-card";
import { WelcomePanel } from "@/components/welcome-panel";
import { createSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import type { HafalanEntry } from "@/lib/types";

const previewEntries = [
  {
    surah: "Al-Mulk",
    range: "1 - 10",
    status: "Selesai",
    date: "Hari ini"
  },
  {
    surah: "Yasin",
    range: "1 - 12",
    status: "Murajaah",
    date: "Besok"
  },
  {
    surah: "Ar-Rahman",
    range: "1 - 8",
    status: "Target Baru",
    date: "Pekan ini"
  }
] as const;

async function getCurrentUser() {
  const supabase = createSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  return user;
}

async function getEntries(): Promise<HafalanEntry[]> {
  if (!isSupabaseConfigured()) {
    return [];
  }

  const user = await getCurrentUser();

  if (!user) {
    return [];
  }

  const supabase = createSupabaseServerClient();
  const { data, error } = await supabase
    .from("hafalan_entries")
    .select("*")
    .order("murajaah_date", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return data ?? [];
}

function getStats(entries: HafalanEntry[]) {
  const total = entries.length;
  const selesai = entries.filter((entry) => entry.status === "Selesai").length;
  const murajaah = entries.filter((entry) => entry.status === "Murajaah").length;
  const target = entries.filter((entry) => entry.target_type === "Target Baru").length;

  return { total, selesai, murajaah, target };
}

function getDashboardSummary(entries: HafalanEntry[]) {
  const today = new Date().toISOString().slice(0, 10);
  const overdue = entries.filter(
    (entry) => entry.murajaah_date < today && entry.status !== "Selesai"
  ).length;
  const todayCount = entries.filter((entry) => entry.murajaah_date === today).length;
  const activeSurah = new Set(entries.map((entry) => entry.surah_name)).size;

  return { overdue, todayCount, activeSurah };
}

function getFocusEntries(entries: HafalanEntry[]) {
  const today = new Date().toISOString().slice(0, 10);

  return entries
    .filter((entry) => entry.status !== "Selesai")
    .sort((left, right) => left.murajaah_date.localeCompare(right.murajaah_date))
    .slice(0, 4)
    .map((entry) => ({
      ...entry,
      urgency:
        entry.murajaah_date < today
          ? "Terlambat"
          : entry.murajaah_date === today
            ? "Hari ini"
            : "Berikutnya"
    }));
}

function PreviewSection() {
  return (
    <>
      <section id="progress" className="stats-grid preview-stats scroll-target">
        <StatCard label="Target Pekan Ini" value={7} tone="sand" />
        <StatCard label="Sesi Murajaah" value={4} tone="forest" />
        <StatCard label="Surat Aktif" value={3} tone="sun" />
        <StatCard label="Ritme Harian" value={20} tone="ink" />
      </section>

      <section className="preview-grid">
        <article className="card">
          <p className="eyebrow">Preview Dashboard</p>
          <h2 className="section-title">Tetap terlihat seperti aplikasi, meski belum terkoneksi.</h2>
          <p className="section-subtitle">
            Anda tetap bisa melihat bentuk dashboard, alur target, dan susunan riwayat hafalan sebelum
            semua pengaturan selesai.
          </p>

          <div className="preview-list">
            {previewEntries.map((entry) => (
              <div key={`${entry.surah}-${entry.range}`} className="preview-row">
                <div>
                  <p className="preview-title">{entry.surah}</p>
                  <p className="preview-meta">Ayat {entry.range}</p>
                </div>
                <div>
                  <p className="preview-pill">{entry.status}</p>
                  <p className="preview-meta align-right">{entry.date}</p>
                </div>
              </div>
            ))}
          </div>
        </article>

        <article className="card">
          <p className="eyebrow">Yang Sudah Siap</p>
          <h2 className="section-title">Fondasi aplikasi sudah ada.</h2>
          <div className="check-list">
            <p>Input hafalan per surat dan rentang ayat</p>
            <p>Masuk aman lewat email</p>
            <p>Catatan terpisah untuk tiap akun</p>
            <p>Dashboard statistik dan riwayat hafalan</p>
            <p>Siap dipakai untuk memantau progres harian</p>
          </div>
        </article>
      </section>
    </>
  );
}

export default async function HomePage() {
  const configured = isSupabaseConfigured();
  const user = configured ? await getCurrentUser() : null;
  const entries = configured && user ? await getEntries() : [];
  const stats = getStats(entries);
  const summary = getDashboardSummary(entries);
  const focusEntries = getFocusEntries(entries);
  const navItems = !configured
    ? [
        { href: "#overview", label: "Beranda", shortLabel: "Home", caption: "Ringkasan aplikasi" },
        { href: "#progress", label: "Preview", shortLabel: "Preview", caption: "Lihat bentuk dashboard" },
        { href: "#setup", label: "Setup", shortLabel: "Setup", caption: "Langkah koneksi" }
      ]
    : !user
      ? [
          {
            href: "#overview",
            label: "Beranda",
            shortLabel: "Home",
            caption: "Penjelasan singkat aplikasi"
          },
          {
            href: "#progress",
            label: "Preview",
            shortLabel: "Preview",
            caption: "Contoh isi dashboard"
          },
          { href: "#access", label: "Masuk", shortLabel: "Masuk", caption: "Login dengan magic link" }
        ]
      : [
          {
            href: "#overview",
            label: "Beranda",
            shortLabel: "Home",
            caption: "Ringkasan dan akun aktif"
          },
          {
            href: "#progress",
            label: "Prioritas",
            shortLabel: "Fokus",
            caption: "Statistik dan fokus hari ini"
          },
          { href: "#entry-form", label: "Tambah", shortLabel: "Tambah", caption: "Input progres baru" },
          { href: "#entry-list", label: "Riwayat", shortLabel: "Riwayat", caption: "Semua catatan hafalan" }
        ];

  return (
    <div className="app-shell">
      <AppNavigation items={navItems} />
      <main className="page-shell">
        <section id="overview" className="hero scroll-target">
          <div className="hero-copy">
            <p className="eyebrow">Hafalan Quranku</p>
            <h1>Pantau setoran, murajaah, dan target hafalan dalam satu dashboard.</h1>
            <p className="hero-text">
              Susun catatan hafalan, lihat prioritas hari ini, dan jaga ritme murajaah dalam satu tempat.
            </p>
          </div>
          {user?.email ? (
            <WelcomePanel email={user.email} />
          ) : (
            <div className="hero-panel">
              <div className="panel-badge">Siap dipakai</div>
              <ul className="feature-list">
                <li>Masuk praktis lewat email</li>
                <li>Catatan hafalan tersusun per akun</li>
                <li>Ringkasan progres dan murajaah di satu dashboard</li>
              </ul>
            </div>
          )}
        </section>

        {!configured ? (
          <>
            <PreviewSection />
            <section id="setup" className="scroll-target">
              <EmptyState />
            </section>
          </>
        ) : !user ? (
          <>
            <PreviewSection />
            <section id="access" className="scroll-target">
              <AuthForm />
            </section>
          </>
        ) : (
          <>
            <section id="progress" className="stats-grid scroll-target">
              <StatCard label="Total Catatan" value={stats.total} tone="sand" />
              <StatCard label="Perlu Hari Ini" value={summary.todayCount} tone="forest" />
              <StatCard label="Terlambat" value={summary.overdue} tone="sun" />
              <StatCard label="Surat Aktif" value={summary.activeSurah} tone="ink" />
            </section>

            <section className="preview-grid">
              <FocusPanel entries={focusEntries} />

              <article className="card">
                <p className="eyebrow">Ringkasan Cepat</p>
                <h2 className="section-title">Progress Anda saat ini.</h2>
                <div className="check-list">
                  <p>{stats.selesai} catatan sudah ditandai selesai</p>
                  <p>{stats.murajaah} catatan masih dalam mode murajaah</p>
                  <p>{stats.target} target baru sedang disiapkan</p>
                  <p>Gunakan filter tabel untuk fokus per surat, status, atau tenggat</p>
                </div>
              </article>
            </section>

            <section className="content-grid">
              <div id="entry-form" className="scroll-target">
                <EntryForm />
              </div>
              <div id="entry-list" className="scroll-target">
                <EntryList entries={entries} />
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
