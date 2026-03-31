"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export function LogoutButton() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleLogout() {
    startTransition(async () => {
      const supabase = createSupabaseBrowserClient();
      await supabase.auth.signOut();
      router.refresh();
    });
  }

  return (
    <button className="ghost-button" type="button" onClick={handleLogout} disabled={isPending}>
      {isPending ? "Keluar..." : "Logout"}
    </button>
  );
}
