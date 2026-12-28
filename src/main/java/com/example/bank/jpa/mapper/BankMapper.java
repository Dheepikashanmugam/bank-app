
package com.example.bank.jpa.mapper;

import com.example.bank.*;
import com.example.bank.jpa.entity.*;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.List;

@Component
public class BankMapper {

    // Customer to UserEntity
    public UserEntity toEntity(Customer c) {
        UserEntity e = new UserEntity();

        e.setId(c.getId());
        e.setName(c.getName());
        e.setEmail(c.getEmail());
        e.setRole(UserRole.CUSTOMER);
        e.setCreatedAt(LocalDateTime.now());

        return e;
    }

    // UserEntity to Customer
    public Customer toDomain(UserEntity e) {
        return new Customer(
            e.getId(),
            e.getName(),
            e.getEmail()
        );
    }

    // Account to new entity
    public AccountEntity toNewEntity(Account a, UserEntity owner) {
        AccountEntity e;

        if (a instanceof SavingsAccount) {
            e = new SavingsAccountEntity();

        } else if (a instanceof CurrentAccount ca) {
            CurrentAccountEntity cae = new CurrentAccountEntity();
            cae.setOverdraftLimit(ca.getOverdraftLimit());
            e = cae;

        } else {
            throw new IllegalArgumentException(
                "Unknown account type: " + a.getClass().getName()
            );
        }

        e.setAccountNumber(a.getAccountNumber());
        e.setCustomer(owner);
        e.setBalance(a.getBalance());
        e.setCreatedAt(LocalDateTime.now());

        return e;
    }

    // AccountEntity to Account
    public Account toDomain(
            AccountEntity e,
            boolean includeTransactions) {

        Customer customer = toDomain(e.getCustomer());

        List<Transaction> txs = includeTransactions
            ? e.getTransactions().stream()
                .map(this::toDomain)
                .toList()
            : List.of();

        AccountType type =
            (e instanceof SavingsAccountEntity)
                ? AccountType.SAVINGS
                : AccountType.CURRENT;

        double overdraft =
            (e instanceof CurrentAccountEntity cae)
                ? cae.getOverdraftLimit()
                : 0.0;

        return Account.rehydrate(
            type,
            e.getAccountNumber(),
            customer,
            e.getBalance(),
            overdraft,
            txs
        );
    }

    // TransactionEntity to Transaction
    public Transaction toDomain(TransactionEntity e) {
        return new Transaction(
            e.getAccount().getAccountNumber(),
            e.getType(),
            e.getAmount(),
            e.getBalanceAfter(),
            e.getDescription(),
            e.getCreatedAt()
        );
    }

    // Transaction to new TransactionEntity
    public TransactionEntity toNewTransactionEntity(
            Transaction t,
            AccountEntity owner) {

        TransactionEntity e = new TransactionEntity();

        e.setAccount(owner);
        e.setType(t.getType());
        e.setAmount(t.getAmount());
        e.setBalanceAfter(t.getBalanceAfter());
        e.setDescription(t.getDescription());

        e.setCreatedAt(
            t.getTimestamp() != null
                ? t.getTimestamp()
                : LocalDateTime.now()
        );

        return e;
    }
}
