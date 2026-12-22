package com.example.bank;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;

public class DatabaseConfig {

    private static final String URL =
        "jdbc:mysql://localhost:3306/bank?allowPublicKeyRetrieval=true&useSSL=false";

    private static final String USER = "root";

    private static final String PASSWORD = "dheepika";

    public static Connection getConnection() throws SQLException {
        return DriverManager.getConnection(URL, USER, PASSWORD);
    }
}