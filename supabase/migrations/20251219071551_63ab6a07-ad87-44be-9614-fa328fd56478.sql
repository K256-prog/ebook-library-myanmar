-- Create user_downloads table to track download history
CREATE TABLE public.user_downloads (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  book_id UUID NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  downloaded_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  file_size BIGINT,
  status TEXT DEFAULT 'completed'
);

-- Create index for faster queries
CREATE INDEX idx_user_downloads_user_id ON public.user_downloads(user_id);
CREATE INDEX idx_user_downloads_downloaded_at ON public.user_downloads(downloaded_at DESC);

-- Enable Row Level Security
ALTER TABLE public.user_downloads ENABLE ROW LEVEL SECURITY;

-- Users can view their own downloads
CREATE POLICY "Users can view own downloads" 
ON public.user_downloads 
FOR SELECT 
USING (auth.uid() = user_id);

-- Users can insert their own downloads
CREATE POLICY "Users can insert own downloads" 
ON public.user_downloads 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

-- Admins can view all downloads
CREATE POLICY "Admins can view all downloads" 
ON public.user_downloads 
FOR SELECT 
USING (has_role(auth.uid(), 'admin'::app_role));

-- Admins can manage all downloads
CREATE POLICY "Admins can manage all downloads" 
ON public.user_downloads 
FOR ALL 
USING (has_role(auth.uid(), 'admin'::app_role));