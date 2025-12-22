import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface ForumPost {
  id: string;
  user_id: string;
  content: string;
  description: string | null;
  image_url: string | null;
  created_at: string;
  updated_at: string;
  user_name?: string;
  user_avatar_url?: string | null;
  user_is_admin?: boolean;
  likes_count: number;
  comments_count: number;
  user_has_liked: boolean;
}

export interface PostComment {
  id: string;
  post_id: string;
  user_id: string;
  content: string;
  created_at: string;
  updated_at: string;
  user_name?: string;
  user_avatar_url?: string | null;
  user_is_admin?: boolean;
}

export function useForumPosts() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['forum-posts'],
    queryFn: async () => {
      // Fetch posts
      const { data: posts, error: postsError } = await supabase
        .from('forum_posts')
        .select('*')
        .order('created_at', { ascending: false });

      if (postsError) throw postsError;

      // Fetch likes counts
      const { data: likesData, error: likesError } = await supabase
        .from('forum_post_likes')
        .select('post_id');

      if (likesError) throw likesError;

      // Fetch user's likes
      const { data: userLikes, error: userLikesError } = await supabase
        .from('forum_post_likes')
        .select('post_id')
        .eq('user_id', user?.id || '');

      if (userLikesError) throw userLikesError;

      // Fetch comments counts
      const { data: commentsData, error: commentsError } = await supabase
        .from('post_comments')
        .select('post_id');

      if (commentsError) throw commentsError;

      // Fetch user profiles for names and avatars
      const userIds = [...new Set(posts.map(r => r.user_id))];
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
      const commentsCountMap = new Map<string, number>();
      const userLikedSet = new Set(userLikes.map(l => l.post_id));

      likesData.forEach(like => {
        likesCountMap.set(like.post_id, (likesCountMap.get(like.post_id) || 0) + 1);
      });

      commentsData.forEach(comment => {
        commentsCountMap.set(comment.post_id, (commentsCountMap.get(comment.post_id) || 0) + 1);
      });

      return posts.map(post => {
        const userProfile = profileMap.get(post.user_id);
        return {
          ...post,
          user_name: userProfile?.name || 'အမည်မသိ',
          user_avatar_url: userProfile?.avatar_url || null,
          user_is_admin: adminSet.has(post.user_id),
          likes_count: likesCountMap.get(post.id) || 0,
          comments_count: commentsCountMap.get(post.id) || 0,
          user_has_liked: userLikedSet.has(post.id),
        };
      }) as ForumPost[];
    },
    enabled: !!user,
  });
}

export function useCreateForumPost() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (data: { content: string; description?: string; image_url?: string }) => {
      const { error } = await supabase.from('forum_posts').insert({
        user_id: user!.id,
        content: data.content,
        description: data.description || null,
        image_url: data.image_url || null,
      });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['forum-posts'] });
    },
  });
}

export function useTogglePostLike() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({ postId, hasLiked }: { postId: string; hasLiked: boolean }) => {
      if (hasLiked) {
        const { error } = await supabase
          .from('forum_post_likes')
          .delete()
          .eq('post_id', postId)
          .eq('user_id', user!.id);

        if (error) throw error;
      } else {
        const { error } = await supabase.from('forum_post_likes').insert({
          post_id: postId,
          user_id: user!.id,
        });

        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['forum-posts'] });
    },
  });
}

export function useDeleteForumPost() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (postId: string) => {
      const { error } = await supabase
        .from('forum_posts')
        .delete()
        .eq('id', postId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['forum-posts'] });
    },
  });
}

export function usePostComments(postId: string) {
  return useQuery({
    queryKey: ['post-comments', postId],
    queryFn: async () => {
      const { data: comments, error } = await supabase
        .from('post_comments')
        .select('*')
        .eq('post_id', postId)
        .order('created_at', { ascending: true });

      if (error) throw error;

      // Fetch user profiles
      const userIds = [...new Set(comments.map(c => c.user_id))];
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name, avatar_url')
        .in('id', userIds);

      const { data: adminRoles } = await supabase
        .from('user_roles')
        .select('user_id')
        .in('user_id', userIds)
        .eq('role', 'admin');

      const profileMap = new Map(profiles?.map(p => [p.id, { name: p.full_name, avatar_url: p.avatar_url }]) || []);
      const adminSet = new Set(adminRoles?.map(r => r.user_id) || []);

      return comments.map(comment => ({
        ...comment,
        user_name: profileMap.get(comment.user_id)?.name || 'အမည်မသိ',
        user_avatar_url: profileMap.get(comment.user_id)?.avatar_url || null,
        user_is_admin: adminSet.has(comment.user_id),
      })) as PostComment[];
    },
    enabled: !!postId,
  });
}

export function useCreateComment() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({ postId, content }: { postId: string; content: string }) => {
      const { error } = await supabase.from('post_comments').insert({
        post_id: postId,
        user_id: user!.id,
        content,
      });

      if (error) throw error;
    },
    onSuccess: (_, { postId }) => {
      queryClient.invalidateQueries({ queryKey: ['post-comments', postId] });
      queryClient.invalidateQueries({ queryKey: ['forum-posts'] });
    },
  });
}

export function useDeleteComment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ commentId, postId }: { commentId: string; postId: string }) => {
      const { error } = await supabase
        .from('post_comments')
        .delete()
        .eq('id', commentId);

      if (error) throw error;
      return postId;
    },
    onSuccess: (postId) => {
      queryClient.invalidateQueries({ queryKey: ['post-comments', postId] });
      queryClient.invalidateQueries({ queryKey: ['forum-posts'] });
    },
  });
}

export function useReportPost() {
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({ postId, reason }: { postId: string; reason: string }) => {
      const { error } = await supabase.from('post_reports').insert({
        post_id: postId,
        reported_by: user!.id,
        reason,
      });

      if (error) throw error;
    },
  });
}

export function useCheckUsernameAvailable() {
  return useMutation({
    mutationFn: async (username: string) => {
      const { data, error } = await supabase
        .from('profiles')
        .select('id')
        .eq('username', username)
        .maybeSingle();

      if (error) throw error;
      return !data; // Returns true if username is available
    },
  });
}

export function useUpdateUsername() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (username: string) => {
      // Check if username is already taken
      const { data: existing } = await supabase
        .from('profiles')
        .select('id')
        .eq('username', username)
        .neq('id', user!.id)
        .maybeSingle();

      if (existing) {
        throw new Error('Username is already taken');
      }

      const { error } = await supabase
        .from('profiles')
        .update({ username })
        .eq('id', user!.id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profile'] });
    },
  });
}
