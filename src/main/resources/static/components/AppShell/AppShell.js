(() => {
/* <app-shell brand="OOP Bank" active-route="dashboard" user-role="CUSTOMER">…page…</app-shell>
   Props: brand, navItems (JS property), activeRoute, userRole
   Events: navigate {route, href} (bubbles+composed, cancelable) · logout (bubbles+composed) */
const sheet = new CSSStyleSheet();
sheet.replaceSync(`
:host { display: block; }
* { box-sizing: border-box; }
.header { position: sticky; top: 0; z-index: var(--z-shell);
           background: var(--color-surface); border-bottom: 1px solid var(--color-line); }
.bar { display: flex; align-items: center; justify-content: space-between;
        gap: var(--space-4); max-width: var(--shell-max-width);
        margin: 0 auto; padding: var(--space-3) var(--space-4); position: relative; }
.brand { display: flex; align-items: center; gap: var(--space-2);
          font-weight: 700; font-size: var(--text-lg); color: var(--color-ink); }
.brand-mark { width: 28px; height: 28px; border-radius: var(--radius-sm);
               background: var(--color-primary); color: #fff; display: grid;
               place-items: center; font-weight: 800; }
.nav { display: none; gap: var(--space-3); align-items: center; }
.nav-link { color: var(--color-ink); text-decoration: none; font-size: var(--text-base);
             padding: var(--space-2) var(--space-3); border-radius: var(--radius-sm); }
.nav-link:hover { background: var(--color-bg); }
.nav-link[aria-current="page"] { background: var(--color-bg); color: var(--color-primary); font-weight: 600; }
.logout { color: var(--color-danger); }
.toggle { padding: 6px 10px; border: 1px solid var(--color-line); border-radius: var(--radius-sm);
          background: var(--color-surface); font-size: 18px; cursor: pointer;
}
.drawer { display: none; position: absolute; right: var(--space-4); top: calc(100% + 6px);
          min-width: 200px; background: var(--color-surface);
          border: 1px solid var(--color-line); border-radius: var(--radius-lg);
          box-shadow: var(--shadow-md); padding: var(--space-2);
          flex-direction: column; gap: 2px; z-index: var(--z-shell); }
:host([drawer-open]) .drawer { display: flex; }
@media (min-width: 768px) {
  .nav { display: flex; }
  .toggle, .drawer { display: none; }
}
`);

const DEFAULT_NAV = [
   { route: "dashboard", label: "Dashboard", href: "dashboard.html" },
   { route: "account",   label: "Accounts", href: "account.html" },
   { route: "transfer", label: "Transfer", href: "transfer.html" },
   { route: "reports",   label: "Reports",   href: "reports.html" },
];

class AppShell extends HTMLElement {
  static observedAttributes = ["brand", "active-route", "user-role"];

     #items = DEFAULT_NAV;

     constructor() {
       super();
       this.attachShadow({ mode: "open" });
       this.shadowRoot.adoptedStyleSheets = [sheet];
     }

  set navItems(v) { this.#items = Array.isArray(v) && v.length ? v : DEFAULT_NAV; this.#render(); }
  get navItems() { return this.#items; }

     set activeRoute(v) { this.setAttribute("active-route", v); }
     get activeRoute() { return this.getAttribute("active-route") || ""; }

     connectedCallback() {
       this.shadowRoot.addEventListener("click", this.#onClick);
       this.#render();
  }
  disconnectedCallback() { this.shadowRoot.removeEventListener("click", this.#onClick); }
  attributeChangedCallback() { if (this.isConnected) this.#render(); }

  #onClick = (e) => {
    const el = e.target.closest("[data-action], [data-route]");
    if (!el) return;

    if (el.dataset.action === "toggle") {
      this.toggleAttribute("drawer-open");
      this.#render();
      return;
    }
    if (el.dataset.action === "logout") {
      e.preventDefault();
      this.removeAttribute("drawer-open");
      this.dispatchEvent(new CustomEvent("logout", { bubbles: true, composed: true }));
      return;
    }
    if (el.dataset.route) {
      e.preventDefault();
      this.removeAttribute("drawer-open");
      const href = el.getAttribute("href");
      const ev = new CustomEvent("navigate", {
        bubbles: true, composed: true, cancelable: true,
        detail: { route: el.dataset.route, href },
      });
      if (this.dispatchEvent(ev)) location.href = href;   // cancelled → page handles it
    }
  }

  #render() {
    const brand = this.getAttribute("brand") || "OOP Bank";
    const active = this.activeRoute;
    const role = this.getAttribute("user-role") || "CUSTOMER";
    const items = this.#items.filter(i => !i.roles ||
i.roles.includes(role));

    const link = i =>
      `<a class="nav-link" href="${i.href}" data-route="${i.route}"
          ${i.route === active ? 'aria-current="page"' : ""}>${i.label}</a>`;
    const navHtml = items.map(link).join("") +
      `<a class="nav-link logout" href="index.html" data-action="logout">Logout</a>`;

    this.shadowRoot.innerHTML = `
      <header class="header">
        <div class="bar">
          <span class="brand"><span class="brand-
mark">O</span>${brand}</span>
          <nav class="nav" aria-label="Primary">${navHtml}</nav>
          <button class="toggle" data-action="toggle"
                  aria-expanded="${this.hasAttribute("drawer-open")}"
                  aria-controls="drawer">☰</button>
          <nav class="drawer" id="drawer" aria-
label="Mobile">${navHtml}</nav>
        </div>
      </header>
      <slot></slot>`;
  }
}
customElements.define("app-shell", AppShell);
})();
