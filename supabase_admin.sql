-- Lets admins change roles from the Moderator Panel. Run once in the Supabase SQL Editor.
-- SECURITY DEFINER runs as the owner, so the protect_profile_role trigger allows the update.
CREATE OR REPLACE FUNCTION public.set_user_role(target UUID, new_role TEXT)
RETURNS VOID AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin') THEN
    RAISE EXCEPTION 'Only admins can change roles';
  END IF;
  IF target = auth.uid() THEN
    RAISE EXCEPTION 'You cannot change your own role';
  END IF;
  UPDATE public.profiles SET role = new_role WHERE id = target;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'User not found';
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
