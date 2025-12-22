-- Add unique username column to profiles
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS username TEXT UNIQUE;

-- Create index for faster username lookups
CREATE INDEX IF NOT EXISTS idx_profiles_username ON public.profiles(username);

-- Rename book_requests to forum_posts and add image support
ALTER TABLE public.book_requests RENAME TO forum_posts;

-- Add image_url column to forum_posts
ALTER TABLE public.forum_posts 
ADD COLUMN IF NOT EXISTS image_url TEXT;

-- Rename book_name to content for general posts
ALTER TABLE public.forum_posts 
RENAME COLUMN book_name TO content;

-- Drop the status column since it's no longer needed for general posts
ALTER TABLE public.forum_posts 
DROP COLUMN IF EXISTS status;

-- Update book_request_likes to forum_post_likes
ALTER TABLE public.book_request_likes RENAME TO forum_post_likes;

-- Rename request_id to post_id in forum_post_likes
ALTER TABLE public.forum_post_likes 
RENAME COLUMN request_id TO post_id;

-- Create comments table
CREATE TABLE public.post_comments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  post_id UUID NOT NULL REFERENCES public.forum_posts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on comments
ALTER TABLE public.post_comments ENABLE ROW LEVEL SECURITY;

-- RLS policies for comments
CREATE POLICY "Authenticated users can view all comments"
ON public.post_comments FOR SELECT
USING (auth.role() = 'authenticated');

CREATE POLICY "Users can insert own comments"
ON public.post_comments FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own comments"
ON public.post_comments FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own comments"
ON public.post_comments FOR DELETE
USING (auth.uid() = user_id);

CREATE POLICY "Admins can manage all comments"
ON public.post_comments FOR ALL
USING (public.has_role(auth.uid(), 'admin'));

-- Create reports table
CREATE TABLE public.post_reports (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  post_id UUID NOT NULL REFERENCES public.forum_posts(id) ON DELETE CASCADE,
  reported_by UUID NOT NULL,
  reason TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on reports
ALTER TABLE public.post_reports ENABLE ROW LEVEL SECURITY;

-- RLS policies for reports
CREATE POLICY "Users can insert reports"
ON public.post_reports FOR INSERT
WITH CHECK (auth.uid() = reported_by);

CREATE POLICY "Admins can view all reports"
ON public.post_reports FOR SELECT
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete reports"
ON public.post_reports FOR DELETE
USING (public.has_role(auth.uid(), 'admin'));

-- Create trigger for comment updated_at
CREATE TRIGGER update_post_comments_updated_at
BEFORE UPDATE ON public.post_comments
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create function to notify admin on report
CREATE OR REPLACE FUNCTION public.notify_admin_on_report()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  admin_record RECORD;
  post_content TEXT;
BEGIN
  -- Get post content
  SELECT content INTO post_content FROM public.forum_posts WHERE id = NEW.post_id;
  
  -- Notify all admins
  FOR admin_record IN 
    SELECT user_id FROM public.user_roles WHERE role = 'admin'
  LOOP
    INSERT INTO public.notifications (user_id, type, title, message, link)
    VALUES (
      admin_record.user_id,
      'personal',
      'ပို့စ် Report',
      'ပို့စ်တစ်ခုကို report ပြုလုပ်ထားပါသည်: ' || LEFT(post_content, 50) || '...',
      '/forum'
    );
  END LOOP;
  RETURN NEW;
END;
$$;

-- Create trigger for report notifications
CREATE TRIGGER on_report_created
AFTER INSERT ON public.post_reports
FOR EACH ROW
EXECUTE FUNCTION public.notify_admin_on_report();

-- Create storage bucket for forum images
INSERT INTO storage.buckets (id, name, public)
VALUES ('forum-images', 'forum-images', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for forum images
CREATE POLICY "Anyone can view forum images"
ON storage.objects FOR SELECT
USING (bucket_id = 'forum-images');

CREATE POLICY "Authenticated users can upload forum images"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'forum-images' AND auth.role() = 'authenticated');

CREATE POLICY "Users can delete own forum images"
ON storage.objects FOR DELETE
USING (bucket_id = 'forum-images' AND auth.uid()::text = (storage.foldername(name))[1]);