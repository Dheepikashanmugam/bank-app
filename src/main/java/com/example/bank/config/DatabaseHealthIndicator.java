
package com.example.bank.config;

import com.example.bank.DatabaseConfig;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.actuate.health.Health;
import org.springframework.boot.actuate.health.HealthIndicator;
import org.springframework.stereotype.Component;

import java.sql.Connection;
import java.sql.SQLException;

@Component("db")
public class DatabaseHealthIndicator implements HealthIndicator {

    @Value("${bank.repository:jdbc}")
    private String mode;

    @Override
    public Health health() {

        if ("memory".equalsIgnoreCase(mode)) {
            return Health.up()
                    .withDetail("repository", "in-memory")
                    .build();
        }

        try (Connection conn = DatabaseConfig.getConnection()) {

            if (conn.isValid(2)) {
                return Health.up()
                        .withDetail("repository", "jdbc")
                        .build();
            }

        } catch (SQLException e) {

            return Health.down(e)
                    .withDetail("repository", "jdbc")
                    .build();
        }

        return Health.down()
                .withDetail("repository", "jdbc (invalid connection)")
                .build();
    }
}
