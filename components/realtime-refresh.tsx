"use client";

import { useEffect, useRef } from "react";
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
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const supabase = createClient();
    const filter = squadId ? `squad_id=eq.${squadId}` : `user_id=eq.${userId}`;

    function scheduleRefresh() {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        router.refresh();
      }, 250);
    }

    const channel = supabase
      .channel(`pop-feed-refresh-${squadId ?? userId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "pop_logs",
          filter,
        },
        scheduleRefresh,
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "pop_comments",
        },
        scheduleRefresh,
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "pop_likes",
        },
        scheduleRefresh,
      )
      .subscribe();

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      supabase.removeChannel(channel);
    };
  }, [router, squadId, userId]);

  return null;
}
