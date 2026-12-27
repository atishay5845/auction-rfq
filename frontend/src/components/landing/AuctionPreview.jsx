import { useState } from "react";
import { Award, Clock, Info, TrendingDown } from "lucide-react";
import StatusBadge from "../StatusBadge";

const LEADERBOARD_ROWS = [
  {
    rank: "L1",
    supplier: "Alpha Logistics",
    carrier: "Maersk Line",
    freight: "₹14,200",
    local: "₹4,300",
    bestBid: "₹18,500",
  },
  {
    rank: "L2",
    supplier: "Swift Cargo",
    carrier: "MSC Mediterranean",
    freight: "₹14,800",
    local: "₹4,400",
    bestBid: "₹19,200",
  },
  {
    rank: "L3",
    supplier: "Prime Transport",
    carrier: "Hapag-Lloyd",
    freight: "₹15,400",
    local: "₹4,600",
    bestBid: "₹20,000",
  },
];

const ACTIVITY_ROWS = [
  {
    id: 1,
    type: "extended",
    time: "10:54:18 UTC",
    text: "Auction extended by 5 minutes because an L1 rank change occurred inside the final 10-minute trigger window.",
    change: "11:00:00 → 11:05:00 UTC",
  },
  {
    id: 2,
    type: "l1",
    time: "10:54:18 UTC",
    text: "Alpha Logistics became the new L1 (lowest) bidder at ₹18,500.",
  },
  {
    id: 3,
    type: "bid",
    time: "10:49:05 UTC",
    text: "Swift Cargo (MSC Mediterranean) submitted a quotation of ₹19,200.",
  },
];

export default function AuctionPreview() {
  const [tab, setTab] = useState("leaderboard");

  return (
    <section className="lp-section">
      <div className="lp-container">
        <div
          className="lp-section-header"
          style={{
            maxWidth: "100%",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
            gap: 20,
            flexWrap: "wrap",
          }}
        >
          <div style={{ maxWidth: 620 }}>
            <span className="lp-eyebrow">Auction Preview</span>
            <h2 className="lp-heading">See competitive bidding and extensions in action</h2>
            <p className="lp-subtext">
              Explore how buyers and suppliers monitor live rankings, remaining time, and automated
              extension activity during the closing window.
            </p>
          </div>
          <span className="lp-preview-note">
            <Info size={13} />
            <span>Sample data — illustrative preview</span>
          </span>
        </div>

        <div className="lp-preview-grid">
          <div className="panel">
            <div className="panel-header">
              <div>
                <h3 className="panel-title">Mumbai → Rotterdam · 40ft HC FCL</h3>
                <p className="panel-subtitle mono">RFQ-2026-101 · Trigger: L1 Rank Change</p>
              </div>
              <StatusBadge status="Active" />
            </div>

            <div className="tabs">
              <button
                type="button"
                className={`tab-btn ${tab === "leaderboard" ? "active" : ""}`}
                onClick={() => setTab("leaderboard")}
              >
                Leaderboard (3)
              </button>
              <button
                type="button"
                className={`tab-btn ${tab === "activity" ? "active" : ""}`}
                onClick={() => setTab("activity")}
              >
                Extension Activity (3)
              </button>
            </div>

            {tab === "leaderboard" ? (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Rank</th>
                      <th>Supplier</th>
                      <th className="num">Freight</th>
                      <th className="num">Origin &amp; Dest.</th>
                      <th className="num">Best Bid</th>
                    </tr>
                  </thead>
                  <tbody>
                    {LEADERBOARD_ROWS.map((row) => (
                      <tr key={row.rank} className={row.rank === "L1" ? "row-highlight" : ""}>
                        <td>
                          <span
                            className={`rank-badge ${
                              row.rank === "L1" ? "rank-l1" : row.rank === "L2" ? "rank-l2" : ""
                            }`}
                          >
                            {row.rank}
                          </span>
                        </td>
                        <td>
                          <div className="cell-primary">{row.supplier}</div>
                          <div className="cell-secondary">{row.carrier}</div>
                        </td>
                        <td className="num">{row.freight}</td>
                        <td className="num">{row.local}</td>
                        <td className="num">
                          <strong>{row.bestBid}</strong>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <ul className="activity-list">
                {ACTIVITY_ROWS.map((item) => {
                  const Icon =
                    item.type === "extended" ? Clock : item.type === "l1" ? Award : TrendingDown;
                  return (
                    <li key={item.id} className="activity-item">
                      <div className={`activity-icon ${item.type}`}>
                        <Icon size={14} />
                      </div>
                      <div className="activity-content">
                        <div className="activity-time">{item.time}</div>
                        <div className="activity-text">{item.text}</div>
                        {item.change && (
                          <div className="activity-change tabular">{item.change}</div>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <aside className="panel">
            <div className="panel-header">
              <h3 className="panel-title">Closing Window Summary</h3>
              <span className="lp-sample-tag">Sample</span>
            </div>
            <div className="panel-body">
              <div className="lp-preview-stats">
                <div className="lp-stat-box accent">
                  <div className="lp-metric-label">Lowest Bid (L1)</div>
                  <div className="lp-stat-num">₹18,500</div>
                </div>
                <div className="lp-stat-box">
                  <div className="lp-metric-label">Remaining Time</div>
                  <div className="lp-stat-num">00:07:42</div>
                </div>
              </div>

              <div className="lp-timeline-bar">
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    fontSize: 12,
                    fontWeight: 600,
                  }}
                >
                  <span>Extension Timeline</span>
                  <span style={{ color: "var(--warning-text)" }}>+5m Extended</span>
                </div>
                <div className="lp-timeline-track" aria-hidden="true">
                  <div className="lp-timeline-fill" />
                  <div className="lp-timeline-ext" />
                </div>
                <div className="lp-timeline-labels">
                  <span>Initial 11:00</span>
                  <span>Current 11:05</span>
                  <span>Forced 11:30</span>
                </div>
              </div>

              <div style={{ marginTop: 16 }}>
                <div className="meta-item-label" style={{ marginBottom: 8 }}>
                  Recent Extension Event
                </div>
                <div className="alert alert-warning" style={{ marginBottom: 0 }}>
                  <Clock size={16} style={{ flexShrink: 0, marginTop: 1 }} />
                  <span>
                    <strong>L1 changed</strong> inside the final 10-minute window. Current close
                    moved from <strong>11:00</strong> to <strong>11:05 UTC</strong> (capped at{" "}
                    <strong>11:30</strong>).
                  </span>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
