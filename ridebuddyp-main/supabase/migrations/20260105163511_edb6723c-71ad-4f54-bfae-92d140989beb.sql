-- Create rides table for booking rides
CREATE TABLE public.rides (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  rider_id UUID,
  pickup_location TEXT NOT NULL DEFAULT 'Parul University',
  drop_location TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  fare DECIMAL(10,2),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  completed_at TIMESTAMP WITH TIME ZONE
);

-- Enable RLS
ALTER TABLE public.rides ENABLE ROW LEVEL SECURITY;

-- Users can view their own rides
CREATE POLICY "Users can view own rides"
ON public.rides
FOR SELECT
USING (auth.uid() = user_id);

-- Users can create their own rides
CREATE POLICY "Users can create own rides"
ON public.rides
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Users can update their own pending rides
CREATE POLICY "Users can update own pending rides"
ON public.rides
FOR UPDATE
USING (auth.uid() = user_id AND status = 'pending');

-- Riders can view rides assigned to them or pending rides
CREATE POLICY "Riders can view assigned or pending rides"
ON public.rides
FOR SELECT
USING (
  auth.uid() = rider_id OR 
  (status = 'pending' AND EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE user_id = auth.uid() AND is_rider = true
  ))
);

-- Riders can update rides assigned to them
CREATE POLICY "Riders can update assigned rides"
ON public.rides
FOR UPDATE
USING (auth.uid() = rider_id);

-- Create trigger for updated_at
CREATE TRIGGER update_rides_updated_at
BEFORE UPDATE ON public.rides
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();