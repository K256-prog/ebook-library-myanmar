import { useMutation } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export function useCheckNameAvailable() {
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (name: string) => {
      const trimmedName = name.trim().toLowerCase();
      
      // Check if name is already taken by another user
      const { data, error } = await supabase
        .from('profiles')
        .select('id')
        .ilike('full_name', trimmedName)
        .neq('id', user?.id || '')
        .maybeSingle();

      if (error) throw error;
      return !data; // Returns true if name is available
    },
  });
}

export function useCheckNameAvailableForSignup() {
  return useMutation({
    mutationFn: async (name: string) => {
      const trimmedName = name.trim().toLowerCase();
      
      // Check if name is already taken
      const { data, error } = await supabase
        .from('profiles')
        .select('id')
        .ilike('full_name', trimmedName)
        .maybeSingle();

      if (error) throw error;
      return !data; // Returns true if name is available
    },
  });
}
