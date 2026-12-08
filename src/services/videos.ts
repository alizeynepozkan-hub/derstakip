/**
 * YouTube video ödevleri.
 * - Öğretmen: video kütüphanesine playlist ekler (sadece kendisi görür), playlist videolarını YouTube'dan okur
 *   ("youtube-playlist" Edge Function'ı; API anahtarı sunucuda gizli), seçtiği videoları öğrencilere verir.
 * - Öğrenci: kendisine verilen videoları görür, izlediğinde işaretler.
 */
import { FunctionsFetchError, FunctionsHttpError, FunctionsRelayError } from '@supabase/supabase-js';

import { supabase } from '@/lib/supabase';
import type { Tables } from '@/types/database';
import type { Playlist, PlaylistVideo, VideoAssignment } from '@/types';

import { unwrap } from './mappers';

// ---------- Playlist'ler ----------

function toPlaylist(row: Tables<'teacher_playlists'>): Playlist {
  return {
    id: row.id,
    youtubePlaylistId: row.youtube_playlist_id,
    title: row.title,
    channelTitle: row.channel_title,
    thumbnailUrl: row.thumbnail_url,
  };
}

export async function getPlaylists(teacherId: string): Promise<Playlist[]> {
  const rows = unwrap(await supabase.from('teacher_playlists').select('*').eq('teacher_id', teacherId).order('created_at'));
  return rows.map(toPlaylist);
}

export interface YouTubePlaylist {
  playlist: { id: string; title: string; channelTitle: string; thumbnailUrl: string };
  videos: PlaylistVideo[];
  truncated: boolean; // 500'den fazla video varsa ilk 500'ü
}

const FUNCTION_MISSING =
  'YouTube bağlantısı henüz kurulmamış. README > "YouTube video ödevleri kurulumu" adımlarıyla youtube-playlist fonksiyonunu Supabase\'e ekle.';

/** Playlist'in başlığını ve videolarını YouTube'dan okur (Edge Function üzerinden). */
export async function fetchYouTubePlaylist(playlistUrlOrId: string): Promise<YouTubePlaylist> {
  const { data, error } = await supabase.functions.invoke<YouTubePlaylist & { error?: string }>('youtube-playlist', {
    body: { playlist: playlistUrlOrId },
  });
  if (error) {
    if (error instanceof FunctionsHttpError) {
      const response = error.context as Response;
      const body = await response.json().catch(() => null);
      if (body?.error) throw new Error(body.error);
      if (response.status === 404) throw new Error(FUNCTION_MISSING);
      throw new Error(`YouTube servisi hata verdi (${response.status}). Biraz sonra tekrar dene.`);
    }
    if (error instanceof FunctionsRelayError || error instanceof FunctionsFetchError) {
      throw new Error(`YouTube servisine ulaşılamadı. İnternet bağlantını kontrol et. ${FUNCTION_MISSING}`);
    }
    throw error;
  }
  if (!data || data.error) throw new Error(data?.error ?? 'YouTube yanıtı okunamadı.');
  return data;
}

/** Playlist'i YouTube'da doğrular ve kütüphaneye ekler. Videoları da döndürür (önbelleğe konur). */
export async function addPlaylist(playlistUrlOrId: string): Promise<{ playlist: Playlist; youtube: YouTubePlaylist }> {
  const youtube = await fetchYouTubePlaylist(playlistUrlOrId);
  const result = await supabase
    .from('teacher_playlists')
    .insert({
      youtube_playlist_id: youtube.playlist.id,
      title: youtube.playlist.title,
      channel_title: youtube.playlist.channelTitle,
      thumbnail_url: youtube.playlist.thumbnailUrl,
    })
    .select('*')
    .single();
  if (result.error?.code === '23505') throw new Error('Bu playlist zaten kütüphanende.');
  return { playlist: toPlaylist(unwrap(result)), youtube };
}

export async function removePlaylist(id: string): Promise<void> {
  unwrap(await supabase.from('teacher_playlists').delete().eq('id', id));
}

// ---------- Video ödevleri ----------

export type AssignmentRow = Tables<'video_assignments'> & {
  student?: { full_name: string } | null;
  teacher?: { full_name: string } | null;
};

export function toAssignment(row: AssignmentRow): VideoAssignment {
  return {
    id: row.id,
    studentId: row.student_id,
    studentName: row.student?.full_name,
    teacherName: row.teacher?.full_name,
    videoId: row.youtube_video_id,
    title: row.title,
    thumbnailUrl: row.thumbnail_url || `https://i.ytimg.com/vi/${row.youtube_video_id}/mqdefault.jpg`,
    durationSeconds: row.duration_seconds,
    playlistTitle: row.playlist_title,
    note: row.note,
    dueDate: row.due_date,
    watchedAt: row.watched_at,
    createdAt: row.created_at,
  };
}

/** Öğretmenin verdiği tüm video ödevleri (yeniden eskiye). */
export async function getTeacherVideoAssignments(teacherId: string): Promise<VideoAssignment[]> {
  const rows = unwrap(
    await supabase
      .from('video_assignments')
      .select('*, student:profiles!video_assignments_student_id_fkey(full_name)')
      .eq('teacher_id', teacherId)
      .order('created_at', { ascending: false }),
  );
  return rows.map(toAssignment);
}

/** Öğrenciye verilen tüm video ödevleri (yeniden eskiye). */
export async function getStudentVideoAssignments(studentId: string): Promise<VideoAssignment[]> {
  const rows = unwrap(
    await supabase
      .from('video_assignments')
      .select('*, teacher:profiles!video_assignments_teacher_id_fkey(full_name)')
      .eq('student_id', studentId)
      .order('created_at', { ascending: false }),
  );
  return rows.map(toAssignment);
}

export interface AssignVideosInput {
  teacherId: string;
  studentIds: string[];
  videos: (PlaylistVideo & { playlistTitle: string })[];
  note: string;
  dueDate: string | null;
}

/**
 * Seçilen her videoyu seçilen her öğrenciye verir. Öğrenciye daha önce verilmiş videolar atlanır.
 * Döndürür: yeni oluşturulan ödev sayısı ve atlanan (zaten verilmiş) sayısı.
 */
export async function assignVideos(input: AssignVideosInput): Promise<{ created: number; skipped: number }> {
  const rows = input.studentIds.flatMap((studentId) =>
    input.videos.map((v) => ({
      teacher_id: input.teacherId,
      student_id: studentId,
      youtube_video_id: v.videoId,
      title: v.title.slice(0, 300),
      thumbnail_url: v.thumbnailUrl,
      duration_seconds: v.durationSeconds,
      playlist_title: v.playlistTitle,
      note: input.note.trim().slice(0, 500),
      due_date: input.dueDate,
    })),
  );
  const created = unwrap(
    await supabase
      .from('video_assignments')
      .upsert(rows, { onConflict: 'teacher_id,student_id,youtube_video_id', ignoreDuplicates: true })
      .select('id'),
  );
  return { created: created.length, skipped: rows.length - created.length };
}

export async function deleteVideoAssignment(id: string): Promise<void> {
  const rows = unwrap(await supabase.from('video_assignments').delete().eq('id', id).select('id'));
  if (rows.length === 0) throw new Error('Video ödevi bulunamadı. Silinmiş olabilir.');
}

/** Öğrenci: videoyu izlendi / izlenmedi olarak işaretler. */
export async function setVideoWatched(id: string, watched: boolean): Promise<void> {
  const rows = unwrap(
    await supabase
      .from('video_assignments')
      .update({ watched_at: watched ? new Date().toISOString() : null })
      .eq('id', id)
      .select('id'),
  );
  if (rows.length === 0) throw new Error('Video ödevi bulunamadı. Öğretmenin kaldırmış olabilir.');
}

/** YouTube'da izleme adresi (telefonda YouTube uygulaması kuruluysa onda açılır). */
export const youtubeWatchUrl = (videoId: string) => `https://www.youtube.com/watch?v=${videoId}`;
