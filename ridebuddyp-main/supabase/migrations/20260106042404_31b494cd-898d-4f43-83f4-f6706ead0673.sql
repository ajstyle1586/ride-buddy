-- Create user roles enum
CREATE TYPE public.app_role AS ENUM ('admin', 'rider', 'user');

-- Create user_roles table
CREATE TABLE public.user_roles (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    role app_role NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    UNIQUE (user_id, role)
);

-- Enable RLS
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Create security definer function to check roles
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- RLS policies for user_roles
CREATE POLICY "Users can view own roles"
ON public.user_roles
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all roles"
ON public.user_roles
FOR SELECT
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can insert roles"
ON public.user_roles
FOR INSERT
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update roles"
ON public.user_roles
FOR UPDATE
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete roles"
ON public.user_roles
FOR DELETE
USING (public.has_role(auth.uid(), 'admin'));

-- Add rider earnings tracking
ALTER TABLE public.rides ADD COLUMN IF NOT EXISTS rider_earnings numeric DEFAULT 0;

-- Add location coordinates for real-time tracking
ALTER TABLE public.rides ADD COLUMN IF NOT EXISTS pickup_lat double precision;
ALTER TABLE public.rides ADD COLUMN IF NOT EXISTS pickup_lng double precision;
ALTER TABLE public.rides ADD COLUMN IF NOT EXISTS drop_lat double precision;
ALTER TABLE public.rides ADD COLUMN IF NOT EXISTS drop_lng double precision;
ALTER TABLE public.rides ADD COLUMN IF NOT EXISTS rider_current_lat double precision;
ALTER TABLE public.rides ADD COLUMN IF NOT EXISTS rider_current_lng double precision;

-- Enable realtime for rides table
ALTER PUBLICATION supabase_realtime ADD TABLE public.rides;

-- Admin policies for profiles (view all)
CREATE POLICY "Admins can view all profiles"
ON public.profiles
FOR SELECT
USING (public.has_role(auth.uid(), 'admin'));

-- Admin policies for rider_applications
CREATE POLICY "Admins can view all applications"
ON public.rider_applications
FOR SELECT
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update applications"
ON public.rider_applications
FOR UPDATE
USING (public.has_role(auth.uid(), 'admin'));

-- Create rider_earnings table
CREATE TABLE public.rider_earnings (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    rider_id uuid NOT NULL,
    ride_id uuid REFERENCES public.rides(id) ON DELETE CASCADE,
    amount numeric NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

ALTER TABLE public.rider_earnings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Riders can view own earnings"
ON public.rider_earnings
FOR SELECT
USING (auth.uid() = rider_id);

CREATE POLICY "System can insert earnings"
ON public.rider_earnings
FOR INSERT
WITH CHECK (true);

-- Add phone column to profiles for riders
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_available boolean DEFAULT false;