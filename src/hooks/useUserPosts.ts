import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface UserPost {
  id: string;
  book_name: string;
  description: string | null;
  status: string;
  created_at: string;
  updated_at: string;
  likes_count: number;
}

export function useUserPosts() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['user-posts', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];

      const { data, error } = await supabase
        .from('book_requests')
        .select(`
          id,
          book_name,
          description,
          status,
          created_at,
          updated_at
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Fetch likes count for each post
      const postsWithLikes = await Promise.all(
        (data || []).map(async (post) => {
          const { count } = await supabase
            .from('book_request_likes')
            .select('*', { count: 'exact', head: true })
            .eq('request_id', post.id);

          return {
            ...post,
            likes_count: count || 0,
          };
        })
      );

      return postsWithLikes as UserPost[];
    },
    enabled: !!user?.id,
  });
}
