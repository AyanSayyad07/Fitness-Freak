CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL REFERENCES users(id),

    type VARCHAR(50) NOT NULL CHECK (
        type IN (
            'MEMBERSHIP_EXPIRY',
            'PAYMENT_DUE',
            'INACTIVITY_ALERT',
            'YOGA_CLASS_REMINDER',
            'PERSONAL_TRAINING_REMINDER',
            'LEAD_FOLLOW_UP',
            'GENERAL'
        )
    ),

    title VARCHAR(200) NOT NULL,

    message TEXT NOT NULL,

    is_read BOOLEAN NOT NULL DEFAULT FALSE,

    scheduled_at TIMESTAMPTZ,

    sent_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_notifications_user_id
ON notifications(user_id);

CREATE INDEX idx_notifications_user_unread
ON notifications(user_id, is_read);

CREATE INDEX idx_notifications_scheduled_at
ON notifications(scheduled_at);