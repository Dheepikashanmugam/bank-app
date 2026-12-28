
package com.example.bank;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.example.bank.service.JpaBankingService;

import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.TreeMap;
import java.util.stream.Collectors;

@Service
public class BankService {

    private final AccountRepository repository;
    private final ObjectProvider<JpaBankingService> jpaProvider;

    // Constructor used by Spring Boot
    @Autowired
    public BankService(
            AccountRepository repository,
            ObjectProvider<JpaBankingService> jpaProvider) {
        this.repository = repository;
        this.jpaProvider = jpaProvider;
    }

    // Constructor for the existing console application
    public BankService(AccountRepository repository) {
        this.repository = repository;
        this.jpaProvider = null;
    }

    private JpaBankingService jpa() {
        return jpaProvider == null
                ? null
                : jpaProvider.getIfAvailable();
    }

    public Account getAccount(String accountNumber)
            throws AccountNotFoundException {
        return repository.findByNumber(accountNumber);
    }

    public void deposit(String accountNumber, double amount)
            throws AccountNotFoundException {

        JpaBankingService j = jpa();

        if (j != null) {
            j.deposit(accountNumber, amount);
            return;
        }

        Account a = repository.findByNumber(accountNumber);
        a.deposit(amount);
        repository.save(a);
    }

    public void withdraw(String accountNumber, double amount)
            throws AccountNotFoundException, InsufficientFundsException {

        JpaBankingService j = jpa();

        if (j != null) {
            j.withdraw(accountNumber, amount);
            return;
        }

        Account a = repository.findByNumber(accountNumber);
        a.withdraw(amount);
        repository.save(a);
    }

    public void transfer(String fromAcc, String toAcc, double amount)
            throws AccountNotFoundException, InsufficientFundsException {

        JpaBankingService j = jpa();

        if (j != null) {
            j.transfer(fromAcc, toAcc, amount);
            return;
        }

        Account from = repository.findByNumber(fromAcc);
        Account to = repository.findByNumber(toAcc);

        from.withdraw(amount);
        to.deposit(amount);

        from.addTransaction(
                TransactionType.TRANSFER_OUT,
                amount,
                "Transfer to " + toAcc
        );

        to.addTransaction(
                TransactionType.TRANSFER_IN,
                amount,
                "Transfer from " + fromAcc
        );

        repository.save(from);
        repository.save(to);
    }

    public List<Transaction> getTopTransactions(int n) {

        JpaBankingService j = jpa();

        if (j != null) {
            return j.getTopTransactions(n);
        }

        return repository.findAll().stream()
                .flatMap(a -> a.getTransactions().stream())
                .sorted(
                        Comparator.comparingDouble(Transaction::getAmount)
                                .reversed()
                )
                .limit(n)
                .toList();
    }

    public void applyInterest(String accountNumber)
            throws AccountNotFoundException {

        JpaBankingService j = jpa();

        if (j != null) {
            j.applyInterest(accountNumber);
            return;
        }

        Account a = repository.findByNumber(accountNumber);

        if (a instanceof SavingsAccount sa) {
            sa.applyInterest();
        } else {
            throw new IllegalArgumentException(
                    "Interest applies only to savings accounts"
            );
        }

        repository.save(a);
    }

    // Phase 1–8 methods

    public Account openSavingsAccount(
            Customer customer,
            double initialDeposit) {

        Account a = new SavingsAccount(customer, initialDeposit);
        repository.save(a);
        return a;
    }

    public Account openCurrentAccount(
            Customer customer,
            double initialDeposit,
            double overdraftLimit) {

        Account a = new CurrentAccount(
                customer,
                initialDeposit,
                overdraftLimit
        );

        repository.save(a);
        return a;
    }

    public double checkBalance(String accountNumber)
            throws AccountNotFoundException {
        return repository.findByNumber(accountNumber).getBalance();
    }

    public List<Transaction> getStatement(String accountNumber)
            throws AccountNotFoundException {
        return repository.findByNumber(accountNumber).getTransactions();
    }

    public List<Account> getAllAccounts() {
        return repository.findAll();
    }

    public List<Account> getAccountsByCustomer(String customerId) {
        return repository.findByCustomer(customerId);
    }

    // Phase 2 reporting methods

    public List<Account> getHighValueAccounts(double threshold) {
        return repository.findAll().stream()
                .filter(a -> a.getBalance() >= threshold)
                .sorted(
                        Comparator.comparingDouble(Account::getBalance)
                                .reversed()
                )
                .toList();
    }

    public Map<AccountType, Double> getTotalBalanceByAccountType() {
        return repository.findAll().stream()
                .collect(Collectors.groupingBy(
                        Account::getType,
                        TreeMap::new,
                        Collectors.summingDouble(Account::getBalance)
                ));
    }

    public Map<AccountType, Double> getTotalDepositsByAccountType() {
        return repository.findAll().stream()
                .collect(Collectors.groupingBy(
                        Account::getType,
                        Collectors.flatMapping(
                                a -> a.getTransactions().stream()
                                        .filter(t ->
                                                t.getType() == TransactionType.DEPOSIT
                                        ),
                                Collectors.summingDouble(
                                        Transaction::getAmount
                                )
                        )
                ));
    }

    public Optional<Account> getRichestAccount() {
        return repository.findAll().stream()
                .max(
                        Comparator.comparingDouble(Account::getBalance)
                );
    }

    public Map<AccountType, List<Account>> groupAccountsByType() {
        return repository.findAll().stream()
                .collect(Collectors.groupingBy(Account::getType));
    }

    public List<Account> getAccountsSortedByBalance() {
        return repository.findAll().stream()
                .sorted(
                        Comparator.comparingDouble(Account::getBalance)
                                .reversed()
                )
                .toList();
    }

    public Map<String, Double> getCustomerTotalBalance() {
        return repository.findAll().stream()
                .collect(Collectors.groupingBy(
                        a -> a.getCustomer().getId()
                                + " - "
                                + a.getCustomer().getName(),
                        Collectors.summingDouble(Account::getBalance)
                ));
    }

    public List<String> getTopCustomersByBalance(int n) {
        return getCustomerTotalBalance().entrySet().stream()
                .sorted(
                        Map.Entry.<String, Double>comparingByValue()
                                .reversed()
                )
                .limit(n)
                .map(e -> String.format(
                        "%-30s : %10.2f",
                        e.getKey(),
                        e.getValue()
                ))
                .toList();
    }
}
