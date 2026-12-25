(() => {
function money(n) {
  return "$" + Number(n).toLocaleString("en-US", {
    minimumFractionDigits: 2, maximumFractionDigits: 2
  });
}

function badgeClass(type) {
  return ({
    DEPOSIT: "success", WITHDRAW: "danger",
    TRANSFER_IN: "info", TRANSFER_OUT: "warn", INTEREST: "warn",
  }[type]) || "";
}

function badgeLabel(type) {
  return String(type || "").replace(/_/g, " ")
    .toLowerCase().replace(/^\w/, c => c.toUpperCase());
}

function formatDate(iso) {
  return new Date(iso).toLocaleString("en-US", {
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit"
  });
}

function query(name) {
  return new URLSearchParams(location.search).get(name);
}

function isDebit(type) {
  return type === "WITHDRAW" || type === "TRANSFER_OUT";
}
window.ui = { money, badgeClass, badgeLabel, formatDate, query, isDebit };
})();
