-- Partner reactions and visible progress (0.3.0): a partner who was
-- named, or asked a question/request, is woken to react on the board,
-- and the wait shows as a typing line above the composer
-- (partner_activities). Icon requests record when the assignment was
-- delivered and when the partner acknowledged it, so "waiting to
-- start" and "generating, nothing uploaded yet" are distinguishable.
ALTER TABLE messages ADD COLUMN reaction_dispatched_at integer;
--> statement-breakpoint
ALTER TABLE avatar_requests ADD COLUMN dispatched_at integer;
--> statement-breakpoint
ALTER TABLE avatar_requests ADD COLUMN acknowledged_at integer;
--> statement-breakpoint
CREATE TABLE partner_activities (
  id integer PRIMARY KEY AUTOINCREMENT,
  account_key text NOT NULL,
  message_id integer NOT NULL,
  created_at integer NOT NULL,
  updated_at integer NOT NULL,
  expires_at integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX partner_activities_unique ON partner_activities (account_key, message_id);
--> statement-breakpoint
CREATE INDEX partner_activities_expires ON partner_activities (expires_at);
