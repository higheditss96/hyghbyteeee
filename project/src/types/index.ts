export interface Game {
  id: string;
  title: string;
  thumbnail_url: string | null;
  description: string;
  genres: string[];
  steam_url: string | null;
  itch_url: string | null;
  is_demo: boolean;
  source: string;
  source_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface Prize {
  id: string;
  game_id: string;
  prize_type: 'paypal' | 'voucher' | 'other';
  prize_value: string;
  winning_probability: number;
  is_grand_prize: boolean;
  is_claimed: boolean;
  created_at: string;
}

export interface PrizeClaim {
  id: string;
  prize_id: string;
  winner_name: string;
  claimed_at: string;
  claim_data: Record<string, unknown>;
}

export interface GameSuggestion {
  id: string;
  game_name: string;
  game_link: string | null;
  genres: string[];
  notes: string;
  is_demo: boolean;
  has_steam: boolean;
  has_itch: boolean;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
}

export interface GameReport {
  id: string;
  game_id: string;
  report_reason: string;
  status: 'pending' | 'resolved' | 'dismissed';
  created_at: string;
}

export interface AdminConfig {
  id: number;
  password_hash: string;
  ambient_audio_type: 'youtube' | 'playlist' | 'mp3';
  ambient_audio_url: string;
  event_mode_enabled: boolean;
  event_banner_text: string;
  playback_mode: 'loop' | 'random' | 'sequential';
  default_volume: number;
  updated_at: string;
}

export interface MusicTrack {
  id: string;
  title: string;
  artist: string;
  source_type: 'youtube' | 'mp3' | 'playlist';
  source_url: string;
  thumbnail_url: string;
  duration: number;
  order_index: number;
  is_active: boolean;
  created_at: string;
}

export interface ThemeSettings {
  id: number;
  active_theme: 'default' | 'halloween' | 'christmas' | 'easter' | 'custom';
  custom_primary_color: string;
  custom_secondary_color: string;
  scheduled_theme_start: string | null;
  scheduled_theme_end: string | null;
  updated_at: string;
}

export interface GameWithPrize extends Game {
  prize?: Prize;
}
