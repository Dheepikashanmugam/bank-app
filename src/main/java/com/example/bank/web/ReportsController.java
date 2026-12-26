
package com.example.bank.web;

import com.example.bank.BankService;
import com.example.bank.web.dto.AccountDto;
import com.example.bank.web.dto.TransactionDto;

import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.stream.IntStream;

@RestController
@RequestMapping("/api/reports")
public class ReportsController {

    private final BankService service;

    public ReportsController(BankService service) {
        this.service = service;
    }

    @GetMapping("/totals-by-type")
    public Map<String, Double> totalsByType() {
        Map<String, Double> result = new java.util.LinkedHashMap<>();

        service.getTotalBalanceByAccountType()
                .forEach((type, total) ->
                        result.put(type.name(), total));

        return result;
    }

    @GetMapping("/high-value")
    public List<AccountDto> highValue(
            @RequestParam(defaultValue = "10000") double threshold) {

        return service.getHighValueAccounts(threshold)
                .stream()
                .map(AccountDto::from)
                .toList();
    }

    @GetMapping("/top-transactions")
    public List<TransactionDto> topTransactions(
            @RequestParam(defaultValue = "10") int n) {

        var transactions = service.getTopTransactions(n);

        return IntStream.range(0, transactions.size())
                .mapToObj(i ->
                        TransactionDto.from(transactions.get(i), i))
                .toList();
    }
}
