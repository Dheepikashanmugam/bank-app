/**
 * Phase 5 - API Type Definitions
 */

/**
 * Customer information
 *
 * @typedef {Object} Customer
 * @property {string} id
 * @property {string} name
 * @property {string} email
 * @property {string} role
 */

/**
 * Bank account information
 *
 * @typedef {Object} Account
 * @property {string} accountNumber
 * @property {string} customerId
 * @property {"SAVINGS"|"CURRENT"} accountType
 * @property {number} balance
 * @property {number|null} overdraftLimit
 * @property {string} [customerName]
 * @property {string} [customerEmail]
 * @property {string} createdAt
 */

/**
 * Transaction information
 *
 * @typedef {Object} Transaction
 * @property {number} id
 * @property {string} accountNumber
 * @property {string} type
 * @property {number} amount
 * @property {number} balanceAfter
 * @property {string} description
 * @property {string} createdAt
 */

/**
 * API error response
 *
 * @typedef {Object} ApiErrorPayload
 * @property {string} code
 * @property {string} message
 * @property {string|null} field
 */

/**
 * Login response
 *
 * @typedef {Object} LoginResponse
 * @property {string} token
 * @property {Customer} customer
 */

/**
 * Transfer response
 *
 * @typedef {Object} TransferResponse
 * @property {Account} from
 * @property {Account} to
 * @property {Transaction} txOut
 * @property {Transaction} txIn
 */

/* Phase 5 - API Client */

(() => {
    "use strict";

    // Read environment settings
    function setting(name) {
        try {
            return localStorage.getItem(name);
        } catch {
            return null;
        }
    }

    // API mode configuration
    const option = new URLSearchParams(location.search)
        .get("mode") || setting("API_MODE");

    const mode = ["live", "http"].includes(option)
        ? option
        : "mock";

    const cache = new Map();
    const db = window.MOCK_DB;

    // Saved bank data (keeps transactions after page change / refresh)
    const STORAGE_KEY = "BANK_MOCK_DATA";

    function loadData() {
        try {
            const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));

            if (db && saved) {
                db.accounts = saved.accounts;
                db.transactions = saved.transactions;
                db.nextTxId = saved.nextTxId;
            }
        } catch (error) {
            console.warn("Could not read saved bank data:", error);
        }
    }

    function saveData() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify({
                accounts: db.accounts,
                transactions: db.transactions,
                nextTxId: db.nextTxId
            }));
        } catch (error) {
            console.warn("Could not save bank data:", error);
        }
    }
    const encode = encodeURIComponent;

    // Custom API error class
    class ApiError extends Error {

        constructor(code, message, field = null, status = 0) {
            super(message);

            this.name = "ApiError";
            this.code = code;
            this.field = field;
            this.status = status;
        }
    }

    // Find account by account number
    function find(number, field = "accountNumber") {

        const account = db.accounts.find(
            a => a.accountNumber === number
        );

        if (!account) {
            throw new ApiError(
                "ACCOUNT_NOT_FOUND",
                "Account not found: " + number,
                field,
                404
            );
        }

        return account;
    }

    // Get account with customer details
    function details(account) {

        const owner = db.customers.find(
            c => c.id === account.customerId
        );

        return {
            ...account,
            customerName: owner?.name,
            customerEmail: owner?.email
        };
    }

    // Validate transaction amount
    function cents(value) {

        const result = Math.round(value * 100);

        if (!Number.isFinite(value) ||
            value <= 0 ||
            !Number.isSafeInteger(result) ||
            result / 100 !== value) {

            throw new ApiError(
                "INVALID_AMOUNT",
                "Enter a positive amount with up to two decimal places.",
                "amount",
                400
            );
        }

        return result;
    }

    // Calculate and validate new balance
    function newBalance(account, change) {

        const total =
            Math.round(account.balance * 100) + change;

        const minimum =
            account.accountType === "SAVINGS"
                ? 1000
                : -account.overdraftLimit;

        if (change < 0 &&
            total < Math.round(minimum * 100)) {

            throw new ApiError(
                "INSUFFICIENT_FUNDS",
                "This amount exceeds the available balance.",
                "amount",
                422
            );
        }

        if (!Number.isSafeInteger(total)) {

            throw new ApiError(
                "INVALID_AMOUNT",
                "Amount too large.",
                "amount",
                400
            );
        }

        return total / 100;
    }

    // Record a new transaction
    function record(account, type, amount, description) {

        const tx = {
            id: db.nextTxId++,
            accountNumber: account.accountNumber,
            type: type,
            amount: amount,
            balanceAfter: account.balance,
            description: description,
            createdAt: new Date().toISOString()
        };

        db.transactions.push(tx);

        return tx;
    }

    // Transfer money between accounts
    function transfer(body, key) {

        const previous = key && cache.get(key);

        const signature = JSON.stringify(body);

        // Prevent duplicate transfers
        if (previous) {

            if (previous.signature !== signature) {

                throw new ApiError(
                    "VALIDATION_ERROR",
                    "Use a new transfer key.",
                    null,
                    409
                );
            }

            return previous.result;
        }

        const from = find(
            body.fromAccount,
            "fromAccount"
        );

        const to = find(
            body.toAccount,
            "toAccount"
        );

        // Prevent same-account transfer
        if (from === to) {

            throw new ApiError(
                "VALIDATION_ERROR",
                "Choose two different accounts.",
                "toAccount",
                400
            );
        }

        const amount = cents(body.amount);

        // Validate both accounts before transferring
        const debit = newBalance(from, -amount);
        const credit = newBalance(to, amount);

        from.balance = debit;
        to.balance = credit;

        // Record outgoing transaction
        const txOut = record(
            from,
            "TRANSFER_OUT",
            body.amount,
            "Transfer to " + to.accountNumber
        );

        // Record incoming transaction
        const txIn = record(
            to,
            "TRANSFER_IN",
            body.amount,
            "Transfer from " + from.accountNumber
        );

        const result = {
            from: { ...from },
            to: { ...to },
            txOut: txOut,
            txIn: txIn
        };

        if (key) {
            cache.set(key, {
                signature,
                result
            });
        }

        return result;
    }

    // Mock API request handler
    function mock(path, body, key) {

        if (!db) {

            throw new ApiError(
                "CONFIG_ERROR",
                "Load fixtures.js first."
            );
        }

        const [route, query] = path.split("?");

        const params = new URLSearchParams(query);

        // Customer login
        if (route === "/auth/login") {

            const user = db.customers.find(
                c => c.email === body.email
            );

            if (!user ||
                user.passwordHash !== "$mock$" + body.password) {

                throw new ApiError(
                    "UNAUTHORIZED",
                    "Invalid email or password.",
                    "password",
                    401
                );
            }

            const { id, name, email, role } = user;

            return {
                token: "mock-token-" + id,
                customer: {
                    id,
                    name,
                    email,
                    role
                }
            };
        }

        // Retrieve all accounts
        if (route === "/accounts") {

            return db.accounts.map(details);
        }

        // Individual account operations
        if (route.startsWith("/accounts/")) {

            const [, , number, action] = route.split("/");

            const account = find(
                decodeURIComponent(number)
            );

            // Account details
            if (!action) {
                return details(account);
            }

            // Transaction history
            if (action === "transactions") {

                return db.transactions.filter(
                    t => t.accountNumber === account.accountNumber
                );
            }

            // Apply interest
            if (action === "interest") {

                if (account.accountType !== "SAVINGS") {

                    throw new ApiError(
                        "VALIDATION_ERROR",
                        "Savings accounts only.",
                        "accountNumber",
                        400
                    );
                }

                const interest =
                    Math.round(account.balance * 4) / 100;

                account.balance = newBalance(
                    account,
                    cents(interest)
                );

                const transaction = record(
                    account,
                    "INTEREST",
                    interest,
                    "Annual interest @ 4%"
                );

                return {
                    account,
                    interest,
                    transaction
                };
            }
        }

        // Transfer operation
        if (route === "/transactions/transfer") {

            return transfer(body, key);
        }

        // Deposit and withdrawal operations
        if (route === "/transactions/deposit" ||
            route === "/transactions/withdraw") {

            const account = find(body.accountNumber);

            const deposit = route.endsWith("/deposit");

            const amount = cents(body.amount);

            account.balance = newBalance(
                account,
                deposit ? amount : -amount
            );

            const transaction = record(
                account,
                deposit ? "DEPOSIT" : "WITHDRAW",
                body.amount,
                deposit ? "Deposit" : "Withdrawal"
            );

            return {
                account,
                transaction
            };
        }

        // High-value accounts report
        if (route === "/reports/high-value") {

            const threshold = Number(
                params.get("threshold")
            );

            return db.accounts
                .filter(a => a.balance >= threshold)
                .sort((a, b) => b.balance - a.balance)
                .map(details);
        }

        // Top transactions report
        if (route === "/reports/top-transactions") {

            const n = Number(params.get("n"));

            return [...db.transactions]
                .sort((a, b) => b.amount - a.amount)
                .slice(0, n);
        }

        // Total balance and deposits by account type
        if (route === "/reports/totals-by-type" ||
            route === "/reports/deposits-by-type") {

            const totals = {};

            function add(type, amount) {

                totals[type] = Math.round(
                    ((totals[type] || 0) + amount) * 100
                ) / 100;
            }

            if (route === "/reports/totals-by-type") {

                db.accounts.forEach(
                    a => add(a.accountType, a.balance)
                );

            } else {

                db.transactions
                    .filter(t => t.type === "DEPOSIT")
                    .forEach(t =>
                        add(
                            find(t.accountNumber).accountType,
                            t.amount
                        )
                    );
            }

            return totals;
        }

        // Unknown API route
        throw new ApiError(
            "NOT_IMPLEMENTED",
            "Unknown route.",
            null,
            501
        );
    }

    // API request dispatcher
	// API request dispatcher

	/**
	 * Send an API request
	 *
	 * @param {string} method
	 * @param {string} path
	 * @param {Object} [body]
	 * @param {string} [key]
	 * @returns {Promise<any>}
	 */

	async function request(method, path, body, key) {

	    const debug =
	        mode !== "mock" ||
	        setting("API_DEBUG") === "1";

	    const startTime = performance.now();

	    // Hide sensitive information in logs
	    function safeLog(data) {

	        if (data === undefined) {
	            return null;
	        }

	        return JSON.parse(
	            JSON.stringify(data, function (name, value) {

	                const sensitiveFields = [
	                    "password",
	                    "passwordhash",
	                    "token",
	                    "authorization",
	                    "email",
	                    "customeremail",
	                    "customername",
	                    "name",
	                    "accountnumber",
	                    "fromaccount",
	                    "toaccount",
	                    "description"
	                ];

	                if (sensitiveFields.includes(
	                    name.toLowerCase()
	                )) {
	                    return "[HIDDEN]";
	                }

	                return value;
	            })
	        );
	    }

	    // Hide account numbers in request paths
	    const logPath = path.replace(
	        /ACC\d+/gi,
	        "[ACCOUNT]"
	    );

	    // Request logging
	    if (debug) {

	        console.log(
	            "[api:" + mode + "] REQUEST",
	            method,
	            logPath,
	            safeLog(body)
	        );
	    }

	    try {

	        let result;
	        let status = 200;

	        // Mock API mode
	        if (mode === "mock") {

	            await new Promise(
	                resolve => setTimeout(resolve, 200)
	            );

	            // Read the latest saved data before every request
	            loadData();

	            const lastTxId = db?.nextTxId;

	            result = structuredClone(
	                mock(path, body, key)
	            );

	            // A new transaction was recorded, so save it
	            if (db.nextTxId !== lastTxId) {
	                saveData();
	            }

	        } else {

	            // HTTP API mode
	            const headers = {
	                "Content-Type": "application/json"
	            };

	            // Duplicate transfer prevention
	            if (key) {

	                headers["Idempotency-Key"] = key;
	            }

	            let response;

	            try {

	                response = await fetch(
	                    "/api" + path,
	                    {
	                        method: method,
	                        headers: headers,
	                        body: JSON.stringify(body)
	                    }
	                );

	            } catch {

	                throw new ApiError(
	                    "NETWORK_ERROR",
	                    "Cannot reach server.",
	                    null,
	                    0
	                );
	            }

	            status = response.status;

	            if (response.status === 204) {

	                result = null;

	            } else {

	                const data = await response
	                    .json()
	                    .catch(() => null);

	                // HTTP error handling
	                if (!response.ok) {

	                    throw new ApiError(
	                        data?.code ||
	                        "HTTP_" + response.status,

	                        data?.message ||
	                        response.statusText,

	                        data?.field,

	                        response.status
	                    );
	                }

	                if (data === null) {

	                    throw new ApiError(
	                        "INVALID_RESPONSE",
	                        "Expected JSON from server."
	                    );
	                }

	                result = data;
	            }
	        }

	        // Response logging
	        if (debug) {

	            const duration = Math.round(
	                performance.now() - startTime
	            );

	            console.log(
	                "[api:" + mode + "] RESPONSE",
	                method,
	                logPath,
	                "Status: " + status,
	                "Time: " + duration + " ms",
	                safeLog(result)
	            );
	        }

	        return result;

	    } catch (error) {

	        // Error logging
	        if (debug) {

	            console.error(
	                "[api:" + mode + "] ERROR",
	                method,
	                logPath,
	                {
	                    code: error.code,
	                    field: error.field,
	                    status: error.status
	                }
	            );
	        }

	        throw error;
	    }
	}
    const get = path =>
        request("GET", path);

    // POST request helper
    const post = (path, body, key) =>
        request("POST", path, body, key);

    // Public API methods
    window.api = {

        mode: mode,

        ApiError: ApiError,

        // Authentication API
        auth: {

            login: (email, password) =>
                post("/auth/login", {
                    email,
                    password
                })
        },

        // Accounts API
        accounts: {

            list: () =>
                get("/accounts"),

            get: num =>
                get("/accounts/" + encode(num)),

            transactions: num =>
                get(
                    "/accounts/" +
                    encode(num) +
                    "/transactions"
                ),

            applyInterest: num =>
                post(
                    "/accounts/" +
                    encode(num) +
                    "/interest",
                    {}
                )
        },

        // Transactions API
        transactions: {

            deposit: (accountNumber, amount) =>
                post("/transactions/deposit", {
                    accountNumber,
                    amount
                }),

            withdraw: (accountNumber, amount) =>
                post("/transactions/withdraw", {
                    accountNumber,
                    amount
                }),

            transfer: (
                fromAccount,
                toAccount,
                amount,
                idemKey
            ) =>
                post(
                    "/transactions/transfer",
                    {
                        fromAccount,
                        toAccount,
                        amount
                    },
                    idemKey
                )
        },

        // Reports API
        reports: {

            highValue: (t = 0) =>
                get(
                    "/reports/high-value?threshold=" +
                    encode(t)
                ),

            totalsByType: () =>
                get("/reports/totals-by-type"),

            depositsByType: () =>
                get("/reports/deposits-by-type"),

            topTransactions: (n = 5) =>
                get(
                    "/reports/top-transactions?n=" +
                    encode(n)
                )
        }
    };

})();