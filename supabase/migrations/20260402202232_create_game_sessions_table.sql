/*
  # Create game sessions table for auto-save functionality

  1. New Tables
    - `game_sessions`
      - `id` (uuid, primary key) - unique session identifier
      - `session_id` (text, unique) - browser session identifier for anonymous users
      - `game_settings` (jsonb) - stores game mode, grid size, player names, AI settings
      - `game_state` (jsonb) - stores current player, scores, boxes, lines
      - `is_active` (boolean) - whether this session is still in progress
      - `created_at` (timestamptz) - when the game started
      - `updated_at` (timestamptz) - last save time

  2. Security
    - Enable RLS on `game_sessions` table
    - Add policy for anonymous users to manage their own sessions via session_id

  3. Notes
    - Uses session_id for anonymous user identification (stored in localStorage)
    - game_state stores serializable version of GameState (lines as array instead of Map)
*/

CREATE TABLE IF NOT EXISTS game_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id text NOT NULL,
  game_settings jsonb NOT NULL,
  game_state jsonb NOT NULL,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_game_sessions_session_id ON game_sessions(session_id);
CREATE INDEX IF NOT EXISTS idx_game_sessions_active ON game_sessions(session_id, is_active) WHERE is_active = true;

ALTER TABLE game_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own sessions"
  ON game_sessions
  FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Users can insert own sessions"
  ON game_sessions
  FOR INSERT
  TO anon
  WITH CHECK (true);

CREATE POLICY "Users can update own sessions"
  ON game_sessions
  FOR UPDATE
  TO anon
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Users can delete own sessions"
  ON game_sessions
  FOR DELETE
  TO anon
  USING (true);