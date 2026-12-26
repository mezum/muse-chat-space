ALTER TABLE `member_profiles` ADD `partner_check_frequency` text DEFAULT 'daily' NOT NULL;
CREATE TABLE `partner_check_states` (
	`account_key` text PRIMARY KEY NOT NULL,
	`cursor_message_id` integer DEFAULT 0 NOT NULL,
	`last_checked_at` integer,
	`updated_at` integer NOT NULL
);
