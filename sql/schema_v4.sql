-- ============================================================
-- Phase 4 delta — finalize the ER model
-- Run AFTER the Phase-3 schema.sql.
-- ============================================================

USE bank;

-- 1. Extend customer: authentication + audit + unique email
ALTER TABLE customer
    ADD COLUMN password_hash VARCHAR(255) NULL
        COMMENT 'BCrypt; NULL for console-only rows (back-compat)',
    ADD COLUMN role ENUM('CUSTOMER','ADMIN') NOT NULL DEFAULT 'CUSTOMER',
    ADD COLUMN created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ADD CONSTRAINT uq_customer_email UNIQUE (email);

-- 2. Audit timestamp on account
ALTER TABLE account
    ADD COLUMN created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- 3. Reporting index for tx-type filtering
CREATE INDEX idx_tx_type ON transaction (tx_type);

-- ============================================================
-- Final shape (reference)
-- ============================================================
-- customer     (id PK, name, email UK, password_hash NULL, role, created_at)
-- account      (account_number PK, customer_id FK, account_type, balance,
--               overdraft_limit NULL, created_at)
-- transaction  (id PK, account_number FK, tx_type, amount, balance_after,
--               description, created_at)
-- Indexes      : idx_account_type_balance, idx_tx_account_created,
--                idx_tx_type, uq_customer_email