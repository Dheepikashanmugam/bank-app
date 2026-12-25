
import api from "../api/bankApiModule.js";
import { sessionStore } from "../auth/sessionStore.js";

import "../components/KpiCard/KpiCard.js";
import "../components/AccountsTable/AccountsTable.js";

export function AccountsPage({ outlet, query, router }) {

    const canCreate = sessionStore.hasRole("ADMIN", "TELLER");

    outlet.innerHTML = `
        ${query.get("denied") === "1"
            ? `<div class="banner banner--error"
                    role="alert" style="margin-bottom:16px;">
                   Access denied for your role
                   (<strong>${sessionStore.getRole()}</strong>).
               </div>`
            : ""}

        <h1 class="page-title">Accounts</h1>

        <section class="grid grid-4" style="margin-bottom:24px;">
            <kpi-card id="kpi-total"
                label="Total balance" currency loading></kpi-card>

            <kpi-card id="kpi-accounts"
                label="Accounts" loading></kpi-card>

            <kpi-card id="kpi-savings"
                label="Savings" currency loading></kpi-card>

            <kpi-card id="kpi-current"
                label="Current" currency loading></kpi-card>
        </section>

        <accounts-table id="table"
            ${canCreate ? "" : "no-create"}
            loading></accounts-table>

        <section style="margin-top:30px;">
            <h2 style="margin-bottom:16px;">Recent Transactions</h2>

            <div id="transactions-container">
                <p>Loading transactions...</p>
            </div>
        </section>
    `;

    const table = outlet.querySelector("#table");
    const transactionsContainer =
        outlet.querySelector("#transactions-container");

    const onSelect = (e) => {
        router.navigate(
            `/accounts/${encodeURIComponent(e.detail.accountNumber)}/statement`
        );
    };

    const onCreate = () => {
        router.navigate("/accounts/new");
    };

    table.addEventListener("select-statement", onSelect);
    table.addEventListener("open-create", onCreate);

    function escapeHtml(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[char]);
    }

    function formatDate(value) {
        if (!value) return "-";

        const date = new Date(value);

        if (isNaN(date.getTime())) return "-";

        return date.toLocaleString();
    }

    function formatAmount(value) {
        return Number(value || 0).toLocaleString("en-IN", {
            style: "currency",
            currency: "INR"
        });
    }

    function displayTransactions(transactions) {

        if (!transactions.length) {
            transactionsContainer.innerHTML =
                "<p>No transactions available.</p>";
            return;
        }

        transactionsContainer.innerHTML = `
            <div style="overflow-x:auto;">
                <table style="
                    width:100%;
                    border-collapse:collapse;
                    text-align:left;
                ">
                    <thead>
                        <tr style="border-bottom:2px solid #ddd;">
                            <th style="padding:12px;">Date</th>
                            <th style="padding:12px;">Account Number</th>
                            <th style="padding:12px;">Type</th>
                            <th style="padding:12px;">Description</th>
                            <th style="padding:12px;text-align:right;">
                                Amount
                            </th>
                        </tr>
                    </thead>

                    <tbody>
                        ${transactions.map(tx => `
                            <tr style="border-bottom:1px solid #ddd;">
                                <td style="padding:12px;">
                                    ${escapeHtml(formatDate(tx.createdAt))}
                                </td>

                                <td style="padding:12px;">
                                    ${escapeHtml(tx.accountNumber)}
                                </td>

                                <td style="padding:12px;">
                                    ${escapeHtml(tx.type)}
                                </td>

                                <td style="padding:12px;">
                                    ${escapeHtml(tx.description)}
                                </td>

                                <td style="padding:12px;text-align:right;">
                                    ${escapeHtml(formatAmount(tx.amount))}
                                </td>
                            </tr>
                        `).join("")}
                    </tbody>
                </table>
            </div>
        `;
    }

    (async () => {
        try {
            const accounts = await api.accounts.list();

            const total = accounts.reduce(
                (sum, account) => sum + account.balance, 0
            );

            const savings = accounts
                .filter(account => account.accountType === "SAVINGS")
                .reduce((sum, account) => sum + account.balance, 0);

            outlet.querySelector("#kpi-total").data = {
                value: total,
                loading: false
            };

            outlet.querySelector("#kpi-accounts").data = {
                value: accounts.length,
                loading: false
            };

            outlet.querySelector("#kpi-savings").data = {
                value: savings,
                loading: false
            };

            outlet.querySelector("#kpi-current").data = {
                value: total - savings,
                loading: false
            };

            table.removeAttribute("loading");
            table.accounts = accounts;

            const transactionLists = await Promise.all(
                accounts.map(account =>
                    api.accounts.transactions(account.accountNumber)
                )
            );

            const allTransactions = transactionLists
                .flat()
                .sort((a, b) =>
                    new Date(b.createdAt) - new Date(a.createdAt)
                )
                .slice(0, 5);

            displayTransactions(allTransactions);

        } catch (err) {

            ["kpi-total", "kpi-accounts", "kpi-savings", "kpi-current"]
                .forEach(id => {
                    outlet.querySelector("#" + id).data = {
                        loading: false
                    };
                });

            table.removeAttribute("loading");

            table.setAttribute(
                "error",
                err.message || "Failed to load accounts."
            );

            transactionsContainer.innerHTML =
                "<p>Unable to load transactions.</p>";
        }
    })();

    return () => {
        table.removeEventListener("select-statement", onSelect);
        table.removeEventListener("open-create", onCreate);
    };
}
