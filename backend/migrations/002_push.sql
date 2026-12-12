CREATE TABLE IF NOT EXISTS push_devices (
 token TEXT PRIMARY KEY,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 zone TEXT NOT NULL,
 study_time TEXT NOT NULL,
 next_delivery BIGINT NOT NULL,
 lease_until BIGINT NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS push_due ON push_devices(next_delivery,lease_until);
