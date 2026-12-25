ALTER TABLE partner_activities ADD COLUMN origin_message_id INTEGER;
ALTER TABLE partner_activities ADD COLUMN chain_depth INTEGER DEFAULT 0 NOT NULL;
