import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface PublicProfile {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  is_admin: boolean;
}

export interface PublicUserPost {
  id: string;
  book_name: string;
  description: string | null;
  status: string;
  created_at: string;
  likes_count: number;
}

export function usePublicProfile(userId: string | undefined) {
  return useQuery({
    queryKey: ['public-profile', userId],
    queryFn: async () => {
      if (!userId) return null;

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('id, full_name, avatar_url')
        .eq('id', userId)
        .single();

      if (profileError) throw profileError;

      // Check if user is admin
      const { data: roleData } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userId)
        .eq('role', 'admin')
        .maybeSingle();

      return {
        ...profile,
        is_admin: !!roleData,
      } as PublicProfile;
    },
    enabled: !!userId,
  });
}

export function usePublicUserPosts(userId: string | undefined) {
  return useQuery({
    queryKey: ['public-user-posts', userId],
    queryFn: async () => {
      if (!userId) return [];

      const { data, error } = await supabase
        .from('book_requests')
        .select('id, book_name, description, status, created_at')
        .eq('user_id', userId)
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

      return postsWithLikes as PublicUserPost[];
    },
    enabled: !!userId,
  });
}
