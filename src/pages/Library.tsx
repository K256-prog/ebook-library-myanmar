import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useBooks, useTodayBooks, useAuthors, useBooksByAuthor, useSearchBooks } from '@/hooks/useBooks';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { BookOpen, Search, Download, Eye, LogOut, Settings, User, Loader2, History } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useRecordDownload } from '@/hooks/useDownloads';
import DownloadsList from '@/components/DownloadsList';

function BookCard({ book }: { book: any }) {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { mutate: recordDownload } = useRecordDownload();
  const [isDownloading, setIsDownloading] = useState(false);
  
  const hasDownloadLink = !!book.drive_link;
  const hasReadLink = !!book.drive_link;

  const handleRead = () => {
    navigate(`/read/${book.id}`);
  };

  const handleDownload = async () => {
    if (isDownloading) return;
    
    setIsDownloading(true);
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

      // Get the file as blob
      const blob = await response.blob();
      const fileSize = blob.size;
      
      // Create a blob URL and trigger download
      const blobUrl = URL.createObjectURL(blob);
      const safeTitle = book.title.replace(/[^a-zA-Z0-9\u1000-\u109F\s]/g, '').trim() || 'book';
      
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `${safeTitle}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      // Cleanup blob URL
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);

      // Record download to history
      recordDownload({ bookId: book.id, fileSize });
      
      toast({
        title: "အောင်မြင်ပါသည်",
        description: "ဒေါင်းလုဒ် စတင်ပါပြီ",
      });
    } catch (error: any) {
      console.error('Download error:', error);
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

function BookGrid({ books, isLoading }: { books: any[]; isLoading: boolean }) {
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
        <BookCard key={book.id} book={book} />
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

  const { data: allBooks, isLoading: allLoading } = useBooks();
  const { data: todayBooks, isLoading: todayLoading } = useTodayBooks();
  const { data: searchResults, isLoading: searchLoading } = useSearchBooks(searchQuery);

  const handleSignOut = async () => {
    await signOut();
    navigate('/auth');
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 glass border-b border-border">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <BookOpen className="h-8 w-8 text-primary" />
              <h1 className="text-xl font-bold text-gradient hidden sm:block">စာအုပ်တိုက်</h1>
            </div>

            <div className="flex-1 max-w-md">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="စာအုပ် သို့မဟုတ် စာရေးဆရာ ရှာရန်..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              {isAdmin && (
                <Button variant="outline" size="sm" onClick={() => navigate('/admin')}>
                  <Settings className="h-4 w-4 mr-1" />
                  <span className="hidden sm:inline">စီမံခန့်ခွဲရန်</span>
                </Button>
              )}
              <Button variant="ghost" size="sm" onClick={handleSignOut}>
                <LogOut className="h-4 w-4 mr-1" />
                <span className="hidden sm:inline">ထွက်ရန်</span>
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-6">
        {searchQuery ? (
          <div className="space-y-4 animate-fade-in">
            <h2 className="text-xl font-semibold">ရှာဖွေမှုရလဒ်များ: "{searchQuery}"</h2>
            <BookGrid books={searchResults || []} isLoading={searchLoading} />
          </div>
        ) : (
          <Tabs defaultValue="today" className="w-full">
            <TabsList className="grid w-full grid-cols-4 max-w-lg mb-6">
              <TabsTrigger value="today">ယနေ့အသစ်</TabsTrigger>
              <TabsTrigger value="all">အားလုံး</TabsTrigger>
              <TabsTrigger value="authors">စာရေးဆရာ</TabsTrigger>
              <TabsTrigger value="downloads" className="flex items-center gap-1">
                <History className="h-3 w-3" />
                <span className="hidden sm:inline">ဒေါင်းလော့များ</span>
                <span className="sm:hidden">ဒေါင်း</span>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="today" className="animate-fade-in">
              <BookGrid books={todayBooks || []} isLoading={todayLoading} />
            </TabsContent>

            <TabsContent value="all" className="animate-fade-in">
              <BookGrid books={allBooks || []} isLoading={allLoading} />
            </TabsContent>

            <TabsContent value="authors" className="animate-fade-in">
              <AuthorsList />
            </TabsContent>

            <TabsContent value="downloads" className="animate-fade-in">
              <DownloadsList />
            </TabsContent>
          </Tabs>
        )}
      </main>
    </div>
  );
}
