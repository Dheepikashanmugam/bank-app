import api from "../api/bankApiModule.js";
import ui from "../js/uiModule.js";

import "../components/ReportToolbar/ReportToolbar.js";
import "../components/AccountsTable/AccountsTable.js";
import "../components/StatementLedger/StatementLedger.js";

export function ReportsPage({ outlet, router }) {

    outlet.innerHTML = `
        <h1 class="page-title">Reports</h1>

        <report-toolbar
            id="toolbar"
            threshold="5000"
            top-n="3">
        </report-toolbar>

        <section class="grid grid-2" style="margin-bottom:20px;">
            <div class="card">
                <h3>Balance by account type</h3>
                <div class="bar-chart" id="bars-totals"></div>
            </div>

            <div class="card">
                <h3>Total deposits by account type</h3>
                <div class="bar-chart" id="bars-deposits"></div>
            </div>
        </section>

        <section class="grid grid-2">
            <div>
                <h2 style="font-size:16px;">High-value accounts</h2>
                <accounts-table
                    id="high-value"
                    no-create
                    loading>
                </accounts-table>
            </div>

            <div>
                <h2 style="font-size:16px;">Top transactions</h2>
                <statement-ledger
                    id="top-tx"
                    currency="$"
                    highlight-top="0">
                </statement-ledger>
            </div>
        </section>
    `;

    const toolbar = outlet.querySelector("#toolbar");
    const highTbl = outlet.querySelector("#high-value");
    const topLedg = outlet.querySelector("#top-tx");

    // Statement navigation
    const onSelectStatement = (e) => {
        router.navigate(
            `/accounts/${encodeURIComponent(e.detail.accountNumber)}/statement`
        );
    };

    highTbl.addEventListener("select-statement", onSelectStatement);

    function renderBars(el, data) {

        const max = Math.max(...Object.values(data), 1);

        el.innerHTML = Object.entries(data).map(([type, v]) => `
            <div class="bar-row">
                <div>
                    ${type === "SAVINGS" ? "Savings" : "Current"}
                </div>

                <div class="bar-track">
                    <div
                        class="bar-fill ${type === "CURRENT" ? "alt" : ""}"
                        style="width:${Math.round(v / max * 100)}%">
                    </div>
                </div>

                <div class="right">
                    ${ui.money(v)}
                </div>
            </div>
        `).join("");
    }

    async function load({ threshold = 5000, topN = 3 } = {}) {

        highTbl.removeAttribute("error");
        highTbl.setAttribute("loading", "");

        try {

            const [totals, deposits, high, top] = await Promise.all([
                api.reports.totalsByType(),
                api.reports.depositsByType(),
                api.reports.highValue(threshold),
                api.reports.topTransactions(topN)
            ]);

            renderBars(
                outlet.querySelector("#bars-totals"),
                totals
            );

            renderBars(
                outlet.querySelector("#bars-deposits"),
                deposits
            );

            highTbl.removeAttribute("loading");
            highTbl.accounts = high;
            topLedg.transactions = top;

        } catch (err) {

            highTbl.removeAttribute("loading");

            highTbl.setAttribute(
                "error",
                err.message || "Failed to load reports."
            );
        }
    }

    const onChange = (e) => load(e.detail);

    toolbar.addEventListener("change", onChange);

    load();

    // Cleanup
    return () => {
        toolbar.removeEventListener("change", onChange);
        highTbl.removeEventListener("select-statement", onSelectStatement);
    };
}