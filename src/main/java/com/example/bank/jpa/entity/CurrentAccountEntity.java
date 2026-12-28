
package com.example.bank.jpa.entity;

import jakarta.persistence.Column;
import jakarta.persistence.DiscriminatorValue;
import jakarta.persistence.Entity;

@Entity
@DiscriminatorValue("CURRENT")
public class CurrentAccountEntity extends AccountEntity {

    @Column(
        name = "overdraft_limit",
        columnDefinition = "DECIMAL(15,2)"
    )
    private double overdraftLimit;

    public CurrentAccountEntity() {}

    public double getOverdraftLimit() {
        return overdraftLimit;
    }

    public void setOverdraftLimit(double overdraftLimit) {
        this.overdraftLimit = overdraftLimit;
    }
}
