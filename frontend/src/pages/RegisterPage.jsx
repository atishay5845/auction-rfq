import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, ArrowLeft } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { extractApiError } from "../services/api";

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    full_name: "",
    company_name: "",
    email: "",
    password: "",
    role: "buyer",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.full_name.trim() || !form.email.trim() || !form.password) {
      setError("Full name, email address, and password are required.");
      return;
    }
    if (form.password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    setSubmitting(true);
    try {
      await register({
        full_name: form.full_name.trim(),
        company_name: form.company_name.trim() || null,
        email: form.email.trim(),
        password: form.password,
        role: form.role,
      });
      navigate("/dashboard");
    } catch (err) {
      setError(extractApiError(err, "Registration failed. Please check your details."));
    } finally {
      setSubmitting(false);
    }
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

        <h1 className="auth-title">Create your account</h1>
        <p className="auth-subtitle">
          Choose your role to publish RFQs or participate in reverse freight auctions.
        </p>

        {error && (
          <div className="alert alert-error" role="alert">
            <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{error}</span>
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <span className="label">Account role</span>
            <div className="role-toggle">
              <button
                type="button"
                className={`role-card-btn ${form.role === "buyer" ? "selected" : ""}`}
                onClick={() => setForm((p) => ({ ...p, role: "buyer" }))}
              >
                <strong>Buyer</strong>
                <span>Create RFQs &amp; review bids</span>
              </button>
              <button
                type="button"
                className={`role-card-btn ${form.role === "supplier" ? "selected" : ""}`}
                onClick={() => setForm((p) => ({ ...p, role: "supplier" }))}
              >
                <strong>Supplier</strong>
                <span>Quote &amp; compete on price</span>
              </button>
            </div>
          </div>

          <div className="form-group">
            <label className="label" htmlFor="reg-name">
              Full name <span className="required-mark">*</span>
            </label>
            <input
              id="reg-name"
              type="text"
              className="input"
              placeholder="e.g. Aarav Mehta"
              value={form.full_name}
              onChange={handleChange("full_name")}
              required
            />
          </div>

          <div className="form-group">
            <label className="label" htmlFor="reg-company">
              Company name
            </label>
            <input
              id="reg-company"
              type="text"
              className="input"
              placeholder="e.g. Vanguard Logistics Pvt Ltd"
              value={form.company_name}
              onChange={handleChange("company_name")}
            />
          </div>

          <div className="form-group">
            <label className="label" htmlFor="reg-email">
              Work email <span className="required-mark">*</span>
            </label>
            <input
              id="reg-email"
              type="email"
              className="input"
              placeholder="name@company.com"
              value={form.email}
              onChange={handleChange("email")}
              autoComplete="email"
              required
            />
          </div>

          <div className="form-group">
            <label className="label" htmlFor="reg-password">
              Password <span className="required-mark">*</span>
            </label>
            <input
              id="reg-password"
              type="password"
              className="input"
              placeholder="Minimum 8 characters"
              value={form.password}
              onChange={handleChange("password")}
              autoComplete="new-password"
              required
            />
          </div>

          <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
            {submitting ? "Creating account..." : "Create account"}
          </button>
        </form>

        <div className="auth-footer">
          Already registered? <Link to="/login">Sign in</Link>
        </div>
      </div>
    </div>
  );
}
