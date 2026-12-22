package com.example.bank; 
public class Main {

    public static void main(String[] args) {

        // Connect the application to MySQL
        AccountRepository repository =
            new JdbcAccountRepository();

        // Create the banking service
        BankService service =
            new BankService(repository);

        // Start the banking application
        BankUI bankUI = new BankUI(service);

        bankUI.run();
    }
}
