-- Allow all authenticated users to view user roles (needed to show admin badges)
CREATE POLICY "Authenticated users can view all roles"
ON public.user_roles
FOR SELECT
USING (auth.role() = 'authenticated');