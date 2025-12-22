import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface BookRequest {
  id: string;
  user_id: string;
  book_name: string;
  description: string | null;
  status: string;
  created_at: string;
  updated_at: string;
  user_name?: string;
  user_avatar_url?: string | null;
  user_is_admin?: boolean;
  likes_count: number;
  user_has_liked: boolean;
}

export function useBookRequests() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['book-requests'],
    queryFn: async () => {
      // Fetch requests
      const { data: requests, error: requestsError } = await supabase
        .from('book_requests')
        .select('*')
        .order('created_at', { ascending: false });

      if (requestsError) throw requestsError;

      // Fetch likes counts
      const { data: likesData, error: likesError } = await supabase
        .from('book_request_likes')
        .select('request_id');

      if (likesError) throw likesError;

      // Fetch user's likes
      const { data: userLikes, error: userLikesError } = await supabase
        .from('book_request_likes')
        .select('request_id')
        .eq('user_id', user?.id || '');

      if (userLikesError) throw userLikesError;

      // Fetch user profiles for names and avatars
      const userIds = [...new Set(requests.map(r => r.user_id))];
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, full_name, avatar_url')
        .in('id', userIds);

      if (profilesError) throw profilesError;

      // Fetch admin roles for users
      const { data: adminRoles, error: rolesError } = await supabase
        .from('user_roles')
        .select('user_id, role')
        .in('user_id', userIds)
        .eq('role', 'admin');

      if (rolesError) throw rolesError;

      const profileMap = new Map(profiles.map(p => [p.id, { name: p.full_name, avatar_url: p.avatar_url }]));
      const adminSet = new Set(adminRoles.map(r => r.user_id));
      const likesCountMap = new Map<string, number>();
      const userLikedSet = new Set(userLikes.map(l => l.request_id));

      likesData.forEach(like => {
        likesCountMap.set(like.request_id, (likesCountMap.get(like.request_id) || 0) + 1);
      });

      return requests.map(request => {
        const userProfile = profileMap.get(request.user_id);
        return {
          ...request,
          user_name: userProfile?.name || 'အမည်မသိ',
          user_avatar_url: userProfile?.avatar_url || null,
          user_is_admin: adminSet.has(request.user_id),
          likes_count: likesCountMap.get(request.id) || 0,
          user_has_liked: userLikedSet.has(request.id),
        };
      }) as BookRequest[];
    },
    enabled: !!user,
  });
}

export function useCreateBookRequest() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (data: { book_name: string; description?: string }) => {
      const { error } = await supabase.from('book_requests').insert({
        user_id: user!.id,
        book_name: data.book_name,
        description: data.description || null,
      });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['book-requests'] });
    },
  });
}

export function useToggleLike() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({ requestId, hasLiked }: { requestId: string; hasLiked: boolean }) => {
      if (hasLiked) {
        const { error } = await supabase
          .from('book_request_likes')
          .delete()
          .eq('request_id', requestId)
          .eq('user_id', user!.id);

        if (error) throw error;
      } else {
        const { error } = await supabase.from('book_request_likes').insert({
          request_id: requestId,
          user_id: user!.id,
        });

        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['book-requests'] });
    },
  });
}

export function useUpdateRequestStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ requestId, status }: { requestId: string; status: string }) => {
      const { error } = await supabase
        .from('book_requests')
        .update({ status })
        .eq('id', requestId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['book-requests'] });
    },
  });
}

export function useDeleteBookRequest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (requestId: string) => {
      const { error } = await supabase
        .from('book_requests')
        .delete()
        .eq('id', requestId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['book-requests'] });
    },
  });
}
