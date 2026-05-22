-- Remove the view approach - it's causing RLS issues
DROP VIEW IF EXISTS public.rider_public_profiles;

-- Drop the overly permissive policy we just created
DROP POLICY IF EXISTS "Authenticated users can view rider basic info" ON public.profiles;