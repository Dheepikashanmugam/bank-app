
/* Phase 7 - Session Store */

const KEY = "BANK_SESSION";

export const ROLES = ["ADMIN", "TELLER", "CUSTOMER"];

export const sessionStore = {

    get() {
        try {
            return JSON.parse(localStorage.getItem(KEY));
        } catch (error) {
            return null;
        }
    },

    set(session) {
        localStorage.setItem(KEY, JSON.stringify(session));
        window.dispatchEvent(new CustomEvent("session-changed"));
    },

    clear() {
        localStorage.removeItem(KEY);
        window.dispatchEvent(new CustomEvent("session-changed"));
    },

    isAuthenticated() {
        return !!this.get()?.customer;
    },

    getCustomer() {
        return this.get()?.customer || null;
    },

    getRole() {
        return this.get()?.customer?.role || null;
    },

    hasRole(...roles) {
        if (!roles.length) {
            return true;
        }

        const role = this.getRole();
        return !!role && roles.includes(role);
    }
};
