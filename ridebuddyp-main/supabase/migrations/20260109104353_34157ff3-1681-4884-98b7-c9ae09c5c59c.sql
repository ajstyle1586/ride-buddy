-- Recreate view with SECURITY INVOKER (safer - uses caller's permissions)
DROP VIEW IF EXISTS public.rider_public_profiles;

CREATE VIEW public.rider_public_profiles 
WITH (security_invoker = true) AS
SELECT 
  id,
  user_id,
  avatar_url,
  full_name,
  is_available,
  is_rider,
  is_verified
FROM public.profiles
WHERE is_rider = true;

-- Grant access
GRANT SELECT ON public.rider_public_profiles TO authenticated;
GRANT SELECT ON public.rider_public_profiles TO anon;

-- Add policy to allow authenticated users to view rider profiles through the base table
-- This is needed because the view uses security_invoker
CREATE POLICY "Authenticated users can view rider basic info"
ON public.profiles
FOR SELECT
TO authenticated
USING (is_rider = true);