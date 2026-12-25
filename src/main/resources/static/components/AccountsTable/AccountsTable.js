(() => {
/* <accounts-table loading error="…" no-create></accounts-table>
   JS props: accounts = [{accountNumber, accountType, customerName, balance}]
   Events: filter-change {search} · open-create · select-statement
{accountNumber}
           (all bubbles+composed)
   Slots: toolbar (extra controls) */

const sheet = new CSSStyleSheet();
sheet.replaceSync(`
:host { display: block; }
* { box-sizing: border-box; }
.toolbar { display: flex; flex-wrap: wrap; gap: var(--space-2);
            margin-bottom: var(--space-3); }
.search { flex: 1 1 200px; padding: 10px 12px; border: 1px solid var(--color-line);
           border-radius: var(--radius-md); font: inherit; font-size: var(--text-base); }
.wrap { background: var(--color-surface); border: 1px solid var(--color-line);
         border-radius: var(--radius-lg); box-shadow: var(--shadow-md); overflow: hidden; }
.table { width: 100%; border-collapse: collapse; font-size: var(--text-base);
}
th, td { text-align: left; padding: 10px 12px; border-bottom: 1px solid var(--color-line); } thead th { background: var(--color-bg); font-size: var(--text-xs);
            text-transform: uppercase; letter-spacing: .04em; color: var(--color-muted); } th.right, td.right { text-align: right; } tbody tr:hover { background: #f8fafc; }
.link { background: none; border: 0; color: var(--color-primary); cursor: pointer;
         font: inherit; padding: 0; }
.empty, .error { padding: var(--space-5); color: var(--color-muted); text-align: center; }
.error { color: var(--color-danger); }
.skeleton { height: 18px; border-radius: var(--radius-sm); background: var(--skeleton-bg);
             background-size: 400% 100%; animation: shimmer 1.2s infinite; width: 80%; }
@keyframes shimmer { 0% { background-position: 100% 0; } 100% { background-position: -100% 0; } }

@media (max-width: 640px) {
  thead { display: none; }
  tr { display: block; border: 1px solid var(--color-line);
       border-radius: var(--radius-lg); margin: var(--space-3);
       background: var(--color-surface); }
  td { display: flex; justify-content: space-between; gap: var(--space-3);
       border-bottom: 1px dashed var(--color-line); }
  td:last-child { border-bottom: 0; }
     td::before { content: attr(data-label); font-weight: 600;
                  color: var(--color-muted); font-size: var(--text-xs);
                  text-transform: uppercase; }
}
`);

class AccountsTable extends HTMLElement {
  static observedAttributes = ["loading", "error", "no-create"];

     #accounts = [];
     #search = "";
     #timer = null;

     constructor() {
       super();
       this.attachShadow({ mode: "open" });
       this.shadowRoot.adoptedStyleSheets = [sheet];
     }

  set accounts(v) { this.#accounts = Array.isArray(v) ? v : [];
this.#renderRows(); }
  get accounts() { return this.#accounts; }

     connectedCallback() {
       this.shadowRoot.addEventListener("click", this.#onClick);
       this.shadowRoot.addEventListener("input", this.#onInput);
       this.#render();
     }
     disconnectedCallback() {
       this.shadowRoot.removeEventListener("click", this.#onClick);
       this.shadowRoot.removeEventListener("input", this.#onInput);
     }
     attributeChangedCallback() { if (this.isConnected) this.#renderRows(); }

     #onInput = (e) => {
       if (e.target.matches(".search")) {
         clearTimeout(this.#timer);
         this.#timer = setTimeout(() => {
           this.#search = e.target.value.trim().toLowerCase();
            this.dispatchEvent(new CustomEvent("filter-change", {
              bubbles: true, composed: true, detail: { search: this.#search },
            }));
            this.#renderRows();
          }, 150);
      }
  }

  #onClick = (e) => {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    if (btn.dataset.action === "create")
      this.dispatchEvent(new CustomEvent("open-create", { bubbles: true, composed: true }));
    if (btn.dataset.action === "statement")
      this.dispatchEvent(new CustomEvent("select-statement", {
        bubbles: true, composed: true,
        detail: { accountNumber: btn.dataset.account },
      }));
  }

  #renderRows() {
    const body = this.shadowRoot.querySelector("tbody");
    if (!body) return;

    if (this.hasAttribute("error")) {
      const msg = this.getAttribute("error") || "Failed to load accounts.";
      body.innerHTML = `<tr><td colspan="5" class="error" data-label="">${msg}</td></tr>`;
      return;
    }
    if (this.hasAttribute("loading")) {
      body.innerHTML = Array.from({ length: 3 }, () =>
        `<tr><td data-label="Account"><div class="skeleton"></div></td>` +
        `<td data-label="Type"><div class="skeleton"></div></td>` +
        `<td data-label="Owner"><div class="skeleton"></div></td>` +
        `<td class="right" data-label="Balance"><div
class="skeleton"></div></td>` +
        `<td data-label=""></td></tr>`).join("");
      return;
    }
    const rows = this.#accounts.filter(a =>
      !this.#search ||
      a.accountNumber.toLowerCase().includes(this.#search) ||
      (a.customerName || "").toLowerCase().includes(this.#search) ||
      a.accountType.toLowerCase().includes(this.#search));

    body.innerHTML = rows.length ? rows.map(a => `
      <tr>
        <td data-label="Account">${a.accountNumber}</td>
        <td data-label="Type"><account-badge account-
type="${a.accountType}"></account-badge></td>
        <td data-label="Owner">${a.customerName || "—"}</td>
        <td data-label="Balance" class="right">${ui.money(a.balance)}</td>
        <td data-label="" class="right">
           <button class="link" data-action="statement"
                   data-account="${a.accountNumber}">Statement →</button>
        </td>
      </tr>`).join("")
      : `<tr><td colspan="5" class="empty" data-label="">No matching accounts.</td></tr>`;
  }

  #render() {
    const createBtn = this.hasAttribute("no-create")
      ? "" : `<button class="link" data-action="create">+ New
account</button>`;
    this.shadowRoot.innerHTML = `
      <div class="toolbar">
        <input class="search" type="search" placeholder="Search accounts…"
                aria-label="Search accounts" value="${this.#search}">
        <slot name="toolbar"></slot>
        ${createBtn}
      </div>
      <div class="wrap">
        <table class="table">
          <thead><tr>
             <th>Account</th><th>Type</th><th>Owner</th>
             <th class="right">Balance</th><th></th>
          </tr></thead>
          <tbody></tbody>
        </table>
      </div>`;
    this.#renderRows();
  }
}
customElements.define("accounts-table", AccountsTable);
})();
