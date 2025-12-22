import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface ReadingListItem {
  id: string;
  book_id: string;
  created_at: string;
  book: {
    id: string;
    title: string;
    author: string | null;
    cover_url: string | null;
    category: string | null;
  };
}

export function useReadingList() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['reading-list', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];

      const { data, error } = await supabase
        .from('reading_list')
        .select(`
          id,
          book_id,
          created_at,
          book:books (
            id,
            title,
            author,
            cover_url,
            category
          )
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as unknown as ReadingListItem[];
    },
    enabled: !!user?.id,
  });
}

export function useIsBookmarked(bookId: string) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['bookmark', user?.id, bookId],
    queryFn: async () => {
      if (!user?.id) return false;

      const { data, error } = await supabase
        .from('reading_list')
        .select('id')
        .eq('user_id', user.id)
        .eq('book_id', bookId)
        .maybeSingle();

      if (error) throw error;
      return !!data;
    },
    enabled: !!user?.id && !!bookId,
  });
}

export function useAddToReadingList() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (bookId: string) => {
      if (!user?.id) throw new Error('Not authenticated');

      const { error } = await supabase
        .from('reading_list')
        .insert({ user_id: user.id, book_id: bookId });

      if (error) throw error;
    },
    onSuccess: (_, bookId) => {
      queryClient.invalidateQueries({ queryKey: ['reading-list'] });
      queryClient.invalidateQueries({ queryKey: ['bookmark', user?.id, bookId] });
    },
  });
}

export function useRemoveFromReadingList() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (bookId: string) => {
      if (!user?.id) throw new Error('Not authenticated');

      const { error } = await supabase
        .from('reading_list')
        .delete()
        .eq('user_id', user.id)
        .eq('book_id', bookId);

      if (error) throw error;
    },
    onSuccess: (_, bookId) => {
      queryClient.invalidateQueries({ queryKey: ['reading-list'] });
      queryClient.invalidateQueries({ queryKey: ['bookmark', user?.id, bookId] });
    },
  });
}
