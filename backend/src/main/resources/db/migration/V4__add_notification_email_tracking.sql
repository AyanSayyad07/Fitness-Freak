ALTER TABLE notifications
ADD COLUMN email_status VARCHAR(30) NOT NULL DEFAULT 'NOT_REQUESTED';

ALTER TABLE notifications
ADD COLUMN email_error TEXT;

ALTER TABLE notifications
ADD CONSTRAINT chk_notifications_email_status
CHECK (email_status IN ('NOT_REQUESTED', 'SENT', 'FAILED'));