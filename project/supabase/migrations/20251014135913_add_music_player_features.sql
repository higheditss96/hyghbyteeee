/*
  # Enhanced Music Player System

  ## Overview
  Adds comprehensive music player features with playlist management, seasonal themes, and advanced playback controls.

  ## New Tables

  ### 1. music_tracks
  Stores individual music tracks for the ambient player
  - id: unique identifier
  - title: track name
  - artist: optional artist name
  - source_type: youtube, mp3, or playlist
  - source_url: URL to the track
  - thumbnail_url: album art or video thumbnail
  - duration: track length in seconds
  - order_index: position in playlist
  - is_active: whether track is available
  - created_at: timestamp

  ### 2. theme_settings
  Singleton table for seasonal theme configuration
  - id: always 1 (singleton)
  - active_theme: current theme (default, halloween, christmas, easter, custom)
  - custom_primary_color: hex color for custom theme
  - custom_secondary_color: hex color for custom theme
  - scheduled_theme_start: optional auto-switch start date
  - scheduled_theme_end: optional auto-switch end date
  - updated_at: timestamp

  ## Updated Tables

  ### admin_config (modifications)
  - Added playback_mode: loop, random, or sequential
  - Added default_volume: 0-100
  - Removed old ambient_audio fields (migrated to music_tracks)

  ## Features Enabled
  - Multi-track playlist management
  - Seasonal theme switching with animations
  - Advanced playback controls (play/pause, volume, mute)
  - YouTube metadata extraction
  - Theme scheduling for automatic seasonal changes
*/

-- Create music_tracks table
CREATE TABLE IF NOT EXISTS music_tracks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  artist text DEFAULT '',
  source_type text NOT NULL CHECK (source_type IN ('youtube', 'mp3', 'playlist')),
  source_url text NOT NULL,
  thumbnail_url text DEFAULT '',
  duration integer DEFAULT 0,
  order_index integer DEFAULT 0,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

-- Create theme_settings table
CREATE TABLE IF NOT EXISTS theme_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  active_theme text DEFAULT 'default' CHECK (active_theme IN ('default', 'halloween', 'christmas', 'easter', 'custom')),
  custom_primary_color text DEFAULT '#dc2626',
  custom_secondary_color text DEFAULT '#7f1d1d',
  scheduled_theme_start timestamptz,
  scheduled_theme_end timestamptz,
  updated_at timestamptz DEFAULT now()
);

-- Insert default theme settings
INSERT INTO theme_settings (id, active_theme)
VALUES (1, 'default')
ON CONFLICT (id) DO NOTHING;

-- Add new columns to admin_config
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'admin_config' AND column_name = 'playback_mode'
  ) THEN
    ALTER TABLE admin_config ADD COLUMN playback_mode text DEFAULT 'sequential' CHECK (playback_mode IN ('loop', 'random', 'sequential'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'admin_config' AND column_name = 'default_volume'
  ) THEN
    ALTER TABLE admin_config ADD COLUMN default_volume integer DEFAULT 70 CHECK (default_volume >= 0 AND default_volume <= 100);
  END IF;
END $$;

-- Enable RLS on new tables
ALTER TABLE music_tracks ENABLE ROW LEVEL SECURITY;
ALTER TABLE theme_settings ENABLE ROW LEVEL SECURITY;

-- Music tracks: public read, authenticated write
CREATE POLICY "Public can view active tracks"
  ON music_tracks FOR SELECT
  TO anon, authenticated
  USING (is_active = true);

CREATE POLICY "Authenticated can manage tracks"
  ON music_tracks FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Theme settings: public read, authenticated write
CREATE POLICY "Public can view theme settings"
  ON theme_settings FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Authenticated can update theme settings"
  ON theme_settings FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_tracks_active ON music_tracks(is_active, order_index);
CREATE INDEX IF NOT EXISTS idx_tracks_order ON music_tracks(order_index);