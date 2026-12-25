ALTER TABLE `partner_activities` ADD `delivery_state` text DEFAULT 'dispatched' NOT NULL;
ALTER TABLE `partner_activities` ADD `attempts` integer DEFAULT 1 NOT NULL;
ALTER TABLE `partner_activities` ADD `casual` integer DEFAULT false NOT NULL;
ALTER TABLE `partner_activities` ADD `relay_token_hash` text;
ALTER TABLE `partner_activities` ADD `prev_relay_token_hash` text;
ALTER TABLE `partner_activities` ADD `relayed_at` integer;
ALTER TABLE `partner_activities` ADD `failed_at` integer;
