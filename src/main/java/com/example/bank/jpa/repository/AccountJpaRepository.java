
package com.example.bank.jpa.repository;

import com.example.bank.jpa.entity.AccountEntity;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface AccountJpaRepository extends JpaRepository<AccountEntity, String> {

    @Query("SELECT DISTINCT a FROM AccountEntity a " +
           "LEFT JOIN FETCH a.customer " +
           "LEFT JOIN FETCH a.transactions " +
           "WHERE a.accountNumber = :num")
    Optional<AccountEntity> findWithDetailsByAccountNumber(
            @Param("num") String num);

    @Query("SELECT DISTINCT a FROM AccountEntity a " +
           "LEFT JOIN FETCH a.customer " +
           "LEFT JOIN FETCH a.transactions")
    List<AccountEntity> findAllWithDetails();

    @Query("SELECT DISTINCT a FROM AccountEntity a " +
           "LEFT JOIN FETCH a.customer " +
           "LEFT JOIN FETCH a.transactions " +
           "WHERE a.customer.id = :customerId")
    List<AccountEntity> findByCustomerIdWithDetails(
            @Param("customerId") String customerId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT a FROM AccountEntity a WHERE a.accountNumber = :num")
    Optional<AccountEntity> findWithLockByAccountNumber(
            @Param("num") String num);
}
