import 'server-only';
import { HttpError } from './api';

const API = 'https://www.googleapis.com/youtube/v3';

async function call(path: string, params: Record<string, string>) {
  const res = await fetch(`${API}/${path}?${new URLSearchParams({ ...params, key: process.env.YOUTUBE_API_KEY! })}`, { next: { revalidate: 3600 } });
  if (!res.ok) throw new HttpError(502, 'YouTube từ chối yêu cầu (kiểm tra API key và hạn mức).');
  return res.json();
}

/** Số liệu công khai của một kênh, đọc trực tiếp từ YouTube (khoảng 3 đơn vị hạn mức). */
export async function channelStats(link: string) {
  if (!process.env.YOUTUBE_API_KEY) return { configured: false as const };
  const id = link.match(/youtube\.com\/channel\/(UC[\w-]+)/i)?.[1];
  const handle = link.match(/youtube\.com\/@([^/?#]+)/i)?.[1];
  if (!id && !handle) throw new HttpError(400, 'Link YouTube cần có dạng youtube.com/@ten hoặc youtube.com/channel/...');
  const found = await call('channels', { part: 'statistics,contentDetails,snippet', ...(id ? { id } : { forHandle: decodeURIComponent(handle!) }) });
  const ch = found.items?.[0];
  if (!ch) throw new HttpError(404, 'Không tìm thấy kênh YouTube.');
  const list = await call('playlistItems', { part: 'contentDetails', playlistId: ch.contentDetails.relatedPlaylists.uploads, maxResults: '10' }).catch(() => ({ items: [] }));
  const ids = (list.items || []).map((i: { contentDetails: { videoId: string } }) => i.contentDetails.videoId).join(',');
  const videos = ids ? (await call('videos', { part: 'snippet,statistics', id: ids })).items : [];
  return {
    configured: true as const,
    title: ch.snippet.title as string,
    subscribers: Number(ch.statistics.subscriberCount) || 0,
    views: Number(ch.statistics.viewCount) || 0,
    videos: (videos as { id: string; snippet: { title: string; publishedAt: string }; statistics: { viewCount?: string } }[])
      .map((v) => ({ id: v.id, title: v.snippet.title, published: v.snippet.publishedAt.slice(0, 10), views: Number(v.statistics.viewCount) || 0 })),
  };
}
