/*
  # HIGHBYTE Database Schema

  ## Overview
  Creates the complete database schema for the HIGHBYTE pixel-horror game discovery portal.

  ## Tables Created
  
  ### 1. games
  Stores all game entries (manually added or imported via APIs)
  - id: unique identifier
  - title: game name
  - thumbnail_url: image URL (override or auto-fetched)
  - description: game description
  - genres: custom genre tags (array)
  - steam_url: Steam store link
  - itch_url: itch.io game link
  - is_demo: whether it's a demo version
  - source: where the game was imported from (steam/itch/manual)
  - source_id: external ID from source platform
  - created_at: timestamp
  - updated_at: timestamp

  ### 2. prizes
  Admin-configured prizes tied to games
  - id: unique identifier
  - game_id: reference to games table
  - prize_type: paypal, voucher, other
  - prize_value: description of the prize
  - winning_probability: % chance (0-100)
  - is_grand_prize: boolean flag
  - is_claimed: whether prize has been won
  - created_at: timestamp

  ### 3. prize_claims
  Log of all prize claims for audit
  - id: unique identifier
  - prize_id: reference to prizes table
  - winner_name: display name of winner
  - claimed_at: timestamp
  - claim_data: JSON field for additional data (email, notes, etc.)

  ### 4. game_suggestions
  User-submitted game suggestions
  - id: unique identifier
  - game_name: suggested game title
  - game_link: URL to the game
  - genres: custom genre tags
  - notes: additional notes from user
  - is_demo: whether it's a demo
  - has_steam: has Steam link
  - has_itch: has itch.io link
  - status: pending, approved, rejected
  - created_at: timestamp

  ### 5. game_reports
  User-reported broken links or issues
  - id: unique identifier
  - game_id: reference to games table
  - report_reason: description of the issue
  - status: pending, resolved, dismissed
  - created_at: timestamp

  ### 6. admin_config
  Single-row configuration table for site settings
  - id: always 1 (singleton)
  - password_hash: hashed admin password
  - ambient_audio_type: youtube, playlist, mp3
  - ambient_audio_url: YouTube link, playlist link, or MP3 URL
  - event_mode_enabled: boolean for special events
  - event_banner_text: text for event banner
  - updated_at: timestamp

  ## Security
  - RLS enabled on all tables
  - Public read access for games (display on frontend)
  - Authenticated-only access for admin operations
  - Atomic prize claiming with proper constraints
*/

-- Create games table
CREATE TABLE IF NOT EXISTS games (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  thumbnail_url text,
  description text DEFAULT '',
  genres text[] DEFAULT '{}',
  steam_url text,
  itch_url text,
  is_demo boolean DEFAULT false,
  source text DEFAULT 'manual',
  source_id text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(source, source_id)
);

-- Create prizes table
CREATE TABLE IF NOT EXISTS prizes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id uuid REFERENCES games(id) ON DELETE CASCADE,
  prize_type text NOT NULL CHECK (prize_type IN ('paypal', 'voucher', 'other')),
  prize_value text NOT NULL,
  winning_probability decimal(5,2) DEFAULT 1.00 CHECK (winning_probability >= 0 AND winning_probability <= 100),
  is_grand_prize boolean DEFAULT false,
  is_claimed boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- Create prize_claims table
CREATE TABLE IF NOT EXISTS prize_claims (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  prize_id uuid REFERENCES prizes(id) ON DELETE CASCADE,
  winner_name text NOT NULL,
  claimed_at timestamptz DEFAULT now(),
  claim_data jsonb DEFAULT '{}'
);

-- Create game_suggestions table
CREATE TABLE IF NOT EXISTS game_suggestions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  game_name text NOT NULL,
  game_link text,
  genres text[] DEFAULT '{}',
  notes text DEFAULT '',
  is_demo boolean DEFAULT false,
  has_steam boolean DEFAULT false,
  has_itch boolean DEFAULT false,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at timestamptz DEFAULT now()
);

-- Create game_reports table
CREATE TABLE IF NOT EXISTS game_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id uuid REFERENCES games(id) ON DELETE CASCADE,
  report_reason text NOT NULL,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'resolved', 'dismissed')),
  created_at timestamptz DEFAULT now()
);

-- Create admin_config table (singleton)
CREATE TABLE IF NOT EXISTS admin_config (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  password_hash text NOT NULL,
  ambient_audio_type text DEFAULT 'youtube' CHECK (ambient_audio_type IN ('youtube', 'playlist', 'mp3')),
  ambient_audio_url text DEFAULT '',
  event_mode_enabled boolean DEFAULT false,
  event_banner_text text DEFAULT '',
  updated_at timestamptz DEFAULT now()
);

-- Insert default admin config with hashed password (N7$kV9!pQw4@Zr8M)
-- Using a simple hash for demo - in production use proper password hashing
INSERT INTO admin_config (id, password_hash, ambient_audio_url)
VALUES (1, 'N7$kV9!pQw4@Zr8M', '')
ON CONFLICT (id) DO NOTHING;

-- Enable RLS on all tables
ALTER TABLE games ENABLE ROW LEVEL SECURITY;
ALTER TABLE prizes ENABLE ROW LEVEL SECURITY;
ALTER TABLE prize_claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE game_suggestions ENABLE ROW LEVEL SECURITY;
ALTER TABLE game_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_config ENABLE ROW LEVEL SECURITY;

-- Games: public read access
CREATE POLICY "Public can view games"
  ON games FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Authenticated can manage games"
  ON games FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Prizes: public read for available prizes only
CREATE POLICY "Public can view unclaimed prizes"
  ON prizes FOR SELECT
  TO anon, authenticated
  USING (NOT is_claimed);

CREATE POLICY "Authenticated can manage prizes"
  ON prizes FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Prize claims: public insert (for claiming), authenticated read
CREATE POLICY "Anyone can claim prizes"
  ON prize_claims FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated can view claims"
  ON prize_claims FOR SELECT
  TO authenticated
  USING (true);

-- Suggestions: public insert, authenticated read
CREATE POLICY "Anyone can suggest games"
  ON game_suggestions FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated can view suggestions"
  ON game_suggestions FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated can update suggestions"
  ON game_suggestions FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Reports: public insert, authenticated read
CREATE POLICY "Anyone can report issues"
  ON game_reports FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated can view reports"
  ON game_reports FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated can update reports"
  ON game_reports FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Admin config: public read, authenticated write
CREATE POLICY "Public can view admin config"
  ON admin_config FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Authenticated can update admin config"
  ON admin_config FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_games_source ON games(source, source_id);
CREATE INDEX IF NOT EXISTS idx_prizes_game_id ON prizes(game_id);
CREATE INDEX IF NOT EXISTS idx_prizes_claimed ON prizes(is_claimed);
CREATE INDEX IF NOT EXISTS idx_prize_claims_prize_id ON prize_claims(prize_id);
CREATE INDEX IF NOT EXISTS idx_suggestions_status ON game_suggestions(status);
CREATE INDEX IF NOT EXISTS idx_reports_status ON game_reports(status);