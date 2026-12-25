
import api from "../api/bankApiModule.js";
import forms from "../js/formsModule.js";
import { sessionStore } from "../auth/sessionStore.js";

export function LoginPage({ outlet, query, router }) {
  outlet.innerHTML = `
    <div class="auth-shell" style="min-height:auto;">
      <section class="auth-form" style="min-height:560px;">
        <div class="card">
          <h2 style="margin-top:0;">Sign in</h2>

          <form class="form" id="login-form" novalidate>
            <div id="form-error" class="banner"
                 role="status" aria-live="polite" hidden></div>

            <div class="field">
              <label for="email">Email</label>
              <input id="email" type="email"
                     placeholder="alice@mail.com"
                     autocomplete="username">
            </div>

            <div class="field">
              <label for="password">Password</label>
              <input id="password" type="password"
                     placeholder="••••••••"
                     autocomplete="current-password">
              <span class="hint">Demo: alice@mail.com / alice123</span>
            </div>

            <div class="field">
              <label for="role">Session role (Milestone 1 switcher)</label>
              <select id="role">
                <option value="CUSTOMER">CUSTOMER</option>
                <option value="TELLER">TELLER</option>
                <option value="ADMIN">ADMIN</option>
              </select>
            </div>

            <button class="btn block" type="submit">Sign in</button>
          </form>
        </div>
      </section>
    </div>
  `;

  const form = outlet.querySelector("#login-form");
  const email = outlet.querySelector("#email");
  const pass = outlet.querySelector("#password");
  const role = outlet.querySelector("#role");
  const banner = outlet.querySelector("#form-error");
  const submit = form.querySelector('button[type="submit"]');

  const fields = {
    email: email,
    password: pass
  };

  const onSubmit = async (e) => {
    e.preventDefault();

    forms.showBanner(banner, "error", "");

    Object.values(fields).forEach(input => {
      forms.setFieldError(input, null);
    });

    let ok = true;

    for (const [key, input] of Object.entries(fields)) {
      const error = forms.validateField(key, input.value);

      if (error) {
        forms.setFieldError(input, error);
        ok = false;
      }
    }

    if (!ok) {
      return forms.showBanner(
        banner,
        "error",
        "Fix the highlighted fields."
      );
    }

    form.dataset.state = "loading";
    forms.setLoading(submit, true);

    try {
      const res = await api.auth.login(email.value, pass.value);

      res.customer.role = role.value;

      sessionStore.set({
        token: res.token,
        customer: res.customer
      });

      const next = query.get("next") || "/accounts";

      router.navigate(
        next.startsWith("/") ? next : "/" + next
      );

    } catch (err) {
      form.dataset.state = "error";

      const message = forms.messageFor(
        err.code,
        err.message
      );

      forms.showBanner(banner, "error", message);

      if (err.field && fields[err.field]) {
        forms.setFieldError(fields[err.field], message);
      }

    } finally {
      forms.setLoading(submit, false);
    }
  };

  form.addEventListener("submit", onSubmit);

  return () => {
    form.removeEventListener("submit", onSubmit);
  };
}
