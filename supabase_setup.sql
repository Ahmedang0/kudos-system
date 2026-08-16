-- Supabase Setup Script for Kudos System

-- 1. Create users table
CREATE TABLE public.users (
  id uuid NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  email text NOT NULL,
  role text DEFAULT 'user'::text,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  CONSTRAINT users_pkey PRIMARY KEY (id)
);

-- Enable RLS on users
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- 2. Create kudos table
CREATE TABLE public.kudos (
  id uuid NOT NULL DEFAULT extensions.uuid_generate_v4(),
  sender_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  recipient_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  message text NOT NULL,
  is_visible boolean DEFAULT true,
  moderated_by uuid REFERENCES public.users(id),
  moderated_at timestamp with time zone,
  moderation_reason text,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  CONSTRAINT kudos_pkey PRIMARY KEY (id),
  CONSTRAINT kudos_message_length CHECK (char_length(message) <= 500),
  CONSTRAINT kudos_no_self_kudos CHECK (sender_id <> recipient_id)
);

-- Enable RLS on kudos
ALTER TABLE public.kudos ENABLE ROW LEVEL SECURITY;

-- 3. RLS Policies for users table

-- Everyone authenticated can read users
CREATE POLICY "Authenticated users can view users" ON public.users
  FOR SELECT USING (auth.role() = 'authenticated');

-- Users can only update their own profile
CREATE POLICY "Users can update own profile" ON public.users
  FOR UPDATE USING (auth.uid() = id);

-- Trigger to automatically create a user profile when a new auth user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.users (id, email, role)
  VALUES (new.id, new.email, 'user');
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- 4. RLS Policies for kudos table

-- Anyone authenticated can read visible kudos
CREATE POLICY "Authenticated users can view visible kudos" ON public.kudos
  FOR SELECT USING (auth.role() = 'authenticated' AND is_visible = true);

-- Admins can read all kudos
CREATE POLICY "Admins can view all kudos" ON public.kudos
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE users.id = auth.uid() AND users.role = 'admin'
    )
  );

-- Authenticated users can insert kudos (sender_id must be themselves)
CREATE POLICY "Users can insert kudos" ON public.kudos
  FOR INSERT WITH CHECK (
    auth.role() = 'authenticated' AND 
    auth.uid() = sender_id
  );

-- Admins can update kudos (for moderation)
CREATE POLICY "Admins can update kudos" ON public.kudos
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE users.id = auth.uid() AND users.role = 'admin'
    )
  );
