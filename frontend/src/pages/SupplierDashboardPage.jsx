import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  AlertCircle,
  Award,
  Gavel,
  Send,
} from "lucide-react";
import StatusBadge from "../components/StatusBadge";
import { dashboardApi, extractApiError } from "../services/api";
import { formatCurrency, formatDateTime, TRIGGER_TYPE_META } from "../utils/format";

export default function SupplierDashboardPage() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await dashboardApi.summary();
        if (active) setSummary(res.data);
      } catch (err) {
        if (active) setError(extractApiError(err, "Failed to load supplier overview."));
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="loading-state">
        <div className="spinner" />
        <span>Loading supplier overview...</span>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Supplier Dashboard</h1>
          <p className="page-subtitle">
            Track live reverse auctions, monitor your L1 standings, and improve quotations.
          </p>
        </div>
        <Link to="/auctions" className="btn btn-primary">
          <Gavel size={16} />
          <span>Browse open auctions</span>
        </Link>
      </div>

      {error && (
        <div className="alert alert-error">
          <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>{error}</span>
        </div>
      )}

      {summary && (
        <>
          <div className="kpi-grid">
            <div className="kpi-card">
              <div className="kpi-label">
                <span>Live auctions</span>
                <Activity size={15} color="#065f46" />
              </div>
              <div className="kpi-value tabular">{summary.active_auctions}</div>
              <div className="kpi-meta">{summary.scheduled_auctions} opening soon</div>
            </div>

            <div className="kpi-card">
              <div className="kpi-label">
                <span>Leading (L1)</span>
                <Award size={15} color="#065f46" />
              </div>
              <div className="kpi-value tabular">{summary.l1_positions_count}</div>
              <div className="kpi-meta">Current lowest-priced rankings</div>
            </div>

            <div className="kpi-card">
              <div className="kpi-label">
                <span>Participating RFQs</span>
                <Gavel size={15} color="#1d4ed8" />
              </div>
              <div className="kpi-value tabular">{summary.my_participating_auctions_count}</div>
              <div className="kpi-meta">Out of {summary.total_auctions} total auctions</div>
            </div>

            <div className="kpi-card">
              <div className="kpi-label">
                <span>My submitted bids</span>
                <Send size={15} color="#475569" />
              </div>
              <div className="kpi-value tabular">{summary.my_bids_count}</div>
              <div className="kpi-meta">Immutable bid history records</div>
            </div>
          </div>

          <section className="panel">
            <div className="panel-header">
              <div>
                <h2 className="panel-title">Available Auctions</h2>
                <p className="panel-subtitle">
                  Each new bid you submit must be strictly lower than your previous best bid.
                </p>
              </div>
              <Link to="/auctions" className="btn btn-ghost btn-sm">
                View all
              </Link>
            </div>

            {summary.recent_auctions.length === 0 ? (
              <div className="empty-state">
                <Gavel size={28} />
                <h3>No auctions available</h3>
                <p>When a buyer publishes an RFQ, it will appear here for bidding.</p>
              </div>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>RFQ</th>
                      <th>Status</th>
                      <th>Trigger Rule</th>
                      <th className="num">Lowest Bid</th>
                      <th>Current Close</th>
                      <th className="num">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.recent_auctions.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <div className="cell-primary">{item.rfq_name}</div>
                          <div className="cell-secondary mono">{item.reference_id}</div>
                        </td>
                        <td>
                          <StatusBadge status={item.status} />
                        </td>
                        <td>
                          {TRIGGER_TYPE_META[item.extension_trigger_type]?.label ||
                            item.extension_trigger_type}
                        </td>
                        <td className="num">
                          <strong>{formatCurrency(item.current_lowest_bid)}</strong>
                        </td>
                        <td className="tabular">{formatDateTime(item.current_bid_close_at)}</td>
                        <td className="num">
                          <div className="toolbar" style={{ justifyContent: "flex-end" }}>
                            <Link to={`/auctions/${item.id}`} className="btn btn-secondary btn-sm">
                              View
                            </Link>
                            {item.status === "Active" && (
                              <Link
                                to={`/auctions/${item.id}/bid`}
                                className="btn btn-primary btn-sm"
                              >
                                Bid
                              </Link>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
