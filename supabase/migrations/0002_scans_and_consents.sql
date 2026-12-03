-- Phase 2: Guided face capture, consent and safe upload

CREATE TABLE IF NOT EXISTS public.scans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status text NOT NULL CHECK (status IN ('pending_upload', 'uploaded', 'analyzing', 'needs_review', 'approved', 'retake_requested')) DEFAULT 'pending_upload',
  created_at timestamptz NOT NULL DEFAULT now(),
  delete_after timestamptz NOT NULL
);

ALTER TABLE public.scans ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.scan_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  scan_id uuid NOT NULL REFERENCES public.scans(id) ON DELETE CASCADE,
  angle text NOT NULL CHECK (angle IN ('front', 'left', 'right')),
  storage_path text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.scan_images ENABLE ROW LEVEL SECURITY;

CREATE POLICY "scans_select_own_or_admin"
  ON public.scans FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY "scans_insert_own"
  ON public.scans FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "scans_delete_own"
  ON public.scans FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "scan_images_select_own_or_admin"
  ON public.scan_images FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.scans
      WHERE scans.id = scan_images.scan_id
      AND (scans.user_id = auth.uid() OR public.is_admin())
    )
  );
