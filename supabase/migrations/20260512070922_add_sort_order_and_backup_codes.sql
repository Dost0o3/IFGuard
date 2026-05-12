/*
  # Add sort_order to accounts and create backup_codes table

  ## Changes
  1. Adds `sort_order` column to existing `accounts` table for drag-and-drop reordering
  2. Creates new `backup_codes` table for account recovery codes

  ## New Columns
  - `accounts.sort_order` - integer, default 0, for user-defined ordering

  ## New Tables
  - `backup_codes` - stores hashed recovery codes per user

  ## Security
  - RLS enabled on backup_codes
  - All policies restrict to the owning authenticated user
*/

-- Add sort_order to accounts if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'accounts' AND column_name = 'sort_order'
  ) THEN
    ALTER TABLE accounts ADD COLUMN sort_order integer NOT NULL DEFAULT 0;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS accounts_user_id_sort_order_idx
  ON accounts (user_id, sort_order);

-- backup_codes table
CREATE TABLE IF NOT EXISTS backup_codes (
  id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  code_hash   text        NOT NULL,
  used        boolean     NOT NULL DEFAULT false,
  created_at  timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE backup_codes ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'backup_codes' AND policyname = 'Users can select own backup codes'
  ) THEN
    CREATE POLICY "Users can select own backup codes"
      ON backup_codes FOR SELECT
      TO authenticated
      USING (auth.uid() = user_id);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'backup_codes' AND policyname = 'Users can insert own backup codes'
  ) THEN
    CREATE POLICY "Users can insert own backup codes"
      ON backup_codes FOR INSERT
      TO authenticated
      WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'backup_codes' AND policyname = 'Users can update own backup codes'
  ) THEN
    CREATE POLICY "Users can update own backup codes"
      ON backup_codes FOR UPDATE
      TO authenticated
      USING (auth.uid() = user_id)
      WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'backup_codes' AND policyname = 'Users can delete own backup codes'
  ) THEN
    CREATE POLICY "Users can delete own backup codes"
      ON backup_codes FOR DELETE
      TO authenticated
      USING (auth.uid() = user_id);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS backup_codes_user_id_idx
  ON backup_codes (user_id);
