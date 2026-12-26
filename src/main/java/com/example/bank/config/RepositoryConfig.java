
package com.example.bank.config;

import com.example.bank.AccountRepository;
import com.example.bank.InMemoryAccountRepository;
import com.example.bank.JdbcAccountRepository;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RepositoryConfig {

    @Bean
    public AccountRepository accountRepository(
            @Value("${bank.repository:jdbc}") String mode) {

        if ("memory".equalsIgnoreCase(mode)) {
            return new InMemoryAccountRepository();
        }

        return new JdbcAccountRepository();
    }
}
