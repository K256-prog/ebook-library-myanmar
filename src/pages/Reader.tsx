import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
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
      <div className="fixed inset-0 bg-[#1a1a1a] flex flex-col">
        {/* Minimal header during loading */}
        <header className="bg-[#0d0d0d] border-b border-border/50 p-3 flex items-center gap-3 shrink-0">
          <div className="h-8 w-24 bg-secondary/50 rounded animate-pulse" />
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
      <div className="fixed inset-0 bg-[#1a1a1a] flex flex-col">
        <header className="bg-[#0d0d0d] border-b border-border/50 p-3">
          <Button 
            variant="ghost" 
            size="sm"
            className="text-foreground hover:bg-secondary"
            onClick={() => navigate('/')}
          >
            <ArrowLeft className="h-5 w-5 mr-2" />
            ပြန်ထွက်ရန်
          </Button>
        </header>
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center space-y-4 px-4">
            <BookOpen className="h-16 w-16 mx-auto text-muted-foreground" />
            <p className="text-destructive">{error}</p>
            <Button onClick={() => navigate('/')}>စာအုပ်တိုက်သို့ ပြန်သွားမည်</Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-[#1a1a1a] flex flex-col overflow-hidden">
      {/* Clean header with back button */}
      <header className="bg-[#0d0d0d] border-b border-border/50 p-2 sm:p-3 flex items-center gap-2 sm:gap-3 shrink-0 z-50">
        <Button 
          variant="ghost" 
          size="sm"
          className="text-foreground hover:bg-secondary gap-1 sm:gap-2"
          onClick={() => navigate('/')}
        >
          <ArrowLeft className="h-4 w-4 sm:h-5 sm:w-5" />
          <span className="text-sm">ပြန်ထွက်ရန်</span>
        </Button>
        <div className="h-4 w-px bg-border/50" />
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <BookOpen className="h-4 w-4 text-primary shrink-0" />
          <h1 className="font-medium text-xs sm:text-sm text-foreground/90 truncate">{bookTitle}</h1>
        </div>
      </header>

      {/* PDF Viewer - True Full Screen */}
      <main className="flex-1 relative bg-[#1a1a1a]">
        {embedUrl && (
          <iframe
            src={embedUrl}
            title={bookTitle}
            className="absolute inset-0 w-full h-full border-0"
            allow="autoplay"
            sandbox="allow-scripts allow-same-origin"
            referrerPolicy="no-referrer"
            loading="lazy"
            style={{ 
              background: '#1a1a1a',
            }}
          />
        )}
        
        {/* Invisible overlay to prevent right-click */}
        <div 
          className="absolute inset-0 pointer-events-none select-none"
          onContextMenu={(e) => e.preventDefault()}
          aria-hidden="true"
        />
      </main>
    </div>
  );
}
