-- Create notifications table
CREATE TABLE public.notifications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('personal', 'global')),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  link TEXT,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can view own notifications" 
ON public.notifications 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can update own notifications" 
ON public.notifications 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own notifications" 
ON public.notifications 
FOR DELETE 
USING (auth.uid() = user_id);

CREATE POLICY "System can insert notifications" 
ON public.notifications 
FOR INSERT 
WITH CHECK (true);

-- Create index for faster queries
CREATE INDEX idx_notifications_user_id ON public.notifications(user_id);
CREATE INDEX idx_notifications_is_read ON public.notifications(user_id, is_read);

-- Function to create notification for book request status change
CREATE OR REPLACE FUNCTION public.notify_request_fulfilled()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Only notify when status changes to 'တင်ပေးပြီးပါပြီ'
  IF NEW.status = 'တင်ပေးပြီးပါပြီ' AND (OLD.status IS NULL OR OLD.status != 'တင်ပေးပြီးပါပြီ') THEN
    INSERT INTO public.notifications (user_id, type, title, message, link)
    VALUES (
      NEW.user_id,
      'personal',
      'စာအုပ်တောင်းဆိုမှု',
      'သင်တောင်းဆိုထားသော ' || NEW.book_name || ' စာအုပ်ကို တင်ပေးပြီးပါပြီ။',
      '/forum'
    );
  END IF;
  RETURN NEW;
END;
$$;

-- Trigger for book request status change
CREATE TRIGGER on_book_request_fulfilled
  AFTER UPDATE ON public.book_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_request_fulfilled();

-- Function to notify all users when a new book is added
CREATE OR REPLACE FUNCTION public.notify_new_book()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  user_record RECORD;
BEGIN
  -- Insert notification for all users
  FOR user_record IN SELECT id FROM auth.users LOOP
    INSERT INTO public.notifications (user_id, type, title, message, link)
    VALUES (
      user_record.id,
      'global',
      'စာအုပ်အသစ်',
      'စာအုပ်အသစ်တက်လာပါပြီ - ' || NEW.title || ' ကို အခုပဲ ဖတ်ရှုလိုက်ပါ။',
      '/'
    );
  END LOOP;
  RETURN NEW;
END;
$$;

-- Trigger for new book added
CREATE TRIGGER on_new_book_added
  AFTER INSERT ON public.books
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_new_book();