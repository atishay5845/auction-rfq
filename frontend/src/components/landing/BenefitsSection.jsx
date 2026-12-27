import { Check } from "lucide-react";

const BENEFITS = [
  {
    title: "Improved price competition",
    description:
      "Clear L1–L3 standings encourage participating suppliers to sharpen quotations during the active window.",
  },
  {
    title: "Reduced last-minute bidding manipulation",
    description:
      "Automatic trigger-window extensions give competing suppliers fair time to respond without dragging auctions past the forced close.",
  },
  {
    title: "Better visibility into supplier quotations",
    description:
      "Review itemized freight, origin, and destination charges alongside transit times and quote validity dates.",
  },
  {
    title: "Structured and transparent procurement",
    description:
      "Every accepted bid and extension event is preserved in MongoDB with server-side validation and exact decimal totals.",
  },
  {
    title: "Simplified auction management",
    description:
      "Dedicated buyer and supplier dashboards keep active RFQs, bid history, and closing schedules easy to scan.",
  },
];

export default function BenefitsSection() {
  return (
    <section id="about" className="lp-section lp-section-surface">
      <div className="lp-container lp-benefits-grid">
        <div>
          <span className="lp-eyebrow">Why BidLedger</span>
          <h2 className="lp-heading">Practical transparency for modern procurement teams</h2>
          <p className="lp-subtext">
            Spreadsheets and email threads make multi-supplier price discovery slow and difficult to
            audit. BidLedger replaces back-and-forth quoting with a disciplined reverse auction
            ledger built for clarity.
          </p>

          <div className="lp-audience-box">
            <div>
              <div className="lp-audience-label">For Buyers</div>
              <p className="lp-audience-text">
                Publish RFQs, configure extension rules, compare ranked quotes, and audit every
                auction event.
              </p>
            </div>
            <div>
              <div className="lp-audience-label">For Suppliers</div>
              <p className="lp-audience-text">
                Browse open auctions, submit itemized quotes, improve previous bids, and monitor
                live standings.
              </p>
            </div>
          </div>
        </div>

        <div className="lp-benefits-list">
          {BENEFITS.map((item) => (
            <div key={item.title} className="lp-benefit-row">
              <div className="lp-benefit-check">
                <Check size={14} strokeWidth={2.5} />
              </div>
              <div>
                <h3 className="lp-benefit-title">{item.title}</h3>
                <p className="lp-benefit-desc">{item.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
