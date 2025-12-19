-- Create storage policies for "Book covers" bucket

-- Allow public read access (anyone can view covers)
CREATE POLICY "Public can view book covers"
ON storage.objects
FOR SELECT
USING (bucket_id = 'Book covers');

-- Allow authenticated admins to upload covers
CREATE POLICY "Admins can upload book covers"
ON storage.objects
FOR INSERT
WITH CHECK (
  bucket_id = 'Book covers' 
  AND public.has_role(auth.uid(), 'admin'::public.app_role)
);

-- Allow authenticated admins to update covers
CREATE POLICY "Admins can update book covers"
ON storage.objects
FOR UPDATE
USING (
  bucket_id = 'Book covers' 
  AND public.has_role(auth.uid(), 'admin'::public.app_role)
);

-- Allow authenticated admins to delete covers
CREATE POLICY "Admins can delete book covers"
ON storage.objects
FOR DELETE
USING (
  bucket_id = 'Book covers' 
  AND public.has_role(auth.uid(), 'admin'::public.app_role)
);