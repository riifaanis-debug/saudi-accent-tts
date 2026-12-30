import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";
import { useAudioSession } from "./audio-session";

export function AudioAccount({ busy }: { busy: boolean }) {
  const { user, loading } = useAudioSession();
  const queryClient = useQueryClient();
  const [working, setWorking] = useState(false);
  async function signIn(provider: "google" | "lovable") {
    setWorking(true);
    try {
      const result = await lovable.auth.signInWithOAuth(provider, {
        redirect_uri: window.location.origin,
      });
      if (result.error) toast.error("تعذر تسجيل الدخول. حاول مرة ثانية.");
    } catch {
      toast.error("تعذر تسجيل الدخول. حاول مرة ثانية.");
    } finally {
      setWorking(false);
    }
  }
  async function signOut() {
    setWorking(true);
    try {
      await queryClient.cancelQueries({ queryKey: ["audio-clips"] });
      queryClient.removeQueries({ queryKey: ["audio-clips"] });
      const { error } = await supabase.auth.signOut();
      if (error) toast.error("تعذر تسجيل الخروج. حاول مرة ثانية.");
    } catch {
      toast.error("تعذر تسجيل الخروج. حاول مرة ثانية.");
    } finally {
      setWorking(false);
    }
  }
  return (
    <Card className="shadow-sm">
      <CardContent className="space-y-3 p-5 sm:p-6">
        {loading ? (
          <p role="status" className="text-sm text-muted-foreground">
            جاري التحقق من الحساب…
          </p>
        ) : user ? (
          <>
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
              <div className="min-w-0">
                <p className="font-semibold">الحفظ التلقائي مفعّل</p>
                <p className="truncate text-xs text-muted-foreground" dir="ltr">
                  {user.email}
                </p>
              </div>
              <Button variant="outline" disabled={busy || working} onClick={signOut}>
                تسجيل الخروج
              </Button>
            </div>
            <p className="text-xs leading-6 text-muted-foreground">
              مقاطعك خاصة بحسابك. انتظر ظهور «تم حفظ المقطع» قبل إغلاق الصفحة.
            </p>
          </>
        ) : (
          <>
            <p className="font-semibold">سجّل الدخول لحفظ مقاطعك تلقائياً</p>
            <p className="text-sm leading-6 text-muted-foreground">
              ارجع لمقاطعك بعد إغلاق الصفحة، وشغّلها أو نزّلها من أرشيفك الخاص.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Button
                variant="outline"
                className="google-account-button h-11 gap-2.5 px-3 text-sm font-medium"
                disabled={busy || working}
                onClick={() => signIn("google")}
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" className="!size-[18px] shrink-0">
                  <path
                    fill="#4285F4"
                    d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                  />
                </svg>
                المتابعة باستخدام Google
              </Button>
              <Button
                variant="outline"
                className="h-11 text-sm"
                disabled={busy || working}
                onClick={() => signIn("lovable")}
              >
                <LovableMark className="!size-[18px]" />
                المتابعة باستخدام Lovable
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              دون تسجيل الدخول يمكنك التوليد والتنزيل، لكن المقطع لن يُحفظ داخل الموقع.
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
}
