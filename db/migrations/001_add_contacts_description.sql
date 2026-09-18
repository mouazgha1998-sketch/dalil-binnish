-- Migration: add description column to contacts table
-- Run this in Supabase SQL editor or via psql / supabase CLI

ALTER TABLE contacts
  ADD COLUMN IF NOT EXISTS description TEXT;

-- Optional: backfill empty descriptions to empty string
-- UPDATE contacts SET description = '' WHERE description IS NULL;
