import {
  Activity,
  Award,
  Clock,
  ShieldAlert,
  TrendingDown,
} from "lucide-react";

export default function FeaturesSection() {
  return (
    <section id="features" className="lp-section lp-section-surface">
      <div className="lp-container">
        <div className="lp-section-header">
          <span className="lp-eyebrow">Core Features</span>
          <h2 className="lp-heading">Built around the real mechanics of British Auctions</h2>
          <p className="lp-subtext">
            Every rule—from charge totals and ranking tie-breakers to forced closing ceilings—is
            enforced reliably on the backend.
          </p>
        </div>

        <div className="lp-features-grid">
          <article className="lp-feature-card">
            <div className="lp-feature-icon">
              <TrendingDown size={18} />
            </div>
            <h3 className="lp-feature-title">British Reverse Auction</h3>
            <p className="lp-feature-desc">
              Competitive supplier bidding where freight, origin, and destination charges are
              totaled server-side. Accepted quotes must improve on each supplier&apos;s own previous
              best.
            </p>
          </article>

          <article className="lp-feature-card">
            <div className="lp-feature-icon">
              <Award size={18} />
            </div>
            <h3 className="lp-feature-title">Transparent Supplier Rankings</h3>
            <p className="lp-feature-desc">
              Clear L1, L2, and L3 rankings computed from each supplier&apos;s lowest accepted bid.
              Equal totals break ties in favor of the earlier accepted submission.
            </p>
          </article>

          <article className="lp-feature-card">
            <div className="lp-feature-icon">
              <Activity size={18} />
            </div>
            <h3 className="lp-feature-title">Complete Activity History</h3>
            <p className="lp-feature-desc">
              Every accepted bid is kept as an immutable historical record alongside a chronological
              log of rank changes, L1 takeovers, and time extensions.
            </p>
          </article>

          <article className="lp-feature-card wide">
            <div className="lp-feature-icon">
              <Clock size={18} />
            </div>
            <h3 className="lp-feature-title">Automatic Auction Extensions</h3>
            <p className="lp-feature-desc">
              Configure the final trigger window (X minutes) and extension duration (Y minutes) for
              every RFQ. Monitoring always recalculates against the latest close time.
            </p>
            <div className="lp-feature-pills">
              <span className="lp-chip">Bid Received</span>
              <span className="lp-chip">Any Rank Change</span>
              <span className="lp-chip">L1 Rank Change</span>
            </div>
          </article>

          <article className="lp-feature-card wide">
            <div className="lp-feature-icon">
              <ShieldAlert size={18} />
            </div>
            <h3 className="lp-feature-title">Forced Auction Closing</h3>
            <p className="lp-feature-desc">
              Auctions never extend beyond the configured forced close deadline. Status transitions
              (Scheduled, Active, Closed, Force Closed) run strictly off UTC timestamps—no open
              browser required.
            </p>
            <div className="lp-formula-bar">
              newCloseTime = min(currentCloseTime + Y min, forcedCloseTime)
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
