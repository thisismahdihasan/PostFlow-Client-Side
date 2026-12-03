import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import useAxiosSecure from './useAxiosSecure';

const QUERY_KEY = ['apifyResources'];

// Initial load reads stored records (GET). No polling and no refetch on focus: each call costs an n8n execution.
export const useApifyResources = (enabled = false) => {
  const axiosSecure = useAxiosSecure();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: QUERY_KEY,
    queryFn: async () => (await axiosSecure.get('/api/apify-resources')).data,
    enabled,
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
    retry: false,
  });

  // Runs a real account health check (POST) and writes the fresh data straight into the cache.
  const refresh = useMutation({
    mutationFn: async () => (await axiosSecure.post('/api/apify-resources/refresh')).data,
    onSuccess: (fresh) => queryClient.setQueryData(QUERY_KEY, fresh),
  });

  return { ...query, refresh: refresh.mutate, isRefreshing: refresh.isPending, refreshError: refresh.isError };
};
