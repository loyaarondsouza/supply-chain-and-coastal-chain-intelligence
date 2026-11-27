import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Eye, EyeOff, Lock, Mail } from "lucide-react";
import AuthLayout from "../components/AuthLayout";
import { authApi } from "../services/authApi";

const inputStyle =
  "w-full rounded-xl border border-blue-slate-200 bg-white px-4 py-3 pl-11 text-ink-black-900 outline-none transition focus:border-deep-space-blue-500 focus:ring-2 focus:ring-deep-space-blue-500/15";

export default function Login() {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const { user } = await authApi.login(form);
      switch (user.role) {
        case "PORT_AUTHORITY":
          navigate("/port-authority");
          break;
        case "SHIPPING_COMPANY":
          navigate("/shipping-company");
          break;
        case "CARGO_OWNER":
          navigate("/cargo-owner");
          break;
        default:
          setError("Invalid user role");
      }
    } catch (err) {
      setError(err?.message || "Unable to sign in.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout>
      <div className="mb-8">
        <p className="mb-2 text-sm font-semibold text-deep-space-blue-600">
          WELCOME BACK
        </p>
        <h1 className="text-3xl font-bold text-ink-black-950">
          Sign in to your account
        </h1>
        <p className="mt-2 text-blue-slate-600">
          Access your coastal logistics workspace.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label htmlFor="email" className="mb-2 block text-sm font-medium text-ink-black-800">
            Email address
          </label>
          <div className="relative">
            <Mail className="absolute left-3.5 top-3.5 text-blue-slate-400" size={19} />
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@company.com"
              className={inputStyle}
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
        </div>

        <div>
          <div className="mb-2 flex justify-between">
            <label htmlFor="password" className="text-sm font-medium text-ink-black-800">
              Password
            </label>
            <Link to="/forgot-password" className="text-sm font-medium text-deep-space-blue-600 hover:underline">
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Lock className="absolute left-3.5 top-3.5 text-blue-slate-400" size={19} />
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              required
              autoComplete="current-password"
              placeholder="Enter your password"
              className={`${inputStyle} pr-12`}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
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

        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl bg-deep-space-blue-600 py-3.5 font-semibold text-white transition hover:bg-deep-space-blue-700 disabled:opacity-60"
        >
          {loading ? "Signing in..." : "Sign in"}
        </button>
      </form>

      <p className="mt-8 text-center text-sm text-blue-slate-600">
        New to Coastal Chain?{" "}
        <Link to="/register" className="font-semibold text-deep-space-blue-600 hover:underline">
          Create an account
        </Link>
      </p>
    </AuthLayout>
  );
}
