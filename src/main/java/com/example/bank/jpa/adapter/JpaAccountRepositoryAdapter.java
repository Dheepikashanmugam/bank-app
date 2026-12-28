
package com.example.bank.jpa.adapter;

import com.example.bank.*;
import com.example.bank.jpa.entity.*;
import com.example.bank.jpa.mapper.BankMapper;
import com.example.bank.jpa.repository.AccountJpaRepository;
import com.example.bank.jpa.repository.TransactionJpaRepository;
import com.example.bank.jpa.repository.UserJpaRepository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

public class JpaAccountRepositoryAdapter implements AccountRepository {

    private final UserJpaRepository userRepo;
    private final AccountJpaRepository accountRepo;
    private final TransactionJpaRepository txRepo;
    private final BankMapper mapper;

    public JpaAccountRepositoryAdapter(
            UserJpaRepository userRepo,
            AccountJpaRepository accountRepo,
            TransactionJpaRepository txRepo,
            BankMapper mapper) {

        this.userRepo = userRepo;
        this.accountRepo = accountRepo;
        this.txRepo = txRepo;
        this.mapper = mapper;
    }

    @Override
    @Transactional
    public void save(Account account) {

        UserEntity user = userRepo.findById(
                account.getCustomer().getId()
        ).orElseGet(() ->
                userRepo.save(mapper.toEntity(account.getCustomer()))
        );

        Optional<AccountEntity> existing =
                accountRepo.findWithDetailsByAccountNumber(
                        account.getAccountNumber()
                );

        AccountEntity entity;
        int persistedCount;

        if (existing.isPresent()) {
            entity = existing.get();
            persistedCount = entity.getTransactions().size();

            entity.setBalance(account.getBalance());

            if (account instanceof CurrentAccount ca
                    && entity instanceof CurrentAccountEntity cae) {
                cae.setOverdraftLimit(ca.getOverdraftLimit());
            }

        } else {
            entity = mapper.toNewEntity(account, user);
            persistedCount = 0;
        }

        accountRepo.save(entity);

        List<Transaction> domainTxs = account.getTransactions();

        for (int i = persistedCount; i < domainTxs.size(); i++) {
            txRepo.save(
                mapper.toNewTransactionEntity(domainTxs.get(i), entity)
            );
        }
    }

    @Override
    public Account findByNumber(String accountNumber)
            throws AccountNotFoundException {

        AccountEntity entity =
                accountRepo.findWithDetailsByAccountNumber(accountNumber)
                .orElseThrow(() ->
                        new AccountNotFoundException(accountNumber)
                );

        return mapper.toDomain(entity, true);
    }

    @Override
    public List<Account> findAll() {
        return accountRepo.findAllWithDetails()
                .stream()
                .map(entity -> mapper.toDomain(entity, true))
                .toList();
    }

    @Override
    public List<Account> findByCustomer(String customerId) {
        return accountRepo.findByCustomerIdWithDetails(customerId)
                .stream()
                .map(entity -> mapper.toDomain(entity, true))
                .toList();
    }

    @Override
    @Transactional
    public void delete(String accountNumber) {
        accountRepo.deleteById(accountNumber);
    }
}
