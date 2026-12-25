import api from "../api/bankApiModule.js";
import "../components/KpiCard/KpiCard.js";
import "../components/StatementLedger/StatementLedger.js";

export function StatementPage({ outlet, params }) {
    const id = params.id;

    outlet.innerHTML = `
        <a href="#/accounts" class="muted" style="font-size:13px;">
            ← Back to accounts
        </a>

        <h1 class="page-title" id="title" style="margin-top:8px;">
            Statement · ${id}
        </h1>

        <section class="grid grid-3" style="margin-bottom:24px;">
            <kpi-card id="bal"
                label="Current balance"
                currency loading></kpi-card>

            <kpi-card id="own"
                label="Owner"
                loading></kpi-card>

            <kpi-card id="min"
                label="Minimum / overdraft"
                currency loading></kpi-card>
        </section>

        <statement-ledger
            id="ledger"
            currency="$"
            highlight-top="3">
        </statement-ledger>
    `;

    const ledger = outlet.querySelector("#ledger");

    (async () => {
        try {
            const [acc, txs] = await Promise.all([
                api.accounts.get(id),
                api.accounts.transactions(id)
            ]);

            outlet.querySelector("#title").textContent =
                `${acc.accountType === "SAVINGS" ? "Savings" : "Current"} · ${acc.accountNumber}`;

            outlet.querySelector("#bal").data = {
                value: acc.balance,
                loading: false
            };

            outlet.querySelector("#own").data = {
                value: acc.customerName,
                loading: false
            };

            if (acc.accountType === "SAVINGS") {
                outlet.querySelector("#min")
                    .setAttribute("label", "Minimum balance");

                outlet.querySelector("#min").data = {
                    value: 1000,
                    loading: false
                };
            } else {
                outlet.querySelector("#min")
                    .setAttribute("label", "Overdraft limit");

                outlet.querySelector("#min").data = {
                    value: acc.overdraftLimit || 0,
                    loading: false
                };
            }

            ledger.transactions = txs;

        } catch (err) {
            outlet.querySelector("#title").textContent =
                "Account not found";

            ["#bal", "#own", "#min"].forEach(selector => {
                outlet.querySelector(selector).data = {
                    loading: false
                };
            });

            ledger.transactions = [];
        }
    })();
}