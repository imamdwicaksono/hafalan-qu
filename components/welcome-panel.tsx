import { LogoutButton } from "@/components/logout-button";

export function WelcomePanel({ email }: { email: string }) {
  return (
    <div className="hero-panel">
      <div className="panel-badge">Akun aktif</div>
      <p className="signed-in-label">Masuk sebagai</p>
      <h2 className="signed-in-email">{email}</h2>
      <p className="signed-in-copy">Catatan hafalan Anda tersimpan aman dan terpisah per akun.</p>
      <LogoutButton />
    </div>
  );
}
