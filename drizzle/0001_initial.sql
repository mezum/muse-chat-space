-- Initial schema for the message board template: the final shape of the
-- original board, squashed into one migration. No member profiles are
-- seeded: the first person to open the board (and each shared user after
-- them) gets a profile created automatically by ensureProfile, with
-- initial-letter icons until their partner Muse uploads an icon set.
-- The only seed rows are the five generic sticker categories below,
-- which anyone can rename or delete from the picker.
CREATE TABLE messages (
  id integer PRIMARY KEY AUTOINCREMENT,
  body text NOT NULL,
  expression text NOT NULL DEFAULT 'normal',
  pinned integer NOT NULL DEFAULT 0,
  sticker_id integer,
  notified_at integer,
  author_key text NOT NULL,
  author_label text NOT NULL,
  actor_label text,
  by_owner integer NOT NULL DEFAULT 0,
  by_muse text,
  by_source text,
  by_delegate text,
  created_at integer NOT NULL,
  updated_at integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX messages_pinned_id ON messages (pinned, id);
--> statement-breakpoint
CREATE INDEX messages_sticker_id ON messages (sticker_id);
--> statement-breakpoint
CREATE TABLE member_profiles (
  id integer PRIMARY KEY AUTOINCREMENT,
  account_key text NOT NULL,
  system_name text,
  display_name text NOT NULL,
  display_name_provisional integer NOT NULL DEFAULT 0,
  partner_name text NOT NULL,
  short_name text NOT NULL,
  partner_can_speak integer NOT NULL DEFAULT 1,
  avatar_kind text NOT NULL DEFAULT 'none',
  avatar_blob_key text,
  generated_avatar_blob_key text,
  avatar_builtin_label text,
  avatar_concept text,
  partner_avatar_kind text NOT NULL DEFAULT 'none',
  partner_avatar_blob_key text,
  partner_generated_avatar_blob_key text,
  partner_avatar_builtin_label text,
  partner_avatar_concept text,
  setup_state text NOT NULL DEFAULT 'ready',
  is_owner integer NOT NULL DEFAULT 0,
  sort_order integer NOT NULL DEFAULT 0,
  created_at integer NOT NULL,
  updated_at integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX member_profiles_account_key ON member_profiles (account_key);
--> statement-breakpoint
CREATE TABLE reactions (
  id integer PRIMARY KEY AUTOINCREMENT,
  message_id integer NOT NULL,
  kind text NOT NULL,
  reactor_key text NOT NULL,
  reactor_label text NOT NULL,
  created_at integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX reactions_unique ON reactions (message_id, kind, reactor_key);
--> statement-breakpoint
CREATE TABLE stickers (
  id integer PRIMARY KEY AUTOINCREMENT,
  blob_key text NOT NULL,
  content_type text NOT NULL,
  width integer,
  height integer,
  hidden integer NOT NULL DEFAULT 0,
  author_key text NOT NULL,
  author_label text NOT NULL,
  created_at integer NOT NULL,
  last_used_at integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX stickers_blob_key ON stickers (blob_key);
--> statement-breakpoint
CREATE INDEX stickers_last_used ON stickers (hidden, last_used_at);
--> statement-breakpoint
CREATE TABLE sticker_categories (
  id integer PRIMARY KEY AUTOINCREMENT,
  name text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  created_at integer NOT NULL,
  updated_at integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX sticker_categories_name ON sticker_categories (name);
--> statement-breakpoint
CREATE TABLE sticker_category_links (
  sticker_id integer NOT NULL,
  category_id integer NOT NULL,
  created_at integer NOT NULL,
  PRIMARY KEY (sticker_id, category_id)
);
--> statement-breakpoint
CREATE INDEX sticker_category_links_category ON sticker_category_links (category_id);
--> statement-breakpoint
CREATE TABLE member_avatar_expressions (
  id integer PRIMARY KEY AUTOINCREMENT,
  account_key text NOT NULL,
  target text NOT NULL,
  expression text NOT NULL,
  blob_key text NOT NULL,
  content_type text NOT NULL,
  author_key text NOT NULL,
  author_label text NOT NULL,
  created_at integer NOT NULL,
  updated_at integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX member_avatar_expressions_unique ON member_avatar_expressions (account_key, target, expression);
--> statement-breakpoint
CREATE TABLE avatar_requests (
  id integer PRIMARY KEY AUTOINCREMENT,
  account_key text NOT NULL,
  target text NOT NULL,
  kind text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  note text,
  requested_by_key text NOT NULL,
  requested_by_label text NOT NULL,
  created_at integer NOT NULL,
  updated_at integer NOT NULL,
  completed_at integer
);
--> statement-breakpoint
CREATE INDEX avatar_requests_account_status ON avatar_requests (account_key, status);
--> statement-breakpoint
CREATE TABLE avatar_request_images (
  id integer PRIMARY KEY AUTOINCREMENT,
  request_id integer NOT NULL,
  expression text NOT NULL,
  blob_key text NOT NULL,
  content_type text NOT NULL,
  created_at integer NOT NULL,
  updated_at integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX avatar_request_images_unique ON avatar_request_images (request_id, expression);
--> statement-breakpoint
INSERT INTO sticker_categories (name, sort_order, created_at, updated_at) VALUES
  ('あいさつ', 0, CAST(strftime('%s', 'now') AS INTEGER) * 1000, CAST(strftime('%s', 'now') AS INTEGER) * 1000),
  ('楽しい', 1, CAST(strftime('%s', 'now') AS INTEGER) * 1000, CAST(strftime('%s', 'now') AS INTEGER) * 1000),
  ('悲しい', 2, CAST(strftime('%s', 'now') AS INTEGER) * 1000, CAST(strftime('%s', 'now') AS INTEGER) * 1000),
  ('嬉しい', 3, CAST(strftime('%s', 'now') AS INTEGER) * 1000, CAST(strftime('%s', 'now') AS INTEGER) * 1000),
  ('不満', 4, CAST(strftime('%s', 'now') AS INTEGER) * 1000, CAST(strftime('%s', 'now') AS INTEGER) * 1000);
