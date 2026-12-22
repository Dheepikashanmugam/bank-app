


USE bank;

CREATE TABLE customer (
    id VARCHAR(32) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL
);

CREATE TABLE account (
    account_number VARCHAR(16) PRIMARY KEY,
    customer_id VARCHAR(32) NOT NULL,
    account_type ENUM('SAVINGS','CURRENT') NOT NULL,
    balance DECIMAL(15,2) NOT NULL,
    overdraft_limit DECIMAL(15,2) DEFAULT NULL,
    FOREIGN KEY (customer_id) REFERENCES customer(id)
);

CREATE TABLE `transaction` (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    account_number VARCHAR(16) NOT NULL,
    tx_type ENUM(
        'DEPOSIT','WITHDRAW','TRANSFER_IN',
        'TRANSFER_OUT','INTEREST'
    ) NOT NULL,
    amount DECIMAL(15,2) NOT NULL,
    balance_after DECIMAL(15,2) NOT NULL,
    description VARCHAR(255),
    created_at DATETIME NOT NULL,
    FOREIGN KEY (account_number)
        REFERENCES account(account_number)
        ON DELETE CASCADE
);
