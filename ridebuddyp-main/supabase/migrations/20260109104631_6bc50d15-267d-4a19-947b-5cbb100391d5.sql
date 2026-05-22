-- Drop the existing policy
DROP POLICY IF EXISTS "Users can update own pending rides" ON public.rides;

-- Create a new policy that allows users to cancel their pending rides
CREATE POLICY "Users can update own pending rides"
ON public.rides
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id AND status = 'pending')
WITH CHECK (auth.uid() = user_id AND status IN ('pending', 'cancelled'));