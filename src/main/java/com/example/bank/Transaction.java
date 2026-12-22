package com.example.bank; 
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

public class Transaction {

    private static final DateTimeFormatter FMT =
        DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    private final String accountNumber;
    private final LocalDateTime timestamp;
    private final TransactionType type;
    private final double amount;
    private final double balanceAfter;
    private final String description;

    // Constructor for creating a new transaction
    public Transaction(
            String accountNumber,
            TransactionType type,
            double amount,
            double balanceAfter,
            String description) {

        this(
            accountNumber,
            type,
            amount,
            balanceAfter,
            description,
            LocalDateTime.now()
        );
    }

    // Constructor for restoring a transaction from MySQL
    public Transaction(
            String accountNumber,
            TransactionType type,
            double amount,
            double balanceAfter,
            String description,
            LocalDateTime timestamp) {

        this.accountNumber = accountNumber;
        this.type = type;
        this.amount = amount;
        this.balanceAfter = balanceAfter;
        this.description = description;
        this.timestamp = timestamp;
    }

    public String getAccountNumber() {
        return accountNumber;
    }

    public TransactionType getType() {
        return type;
    }

    public double getAmount() {
        return amount;
    }

    public double getBalanceAfter() {
        return balanceAfter;
    }

    public LocalDateTime getTimestamp() {
        return timestamp;
    }

    public String getDescription() {
        return description;
    }

    @Override
    public String toString() {
        return String.format(
            "%s | %-12s | %10.2f | Bal: %10.2f | %s",
            timestamp.format(FMT),
            type,
            amount,
            balanceAfter,
            description
        );
    }
}
