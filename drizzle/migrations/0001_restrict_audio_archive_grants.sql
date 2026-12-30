REVOKE ALL ON public.audio_clips FROM anon;
REVOKE DELETE, TRUNCATE, REFERENCES, TRIGGER ON public.audio_clips FROM authenticated;
GRANT SELECT, INSERT, UPDATE ON public.audio_clips TO authenticated;