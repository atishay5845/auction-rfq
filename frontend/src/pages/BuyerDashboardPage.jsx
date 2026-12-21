import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  AlertCircle,
  Clock,
  Gavel,
  PlusCircle,
  TrendingDown,
} from "lucide-react";
import StatusBadge from "../components/StatusBadge";
import { dashboardApi, extractApiError } from "../services/api";
import { formatCurrency, formatDateTime, TRIGGER_TYPE_META } from "../utils/format";

export default function BuyerDashboardPage() {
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
        if (active) setError(extractApiError(err, "Failed to load dashboard summary."));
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
        <span>Loading buyer overview...</span>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Buyer Dashboard</h1>
          <p className="page-subtitle">
            Monitor your British Auctions, supplier participation, and automatic extensions.
          </p>
        </div>
        <div className="toolbar">
          <Link to="/auctions" className="btn btn-secondary">
            View all auctions
          </Link>
          <Link to="/rfqs/new" className="btn btn-primary">
            <PlusCircle size={16} />
            <span>Create RFQ</span>
          </Link>
        </div>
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
                <span>Active auctions</span>
                <Activity size={15} color="#065f46" />
              </div>
              <div className="kpi-value tabular">{summary.active_auctions}</div>
              <div className="kpi-meta">{summary.scheduled_auctions} scheduled upcoming</div>
            </div>

            <div className="kpi-card">
              <div className="kpi-label">
                <span>Total auctions</span>
                <Gavel size={15} color="#1d4ed8" />
              </div>
              <div className="kpi-value tabular">{summary.total_auctions}</div>
              <div className="kpi-meta">
                {summary.closed_auctions} closed · {summary.force_closed_auctions} force closed
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-label">
                <span>Accepted bids</span>
                <TrendingDown size={15} color="#475569" />
              </div>
              <div className="kpi-value tabular">{summary.total_bids_count}</div>
              <div className="kpi-meta">
                Lowest active: {formatCurrency(summary.lowest_active_bid)}
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-label">
                <span>Time extensions</span>
                <Clock size={15} color="#92400e" />
              </div>
              <div className="kpi-value tabular">{summary.total_extensions_count}</div>
              <div className="kpi-meta">Triggered inside closing windows</div>
            </div>
          </div>

          <section className="panel">
            <div className="panel-header">
              <div>
                <h2 className="panel-title">Your RFQs &amp; Auctions</h2>
                <p className="panel-subtitle">
                  Active auctions are listed first, ordered by soonest closing time.
                </p>
              </div>
              <Link to="/auctions" className="btn btn-ghost btn-sm">
                Browse all
              </Link>
            </div>

            {summary.recent_auctions.length === 0 ? (
              <div className="empty-state">
                <Gavel size={28} />
                <h3>No RFQs created yet</h3>
                <p>
                  Create your first British Auction RFQ to start receiving competitive supplier
                  quotations.
                </p>
                <Link to="/rfqs/new" className="btn btn-primary btn-sm" style={{ marginTop: 6 }}>
                  <PlusCircle size={15} />
                  <span>Create first RFQ</span>
                </Link>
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
                      <th className="num">Bids</th>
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
                          <div>
                            {TRIGGER_TYPE_META[item.extension_trigger_type]?.label ||
                              item.extension_trigger_type}
                          </div>
                          <div className="cell-secondary">
                            {item.trigger_window_minutes}m window · +{item.extension_duration_minutes}m
                            {item.extension_count > 0 ? ` (${item.extension_count} ext)` : ""}
                          </div>
                        </td>
                        <td className="num">
                          <strong>{formatCurrency(item.current_lowest_bid)}</strong>
                        </td>
                        <td className="num">{item.bid_count}</td>
                        <td className="tabular">{formatDateTime(item.current_bid_close_at)}</td>
                        <td className="num">
                          <Link to={`/auctions/${item.id}`} className="btn btn-secondary btn-sm">
                            Details
                          </Link>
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
