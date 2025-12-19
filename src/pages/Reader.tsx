import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowLeft, BookOpen, Loader2 } from 'lucide-react';

export default function Reader() {
  const { bookId } = useParams<{ bookId: string }>();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [embedUrl, setEmbedUrl] = useState<string | null>(null);
  const [bookTitle, setBookTitle] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;
    
    if (!user) {
      navigate('/auth');
      return;
    }

    const fetchBookEmbed = async () => {
      try {
        setLoading(true);
        setError(null);

        const { data, error: fnError } = await supabase.functions.invoke('book-reader', {
          body: { bookId },
        });

        if (fnError) {
          throw new Error(fnError.message || 'Failed to load book');
        }

        if (data?.error) {
          throw new Error(data.error);
        }

        setEmbedUrl(data.embedUrl);
        setBookTitle(data.title || 'စာအုပ်ဖတ်ခြင်း');
      } catch (err: any) {
        console.error('Error loading book:', err);
        setError(err.message || 'စာအုပ်ကို ဖွင့်၍မရပါ');
      } finally {
        setLoading(false);
      }
    };

    if (bookId) {
      fetchBookEmbed();
    }
  }, [bookId, user, authLoading, navigate]);

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <header className="glass border-b border-border p-4 flex items-center gap-4">
          <Skeleton className="h-10 w-10" />
          <Skeleton className="h-6 w-48" />
        </header>
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center space-y-4">
            <Loader2 className="h-12 w-12 animate-spin mx-auto text-primary" />
            <p className="text-muted-foreground">စာအုပ်ကို ဖွင့်နေပါသည်...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <header className="glass border-b border-border p-4">
          <Button variant="ghost" onClick={() => navigate('/')}>
            <ArrowLeft className="h-5 w-5 mr-2" />
            ပြန်သွားမည်
          </Button>
        </header>
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center space-y-4">
            <BookOpen className="h-16 w-16 mx-auto text-muted-foreground" />
            <p className="text-destructive">{error}</p>
            <Button onClick={() => navigate('/')}>စာအုပ်တိုက်သို့ ပြန်သွားမည်</Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="glass border-b border-border p-3 sm:p-4 flex items-center gap-3 shrink-0">
        <Button variant="ghost" size="sm" onClick={() => navigate('/')}>
          <ArrowLeft className="h-5 w-5 mr-1 sm:mr-2" />
          <span className="hidden sm:inline">ပြန်သွားမည်</span>
        </Button>
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <BookOpen className="h-5 w-5 text-primary shrink-0" />
          <h1 className="font-semibold text-sm sm:text-base truncate">{bookTitle}</h1>
        </div>
      </header>

      {/* PDF Viewer - Full Screen */}
      <main className="flex-1 relative">
        {embedUrl && (
          <iframe
            src={embedUrl}
            title={bookTitle}
            className="absolute inset-0 w-full h-full border-0"
            allow="autoplay"
            sandbox="allow-scripts allow-same-origin"
            referrerPolicy="no-referrer"
            loading="lazy"
          />
        )}
        
        {/* Overlay to prevent right-click context menu */}
        <div 
          className="absolute inset-0 pointer-events-none"
          onContextMenu={(e) => e.preventDefault()}
        />
      </main>
    </div>
  );
}
