
package com.example.bank;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

public abstract class Account {

    private static int counter = 1000;

    private final String accountNumber;
    protected double balance;
    private final Customer customer;
    private final List<Transaction> transactions = new ArrayList<>();

    // Constructor for creating a new account
    protected Account(Customer customer, double initialDeposit) {
        this.accountNumber = "ACC" + (++counter);
        this.customer = customer;
        this.balance = initialDeposit;

        addTransaction(
                TransactionType.DEPOSIT,
                initialDeposit,
                "Initial deposit"
        );
    }

    // Constructor for loading an existing account from MySQL
    protected Account(
            String accountNumber,
            Customer customer,
            double balance) {

        this.accountNumber = accountNumber;
        this.customer = customer;
        this.balance = balance;

        updateCounter(accountNumber);
    }

    // Rebuild an account using data retrieved from MySQL
    public static Account rehydrate(
            AccountType type,
            String accountNumber,
            Customer customer,
            double balance,
            double extra,
            List<Transaction> transactions) {

        Account account;

        if (type == AccountType.SAVINGS) {
            account = new SavingsAccount(
                    accountNumber,
                    customer,
                    balance
            );
        } else if (type == AccountType.CURRENT) {
            account = new CurrentAccount(
                    accountNumber,
                    customer,
                    balance,
                    extra
            );
        } else {
            throw new IllegalArgumentException("Invalid account type");
        }

        account.transactions.addAll(transactions);

        return account;
    }

    // Prevent duplicate account numbers
    private static void updateCounter(String accountNumber) {
        try {
            if (accountNumber.startsWith("ACC")) {
                int number = Integer.parseInt(
                        accountNumber.substring(3)
                );

                counter = Math.max(counter, number);
            }
        } catch (NumberFormatException e) {
            // Ignore invalid account numbers
        }
    }

    public void deposit(double amount) {
        validateAmount(amount);

        balance += amount;

        addTransaction(
                TransactionType.DEPOSIT,
                amount,
                "Deposit"
        );
    }

    public abstract void withdraw(double amount)
            throws InsufficientFundsException;

    public abstract AccountType getType();

    // Changed from protected to public for Phase 9 JPA service
    public void addTransaction(
            TransactionType type,
            double amount,
            String desc) {

        transactions.add(
                new Transaction(
                        accountNumber,
                        type,
                        amount,
                        balance,
                        desc
                )
        );
    }

    protected void validateAmount(double amount) {
        if (amount <= 0) {
            throw new IllegalArgumentException(
                    "Amount must be positive"
            );
        }
    }

    public String getAccountNumber() {
        return accountNumber;
    }

    public double getBalance() {
        return balance;
    }

    public Customer getCustomer() {
        return customer;
    }

    public List<Transaction> getTransactions() {
        return Collections.unmodifiableList(transactions);
    }

    @Override
    public String toString() {
        return String.format(
                "%-10s | %-15s | Owner: %-20s | Balance: %10.2f",
                accountNumber,
                getClass().getSimpleName(),
                customer.getName(),
                balance
        );
    }
}
