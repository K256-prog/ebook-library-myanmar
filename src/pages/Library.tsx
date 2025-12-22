import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useBooks, useTodayBooks, useAuthors, useBooksByAuthor, useSearchBooks } from '@/hooks/useBooks';
import { useUserProfile } from '@/hooks/useProfile';
import { useIsBookmarked, useAddToReadingList, useRemoveFromReadingList } from '@/hooks/useReadingList';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { BookOpen, Search, Download, Eye, LogOut, Settings, User, Loader2, Bookmark, MessageCircle } from 'lucide-react';
import { NotificationBell } from '@/components/NotificationBell';
import { FloatingActionButton } from '@/components/FloatingActionButton';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useRecordDownload, useUserDownloads } from '@/hooks/useDownloads';
import { useUnreadMessageCount } from '@/hooks/useMessages';
import DownloadsList from '@/components/DownloadsList';
import { Progress } from '@/components/ui/progress';

interface ActiveDownload {
  bookId: string;
  progress: number;
  status: 'downloading' | 'completed' | 'error';
  title: string;
}

function BookCard({ book, onDownloadStart, onDownloadProgress, onDownloadComplete }: { 
  book: any;
  onDownloadStart?: (bookId: string, title: string) => void;
  onDownloadProgress?: (bookId: string, progress: number) => void;
  onDownloadComplete?: (bookId: string) => void;
}) {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { mutate: recordDownload } = useRecordDownload();
  const [isDownloading, setIsDownloading] = useState(false);
  
  const { data: isBookmarked } = useIsBookmarked(book.id);
  const { mutate: addToReadingList, isPending: isAdding } = useAddToReadingList();
  const { mutate: removeFromReadingList, isPending: isRemoving } = useRemoveFromReadingList();
  
  const hasDownloadLink = !!book.drive_link;
  const hasReadLink = !!book.drive_link;

  const handleBookmark = () => {
    if (isBookmarked) {
      removeFromReadingList(book.id, {
        onSuccess: () => {
          toast({
            title: "ဖယ်ရှားပြီးပါပြီ",
            description: "စာအုပ်ကို နောက်မှဖတ်ရန် စာရင်းမှ ဖယ်ရှားပြီးပါပြီ",
          });
        },
      });
    } else {
      addToReadingList(book.id, {
        onSuccess: () => {
          toast({
            title: "သိမ်းဆည်းပြီးပါပြီ",
            description: "စာအုပ်ကို နောက်မှဖတ်ရန် စာရင်းသို့ ထည့်သွင်းပြီးပါပြီ",
          });
        },
      });
    }
  };

  const handleRead = () => {
    navigate(`/read/${book.id}`);
  };

  const handleDownload = async () => {
    if (isDownloading) return;
    
    setIsDownloading(true);
    onDownloadStart?.(book.id, book.title);
    
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData?.session?.access_token;
      
      if (!token) {
        toast({
          title: "အမှား",
          description: "ကျေးဇူးပြု၍ အကောင့်ဝင်ပါ",
          variant: "destructive",
        });
        return;
      }

      const response = await fetch(
        `https://djmtgnbxpcvkbovjokhn.supabase.co/functions/v1/book-download`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify({ bookId: book.id }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || 'ဒေါင်းလုဒ် မအောင်မြင်ပါ');
      }

      const contentLength = response.headers.get('content-length');
      const totalSize = contentLength ? parseInt(contentLength, 10) : 0;
      
      const reader = response.body?.getReader();
      if (!reader) throw new Error('Stream not available');

      const chunks: ArrayBuffer[] = [];
      let receivedLength = 0;

      while (true) {
        const { done, value } = await reader.read();
        
        if (done) break;
        
        chunks.push(value.buffer as ArrayBuffer);
        receivedLength += value.length;
        
        if (totalSize > 0) {
          const progress = Math.round((receivedLength / totalSize) * 100);
          onDownloadProgress?.(book.id, progress);
        } else {
          onDownloadProgress?.(book.id, Math.min(95, receivedLength / 1000));
        }
      }

      const blob = new Blob(chunks, { type: 'application/pdf' });
      const fileSize = blob.size;
      
      const blobUrl = URL.createObjectURL(blob);
      const safeTitle = book.title.replace(/[^a-zA-Z0-9\u1000-\u109F\s]/g, '').trim() || 'book';
      
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `${safeTitle}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);

      recordDownload({ bookId: book.id, fileSize });
      onDownloadComplete?.(book.id);
      
      toast({
        title: "အောင်မြင်ပါသည်",
        description: "ဒေါင်းလုဒ် ပြီးပါပြီ",
      });
    } catch (error: any) {
      console.error('Download error:', error);
      onDownloadComplete?.(book.id);
      toast({
        title: "ဒေါင်းလုဒ် မအောင်မြင်ပါ",
        description: error.message || "ကျေးဇူးပြု၍ ထပ်ကြိုးစားပါ",
        variant: "destructive",
      });
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <Card className="glass hover:glow transition-all duration-300 group overflow-hidden">
      <div className="aspect-[3/4] relative overflow-hidden">
        {book.cover_url ? (
          <img
            src={book.cover_url}
            alt={book.title}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full bg-secondary flex items-center justify-center">
            <BookOpen className="h-12 w-12 text-muted-foreground" />
          </div>
        )}
        {/* Bookmark Button */}
        <Button
          variant="ghost"
          size="icon"
          className={`absolute top-2 left-2 h-8 w-8 rounded-full bg-background/80 backdrop-blur-sm hover:bg-background/90 ${
            isBookmarked ? 'text-primary' : 'text-muted-foreground'
          }`}
          onClick={handleBookmark}
          disabled={isAdding || isRemoving}
        >
          <Bookmark className={`h-4 w-4 ${isBookmarked ? 'fill-current' : ''}`} />
        </Button>
        {book.category && (
          <Badge className="absolute top-2 right-2 bg-primary/90">{book.category}</Badge>
        )}
      </div>
      <CardHeader className="pb-2 px-3 sm:px-6">
        <CardTitle className="text-base sm:text-lg line-clamp-2">{book.title}</CardTitle>
        {book.author && (
          <CardDescription className="text-primary text-sm">{book.author}</CardDescription>
        )}
      </CardHeader>
      <CardContent className="space-y-3 px-3 sm:px-6 pb-4">
        {book.description && (
          <p className="text-xs sm:text-sm text-muted-foreground line-clamp-2">{book.description}</p>
        )}
        <div className="flex flex-col gap-2">
          {hasReadLink && (
            <Button
              variant="outline"
              size="sm"
              className="w-full"
              onClick={handleRead}
            >
              <Eye className="h-4 w-4 mr-2 flex-shrink-0" />
              <span>ဖတ်ရှုမည်</span>
            </Button>
          )}
          {hasDownloadLink && (
            <Button
              size="sm"
              className="w-full"
              onClick={handleDownload}
              disabled={isDownloading}
            >
              {isDownloading ? (
                <Loader2 className="h-4 w-4 mr-2 flex-shrink-0 animate-spin" />
              ) : (
                <Download className="h-4 w-4 mr-2 flex-shrink-0" />
              )}
              <span>{isDownloading ? 'ဒေါင်းလုဒ်လုပ်နေသည်...' : 'ဒေါင်းလုဒ်'}</span>
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function BookGrid({ books, isLoading, onDownloadStart, onDownloadProgress, onDownloadComplete }: { 
  books: any[]; 
  isLoading: boolean;
  onDownloadStart?: (bookId: string, title: string) => void;
  onDownloadProgress?: (bookId: string, progress: number) => void;
  onDownloadComplete?: (bookId: string) => void;
}) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
        {[...Array(10)].map((_, i) => (
          <div key={i} className="space-y-3">
            <Skeleton className="aspect-[3/4] w-full" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        ))}
      </div>
    );
  }

  if (!books?.length) {
    return (
      <div className="text-center py-12">
        <BookOpen className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
        <p className="text-muted-foreground">စာအုပ် မရှိသေးပါ</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
      {books.map((book) => (
        <BookCard 
          key={book.id} 
          book={book}
          onDownloadStart={onDownloadStart}
          onDownloadProgress={onDownloadProgress}
          onDownloadComplete={onDownloadComplete}
        />
      ))}
    </div>
  );
}

function AuthorsList() {
  const { data: authors, isLoading } = useAuthors();
  const [selectedAuthor, setSelectedAuthor] = useState<string | null>(null);
  const { data: authorBooks, isLoading: booksLoading } = useBooksByAuthor(selectedAuthor || '');

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[...Array(5)].map((_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    );
  }

  if (selectedAuthor) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" onClick={() => setSelectedAuthor(null)}>
          ← စာရေးဆရာများသို့ ပြန်သွားမည်
        </Button>
        <h3 className="text-xl font-semibold">{selectedAuthor}</h3>
        <BookGrid books={authorBooks || []} isLoading={booksLoading} />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {authors?.map((author) => (
        <Card
          key={author}
          className="glass hover:glow transition-all cursor-pointer"
          onClick={() => setSelectedAuthor(author)}
        >
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5 text-primary" />
              {author}
            </CardTitle>
          </CardHeader>
        </Card>
      ))}
      {!authors?.length && (
        <p className="text-muted-foreground col-span-full text-center py-8">
          စာရေးဆရာ မရှိသေးပါ
        </p>
      )}
    </div>
  );
}

export default function Library() {
  const navigate = useNavigate();
  const { user, signOut, isAdmin } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [downloadsOpen, setDownloadsOpen] = useState(false);
  const [activeDownloads, setActiveDownloads] = useState<Record<string, ActiveDownload>>({});
  
  const { data: profile } = useUserProfile();
  const { data: downloads } = useUserDownloads();
  const { data: unreadCount } = useUnreadMessageCount();
  const { data: allBooks, isLoading: allLoading } = useBooks();
  const { data: todayBooks, isLoading: todayLoading } = useTodayBooks();
  const { data: searchResults, isLoading: searchLoading } = useSearchBooks(searchQuery);

  const handleSignOut = async () => {
    await signOut();
    navigate('/auth');
  };

  const handleDownloadStart = (bookId: string, title: string) => {
    setActiveDownloads(prev => ({
      ...prev,
      [bookId]: { bookId, progress: 0, status: 'downloading', title }
    }));
  };

  const handleDownloadProgress = (bookId: string, progress: number) => {
    setActiveDownloads(prev => ({
      ...prev,
      [bookId]: { ...prev[bookId], progress }
    }));
  };

  const handleDownloadComplete = (bookId: string) => {
    setActiveDownloads(prev => {
      const updated = { ...prev };
      if (updated[bookId]) {
        updated[bookId] = { ...updated[bookId], progress: 100, status: 'completed' };
      }
      return updated;
    });
    
    setTimeout(() => {
      setActiveDownloads(prev => {
        const updated = { ...prev };
        delete updated[bookId];
        return updated;
      });
    }, 2000);
  };

  const activeDownloadsList = Object.values(activeDownloads);
  const downloadCount = downloads?.length || 0;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 glass border-b border-border">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between gap-2 sm:gap-4">
            {/* Profile Button */}
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={() => navigate('/profile')}
              className="rounded-full flex-shrink-0"
            >
              <Avatar className="h-8 w-8 border-2 border-primary/20">
                <AvatarImage src={profile?.avatar_url || undefined} alt={profile?.full_name || 'User'} />
                <AvatarFallback className="bg-primary/10 text-primary text-xs">
                  {profile?.full_name?.charAt(0)?.toUpperCase() || <User className="h-4 w-4" />}
                </AvatarFallback>
              </Avatar>
            </Button>

            <div className="flex-1 max-w-md">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="ရှာရန်..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-12 text-sm"
                />
              </div>
            </div>

            <div className="flex items-center gap-1 sm:gap-2">
              {/* Messages Button */}
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={() => navigate('/messages')}
                className="relative"
              >
                <MessageCircle className="h-5 w-5" />
                {unreadCount && unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-primary text-[10px] flex items-center justify-center text-primary-foreground font-medium">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </Button>

              {/* Notification Bell */}
              <NotificationBell />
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

      {/* Active Downloads Progress Bar */}
      {activeDownloadsList.length > 0 && (
        <div className="bg-secondary/50 border-b border-border px-4 py-2">
          <div className="container mx-auto space-y-2">
            {activeDownloadsList.map((download) => (
              <div key={download.bookId} className="flex items-center gap-3">
                <Loader2 className="h-4 w-4 animate-spin text-primary" />
                <span className="text-sm truncate flex-1">{download.title}</span>
                <Progress value={download.progress} className="w-24 h-2" />
                <span className="text-xs text-primary w-12">{download.progress}%</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Floating Action Button */}
      <FloatingActionButton />

      {/* Main Content */}
      <main className="container mx-auto px-4 py-6">
        {searchQuery ? (
          <div className="space-y-4 animate-fade-in">
            <h2 className="text-xl font-semibold">ရှာဖွေမှုရလဒ်များ: "{searchQuery}"</h2>
            <BookGrid 
              books={searchResults || []} 
              isLoading={searchLoading}
              onDownloadStart={handleDownloadStart}
              onDownloadProgress={handleDownloadProgress}
              onDownloadComplete={handleDownloadComplete}
            />
          </div>
        ) : (
          <Tabs defaultValue="all" className="w-full">
            <TabsList className="grid w-full grid-cols-3 max-w-md mb-6">
              <TabsTrigger value="all">အားလုံး</TabsTrigger>
              <TabsTrigger value="today">ယနေ့အသစ်</TabsTrigger>
              <TabsTrigger value="authors">စာရေးဆရာ</TabsTrigger>
            </TabsList>

            <TabsContent value="all" className="animate-fade-in">
              <BookGrid 
                books={allBooks || []} 
                isLoading={allLoading}
                onDownloadStart={handleDownloadStart}
                onDownloadProgress={handleDownloadProgress}
                onDownloadComplete={handleDownloadComplete}
              />
            </TabsContent>

            <TabsContent value="today" className="animate-fade-in">
              {!todayLoading && !todayBooks?.length ? (
                <div className="text-center py-12">
                  <BookOpen className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">ယနေ့အတွက် စာအုပ်အသစ် မရှိသေးပါ၊ အခြားကဏ္ဍများကို လေ့လာကြည့်ပါ</p>
                </div>
              ) : (
                <BookGrid 
                  books={todayBooks || []} 
                  isLoading={todayLoading}
                  onDownloadStart={handleDownloadStart}
                  onDownloadProgress={handleDownloadProgress}
                  onDownloadComplete={handleDownloadComplete}
                />
              )}
            </TabsContent>

            <TabsContent value="authors" className="animate-fade-in">
              <AuthorsList />
            </TabsContent>
          </Tabs>
        )}
      </main>
    </div>
  );
}
