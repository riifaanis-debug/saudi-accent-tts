import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

const SessionContext = createContext<{ user: User | null; loading: boolean }>({
  user: null,
  loading: true,
});
export const useAudioSession = () => useContext(SessionContext);

export function AudioSessionProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const [session, setSession] = useState<{ user: User | null; loading: boolean }>({
    user: null,
    loading: true,
  });
  useEffect(() => {
    let active = true;
    let receivedEvent = false;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, value) => {
      if (!["INITIAL_SESSION", "SIGNED_IN", "SIGNED_OUT", "USER_UPDATED"].includes(event)) return;
      receivedEvent = true;
      if (active) setSession({ user: value?.user ?? null, loading: false });
      if (event === "INITIAL_SESSION") return;
      // Do not invoke auth methods from this callback; cache work runs outside it.
      queueMicrotask(() => {
        if (!active) return;
        if (event === "SIGNED_OUT") queryClient.removeQueries({ queryKey: ["audio-clips"] });
        else void queryClient.invalidateQueries({ queryKey: ["audio-clips"] });
        void router.invalidate();
      });
    });
    void supabase.auth
      .getSession()
      .then(({ data }) => {
        if (active && !receivedEvent)
          setSession({ user: data.session?.user ?? null, loading: false });
      })
      .catch(() => {
        if (active && !receivedEvent) setSession({ user: null, loading: false });
      });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [queryClient, router]);
  return <SessionContext.Provider value={session}>{children}</SessionContext.Provider>;
}
