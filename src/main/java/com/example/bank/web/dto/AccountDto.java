
package com.example.bank.web.dto;

import com.example.bank.Account;
import com.example.bank.CurrentAccount;

public record AccountDto(
        String accountNumber,
        String customerId,
        String accountType,
        double balance,
        Double overdraftLimit,
        String customerName,
        String customerEmail
) {
    public static AccountDto from(Account a) {
        return new AccountDto(
                a.getAccountNumber(),
                a.getCustomer().getId(),
                a.getType().name(),
                a.getBalance(),
                a instanceof CurrentAccount ca
                        ? ca.getOverdraftLimit() : null,
                a.getCustomer().getName(),
                a.getCustomer().getEmail()
        );
    }
}
