
package com.example.bank.service;

import com.example.bank.*;
import com.example.bank.jpa.entity.AccountEntity;
import com.example.bank.jpa.mapper.BankMapper;
import com.example.bank.jpa.repository.AccountJpaRepository;
import com.example.bank.jpa.repository.TransactionJpaRepository;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
@ConditionalOnProperty(
    name = "bank.repository",
    havingValue = "jpa",
    matchIfMissing = true
)
public class JpaBankingService {

    private final AccountJpaRepository accountRepo;
    private final TransactionJpaRepository txRepo;
    private final BankMapper mapper;

    public JpaBankingService(
            AccountJpaRepository accountRepo,
            TransactionJpaRepository txRepo,
            BankMapper mapper) {

        this.accountRepo = accountRepo;
        this.txRepo = txRepo;
        this.mapper = mapper;
    }

    public void deposit(String accountNumber, double amount)
            throws AccountNotFoundException {

        AccountEntity entity = lockAndLoad(accountNumber);
        Account domain = mapper.toDomain(entity, false);

        domain.deposit(amount);
        persistMutations(domain, entity);
    }

    public void withdraw(String accountNumber, double amount)
            throws AccountNotFoundException, InsufficientFundsException {

        AccountEntity entity = lockAndLoad(accountNumber);
        Account domain = mapper.toDomain(entity, false);

        domain.withdraw(amount);
        persistMutations(domain, entity);
    }

    public void transfer(String fromAcc, String toAcc, double amount)
            throws AccountNotFoundException, InsufficientFundsException {

        String first = fromAcc.compareTo(toAcc) <= 0 ? fromAcc : toAcc;
        String second = fromAcc.compareTo(toAcc) <= 0 ? toAcc : fromAcc;

        AccountEntity firstEntity = lockAndLoad(first);
        AccountEntity secondEntity = lockAndLoad(second);

        AccountEntity fromEntity =
                first.equals(fromAcc) ? firstEntity : secondEntity;

        AccountEntity toEntity =
                first.equals(fromAcc) ? secondEntity : firstEntity;

        Account fromDomain = mapper.toDomain(fromEntity, false);
        Account toDomain = mapper.toDomain(toEntity, false);

        fromDomain.withdraw(amount);
        toDomain.deposit(amount);

        fromDomain.addTransaction(
                TransactionType.TRANSFER_OUT,
                amount,
                "Transfer to " + toAcc
        );

        toDomain.addTransaction(
                TransactionType.TRANSFER_IN,
                amount,
                "Transfer from " + fromAcc
        );

        persistMutations(fromDomain, fromEntity);
        persistMutations(toDomain, toEntity);
    }

    public void applyInterest(String accountNumber)
            throws AccountNotFoundException {

        AccountEntity entity = lockAndLoad(accountNumber);
        Account domain = mapper.toDomain(entity, false);

        if (!(domain instanceof SavingsAccount sa)) {
            throw new IllegalArgumentException(
                    "Interest applies only to savings accounts"
            );
        }

        sa.applyInterest();
        persistMutations(domain, entity);
    }

    @Transactional(readOnly = true)
    public List<Transaction> getTopTransactions(int n) {

        return txRepo.findTopByAmountDesc(
                PageRequest.of(0, Math.max(1, n))
        ).stream()
         .map(mapper::toDomain)
         .toList();
    }

    private AccountEntity lockAndLoad(String accountNumber)
            throws AccountNotFoundException {

        return accountRepo.findWithLockByAccountNumber(accountNumber)
                .orElseThrow(() ->
                        new AccountNotFoundException(accountNumber)
                );
    }

    private void persistMutations(
            Account domain,
            AccountEntity entity) {

        entity.setBalance(domain.getBalance());
        accountRepo.save(entity);

        for (Transaction transaction : domain.getTransactions()) {
            txRepo.save(
                    mapper.toNewTransactionEntity(transaction, entity)
            );
        }
    }
}
