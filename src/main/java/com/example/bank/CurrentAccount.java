package com.example.bank; 
public class CurrentAccount extends Account {

    private final double overdraftLimit;

    // Constructor for creating a new current account
    public CurrentAccount(
            Customer customer,
            double initialDeposit,
            double overdraftLimit) {

        super(customer, initialDeposit);

        if (overdraftLimit < 0) {
            throw new IllegalArgumentException(
                "Overdraft limit cannot be negative"
            );
        }

        this.overdraftLimit = overdraftLimit;
    }

    // Constructor for restoring an existing account from MySQL
    protected CurrentAccount(
            String accountNumber,
            Customer customer,
            double balance,
            double overdraftLimit) {

        super(accountNumber, customer, balance);

        if (overdraftLimit < 0) {
            throw new IllegalArgumentException(
                "Overdraft limit cannot be negative"
            );
        }

        this.overdraftLimit = overdraftLimit;
    }

    public double getOverdraftLimit() {
        return overdraftLimit;
    }

    @Override
    public AccountType getType() {
        return AccountType.CURRENT;
    }

    @Override
    public void withdraw(double amount)
            throws InsufficientFundsException {

        validateAmount(amount);

        if (balance - amount < -overdraftLimit) {
            throw new InsufficientFundsException(
                "Overdraft limit of " + overdraftLimit
                + " exceeded"
            );
        }

        balance -= amount;

        addTransaction(
            TransactionType.WITHDRAW,
            amount,
            "Withdrawal (overdraft allowed)"
        );
    }
}
