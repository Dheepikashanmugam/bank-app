
package com.example.bank.jpa.repository;

import com.example.bank.jpa.entity.TransactionEntity;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface TransactionJpaRepository
        extends JpaRepository<TransactionEntity, Long> {

    @Query("SELECT t FROM TransactionEntity t JOIN FETCH t.account ORDER BY t.amount DESC")
    List<TransactionEntity> findTopByAmountDesc(Pageable pageable);
}
