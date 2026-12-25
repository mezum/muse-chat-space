-- Task tokens (0.6.0): a background task started from the page runs
-- with no verified viewer, so a partner's action calls from that task
-- (icon start confirmation, uploads, reaction posts) were rejected as
-- a non-member and automatic icon generation never started. Each
-- assignment now carries a per-request token in its task text; only
-- its SHA-256 is stored.
ALTER TABLE avatar_requests ADD COLUMN task_token_hash text;
--> statement-breakpoint
ALTER TABLE avatar_requests ADD COLUMN prev_task_token_hash text;
--> statement-breakpoint
ALTER TABLE partner_activities ADD COLUMN task_token_hash text;
