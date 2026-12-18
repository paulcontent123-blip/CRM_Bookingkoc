export interface ShowcaseItem {
  name: string;
  profile_url: string | null;
  video_url: string;
  views: number | null;
  likes: number | null;
  comments: number | null;
}

export interface Showcase {
  id: string;
  campaign_id: string | null;
  slug: string;
  title: string;
  brand: string | null;
  summary: string | null;
  cover_url: string | null;
  items: ShowcaseItem[];
  published: boolean;
  published_at: string | null;
}

export const totalOf = (items: ShowcaseItem[], k: 'views' | 'likes' | 'comments') => items.reduce((s, i) => s + (i[k] || 0), 0);
