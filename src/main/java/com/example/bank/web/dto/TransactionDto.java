
package com.example.bank.web.dto;

import com.example.bank.Transaction;

public record TransactionDto(
        long id,
        String accountNumber,
        String type,
        double amount,
        double balanceAfter,
        String description,
        String createdAt
) {

    public static TransactionDto from(Transaction t, long id) {
        return new TransactionDto(
                id,
                t.getAccountNumber(),
                t.getType().name(),
                t.getAmount(),
                t.getBalanceAfter(),
                t.getDescription(),
                t.getTimestamp() != null
                        ? t.getTimestamp().toString()
                        : null
        );
    }
}
