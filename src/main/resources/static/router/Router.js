
/* Phase 7 - Hash Router */

export class Router {

    #routes = [];
    #outlet = null;
    #shell = null;
    #cleanup = null;
    #listeners = new Set();
    #fallback;
    #navigationId = 0;
    #boundOnHashChange;

    constructor({ outlet, shell, fallback = () => null }) {
        this.#outlet = outlet;
        this.#shell = shell;
        this.#fallback = fallback;

        this.#boundOnHashChange =
            this.#onHashChange.bind(this);
    }

    routes(defs) {
        this.#routes = defs;
        return this;
    }

    start() {
        window.addEventListener(
            "hashchange",
            this.#boundOnHashChange
        );

        if (
            !location.hash ||
            location.hash === "#" ||
            location.hash === "#/"
        ) {
            const to = this.#fallback();

            if (to) {
                location.replace("#" + to);
            }
        } else {
            this.#onHashChange();
        }
    }

    navigate(path, { replace = false, query = null } = {}) {
        const qs = query
            ? "?" + new URLSearchParams(query)
            : "";

        const target = "#" + path + qs;

        if (replace) {
            location.replace(target);
        } else {
            location.hash = target;
        }
    }

    onChange(fn) {
        this.#listeners.add(fn);
        return () => this.#listeners.delete(fn);
    }

    #emit(ctx) {
        this.#listeners.forEach(fn => {
            try {
                fn(ctx);
            } catch (e) {
                console.error(e);
            }
        });
    }

    async #onHashChange() {

        const navigationId = ++this.#navigationId;

        const raw = location.hash.slice(1) || "/";
        const [path, qs = ""] = raw.split("?");
        const query = new URLSearchParams(qs);

        const match = this.#match(path);

        if (!match) {
            const fallback = this.#fallback();

            if (fallback) {
                location.replace("#" + fallback);
            }

            return;
        }

        const { route, params } = match;
        const ctx = { path, params, query };

        // Route guards
        for (const guard of route.guards || []) {

            const result = await guard(ctx);

            if (navigationId !== this.#navigationId) {
                return;
            }

            if (result !== true) {
                return location.replace("#" + result);
            }
        }

        // Clean up previous page
        if (typeof this.#cleanup === "function") {
            try {
                this.#cleanup();
            } catch (e) {
                console.error("cleanup failed", e);
            }
        }

        this.#cleanup = null;

        // Update shared shell
        this.#shell?.refreshAuthState?.();
        this.#shell?.setActiveRoute?.(route.name);

        if (query.get("denied") === "1") {
            this.#shell?.showDenialBanner?.();
        } else {
            this.#shell?.hideBanner?.();
        }

        // Render current page
        try {

            const cleanup = await route.component({
                outlet: this.#outlet,
                params,
                query,
                router: this
            });

            if (navigationId !== this.#navigationId) {
                if (typeof cleanup === "function") {
                    cleanup();
                }
                return;
            }

            this.#cleanup = cleanup || null;

        } catch (e) {

            if (navigationId !== this.#navigationId) {
                return;
            }

            console.error(`render failed for ${path}:`, e);

            this.#outlet.innerHTML = `
                <div class="banner banner--error" role="alert">
                    Failed to load view: ${e.message}
                </div>
            `;
        }

        this.#emit({ route, params, query, path });
    }

    #match(path) {

        for (const route of this.#routes) {

            const params = this.#matchPattern(route.path, path);

            if (params !== null) {
                return { route, params };
            }
        }

        return null;
    }

    #matchPattern(pattern, path) {

        const a = pattern.split("/").filter(Boolean);
        const b = path.split("/").filter(Boolean);

        if (a.length !== b.length) {
            return null;
        }

        const params = {};

        try {

            for (let i = 0; i < a.length; i++) {

                if (a[i].startsWith(":")) {
                    params[a[i].slice(1)] =
                        decodeURIComponent(b[i]);

                } else if (a[i] !== b[i]) {
                    return null;
                }
            }

        } catch (e) {
            return null;
        }

        return params;
    }
}
