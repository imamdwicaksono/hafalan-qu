"use client";

import type { FormEvent } from "react";
import { useState, useTransition } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export function AuthForm() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    startTransition(async () => {
      try {
        const supabase = createSupabaseBrowserClient();
        const redirectTo = `${window.location.origin}/auth/callback`;
        const { error } = await supabase.auth.signInWithOtp({
          email,
          options: {
            emailRedirectTo: redirectTo
          }
        });

        if (error) {
          setMessage(error.message);
          return;
        }

        setMessage("Tautan masuk telah dikirim ke email Anda.");
        setEmail("");
      } catch (error) {
        setMessage(error instanceof Error ? error.message : "Gagal mengirim tautan masuk.");
      }
    });
  }

  return (
    <section className="card">
      <h2 className="section-title">Masuk untuk mulai mencatat hafalan</h2>
      <p className="section-subtitle">
        Masukkan email Anda untuk menerima tautan masuk. Setelah masuk, catatan Anda hanya terlihat
        di akun sendiri.
      </p>
      <form className="form-grid" onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            name="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="nama@email.com"
            required
          />
        </div>
        {message ? <p className="message success">{message}</p> : null}
        <button className="submit-button" type="submit" disabled={isPending}>
          {isPending ? "Mengirim..." : "Kirim Tautan Masuk"}
        </button>
      </form>
    </section>
  );
}
