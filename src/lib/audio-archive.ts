import { supabase } from "@/integrations/supabase/client";
import { saveAudioJob, type AudioSaveJob } from "./audio-save";
import type { Database } from "@/integrations/supabase/types";

export type AudioClip = Database["public"]["Tables"]["audio_clips"]["Row"];
export const AUDIO_BUCKET = "audio-clips";

function failed(): never {
  throw new Error("تعذر حفظ المقطع. يمكنك إعادة محاولة الحفظ دون توليده من جديد.");
}

export function saveGeneratedAudio(job: AudioSaveJob) {
  return saveAudioJob(job, {
    currentUserId: async () => {
      const { data, error } = await supabase.auth.getUser();
      return error ? null : (data.user?.id ?? null);
    },
    reserve: async (value, path) => {
      const { error } = await supabase.from("audio_clips").upsert(
        {
          id: value.id,
          user_id: value.userId,
          voice: value.voice,
          script: value.script,
          speed: value.speed,
          energy: value.energy,
          storage_path: path,
          status: "pending",
        },
        { onConflict: "id", ignoreDuplicates: true },
      );
      if (error) failed();
      const result = await supabase
        .from("audio_clips")
        .select("status")
        .eq("id", value.id)
        .eq("user_id", value.userId)
        .single();
      if (result.error || !result.data) failed();
      return result.data.status === "ready" ? "ready" : "pending";
    },
    upload: async (path, blob) => {
      const { error } = await supabase.storage
        .from(AUDIO_BUCKET)
        .upload(path, blob, { contentType: "audio/wav", upsert: true });
      if (error) failed();
    },
    complete: async (value) => {
      const { data, error } = await supabase
        .from("audio_clips")
        .update({ status: "ready" })
        .eq("id", value.id)
        .eq("user_id", value.userId)
        .select("id")
        .single();
      if (error || !data) failed();
    },
  });
}

export async function listAudioClips(userId: string, cursor: { date: string; id: string } | null) {
  let query = supabase
    .from("audio_clips")
    .select("id,user_id,voice,script,speed,energy,storage_path,status,created_at")
    .eq("user_id", userId)
    .eq("status", "ready")
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(10);
  if (cursor) {
    query = query.or(
      `created_at.lt.${cursor.date},and(created_at.eq.${cursor.date},id.lt.${cursor.id})`,
    );
  }
  const { data, error } = await query;
  if (error) throw new Error("تعذر تحميل المقاطع المحفوظة.");
  return data;
}

export async function getClipLinks(clip: AudioClip) {
  const storage = supabase.storage.from(AUDIO_BUCKET);
  const filename = `مقطع-${clip.id}.wav`;
  const [play, download] = await Promise.all([
    storage.createSignedUrl(clip.storage_path, 3600),
    storage.createSignedUrl(clip.storage_path, 3600, { download: filename }),
  ]);
  if (play.error || download.error || !play.data || !download.data) {
    throw new Error("تعذر فتح الملف الصوتي. حاول مرة ثانية.");
  }
  return { play: play.data.signedUrl, download: download.data.signedUrl };
}
