import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

interface UserProfile {
  id: string;
  full_name: string | null;
  birthday: string | null;
  created_at: string | null;
  role: string | null;
}

interface UserWithRole extends UserProfile {
  email?: string;
  user_role?: 'admin' | 'user';
}

export function useAdminUsers() {
  return useQuery({
    queryKey: ['admin', 'users'],
    queryFn: async () => {
      // Fetch profiles
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (profilesError) throw profilesError;

      // Fetch roles for all users
      const { data: roles, error: rolesError } = await supabase
        .from('user_roles')
        .select('user_id, role');

      if (rolesError) throw rolesError;

      // Fetch user emails from edge function
      const { data: sessionData } = await supabase.auth.getSession();
      let userEmails: Record<string, string> = {};
      
      if (sessionData.session) {
        try {
          const response = await supabase.functions.invoke('admin-users', {
            body: { action: 'list' },
          });
          if (response.data?.userEmails) {
            userEmails = response.data.userEmails;
          }
        } catch (e) {
          console.error('Failed to fetch user emails:', e);
        }
      }

      // Combine profiles with roles and emails
      const usersWithRoles: UserWithRole[] = (profiles || []).map(profile => {
        const userRole = roles?.find(r => r.user_id === profile.id);
        return {
          ...profile,
          email: userEmails[profile.id] || undefined,
          user_role: userRole?.role as 'admin' | 'user' | undefined,
        };
      });

      return usersWithRoles;
    },
  });
}

export function useResetUserPassword() {
  return useMutation({
    mutationFn: async ({ userId, newPassword }: { userId: string; newPassword: string }) => {
      const { data, error } = await supabase.functions.invoke('admin-users', {
        body: { action: 'resetPassword', userId, newPassword },
      });
      
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      
      return data;
    },
  });
}

export function useBanUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ userId, banned }: { userId: string; banned: boolean }) => {
      // Update the profile's role field to indicate banned status
      const { error } = await supabase
        .from('profiles')
        .update({ role: banned ? 'banned' : 'user' })
        .eq('id', userId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
    },
  });
}

export function useDeleteUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (userId: string) => {
      const { data, error } = await supabase.functions.invoke('admin-users', {
        body: { action: 'deleteUser', userId },
      });
      
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
    },
  });
}
