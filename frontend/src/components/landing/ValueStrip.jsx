import { Eye, Scale, TimerReset, TrendingDown } from "lucide-react";

const VALUES = [
  {
    icon: Scale,
    title: "Transparent Supplier Competition",
    description: "Every supplier competes against the same rules and real-time rankings.",
  },
  {
    icon: Eye,
    title: "Real-Time Auction Visibility",
    description: "Track lowest bids, ranking shifts, and countdown status in one view.",
  },
  {
    icon: TimerReset,
    title: "Automated Time Extensions",
    description: "Prevent last-second sniping with configurable closing windows.",
  },
  {
    icon: TrendingDown,
    title: "Better Procurement Decisions",
    description: "Review complete quote breakdowns and historical bid trails.",
  },
];

export default function ValueStrip() {
  return (
    <section className="lp-value-strip" aria-label="Core platform values">
      <div className="lp-container">
        <div className="lp-value-grid">
          {VALUES.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="lp-value-item">
                <div className="lp-value-icon">
                  <Icon size={17} />
                </div>
                <div>
                  <div className="lp-value-title">{item.title}</div>
                  <div className="lp-value-desc">{item.description}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
