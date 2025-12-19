import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUserDownloads } from '@/hooks/useDownloads';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Progress } from '@/components/ui/progress';
import { BookOpen, Download, Eye, Loader2, Clock, FileText } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useRecordDownload } from '@/hooks/useDownloads';

interface ActiveDownload {
  bookId: string;
  progress: number;
  status: 'downloading' | 'completed' | 'error';
}

export default function DownloadsList() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { data: downloads, isLoading } = useUserDownloads();
  const { mutate: recordDownload } = useRecordDownload();
  const [activeDownloads, setActiveDownloads] = useState<Record<string, ActiveDownload>>({});

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('my-MM', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatFileSize = (bytes: number | null) => {
    if (!bytes) return '';
    const mb = bytes / (1024 * 1024);
    return `${mb.toFixed(1)} MB`;
  };

  const handleRead = (bookId: string) => {
    navigate(`/read/${bookId}`);
  };

  const handleRedownload = async (book: any) => {
    if (activeDownloads[book.id]) return;

    setActiveDownloads(prev => ({
      ...prev,
      [book.id]: { bookId: book.id, progress: 0, status: 'downloading' }
    }));

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData?.session?.access_token;
      
      if (!token) {
        throw new Error('ကျေးဇူးပြု၍ အကောင့်ဝင်ပါ');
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
        throw new Error('ဒေါင်းလုဒ် မအောင်မြင်ပါ');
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
          setActiveDownloads(prev => ({
            ...prev,
            [book.id]: { ...prev[book.id], progress }
          }));
        } else {
          // Simulate progress if content-length not available
          setActiveDownloads(prev => ({
            ...prev,
            [book.id]: { ...prev[book.id], progress: Math.min(95, prev[book.id].progress + 10) }
          }));
        }
      }

      // Combine chunks into blob
      const blob = new Blob(chunks, { type: 'application/pdf' });
      const blobUrl = URL.createObjectURL(blob);
      
      const safeTitle = book.title.replace(/[^a-zA-Z0-9\u1000-\u109F\s]/g, '').trim() || 'book';
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `${safeTitle}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);

      setActiveDownloads(prev => ({
        ...prev,
        [book.id]: { ...prev[book.id], progress: 100, status: 'completed' }
      }));

      // Record download
      recordDownload({ bookId: book.id, fileSize: receivedLength });

      toast({
        title: "အောင်မြင်ပါသည်",
        description: "ဒေါင်းလုဒ် ပြီးပါပြီ",
      });

      // Clean up after a delay
      setTimeout(() => {
        setActiveDownloads(prev => {
          const updated = { ...prev };
          delete updated[book.id];
          return updated;
        });
      }, 2000);

    } catch (error: any) {
      setActiveDownloads(prev => ({
        ...prev,
        [book.id]: { ...prev[book.id], status: 'error' }
      }));
      
      toast({
        title: "ဒေါင်းလုဒ် မအောင်မြင်ပါ",
        description: error.message,
        variant: "destructive",
      });

      setTimeout(() => {
        setActiveDownloads(prev => {
          const updated = { ...prev };
          delete updated[book.id];
          return updated;
        });
      }, 2000);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[...Array(5)].map((_, i) => (
          <Skeleton key={i} className="h-20 w-full" />
        ))}
      </div>
    );
  }

  if (!downloads?.length) {
    return (
      <div className="text-center py-12">
        <Download className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
        <p className="text-muted-foreground">ဒေါင်းလုဒ် မှတ်တမ်း မရှိသေးပါ</p>
        <p className="text-sm text-muted-foreground mt-2">စာအုပ်များကို ဒေါင်းလုဒ်လုပ်လျှင် ဤနေရာတွင် ပေါ်လာမည်</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {downloads.map((download) => {
        const book = download.books;
        if (!book) return null;
        
        const activeDownload = activeDownloads[book.id];
        const isDownloading = activeDownload?.status === 'downloading';

        return (
          <Card key={download.id} className="glass hover:glow transition-all">
            <CardContent className="p-3 sm:p-4">
              <div className="flex gap-3">
                {/* Book Cover */}
                <div className="w-12 h-16 sm:w-16 sm:h-20 flex-shrink-0 rounded overflow-hidden bg-secondary">
                  {book.cover_url ? (
                    <img
                      src={book.cover_url}
                      alt={book.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <BookOpen className="h-6 w-6 text-muted-foreground" />
                    </div>
                  )}
                </div>

                {/* Book Info */}
                <div className="flex-1 min-w-0">
                  <h3 className="font-medium text-sm sm:text-base line-clamp-1">{book.title}</h3>
                  {book.author && (
                    <p className="text-xs sm:text-sm text-primary">{book.author}</p>
                  )}
                  <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    <span>{formatDate(download.downloaded_at)}</span>
                    {download.file_size && (
                      <>
                        <FileText className="h-3 w-3 ml-2" />
                        <span>{formatFileSize(download.file_size)}</span>
                      </>
                    )}
                  </div>

                  {/* Progress bar for active downloads */}
                  {isDownloading && (
                    <div className="mt-2 space-y-1">
                      <Progress value={activeDownload.progress} className="h-2" />
                      <p className="text-xs text-primary">{activeDownload.progress}% ဒေါင်းလုဒ်လုပ်နေသည်...</p>
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="flex flex-col gap-1 sm:gap-2 flex-shrink-0">
                  {book.drive_link && (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 px-2 sm:px-3"
                        onClick={() => handleRead(book.id)}
                      >
                        <Eye className="h-3 w-3 sm:mr-1" />
                        <span className="hidden sm:inline text-xs">ဖတ်ရန်</span>
                      </Button>
                      <Button
                        size="sm"
                        className="h-8 px-2 sm:px-3"
                        onClick={() => handleRedownload(book)}
                        disabled={isDownloading}
                      >
                        {isDownloading ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Download className="h-3 w-3 sm:mr-1" />
                        )}
                        <span className="hidden sm:inline text-xs">ဒေါင်းရန်</span>
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
