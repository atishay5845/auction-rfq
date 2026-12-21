import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  Award,
  CheckCircle2,
  Clock,
  Gavel,
  RefreshCw,
  Send,
  TrendingDown,
} from "lucide-react";
import StatusBadge from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";
import { useCountdown } from "../hooks/useCountdown";
import { extractApiError, rfqApi } from "../services/api";
import {
  formatCurrency,
  formatDateOnly,
  formatDateTime,
  formatRemaining,
  formatTimeOnly,
  TRIGGER_TYPE_META,
} from "../utils/format";

function getActivityIconMeta(eventType) {
  switch (eventType) {
    case "auction_extended":
    case "auction_force_close_reached":
      return { className: "extended", icon: Clock };
    case "l1_changed":
      return { className: "l1", icon: Award };
    case "bid_submitted":
      return { className: "bid", icon: TrendingDown };
    default:
      return { className: "", icon: Gavel };
  }
}

export default function AuctionDetailsPage() {
  const { rfqId } = useParams();
  const location = useLocation();
  const { user } = useAuth();

  const [rfq, setRfq] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [bids, setBids] = useState([]);
  const [activities, setActivities] = useState([]);
  const [activeTab, setActiveTab] = useState("leaderboard");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [flashMessage, setFlashMessage] = useState(location.state?.bidFeedback || null);

  const loadAuctionData = useCallback(
    async (silent = false) => {
      if (silent) setRefreshing(true);
      try {
        const [rfqRes, lbRes, bidsRes, actRes] = await Promise.all([
          rfqApi.get(rfqId),
          rfqApi.getLeaderboard(rfqId),
          rfqApi.getBids(rfqId),
          rfqApi.getActivity(rfqId),
        ]);
        setRfq(rfqRes.data);
        setLeaderboard(lbRes.data);
        setBids(bidsRes.data);
        setActivities(actRes.data);
        setError("");
      } catch (err) {
        setError(extractApiError(err, "Unable to load auction details."));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [rfqId]
  );

  useEffect(() => {
    loadAuctionData(false);
    // Lightweight REST polling every 8 seconds keeps rankings and extensions live
    const interval = setInterval(() => {
      loadAuctionData(true);
    }, 8000);
    return () => clearInterval(interval);
  }, [loadAuctionData]);

  const countdownTarget =
    rfq?.status === "Scheduled" ? rfq.bid_start_at : rfq?.current_bid_close_at;
  const { remainingMs, isInTriggerWindow } = useCountdown(
    countdownTarget,
    rfq?.server_time,
    rfq?.trigger_window_minutes || 0,
    rfq?.status || ""
  );

  if (loading) {
    return (
      <div className="loading-state">
        <div className="spinner" />
        <span>Loading auction details...</span>
      </div>
    );
  }

  if (error && !rfq) {
    return (
      <div>
        <Link to="/auctions" className="btn btn-ghost btn-sm" style={{ marginBottom: 12 }}>
          <ArrowLeft size={15} />
          <span>Back to auctions</span>
        </Link>
        <div className="alert alert-error">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      </div>
    );
  }

  const triggerMeta = TRIGGER_TYPE_META[rfq.extension_trigger_type];

  return (
    <div>
      <div className="page-header">
        <div>
          <Link
            to="/auctions"
            className="btn btn-ghost btn-sm"
            style={{ marginBottom: 6, paddingLeft: 0 }}
          >
            <ArrowLeft size={15} />
            <span>Back to auctions</span>
          </Link>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <h1 className="page-title">{rfq.rfq_name}</h1>
            <StatusBadge status={rfq.status} />
          </div>
          <p className="page-subtitle mono">
            {rfq.reference_id} · Buyer: {rfq.buyer_name} · Service date:{" "}
            {formatDateOnly(rfq.pickup_service_date)}
          </p>
        </div>

        <div className="toolbar">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => loadAuctionData(true)}
            disabled={refreshing}
          >
            <RefreshCw size={15} />
            <span>{refreshing ? "Refreshing..." : "Refresh"}</span>
          </button>

          {user?.role === "supplier" && rfq.status === "Active" && (
            <Link to={`/auctions/${rfq.id}/bid`} className="btn btn-primary">
              <Send size={15} />
              <span>{rfq.user_best_bid ? "Submit lower bid" : "Submit quotation"}</span>
            </Link>
          )}
        </div>
      </div>

      {flashMessage && (
        <div className="alert alert-success" role="status">
          <CheckCircle2 size={17} style={{ flexShrink: 0, marginTop: 1 }} />
          <div style={{ flex: 1 }}>
            <strong>
              Quotation accepted — you are now ranked {flashMessage.new_rank}.
            </strong>
            <div style={{ marginTop: 2 }}>
              {flashMessage.extended
                ? flashMessage.extension_reason
                : "No auction extension was triggered by this submission."}
            </div>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setFlashMessage(null)}
          >
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div className="alert alert-error">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {/* Countdown Strip */}
      <div className={`countdown-box ${isInTriggerWindow ? "in-window" : ""}`}>
        <div>
          <div className="countdown-label">
            {rfq.status === "Scheduled"
              ? "Opens in"
              : rfq.status === "Active"
                ? isInTriggerWindow
                  ? `Final ${rfq.trigger_window_minutes}m trigger window active`
                  : "Time remaining until current close"
                : rfq.status === "Force Closed"
                  ? "Auction force closed"
                  : "Auction closed"}
          </div>
          <div className="countdown-value">
            {rfq.status === "Closed" || rfq.status === "Force Closed"
              ? rfq.status
              : formatRemaining(remainingMs)}
          </div>
        </div>

        <div style={{ display: "flex", gap: 28, flexWrap: "wrap" }}>
          <div>
            <div className="meta-item-label">Current Lowest Bid (L1)</div>
            <div className="meta-item-value tabular" style={{ fontSize: 18 }}>
              {formatCurrency(rfq.current_lowest_bid)}
            </div>
          </div>
          <div>
            <div className="meta-item-label">Current Bid Close</div>
            <div className="meta-item-value tabular">{formatDateTime(rfq.current_bid_close_at)}</div>
          </div>
          <div>
            <div className="meta-item-label">Forced Bid Close</div>
            <div className="meta-item-value tabular">{formatDateTime(rfq.forced_bid_close_at)}</div>
          </div>
          <div>
            <div className="meta-item-label">Extensions</div>
            <div className="meta-item-value tabular">{rfq.extension_count}</div>
          </div>
        </div>
      </div>

      {/* Main 2-column grid */}
      <div className="detail-grid">
        <div className="detail-stack">
          {/* RFQ Config Panel */}
          <section className="panel">
            <div className="panel-header">
              <h2 className="panel-title">Auction Schedule &amp; Extension Rules</h2>
            </div>
            <div className="panel-body">
              <div className="meta-grid">
                <div>
                  <div className="meta-item-label">Bid Start Time</div>
                  <div className="meta-item-value tabular">{formatDateTime(rfq.bid_start_at)}</div>
                </div>
                <div>
                  <div className="meta-item-label">Initial Close Time</div>
                  <div className="meta-item-value tabular">
                    {formatDateTime(rfq.initial_bid_close_at)}
                  </div>
                </div>
                <div>
                  <div className="meta-item-label">Forced Close Limit</div>
                  <div className="meta-item-value tabular">
                    {formatDateTime(rfq.forced_bid_close_at)}
                  </div>
                </div>
                <div>
                  <div className="meta-item-label">Trigger Window (X)</div>
                  <div className="meta-item-value tabular">
                    {rfq.trigger_window_minutes} minutes
                  </div>
                </div>
                <div>
                  <div className="meta-item-label">Extension Duration (Y)</div>
                  <div className="meta-item-value tabular">
                    +{rfq.extension_duration_minutes} minutes
                  </div>
                </div>
                <div>
                  <div className="meta-item-label">Extension Trigger</div>
                  <div className="meta-item-value">
                    {triggerMeta?.title || rfq.extension_trigger_type}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Leaderboard & Bid History Panel */}
          <section className="panel">
            <div className="tabs">
              <button
                type="button"
                className={`tab-btn ${activeTab === "leaderboard" ? "active" : ""}`}
                onClick={() => setActiveTab("leaderboard")}
              >
                Supplier Leaderboard ({leaderboard.length})
              </button>
              <button
                type="button"
                className={`tab-btn ${activeTab === "bids" ? "active" : ""}`}
                onClick={() => setActiveTab("bids")}
              >
                All Accepted Bids ({bids.length})
              </button>
            </div>

            {activeTab === "leaderboard" ? (
              leaderboard.length === 0 ? (
                <div className="empty-state">
                  <TrendingDown size={26} />
                  <h3>No bids submitted yet</h3>
                  <p>Rankings (L1, L2, L3) will appear as soon as suppliers submit quotations.</p>
                </div>
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Rank</th>
                        <th>Supplier / Carrier</th>
                        <th className="num">Freight</th>
                        <th className="num">Origin</th>
                        <th className="num">Dest.</th>
                        <th className="num">Best Total Bid</th>
                        <th>Transit / Validity</th>
                      </tr>
                    </thead>
                    <tbody>
                      {leaderboard.map((entry) => {
                        const isMine = user?.id === entry.supplier_id;
                        return (
                          <tr
                            key={entry.bid_id}
                            className={entry.rank === "L1" ? "row-highlight" : ""}
                          >
                            <td>
                              <span
                                className={`rank-badge ${
                                  entry.rank === "L1"
                                    ? "rank-l1"
                                    : entry.rank === "L2"
                                      ? "rank-l2"
                                      : ""
                                }`}
                              >
                                {entry.rank}
                              </span>
                            </td>
                            <td>
                              <div className="cell-primary">
                                {entry.supplier_name}
                                {isMine && (
                                  <span
                                    style={{
                                      marginLeft: 6,
                                      fontSize: 11,
                                      color: "#1d4ed8",
                                      fontWeight: 600,
                                    }}
                                  >
                                    (You)
                                  </span>
                                )}
                              </div>
                              <div className="cell-secondary">
                                {entry.carrier_name}
                                {entry.supplier_company ? ` · ${entry.supplier_company}` : ""}
                              </div>
                            </td>
                            <td className="num">{formatCurrency(entry.freight_charges)}</td>
                            <td className="num">{formatCurrency(entry.origin_charges)}</td>
                            <td className="num">{formatCurrency(entry.destination_charges)}</td>
                            <td className="num">
                              <strong>{formatCurrency(entry.total_bid_amount)}</strong>
                            </td>
                            <td>
                              <div className="tabular">{entry.transit_time_days} days</div>
                              <div className="cell-secondary">
                                Valid till {formatDateOnly(entry.quote_validity)}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )
            ) : bids.length === 0 ? (
              <div className="empty-state">
                <p>No accepted bid records exist for this auction yet.</p>
              </div>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Supplier &amp; Carrier</th>
                      <th className="num">Freight</th>
                      <th className="num">Origin</th>
                      <th className="num">Dest.</th>
                      <th className="num">Total Bid</th>
                      <th>Submitted</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bids.map((bid) => (
                      <tr key={bid.id}>
                        <td>
                          <div className="cell-primary">{bid.supplier_name}</div>
                          <div className="cell-secondary">{bid.carrier_name}</div>
                        </td>
                        <td className="num">{formatCurrency(bid.freight_charges)}</td>
                        <td className="num">{formatCurrency(bid.origin_charges)}</td>
                        <td className="num">{formatCurrency(bid.destination_charges)}</td>
                        <td className="num">
                          <strong>{formatCurrency(bid.total_bid_amount)}</strong>
                        </td>
                        <td className="tabular">{formatTimeOnly(bid.submitted_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        {/* Chronological Activity Log */}
        <aside className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Activity Log</h2>
              <p className="panel-subtitle">Live database record of bids and extensions</p>
            </div>
          </div>

          {activities.length === 0 ? (
            <div className="empty-state">
              <p>No events recorded yet.</p>
            </div>
          ) : (
            <ul className="activity-list">
              {activities.map((item) => {
                const { className, icon: Icon } = getActivityIconMeta(item.event_type);
                return (
                  <li key={item.id} className="activity-item">
                    <div className={`activity-icon ${className}`}>
                      <Icon size={14} />
                    </div>
                    <div className="activity-content">
                      <div className="activity-time">{formatTimeOnly(item.created_at)}</div>
                      <div className="activity-text">{item.description}</div>
                      {item.event_type === "auction_extended" &&
                        item.previous_close_time &&
                        item.new_close_time && (
                          <div className="activity-change tabular">
                            {formatTimeOnly(item.previous_close_time)} →{" "}
                            {formatTimeOnly(item.new_close_time)}
                          </div>
                        )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>
      </div>
    </div>
  );
}
