import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useBooks, useTodayBooks, useAuthors, useBooksByAuthor, useSearchBooks } from '@/hooks/useBooks';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { BookOpen, Search, Download, Eye, LogOut, Settings, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

function BookCard({ book }: { book: any }) {
  const convertDriveLink = (link: string | null) => {
    if (!link) return null;
    // Convert Google Drive share link to preview/download link
    const match = link.match(/\/d\/([a-zA-Z0-9_-]+)/);
    if (match) {
      return {
        preview: `https://drive.google.com/file/d/${match[1]}/preview`,
        download: `https://drive.google.com/uc?export=download&id=${match[1]}`,
      };
    }
    return { preview: link, download: link };
  };

  const links = convertDriveLink(book.drive_link);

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
      <CardHeader className="pb-2">
        <CardTitle className="text-lg line-clamp-2">{book.title}</CardTitle>
        {book.author && (
          <CardDescription className="text-primary">{book.author}</CardDescription>
        )}
      </CardHeader>
      <CardContent className="space-y-3">
        {book.description && (
          <p className="text-sm text-muted-foreground line-clamp-2">{book.description}</p>
        )}
        <div className="flex gap-2">
          {links && (
            <>
              <Button
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={() => window.open(links.preview, '_blank')}
              >
                <Eye className="h-4 w-4 mr-1" />
                ဖတ်ရှုမည်
              </Button>
              <Button
                size="sm"
                className="flex-1"
                onClick={() => window.open(links.download, '_blank')}
              >
                <Download className="h-4 w-4 mr-1" />
                ဒေါင်းလုဒ်
              </Button>
            </>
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
            <TabsList className="grid w-full grid-cols-3 max-w-md mb-6">
              <TabsTrigger value="today">ယနေ့အသစ်တင်</TabsTrigger>
              <TabsTrigger value="all">စာအုပ်အားလုံး</TabsTrigger>
              <TabsTrigger value="authors">စာရေးဆရာများ</TabsTrigger>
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
          </Tabs>
        )}
      </main>
    </div>
  );
}
