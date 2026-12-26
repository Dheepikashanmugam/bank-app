
package com.example.bank.web;

import com.example.bank.Account;
import com.example.bank.BankService;
import com.example.bank.Transaction;
import com.example.bank.web.dto.AccountDto;
import com.example.bank.web.dto.DepositRequest;
import com.example.bank.web.dto.TransactionDto;
import com.example.bank.web.dto.TransactionResult;
import com.example.bank.web.dto.TransferRequest;
import com.example.bank.web.dto.TransferResult;
import com.example.bank.web.dto.WithdrawRequest;

import jakarta.validation.Valid;

import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/transactions")
public class TransactionController {

    private final BankService service;

    public TransactionController(BankService service) {
        this.service = service;
    }

    @PostMapping("/deposit")
    public TransactionResult deposit(
            @Valid @RequestBody DepositRequest request)
            throws Exception {

        service.deposit(
                request.accountNumber(),
                request.amount()
        );

        Account account = service.getAccount(
                request.accountNumber()
        );

        List<Transaction> transactions =
                service.getStatement(request.accountNumber());

        Transaction transaction =
                transactions.get(transactions.size() - 1);

        return new TransactionResult(
                AccountDto.from(account),
                TransactionDto.from(
                        transaction,
                        transactions.size() - 1
                )
        );
    }

    @PostMapping("/withdraw")
    public TransactionResult withdraw(
            @Valid @RequestBody WithdrawRequest request)
            throws Exception {

        service.withdraw(
                request.accountNumber(),
                request.amount()
        );

        Account account = service.getAccount(
                request.accountNumber()
        );

        List<Transaction> transactions =
                service.getStatement(request.accountNumber());

        Transaction transaction =
                transactions.get(transactions.size() - 1);

        return new TransactionResult(
                AccountDto.from(account),
                TransactionDto.from(
                        transaction,
                        transactions.size() - 1
                )
        );
    }

    @PostMapping("/transfer")
    public TransferResult transfer(
            @Valid @RequestBody TransferRequest request)
            throws Exception {

        service.transfer(
                request.fromAccount(),
                request.toAccount(),
                request.amount()
        );

        Account from = service.getAccount(request.fromAccount());
        Account to = service.getAccount(request.toAccount());

        List<Transaction> fromTransactions =
                service.getStatement(request.fromAccount());

        List<Transaction> toTransactions =
                service.getStatement(request.toAccount());

        return new TransferResult(
                AccountDto.from(from),
                AccountDto.from(to),
                TransactionDto.from(
                        fromTransactions.get(fromTransactions.size() - 1),
                        fromTransactions.size() - 1
                ),
                TransactionDto.from(
                        toTransactions.get(toTransactions.size() - 1),
                        toTransactions.size() - 1
                )
        );
    }
}
