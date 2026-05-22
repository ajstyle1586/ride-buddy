-- Drop BOTH versions of the policy (with and without trailing space)
DROP POLICY IF EXISTS "Riders can view assigned or pending rides " ON public.rides;
DROP POLICY IF EXISTS "Riders can view assigned or pending rides" ON public.rides;

-- Create new policy that correctly checks user_roles table for rider role
CREATE POLICY "Riders can view assigned or pending rides"
ON public.rides
FOR SELECT
USING (
  (auth.uid() = rider_id) 
  OR (
    status = 'pending' 
    AND EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_roles.user_id = auth.uid()
      AND user_roles.role = 'rider'
    )
  )
);