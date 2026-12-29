import type { Tracking } from './tracking';
export type Platform = 'tiktok' | 'threads' | 'instagram' | 'youtube' | 'facebook';

export interface Channel {
  platform: string;
  link?: string | null;
  handle?: string | null;
  followers?: number | null;
  cast_tt?: number | null;
  cast_hd?: number | null;
}

export interface Koc {
  id: string;
  name: string;
  channels?: Channel[];
  koc_type?: string;
  category?: string | null;
  region?: string | null;
  tinh_thanh?: string;
  flight_schedule?: string;
  campaign_name?: string;
  status?: string;
  followers?: number | null;
  cast_tt?: number | null;
  cast_hd?: number | null;
  fee_type?: string | null;
  fee_max?: number | null;
  fee_note?: string | null;
  platform_link?: string | null;
  platform_type?: string;
  channel_kind?: 'person' | 'page' | 'group' | null;
  phone?: string | null;
  contact?: string;
  email?: string | null;
  notes?: string | null;
  bank_info?: string | null;
  bank_account?: string;
  bank_holder?: string;
  bank_branch?: string;
  tax_id?: string;
  tags?: string[];
  source_sheets?: string[] | string;
  campaigns?: string[];
  total_campaigns?: number;
  campaign_names?: string[];
}

export interface Campaign {
  id: string;
  is_list?: boolean;
  owner_id?: string | null;
  name: string;
  brand_name?: string;
  status?: string;
  total_budget?: number;
  koc_count?: number;
  start_date?: string;
  end_date?: string;
  notes?: string;
}

export interface KocFilters {
  search: string;
  platform: string;
  status: string;
  type: string;
  category: string;
  fee: string;
  kind: string;
  worked: string;
  missing: string;
  page: number;
  view: 'table' | 'grid';
}

export interface KocStats {
  total: number;
  active: number;
  blacklisted: number;
  withBank: number;
  modelShooting: number;
  standardFollowers: number;
  byType: Record<string, number>;
  byRegion: Record<string, number>;
}

export interface KocCampaignList {
  name: string;
  items: { name: string; videos: number | null; rounds: number | null; camp: { name: string; brand_name: string | null; status: string } | null }[];
}

export interface CampaignMember extends Tracking {
  status: string;
  koc: { id: string; name: string; platform_link: string | null; koc_type: string; status: string };
}
