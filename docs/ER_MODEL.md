Final ER Model — Bank Account Management System

1. Overview

The Bank Account Management System uses three entities:

1. CUSTOMER
2. ACCOUNT
3. TRANSACTION

The model contains two one-to-many relationships and a unique email constraint.

2. Entities and Attributes

2.1 CUSTOMER

Attribute| Data Type| Constraint
id| VARCHAR(32)| Primary Key
name| VARCHAR(100)| 
email| VARCHAR(255)| UNIQUE
password_hash| VARCHAR(255)| NULL allowed; BCrypt
role| ENUM| CUSTOMER / ADMIN
created_at| DATETIME| 

2.2 ACCOUNT

Attribute| Data Type| Constraint
account_number| VARCHAR(16)| Primary Key
customer_id| VARCHAR(32)| Foreign Key
account_type| ENUM| SAVINGS / CURRENT
balance| DECIMAL| 
overdraft_limit| DECIMAL| NULL; CURRENT only
created_at| DATETIME| 

2.3 TRANSACTION

Attribute| Data Type| Constraint
id| BIGINT| Primary Key
account_number| VARCHAR(16)| Foreign Key
tx_type| ENUM| DEPOSIT / WITHDRAW / TRANSFER_IN / TRANSFER_OUT / INTEREST
amount| DECIMAL| 
balance_after| DECIMAL| 
description| VARCHAR(255)| 
created_at| DATETIME| 

3. Relationships

1. One CUSTOMER can own multiple ACCOUNT records.
2. Each ACCOUNT belongs to one CUSTOMER.
3. One ACCOUNT can have multiple TRANSACTION records.
4. Each TRANSACTION belongs to one ACCOUNT.

4. Mermaid ER Diagram

erDiagram
    CUSTOMER ||--o{ ACCOUNT : owns
    ACCOUNT ||--o{ TRANSACTION : records

    CUSTOMER {
        varchar(32) id PK
        varchar(100) name
        varchar(255) email UK
        varchar(255) password_hash
        enum role
        datetime created_at
    }

    ACCOUNT {
        varchar(16) account_number PK
        varchar(32) customer_id FK
        enum account_type
        decimal balance
        decimal overdraft_limit
        datetime created_at
    }

    TRANSACTION {
        bigint id PK
        varchar(16) account_number FK
        enum tx_type
        decimal amount
        decimal balance_after
        varchar(255) description
        datetime created_at
    }

5. Design Notes

- The email address of each customer must be unique.
- The password hash is nullable to maintain compatibility with customers created through the earlier console application.
- The overdraft limit applies only to CURRENT accounts.
- No additional tables are introduced in Phase 4.
- The console application and responsive web client share the same MySQL database model.