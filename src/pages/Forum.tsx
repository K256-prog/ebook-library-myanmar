import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { BookOpen, Download, LogOut, Settings, ArrowLeft } from 'lucide-react';
import { useUserDownloads } from '@/hooks/useDownloads';
import DownloadsList from '@/components/DownloadsList';
import BookRequestForum from '@/components/BookRequestForum';
import { useState } from 'react';

export default function Forum() {
  const navigate = useNavigate();
  const { user, signOut, isAdmin, loading } = useAuth();
  const [downloadsOpen, setDownloadsOpen] = useState(false);
  const { data: downloads } = useUserDownloads();

  useEffect(() => {
    if (!loading && !user) {
      navigate('/auth');
    }
  }, [user, loading, navigate]);

  const handleSignOut = async () => {
    await signOut();
    navigate('/auth');
  };

  const downloadCount = downloads?.length || 0;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center animate-pulse">
          <div className="text-xl text-muted-foreground">လုပ်ဆောင်နေသည်...</div>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header - Same style as main website */}
      <header className="sticky top-0 z-50 glass border-b border-border">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between gap-2 sm:gap-4">
            <div className="flex items-center gap-2 sm:gap-3">
              <BookOpen className="h-6 w-6 sm:h-8 sm:w-8 text-primary" />
              <h1 className="text-lg sm:text-xl font-bold text-gradient hidden sm:block">စာအုပ်တောင်းဆိုချက်များ</h1>
            </div>

            <div className="flex items-center gap-1 sm:gap-2">
              {/* Back to Dashboard Button */}
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => navigate('/')}
                className="gap-2"
              >
                <ArrowLeft className="h-4 w-4" />
                <span className="hidden sm:inline">Dashboard သို့ ပြန်သွားရန်</span>
                <span className="sm:hidden">ပြန်သွားရန်</span>
              </Button>

              {/* Downloads Button */}
              <Sheet open={downloadsOpen} onOpenChange={setDownloadsOpen}>
                <SheetTrigger asChild>
                  <Button variant="outline" size="sm" className="relative">
                    <Download className="h-4 w-4" />
                    <span className="hidden sm:inline ml-1">ဒေါင်းလော့များ</span>
                    {downloadCount > 0 && (
                      <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-primary text-[10px] flex items-center justify-center text-primary-foreground">
                        {downloadCount > 99 ? '99+' : downloadCount}
                      </span>
                    )}
                  </Button>
                </SheetTrigger>
                <SheetContent side="right" className="w-full sm:max-w-md p-0">
                  <SheetHeader className="p-4 border-b border-border">
                    <SheetTitle className="flex items-center gap-2">
                      <Download className="h-5 w-5 text-primary" />
                      ဒေါင်းလော့များ
                    </SheetTitle>
                  </SheetHeader>
                  <DownloadsList onClose={() => setDownloadsOpen(false)} />
                </SheetContent>
              </Sheet>

              {isAdmin && (
                <Button variant="outline" size="sm" onClick={() => navigate('/admin')}>
                  <Settings className="h-4 w-4" />
                  <span className="hidden sm:inline ml-1">စီမံခန့်ခွဲရန်</span>
                </Button>
              )}
              <Button variant="ghost" size="sm" onClick={handleSignOut}>
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline ml-1">ထွက်ရန်</span>
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-6">
        <BookRequestForum />
      </main>
    </div>
  );
}
