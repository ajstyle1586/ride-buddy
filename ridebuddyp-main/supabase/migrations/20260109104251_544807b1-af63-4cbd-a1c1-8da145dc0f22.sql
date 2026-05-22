-- Drop the problematic policy that exposes all rider data
DROP POLICY IF EXISTS "Public profiles are viewable" ON public.profiles;

-- Create a secure view for public rider information (only non-sensitive fields)
CREATE OR REPLACE VIEW public.rider_public_profiles AS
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

-- Grant access to authenticated users
GRANT SELECT ON public.rider_public_profiles TO authenticated;
GRANT SELECT ON public.rider_public_profiles TO anon;