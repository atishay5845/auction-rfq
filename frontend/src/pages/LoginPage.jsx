import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, ArrowLeft } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { extractApiError } from "../services/api";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Please enter both your email address and password.");
      return;
    }

    setSubmitting(true);
    try {
      await login(email.trim(), password);
      navigate("/dashboard");
    } catch (err) {
      setError(extractApiError(err, "Unable to sign in. Please check your credentials."));
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail, demoPassword) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError("");
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <Link
          to="/"
          className="btn btn-ghost btn-sm"
          style={{ marginBottom: 14, paddingLeft: 0 }}
        >
          <ArrowLeft size={15} />
          <span>Back to home</span>
        </Link>
        <div className="auth-brand">
          <div className="brand-mark">BL</div>
          <div className="brand-text">
            <span className="brand-name">BidLedger</span>
            <span className="brand-sub">British Auction RFQ Platform</span>
          </div>
        </div>

        <h1 className="auth-title">Sign in to your account</h1>
        <p className="auth-subtitle">
          Manage reverse freight auctions, submit quotations, and track live rankings.
        </p>

        {error && (
          <div className="alert alert-error" role="alert">
            <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{error}</span>
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label className="label" htmlFor="login-email">
              Work email
            </label>
            <input
              id="login-email"
              type="email"
              className="input"
              placeholder="name@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          </div>

          <div className="form-group">
            <label className="label" htmlFor="login-password">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              className="input"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </div>

          <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
            {submitting ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <div className="demo-box">
          <strong>Optional demo accounts (after running seed script)</strong>
          <div className="demo-creds-row">
            <span>Buyer: buyer@demo.com</span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ padding: "2px 7px" }}
              onClick={() => fillDemo("buyer@demo.com", "BuyerPass123!")}
            >
              Use
            </button>
          </div>
          <div className="demo-creds-row">
            <span>Supplier A: supplier.a@demo.com</span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ padding: "2px 7px" }}
              onClick={() => fillDemo("supplier.a@demo.com", "SupplierPass123!")}
            >
              Use
            </button>
          </div>
        </div>

        <div className="auth-footer">
          Don&apos;t have an account? <Link to="/register">Create an account</Link>
        </div>
      </div>
    </div>
  );
}
