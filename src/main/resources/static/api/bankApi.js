(() => {

const API_MODE = new URLSearchParams(location.search).get("mode")
              || localStorage.getItem("API_MODE")
              || "mock";

const API_BASE = "/api";
const idempotencyCache = new Map();

class ApiError extends Error {
  constructor(code, message, field = null, status = 0) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.field = field;
    this.status = status;
  }
}
// Keep data in localStorage so transactions survive refresh
const STORAGE_KEY = "BANK_MOCK_DATA";
function loadData() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved) Object.assign(MOCK_DB, saved);
  } catch (e) { console.warn("Could not read saved data", e); }
}
function saveData() {
  const { customers, accounts, transactions, nextTxId } = MOCK_DB;
  localStorage.setItem(STORAGE_KEY,
    JSON.stringify({ customers, accounts, transactions, nextTxId }));
}

function validateAmount(amount) {
  if (typeof amount !== "number" || !isFinite(amount) || amount <= 0)
    throw new ApiError("INVALID_AMOUNT", "Amount must be positive", "amount", 400);
  if (Math.round(amount * 100) !== amount * 100)
    throw new ApiError("INVALID_AMOUNT", "Amount can have at most 2 decimal places", "amount", 400);
}

function record(acc, type, amount, desc) {
  const tx = {
     id: MOCK_DB.nextTxId++,
     accountNumber: acc.accountNumber, type, amount,
     balanceAfter: acc.balance, description: desc,
     createdAt: new Date().toISOString()
  };
  MOCK_DB.transactions.push(tx);
  return tx;
}

function withCustomer(a) {
  const c = MOCK_DB.customers.find(x => x.id === a.customerId);
  return { ...a, customerName: c ? c.name : "?", customerEmail: c ? c.email : "?" };
}

function mockRequest(method, path, body, headers) {
  const [p, qs] = path.split("?");
  const q = new URLSearchParams(qs || "");
  const m = method.toUpperCase();
  const findAcc = n => MOCK_DB.accounts.find(a => a.accountNumber === n);

  if (m === "POST" && p === "/auth/login") {
     const c = MOCK_DB.customers.find(x => x.email === body.email);
     if (!c || body.password !== "alice123")
       throw new ApiError("UNAUTHORIZED", "Invalid email or password", "password", 401);
     return { token: "mock-token-" + c.id,
              customer: { id: c.id, name: c.name, email: c.email, role: c.role
} };
  }

  if (m === "POST" && p === "/accounts") {
    const { customer, accountType, initialDeposit, overdraftLimit } = body;
    if (!customer?.id || !customer?.name || !customer?.email)
      throw new ApiError("VALIDATION_ERROR", "Customer details required", "customer", 400);
    validateAmount(initialDeposit);
    if (accountType === "SAVINGS" && initialDeposit < 1000)
      throw new ApiError("VALIDATION_ERROR",
        "Savings account requires minimum initial deposit of 1000", "initialDeposit", 400);
    let cust = MOCK_DB.customers.find(c => c.id === customer.id);
    if (!cust) { cust = { ...customer, role: "CUSTOMER" }; MOCK_DB.customers.push(cust); }
    const newAcc = {
      accountNumber: "ACC" + (1000 + MOCK_DB.accounts.length + 1),
      customerId: cust.id, accountType, balance: initialDeposit,
      overdraftLimit: accountType === "CURRENT" ? (overdraftLimit || 0) : null,
      createdAt: new Date().toISOString(),
    };
    MOCK_DB.accounts.push(newAcc);
    record(newAcc, "DEPOSIT", initialDeposit, "Initial deposit");
    return withCustomer(newAcc);
  }
  if (m === "GET" && p === "/accounts") return MOCK_DB.accounts.map(withCustomer);

  if (m === "GET" && /^\/accounts\/[^/]+$/.test(p)) {
    const num = p.split("/")[2];
    const acc = findAcc(num);
    if (!acc) throw new ApiError("ACCOUNT_NOT_FOUND", `Account not found: ${num}`, "accountNumber", 404);
    return withCustomer(acc);
  }

  if (m === "GET" && /^\/accounts\/[^/]+\/transactions$/.test(p)) {
    const num = p.split("/")[2];
    if (!findAcc(num)) throw new ApiError("ACCOUNT_NOT_FOUND", `Account not found: ${num}`, "accountNumber", 404);
    return MOCK_DB.transactions.filter(t => t.accountNumber === num);
  }

  if (m === "POST" && p === "/transactions/deposit") {
    const acc = findAcc(body.accountNumber);
    if (!acc) throw new ApiError("ACCOUNT_NOT_FOUND", `Account not found: ${body.accountNumber}`, "accountNumber", 404);
    validateAmount(body.amount);
    acc.balance += body.amount;
    return { account: withCustomer(acc), transaction: record(acc, "DEPOSIT", body.amount, "Deposit") };
  }

  if (m === "POST" && p === "/transactions/withdraw") {
    const acc = findAcc(body.accountNumber);
    if (!acc) throw new ApiError("ACCOUNT_NOT_FOUND", `Account not found: ${body.accountNumber}`, "accountNumber", 404);
    validateAmount(body.amount);
    const minBal = acc.accountType === "SAVINGS" ? 1000 : -(acc.overdraftLimit || 0);
    if (acc.balance - body.amount < minBal)
      throw new ApiError("INSUFFICIENT_FUNDS",
        acc.accountType === "SAVINGS"
          ? "Withdrawal denied: minimum balance of 1000 must be maintained"
          : `Overdraft limit of ${acc.overdraftLimit} exceeded`,
        "amount", 422);
    acc.balance -= body.amount;
    return { account: withCustomer(acc), transaction: record(acc, "WITHDRAW", body.amount, "Withdrawal") };
  }

  if (m === "POST" && p === "/transactions/transfer") {
    const key = headers && headers["Idempotency-Key"];
    if (key && idempotencyCache.has(key)) return idempotencyCache.get(key);

    const from = findAcc(body.fromAccount);
    const to   = findAcc(body.toAccount);
    if (!from) throw new ApiError("ACCOUNT_NOT_FOUND", `Account not found: ${body.fromAccount}`, "fromAccount", 404);
    if (!to)   throw new ApiError("ACCOUNT_NOT_FOUND", `Account not found: ${body.toAccount}`, "toAccount", 404);
    if (from.accountNumber === to.accountNumber)
      throw new ApiError("VALIDATION_ERROR", "Cannot transfer to the same account", "toAccount", 400);
    validateAmount(body.amount);

    const minBal = from.accountType === "SAVINGS" ? 1000 : -(from.overdraftLimit || 0);
    if (from.balance - body.amount < minBal)
      throw new ApiError("INSUFFICIENT_FUNDS", "Insufficient funds for transfer", "amount", 422);

    from.balance -= body.amount;
    to.balance   += body.amount;
    const txOut = record(from, "TRANSFER_OUT", body.amount, `Transfer to ${to.accountNumber}`);
    const txIn = record(to,    "TRANSFER_IN", body.amount, `Transfer from ${from.accountNumber}`);
    const result = { from: withCustomer(from), to: withCustomer(to), txOut, txIn };
    if (key) idempotencyCache.set(key, result);
    return result;
  }

  if (m === "POST" && /^\/accounts\/[^/]+\/interest$/.test(p)) {
    const num = p.split("/")[2];
    const acc = findAcc(num);
    if (!acc) throw new ApiError("ACCOUNT_NOT_FOUND", `Account not found: ${num}`, "accountNumber", 404);
    if (acc.accountType !== "SAVINGS")
      throw new ApiError("VALIDATION_ERROR", "Interest applies only to savings accounts", "accountNumber", 400);
    const interest = acc.balance * 0.04;
    acc.balance += interest;
    return { account: withCustomer(acc), interest, transaction: record(acc, "INTEREST", interest, "Annual interest @ 4%") };
  }

  if (m === "GET" && p === "/reports/high-value") {
    const t = parseFloat(q.get("threshold") || "0");
    return MOCK_DB.accounts.filter(a => a.balance >= t)
      .sort((a, b) => b.balance - a.balance).map(withCustomer);
  }

  if (m === "GET" && p === "/reports/totals-by-type") {
    return MOCK_DB.accounts.reduce((acc, a) => {
      acc[a.accountType] = (acc[a.accountType] || 0) + a.balance; return acc;
    }, {});
  }

  if (m === "GET" && p === "/reports/deposits-by-type") {
    const out = {};
    MOCK_DB.transactions.filter(t => t.type === "DEPOSIT").forEach(t => {
      const acc = findAcc(t.accountNumber);
      if (acc) out[acc.accountType] = (out[acc.accountType] || 0) + t.amount;
    });
    return out;
  }

  if (m === "GET" && p === "/reports/top-transactions") {
    const n = parseInt(q.get("n") || "5", 10);
    return [...MOCK_DB.transactions].sort((a, b) => b.amount -a.amount).slice(0, n);
  }

  throw new ApiError("NOT_IMPLEMENTED", `Mock route missing: ${method} ${path}`, null, 501);
}

async function httpRequest(method, path, body, headers) {
  let res;
    try {
      res = await fetch(API_BASE + path, {
        method,
        headers: { "Content-Type": "application/json", ...(headers || {}) },
        body: body ? JSON.stringify(body) : undefined
      });
    } catch (_) {
      throw new ApiError("NETWORK_ERROR", "Cannot reach server", null, 0);
    }
    let data = {};
    try { data = await res.json(); } catch (_) {}
    if (!res.ok) {
      throw new ApiError(data.code || ("HTTP_" + res.status),
        data.message || res.statusText, data.field, res.status);
    }
    return data;
}

function request(method, path, body, headers) {
  const debug = API_MODE !== "mock" || localStorage.getItem("API_DEBUG");
  if (debug) console.log(`[api:${API_MODE}] → ${method} ${path}`, body || "");
  const promise = API_MODE === "mock"
     ? Promise.resolve().then(() => {
        loadData();
        const lastTxId = MOCK_DB.nextTxId;
        const result = mockRequest(method, path, body, headers);
        if (MOCK_DB.nextTxId !== lastTxId) {
          saveData();
          const used = body?.fromAccount || body?.accountNumber;
          if (used) localStorage.setItem("BANK_LAST_ACCOUNT", used);
        }
        return structuredClone(result);
      })
     : httpRequest(method, path, body, headers);
  return promise.then(r => {
     if (debug) console.log(`[api:${API_MODE}] ← ${method} ${path}`, r);
     return r;
  });
}

const api = {
  mode: API_MODE,
  ApiError,
  auth: {
     login: (email, password) => request("POST", "/auth/login", { email, password }),
  },
  accounts: {
    create: payload => request("POST", "/accounts", payload),
     list:           () => request("GET", "/accounts"),
     get:            num => request("GET",
`/accounts/${encodeURIComponent(num)}`),
     transactions: num => request("GET",
`/accounts/${encodeURIComponent(num)}/transactions`),
     applyInterest: num => request("POST",
`/accounts/${encodeURIComponent(num)}/interest`, {}),
  },
  transactions: {
     deposit: (accountNumber, amount) => request("POST",
"/transactions/deposit", { accountNumber, amount }),
     withdraw: (accountNumber, amount) => request("POST",
"/transactions/withdraw", { accountNumber, amount }),
     transfer: (fromAccount, toAccount, amount, idemKey) =>
       request("POST", "/transactions/transfer",
          { fromAccount, toAccount, amount },
          idemKey ? { "Idempotency-Key": idemKey } : undefined),
  },
   reports: {
      highValue:       t => request("GET", `/reports/high-value?threshold=${encodeURIComponent(t)}`),
      totalsByType:    () => request("GET", "/reports/totals-by-type"),
      depositsByType: () => request("GET", "/reports/deposits-by-type"),
      topTransactions: n => request("GET", `/reports/top-transactions?n=${n || 5}`),
   },
};

window.api = api;   // console debug
})();
