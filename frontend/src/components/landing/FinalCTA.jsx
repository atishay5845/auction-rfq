import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

export default function FinalCTA() {
  const { user } = useAuth();

  return (
    <section className="lp-cta-section">
      <div className="lp-container">
        <div className="lp-cta-card">
          <div>
            <h2 className="lp-cta-title">Ready to Make Procurement More Competitive?</h2>
            <p className="lp-cta-desc">
              Start managing RFQs, inviting suppliers, and running transparent British Auctions.
            </p>
          </div>

          <div className="lp-cta-actions">
            <Link
              to={user ? "/dashboard" : "/register"}
              className="btn btn-primary lp-btn-lg"
            >
              <span>{user ? "Go to Dashboard" : "Get Started"}</span>
              <ArrowRight size={16} />
            </Link>
            <Link
              to={user ? "/auctions" : "/login"}
              className="btn lp-btn-cta-outline lp-btn-lg"
            >
              {user ? "Explore Auctions" : "Sign In"}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
