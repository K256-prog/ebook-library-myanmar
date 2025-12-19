-- Drop existing policies that need to be updated
DROP POLICY IF EXISTS "Anyone can view books" ON public.books;

-- Add INSERT policy for profiles (allows signup to work)
CREATE POLICY "Users can insert own profile"
ON public.profiles
FOR INSERT
WITH CHECK (auth.uid() = id);

-- Restrict books viewing to authenticated users only
CREATE POLICY "Authenticated users can view books"
ON public.books
FOR SELECT
USING (auth.role() = 'authenticated');