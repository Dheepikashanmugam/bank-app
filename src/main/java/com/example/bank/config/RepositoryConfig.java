
package com.example.bank.config;

import com.example.bank.AccountRepository;
import com.example.bank.InMemoryAccountRepository;
import com.example.bank.JdbcAccountRepository;
import com.example.bank.jpa.adapter.JpaAccountRepositoryAdapter;
import com.example.bank.jpa.mapper.BankMapper;
import com.example.bank.jpa.repository.AccountJpaRepository;
import com.example.bank.jpa.repository.TransactionJpaRepository;
import com.example.bank.jpa.repository.UserJpaRepository;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RepositoryConfig {

    @Bean
    public AccountRepository accountRepository(
            @Value("${bank.repository:jdbc}") String mode,
            UserJpaRepository userRepo,
            AccountJpaRepository accountRepo,
            TransactionJpaRepository txRepo,
            BankMapper mapper) {

        if ("memory".equalsIgnoreCase(mode)) {
            return new InMemoryAccountRepository();
        }

        if ("jpa".equalsIgnoreCase(mode)) {
            return new JpaAccountRepositoryAdapter(
                    userRepo,
                    accountRepo,
                    txRepo,
                    mapper
            );
        }

        return new JdbcAccountRepository();
    }
}
