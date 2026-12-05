-- Shared Library setup. Run once in the Supabase SQL Editor (safe to run again).

ALTER TABLE public.library_notes ADD COLUMN IF NOT EXISTS subject TEXT;

INSERT INTO storage.buckets (id, name, public)
VALUES ('study-materials', 'study-materials', false)
ON CONFLICT (id) DO NOTHING;

-- Students may only submit pending notes; staff may publish directly
DROP POLICY IF EXISTS "Users can publish notes" ON public.library_notes;
CREATE POLICY "Users can publish notes" ON public.library_notes
  FOR INSERT WITH CHECK (
    auth.uid() = user_id
    AND upvotes_count = 0
    AND downloads_count = 0
    AND (
      status = 'pending'
      OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('moderator', 'admin'))
    )
  );

DROP POLICY IF EXISTS "Users can view their own notes" ON public.library_notes;
CREATE POLICY "Users can view their own notes" ON public.library_notes
  FOR SELECT USING (auth.uid() = user_id);

-- Votes are written only through upvote_note()
ALTER TABLE public.votes ENABLE ROW LEVEL SECURITY;

-- One upvote per user per note
CREATE OR REPLACE FUNCTION public.upvote_note(target UUID)
RETURNS VOID AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Sign in to vote';
  END IF;
  INSERT INTO public.votes (user_id, note_id, vote_type)
  SELECT auth.uid(), id, 'up' FROM public.library_notes WHERE id = target AND status = 'approved'
  ON CONFLICT (user_id, note_id) DO NOTHING;
  IF FOUND THEN
    UPDATE public.library_notes SET upvotes_count = upvotes_count + 1 WHERE id = target;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.count_download(target UUID)
RETURNS VOID AS $$
  UPDATE public.library_notes SET downloads_count = downloads_count + 1
  WHERE id = target AND status = 'approved' AND auth.uid() IS NOT NULL;
$$ LANGUAGE sql SECURITY DEFINER SET search_path = public;
