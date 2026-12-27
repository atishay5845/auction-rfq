import { Link } from "react-router-dom";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  ShieldCheck,
} from "lucide-react";
import StatusBadge from "../StatusBadge";
import { useAuth } from "../../context/AuthContext";

const SAMPLE_RANKINGS = [
  { rank: "L1", supplier: "Alpha Logistics", meta: "Maersk Line · 18 days transit", bid: "₹18,500" },
  { rank: "L2", supplier: "Swift Cargo", meta: "MSC Mediterranean · 20 days transit", bid: "₹19,200" },
  { rank: "L3", supplier: "Prime Transport", meta: "Hapag-Lloyd · 19 days transit", bid: "₹20,000" },
];

export default function HeroSection() {
  const { user } = useAuth();

  return (
    <section id="home" className="lp-hero">
      <div className="lp-container lp-hero-grid">
        <div>
          <div className="lp-hero-pill">
            <span className="lp-hero-pill-dot" />
            <span>B2B Freight &amp; Reverse Auction Platform</span>
          </div>

          <h1 className="lp-hero-title">
            Smarter Procurement.{" "}
            <span className="lp-hero-title-accent">Better Bids.</span>{" "}
            Fairer Auctions.
          </h1>

          <p className="lp-hero-desc">
            Bring buyers and suppliers together through transparent reverse auctions. Compare
            competitive quotations, track live bidding activity, and make better procurement
            decisions.
          </p>

          <div className="lp-hero-ctas">
            <Link
              to={user ? "/dashboard" : "/register"}
              className="btn btn-primary lp-btn-lg"
            >
              <span>{user ? "Go to Dashboard" : "Get Started"}</span>
              <ArrowRight size={16} />
            </Link>
            <Link to="/auctions" className="btn btn-secondary lp-btn-lg">
              Explore Auctions
            </Link>
          </div>

          <div className="lp-hero-checks">
            <span className="lp-hero-check">
              <CheckCircle2 size={15} />
              <span>Buyer &amp; supplier role controls</span>
            </span>
            <span className="lp-hero-check">
              <CheckCircle2 size={15} />
              <span>Immutable bid history</span>
            </span>
            <span className="lp-hero-check">
              <CheckCircle2 size={15} />
              <span>UTC-enforced closing rules</span>
            </span>
          </div>
        </div>

        {/* Realistic UI Preview inspired directly by AuctionDetailsPage */}
        <div className="lp-showcase" aria-label="Illustrative auction workspace preview">
          <div className="lp-showcase-topbar">
            <div className="lp-showcase-ref">
              <span className="mono" style={{ fontWeight: 600, color: "var(--accent)" }}>
                RFQ-2026-101
              </span>
              <span className="lp-showcase-title">Mumbai → Rotterdam · 40ft HC</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span className="lp-sample-tag">Sample</span>
              <StatusBadge status="Active" />
            </div>
          </div>

          <div className="lp-showcase-body">
            <div className="lp-showcase-timer">
              <div>
                <div className="lp-timer-label">
                  <ShieldCheck size={13} />
                  <span>Final 10m trigger window active</span>
                </div>
                <div className="lp-timer-value">00:07:42</div>
              </div>
              <div className="lp-timer-metrics">
                <div>
                  <div className="lp-metric-label">Current L1</div>
                  <div className="lp-metric-value">₹18,500</div>
                </div>
                <div>
                  <div className="lp-metric-label">Extensions</div>
                  <div className="lp-metric-value">2× (+5m)</div>
                </div>
              </div>
            </div>

            <div className="lp-mini-board">
              {SAMPLE_RANKINGS.map((row) => (
                <div
                  key={row.rank}
                  className={`lp-mini-row ${row.rank === "L1" ? "l1" : ""}`}
                >
                  <span
                    className={`rank-badge ${
                      row.rank === "L1" ? "rank-l1" : row.rank === "L2" ? "rank-l2" : ""
                    }`}
                  >
                    {row.rank}
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <div className="lp-mini-name">{row.supplier}</div>
                    <div className="lp-mini-meta">{row.meta}</div>
                  </div>
                  <span className="lp-mini-price">{row.bid}</span>
                </div>
              ))}
            </div>

            <div className="lp-mini-activity">
              <div className="lp-mini-act-item">
                <span className="lp-mini-act-icon l1">
                  <Award size={12} />
                </span>
                <span>
                  <strong>Alpha Logistics</strong> took L1 with{" "}
                  <strong className="tabular">₹18,500</strong> (2m ago)
                </span>
              </div>
              <div className="lp-mini-act-item">
                <span className="lp-mini-act-icon ext">
                  <Clock size={12} />
                </span>
                <span>
                  Auction extended <strong>+5 minutes</strong> due to L1 rank change inside trigger
                  window
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
