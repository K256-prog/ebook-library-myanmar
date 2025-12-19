import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface UserDownload {
  id: string;
  user_id: string;
  book_id: string;
  downloaded_at: string;
  file_size: number | null;
  status: string | null;
  books?: {
    id: string;
    title: string;
    author: string | null;
    cover_url: string | null;
    drive_link: string | null;
  };
}

export function useUserDownloads() {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['user-downloads', user?.id],
    queryFn: async () => {
      if (!user) return [];
      
      const { data, error } = await supabase
        .from('user_downloads')
        .select(`
          *,
          books (
            id,
            title,
            author,
            cover_url,
            drive_link
          )
        `)
        .eq('user_id', user.id)
        .order('downloaded_at', { ascending: false });

      if (error) throw error;
      return data as UserDownload[];
    },
    enabled: !!user,
  });
}

export function useRecordDownload() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({ bookId, fileSize }: { bookId: string; fileSize?: number }) => {
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('user_downloads')
        .insert({
          user_id: user.id,
          book_id: bookId,
          file_size: fileSize || null,
          status: 'completed'
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-downloads'] });
    },
  });
}

export function useDeleteDownload() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (downloadId: string) => {
      if (!user) throw new Error('User not authenticated');

      const { error } = await supabase
        .from('user_downloads')
        .delete()
        .eq('id', downloadId)
        .eq('user_id', user.id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-downloads'] });
    },
  });
}
