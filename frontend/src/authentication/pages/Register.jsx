
import { useState } from "react";
import { Link } from "react-router-dom";
import { Anchor, Building2, Eye, EyeOff, Package, Ship } from "lucide-react";
import AuthLayout from "../components/AuthLayout";
import { authApi } from "../services/authApi";

const roles = [
  { id: "PORT_AUTHORITY", label: "Port Authority", icon: Anchor },
  { id: "SHIPPING_COMPANY", label: "Shipping Company", icon: Ship },
  { id: "CARGO_OWNER", label: "Cargo Owner", icon: Package },
];

const inputStyle =
  "w-full rounded-xl border border-blue-slate-200 bg-white px-4 py-3 text-ink-black-900 outline-none focus:border-deep-space-blue-500 focus:ring-2 focus:ring-deep-space-blue-500/15";

export default function Register() {
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({
    role: "CARGO_OWNER",
    organization: "",
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const update = (field, value) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (form.password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const res = await authApi.register({
        role: form.role,
        organization: form.organization,
        name: form.name,
        email: form.email,
        password: form.password,
      });
      setSuccess(res.message);
    } catch (err) {
      setError(err?.message || "Unable to create account.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout>
      <div className="mb-7">
        <p className="mb-2 text-sm font-semibold text-deep-space-blue-600">
          GET STARTED
        </p>
        <h1 className="text-3xl font-bold text-ink-black-950">
          Create your account
        </h1>
        <p className="mt-2 text-blue-slate-600">
          Join the connected coastal logistics network.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-3 block text-sm font-medium text-ink-black-800">
            Register as
          </label>
          <div className="grid grid-cols-3 gap-2">
            {roles.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                aria-pressed={form.role === id}
                onClick={() => update("role", id)}
                className={`flex min-h-24 flex-col items-center justify-center gap-2 rounded-xl border p-2 text-center text-xs font-medium transition ${
                  form.role === id
                    ? "border-deep-space-blue-600 bg-deep-space-blue-50 text-deep-space-blue-700 ring-1 ring-deep-space-blue-600"
                    : "border-blue-slate-200 bg-white text-blue-slate-600 hover:border-blue-slate-400"
                }`}
              >
                <Icon size={23} />
                {label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="organization" className="mb-1.5 block text-sm font-medium text-ink-black-800">
            Organization name
          </label>
          <div className="relative">
            <Building2 size={18} className="absolute left-3.5 top-3.5 text-blue-slate-400" />
            <input
              id="organization"
              required
              className={`${inputStyle} pl-11`}
              placeholder="Enter organization name"
              value={form.organization}
              onChange={(e) => update("organization", e.target.value)}
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="name" className="mb-1.5 block text-sm font-medium text-ink-black-800">
              Full name
            </label>
            <input
              id="name"
              required
              autoComplete="name"
              className={inputStyle}
              placeholder="Your name"
              value={form.name}
              onChange={(e) => update("name", e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-ink-black-800">
              Work email
            </label>
            <input
              id="email"
              required
              type="email"
              autoComplete="email"
              className={inputStyle}
              placeholder="you@company.com"
              value={form.email}
              onChange={(e) => update("email", e.target.value)}
            />
          </div>
        </div>

        <div>
          <label htmlFor="register-password" className="mb-1.5 block text-sm font-medium text-ink-black-800">
            Password
          </label>
          <div className="relative">
            <input
              id="register-password"
              required
              minLength={8}
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              className={`${inputStyle} pr-12`}
              placeholder="Minimum 8 characters"
              value={form.password}
              onChange={(e) => update("password", e.target.value)}
            />
            <button
              type="button"
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3.5 top-3.5 text-blue-slate-500"
            >
              {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
            </button>
          </div>
        </div>

        <div>
          <label htmlFor="confirm-password" className="mb-1.5 block text-sm font-medium text-ink-black-800">
            Confirm password
          </label>
          <input
            id="confirm-password"
            required
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            className={inputStyle}
            placeholder="Re-enter password"
            value={form.confirmPassword}
            onChange={(e) => update("confirmPassword", e.target.value)}
          />
        </div>

        {error && (
          <p role="alert" className="text-sm text-red-600">{error}</p>
        )}
        {success && (
          <p role="status" className="text-sm text-emerald-700">{success}</p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl bg-deep-space-blue-600 py-3.5 font-semibold text-white transition hover:bg-deep-space-blue-700 disabled:opacity-60"
        >
          {loading ? "Creating account..." : "Create account"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-blue-slate-600">
        Already have an account?{" "}
        <Link to="/login" className="font-semibold text-deep-space-blue-600 hover:underline">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
