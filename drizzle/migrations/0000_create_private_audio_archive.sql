CREATE TABLE public.audio_clips (
 id uuid PRIMARY KEY,
 user_id uuid NOT NULL,
 voice text NOT NULL,
 script text NOT NULL,
 speed double precision NOT NULL,
 energy integer NOT NULL,
 storage_path text NOT NULL UNIQUE,
 status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','ready')),
 created_at timestamptz NOT NULL DEFAULT now(),
 CONSTRAINT audio_clip_path_matches_owner CHECK (storage_path = user_id::text || '/' || id::text || '.wav')
);
GRANT SELECT, INSERT, UPDATE ON public.audio_clips TO authenticated;
GRANT ALL ON public.audio_clips TO service_role;
ALTER TABLE public.audio_clips ENABLE ROW LEVEL SECURITY;
CREATE POLICY audio_clips_select_owner ON public.audio_clips FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY audio_clips_insert_owner ON public.audio_clips FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY audio_clips_update_owner ON public.audio_clips FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE INDEX audio_clips_owner_date_idx ON public.audio_clips (user_id, created_at DESC, id DESC);
CREATE POLICY audio_files_select_owner ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'audio-clips' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY audio_files_insert_owner ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'audio-clips' AND (storage.foldername(name))[1] = (select auth.uid())::text AND name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.wav$');
CREATE POLICY audio_files_update_owner ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'audio-clips' AND (storage.foldername(name))[1] = (select auth.uid())::text) WITH CHECK (bucket_id = 'audio-clips' AND (storage.foldername(name))[1] = (select auth.uid())::text AND name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.wav$');