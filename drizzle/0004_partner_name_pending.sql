-- Partner name pending (0.8.0): an invited member's partner used to
-- get a made-up fallback name. Now the name stays 取得待ち until the
-- partner sets their own, tracked by this flag.
ALTER TABLE member_profiles ADD COLUMN partner_name_provisional integer NOT NULL DEFAULT 0;
