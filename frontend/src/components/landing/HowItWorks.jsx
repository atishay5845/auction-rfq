import { ClipboardList, FileCheck2, Gavel } from "lucide-react";

const STEPS = [
  {
    number: "01",
    icon: ClipboardList,
    title: "Create an RFQ",
    description:
      "Buyers create a Request for Quotation with requirements, bidding schedules, and auction configurations.",
    foot: "UTC start, close, forced close & trigger rules",
  },
  {
    number: "02",
    icon: Gavel,
    title: "Suppliers Compete",
    description:
      "Suppliers submit competitive quotations and improve their bids while monitoring auction rankings.",
    foot: "Each new bid must beat the supplier's previous best",
  },
  {
    number: "03",
    icon: FileCheck2,
    title: "Select the Best Quote",
    description:
      "Buyers review supplier rankings, quotation details, and bidding history to make informed decisions.",
    foot: "Complete L1–L3 leaderboard & audit log",
  },
];

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="lp-section">
      <div className="lp-container">
        <div className="lp-section-header centered">
          <span className="lp-eyebrow">How It Works</span>
          <h2 className="lp-heading">A structured three-step reverse auction workflow</h2>
          <p className="lp-subtext">
            From publishing a freight requirement to evaluating final competitive bids, every step
            follows clear, predictable rules.
          </p>
        </div>

        <div className="lp-steps-grid">
          {STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <article key={step.number} className="lp-step-card">
                <div className="lp-step-head">
                  <span className="lp-step-num">{step.number}</span>
                  <Icon size={20} className="lp-step-icon" />
                </div>
                <h3 className="lp-step-title">{step.title}</h3>
                <p className="lp-step-desc">{step.description}</p>
                <div className="lp-step-foot">{step.foot}</div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
