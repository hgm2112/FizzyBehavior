"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function RealtimeRefresh({
  squadId,
  userId,
}: {
  squadId: string | null;
  userId: string;
}) {
  const router = useRouter();

  useEffect(() => {
    const supabase = createClient();
    const filter = squadId ? `squad_id=eq.${squadId}` : `user_id=eq.${userId}`;

    const channel = supabase
      .channel(`pop-logs-refresh-${squadId ?? userId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "pop_logs",
          filter,
        },
        () => {
          router.refresh();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [router, squadId, userId]);

  return null;
}
