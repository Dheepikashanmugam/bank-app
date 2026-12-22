package com.example.bank;  
import java.sql.*;
import java.util.ArrayList;
import java.util.List;

public class JdbcAccountRepository implements AccountRepository {

    @Override
    public void save(Account account) {

        String customerSql =
            "INSERT INTO customer (id, name, email) VALUES (?, ?, ?) " +
            "ON DUPLICATE KEY UPDATE name=VALUES(name), email=VALUES(email)";

        String accountSql =
            "INSERT INTO account (account_number, customer_id, account_type, balance, overdraft_limit) " +
            "VALUES (?, ?, ?, ?, ?) " +
            "ON DUPLICATE KEY UPDATE balance=VALUES(balance), " +
            "overdraft_limit=VALUES(overdraft_limit)";

        try (Connection conn = DatabaseConfig.getConnection()) {

            conn.setAutoCommit(false);

            try {
                Customer c = account.getCustomer();

                try (PreparedStatement ps = conn.prepareStatement(customerSql)) {
                    ps.setString(1, c.getId());
                    ps.setString(2, c.getName());
                    ps.setString(3, c.getEmail());
                    ps.executeUpdate();
                }

                try (PreparedStatement ps = conn.prepareStatement(accountSql)) {
                    ps.setString(1, account.getAccountNumber());
                    ps.setString(2, c.getId());
                    ps.setString(3, account.getType().name());
                    ps.setDouble(4, account.getBalance());

                    if (account instanceof CurrentAccount ca) {
                        ps.setDouble(5, ca.getOverdraftLimit());
                    } else {
                        ps.setNull(5, Types.DECIMAL);
                    }

                    ps.executeUpdate();
                }

                try (PreparedStatement ps = conn.prepareStatement(
                        "DELETE FROM `transaction` WHERE account_number=?")) {
                    ps.setString(1, account.getAccountNumber());
                    ps.executeUpdate();
                }

                String txSql =
                    "INSERT INTO `transaction` " +
                    "(account_number, tx_type, amount, balance_after, description, created_at) " +
                    "VALUES (?, ?, ?, ?, ?, ?)";

                try (PreparedStatement ps = conn.prepareStatement(txSql)) {
                    for (Transaction t : account.getTransactions()) {
                        ps.setString(1, t.getAccountNumber());
                        ps.setString(2, t.getType().name());
                        ps.setDouble(3, t.getAmount());
                        ps.setDouble(4, t.getBalanceAfter());
                        ps.setString(5, t.getDescription());
                        ps.setTimestamp(6,
                            Timestamp.valueOf(t.getTimestamp()));
                        ps.addBatch();
                    }
                    ps.executeBatch();
                }

                conn.commit();

            } catch (SQLException e) {
                conn.rollback();
                throw e;
            }

        } catch (SQLException e) {
            throw new RuntimeException("Database save failed", e);
        }
    }

    @Override
    public Account findByNumber(String accountNumber)
            throws AccountNotFoundException {

        String sql =
            "SELECT * FROM account WHERE account_number=?";

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {

            ps.setString(1, accountNumber);

            try (ResultSet rs = ps.executeQuery()) {
                if (!rs.next()) {
                    throw new AccountNotFoundException(accountNumber);
                }

                return mapAccount(conn, rs);
            }

        } catch (SQLException e) {
            throw new RuntimeException("Database search failed", e);
        }
    }

    @Override
    public List<Account> findAll() {

        List<Account> accounts = new ArrayList<>();

        String sql = "SELECT * FROM account";

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {

            while (rs.next()) {
                accounts.add(mapAccount(conn, rs));
            }

            return accounts;

        } catch (SQLException e) {
            throw new RuntimeException("Database loading failed", e);
        }
    }

    @Override
    public List<Account> findByCustomer(String customerId) {

        List<Account> accounts = new ArrayList<>();

        String sql =
            "SELECT * FROM account WHERE customer_id=?";

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {

            ps.setString(1, customerId);

            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    accounts.add(mapAccount(conn, rs));
                }
            }

            return accounts;

        } catch (SQLException e) {
            throw new RuntimeException("Customer search failed", e);
        }
    }

    @Override
    public void delete(String accountNumber) {

        String sql =
            "DELETE FROM account WHERE account_number=?";

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {

            ps.setString(1, accountNumber);
            ps.executeUpdate();

        } catch (SQLException e) {
            throw new RuntimeException("Account deletion failed", e);
        }
    }

    private Account mapAccount(Connection conn, ResultSet rs)
            throws SQLException {

        String accountNumber = rs.getString("account_number");
        String customerId = rs.getString("customer_id");
        AccountType type =
            AccountType.valueOf(rs.getString("account_type"));

        double balance = rs.getDouble("balance");
        double overdraft = rs.getDouble("overdraft_limit");

        Customer customer;

        String customerSql =
            "SELECT * FROM customer WHERE id=?";

        try (PreparedStatement ps = conn.prepareStatement(customerSql)) {
            ps.setString(1, customerId);

            try (ResultSet cr = ps.executeQuery()) {
                if (!cr.next()) {
                    throw new SQLException("Customer not found");
                }

                customer = new Customer(
                    cr.getString("id"),
                    cr.getString("name"),
                    cr.getString("email")
                );
            }
        }

        List<Transaction> transactions = new ArrayList<>();

        String txSql =
            "SELECT * FROM `transaction` " +
            "WHERE account_number=? ORDER BY id";

        try (PreparedStatement ps = conn.prepareStatement(txSql)) {
            ps.setString(1, accountNumber);

            try (ResultSet tr = ps.executeQuery()) {
                while (tr.next()) {
                    transactions.add(new Transaction(
                        accountNumber,
                        TransactionType.valueOf(tr.getString("tx_type")),
                        tr.getDouble("amount"),
                        tr.getDouble("balance_after"),
                        tr.getString("description"),
                        tr.getTimestamp("created_at").toLocalDateTime()
                    ));
                }
            }
        }

        return Account.rehydrate(
            type, accountNumber, customer,
            balance, overdraft, transactions
        );
    }
}
