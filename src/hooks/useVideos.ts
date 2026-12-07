/**
 * Video ödevleri için TanStack Query kancaları.
 * Playlist videoları YouTube'dan okunur ve 10 dakika önbellekte tutulur (YouTube kotasını korur);
 * aşağı çekerek yenilemek her zaman YouTube'dan tekrar okur.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/context/AuthContext';
import {
  addPlaylist,
  assignVideos,
  deleteVideoAssignment,
  fetchYouTubePlaylist,
  getPlaylists,
  getStudentVideoAssignments,
  getTeacherVideoAssignments,
  removePlaylist,
  setVideoWatched,
  type AssignVideosInput,
} from '@/services/videos';

import { useRefetchOnFocus } from './useDashboard';

export function usePlaylists() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['videos', user?.id, 'playlists'],
    queryFn: () => getPlaylists(user!.id),
    enabled: !!user && user.role === 'teacher',
  });
}

export function usePlaylistVideos(youtubePlaylistId: string | undefined) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['videos', user?.id, 'youtube', youtubePlaylistId],
    queryFn: () => fetchYouTubePlaylist(youtubePlaylistId!),
    enabled: !!user && !!youtubePlaylistId,
    staleTime: 10 * 60_000,
    retry: false, // YouTube/anahtar hataları tekrar denemekle düzelmez; hata mesajı hemen gösterilir.
  });
}

/** Rolüne göre video ödevleri: öğretmende verdikleri, öğrencide kendisine verilenler. */
export function useVideoAssignments() {
  const { user } = useAuth();
  const query = useQuery({
    queryKey: ['videos', user?.id, 'assignments'],
    queryFn: () => (user!.role === 'teacher' ? getTeacherVideoAssignments(user!.id) : getStudentVideoAssignments(user!.id)),
    enabled: !!user,
  });
  useRefetchOnFocus(query.refetch);
  return query;
}

function useInvalidateVideos() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ['videos', user?.id, 'assignments'] }),
      queryClient.invalidateQueries({ queryKey: ['videos', user?.id, 'playlists'] }),
      queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
    ]);
}

export function useAddPlaylist() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const invalidate = useInvalidateVideos();
  return useMutation({
    mutationFn: (url: string) => addPlaylist(url),
    onSuccess: async ({ playlist, youtube }) => {
      // Videolar az önce okundu; playlist açıldığında YouTube'a tekrar gidilmez.
      queryClient.setQueryData(['videos', user?.id, 'youtube', playlist.youtubePlaylistId], youtube);
      await invalidate();
    },
  });
}

export function useRemovePlaylist() {
  const invalidate = useInvalidateVideos();
  return useMutation({ mutationFn: (id: string) => removePlaylist(id), onSuccess: invalidate });
}

export function useAssignVideos() {
  const invalidate = useInvalidateVideos();
  return useMutation({ mutationFn: (input: AssignVideosInput) => assignVideos(input), onSuccess: invalidate });
}

export function useDeleteVideoAssignment() {
  const invalidate = useInvalidateVideos();
  return useMutation({ mutationFn: (id: string) => deleteVideoAssignment(id), onSuccess: invalidate });
}

export function useSetVideoWatched() {
  const invalidate = useInvalidateVideos();
  return useMutation({
    mutationFn: ({ id, watched }: { id: string; watched: boolean }) => setVideoWatched(id, watched),
    onSuccess: invalidate,
  });
}
