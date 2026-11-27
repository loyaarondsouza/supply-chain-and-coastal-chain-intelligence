/**
 * Authentication data-access boundary.
 * Replace these mock implementations with backend API calls (e.g. fetch / axios)
 * when the FastAPI auth endpoints are ready.
 */

const wait = (value) => new Promise((resolve) => setTimeout(() => resolve(value), 200));

export const authApi = {
  async login({ email, password }) {
    // Replace with: POST /auth/login
    void password;
    return wait({
      user: {
        email,
        role: "PORT_AUTHORITY",
      },
    });
  },

  async register({ role, organization, name, email, password }) {
    // Replace with: POST /auth/register
    void password;
    return wait({
      ok: true,
      user: { role, organization, name, email },
      message: "Account created. You can now sign in.",
    });
  },

  async logout() {
    // Replace with: POST /auth/logout
    return wait({ ok: true });
  },
};
