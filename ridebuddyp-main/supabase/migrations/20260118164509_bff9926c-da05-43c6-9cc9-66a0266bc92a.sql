-- Fix overly permissive RLS policy on rider_earnings table
-- The current "System can insert earnings" policy uses WITH CHECK (true) which allows anyone to insert

-- Drop the overly permissive policy
DROP POLICY IF EXISTS "System can insert earnings" ON public.rider_earnings;

-- Create a more restrictive policy that only allows riders to have earnings inserted for their own completed rides
-- This ensures earnings can only be inserted for authenticated riders
CREATE POLICY "Riders can have earnings inserted for completed rides" 
ON public.rider_earnings 
FOR INSERT 
WITH CHECK (
  -- The rider_id must match the authenticated user
  auth.uid() = rider_id
  -- AND the ride must exist, be completed, and be assigned to this rider
  AND EXISTS (
    SELECT 1 FROM public.rides 
    WHERE rides.id = ride_id 
    AND rides.rider_id = auth.uid()
    AND rides.status = 'completed'
  )
);