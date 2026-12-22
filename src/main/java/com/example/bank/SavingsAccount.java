package com.example.bank; 
public class SavingsAccount extends Account {

    private static final double MIN_BALANCE = 1000.0;
    private static final double INTEREST_RATE = 0.04;

    // Constructor for new savings account
    public SavingsAccount(Customer customer, double initialDeposit) {
        super(customer, initialDeposit);

        if (initialDeposit < MIN_BALANCE) {
            throw new IllegalArgumentException(
                "Savings account requires minimum initial deposit of "
                + MIN_BALANCE
            );
        }
    }

    // Constructor for restoring account from MySQL
    protected SavingsAccount(
            String accountNumber,
            Customer customer,
            double balance) {

        super(accountNumber, customer, balance);
    }

    @Override
    public void withdraw(double amount)
            throws InsufficientFundsException {

        validateAmount(amount);

        if (balance - amount < MIN_BALANCE) {
            throw new InsufficientFundsException(
                "Withdrawal denied: minimum balance of "
                + MIN_BALANCE + " must be maintained"
            );
        }

        balance -= amount;

        addTransaction(
            TransactionType.WITHDRAW,
            amount,
            "Withdrawal"
        );
    }

    public void applyInterest() {
        double interest = balance * INTEREST_RATE;

        balance += interest;

        addTransaction(
            TransactionType.INTEREST,
            interest,
            "Annual interest @ 4%"
        );
    }

    @Override
    public AccountType getType() {
        return AccountType.SAVINGS;
    }
}
