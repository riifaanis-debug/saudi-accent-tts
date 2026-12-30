import { useState } from "react";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getClipLinks, listAudioClips, type AudioClip } from "@/lib/audio-archive";
import { useAudioSession } from "./audio-session";

function ArchiveClip({ clip, name }: { clip: AudioClip; name: string }) {
  const [open, setOpen] = useState(false);
  const links = useQuery({
    queryKey: ["audio-clips", clip.user_id, "links", clip.id],
    queryFn: () => getClipLinks(clip),
    enabled: open,
    staleTime: 50 * 60 * 1000,
  });
  return (
    <article className="space-y-3 rounded-lg border p-4" aria-label={`مقطع ${name}`}>
      <div className="space-y-1">
        <h3 className="font-semibold">{name}</h3>
        <p className="text-xs text-muted-foreground">
          {new Date(clip.created_at).toLocaleString("ar-SA")}
        </p>
        <p className="line-clamp-2 text-sm leading-6">{clip.script}</p>
      </div>
      {!open && (
        <Button variant="secondary" onClick={() => setOpen(true)}>
          تشغيل وتنزيل المقطع
        </Button>
      )}
      {open &&
        (links.isPending ? (
          <p role="status" className="text-sm">
            جاري فتح المقطع…
          </p>
        ) : links.isError ? (
          <>
            <p role="alert" className="text-sm text-destructive">
              تعذر فتح المقطع.
            </p>
            <Button variant="outline" onClick={() => links.refetch()}>
              إعادة محاولة فتح المقطع
            </Button>
          </>
        ) : (
          links.data && (
            <>
              <audio
                aria-label={`تشغيل مقطع ${name}`}
                src={links.data.play}
                controls
                preload="metadata"
                className="w-full"
              />
              <Button asChild variant="secondary">
                <a href={links.data.download}>تنزيل المقطع المحفوظ</a>
              </Button>
            </>
          )
        ))}
    </article>
  );
}

export function AudioArchive({ voiceName }: { voiceName: (voice: string) => string }) {
  const { user } = useAudioSession();
  return user ? <SignedInArchive key={user.id} userId={user.id} voiceName={voiceName} /> : null;
}

function SignedInArchive({
  userId,
  voiceName,
}: {
  userId: string;
  voiceName: (voice: string) => string;
}) {
  const clips = useInfiniteQuery({
    queryKey: ["audio-clips", userId, "list"],
    initialPageParam: null as { date: string; id: string } | null,
    queryFn: ({ pageParam }) => listAudioClips(userId, pageParam),
    getNextPageParam: (page) => {
      const last = page.at(-1);
      return last ? { date: last.created_at, id: last.id } : undefined;
    },
  });
  const rows = clips.data?.pages.flat() ?? [];
  return (
    <Card className="shadow-sm">
      <CardContent className="space-y-4 p-5 sm:p-6">
        <h2 className="text-base font-semibold">مقاطعي المحفوظة</h2>
        {clips.isPending ? (
          <p role="status" className="text-sm">
            جاري تحميل الأرشيف…
          </p>
        ) : clips.isError ? (
          <>
            <p role="alert" className="text-sm text-destructive">
              تعذر تحميل الأرشيف.
            </p>
            <Button variant="outline" onClick={() => clips.refetch()}>
              إعادة تحميل الأرشيف
            </Button>
          </>
        ) : (
          <>
            {!rows.length && (
              <p className="text-sm text-muted-foreground">
                لا توجد مقاطع محفوظة بعد. ولّد مقطعك الأول وسيُحفظ تلقائياً هنا.
              </p>
            )}
            {rows.map((clip) => (
              <ArchiveClip key={clip.id} clip={clip} name={voiceName(clip.voice)} />
            ))}
            {clips.hasNextPage && (
              <Button
                variant="outline"
                disabled={clips.isFetchingNextPage}
                onClick={() => clips.fetchNextPage()}
              >
                {clips.isFetchingNextPage ? "جاري التحميل…" : "عرض مقاطع أقدم"}
              </Button>
            )}
            {clips.isFetchNextPageError && (
              <p role="alert" className="text-sm text-destructive">
                تعذر تحميل المقاطع الأقدم. حاول مرة ثانية.
              </p>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
