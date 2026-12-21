import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, Gavel, PlusCircle, RefreshCw, Search } from "lucide-react";
import StatusBadge from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";
import { extractApiError, rfqApi } from "../services/api";
import { formatCurrency, formatDateTime, TRIGGER_TYPE_META } from "../utils/format";

export default function AuctionListingPage() {
  const { user } = useAuth();
  const [auctions, setAuctions] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sortBy, setSortBy] = useState("close_asc");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchAuctions = useCallback(async () => {
    setError("");
    try {
      const params = { sort_by: sortBy };
      if (search.trim()) params.search = search.trim();
      if (statusFilter) params.status = statusFilter;
      const res = await rfqApi.list(params);
      setAuctions(res.data);
    } catch (err) {
      setError(extractApiError(err, "Failed to load auctions."));
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, sortBy]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchAuctions();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchAuctions]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">British Auctions</h1>
          <p className="page-subtitle">
            Browse active, scheduled, and completed RFQ reverse auctions.
          </p>
        </div>
        <div className="toolbar">
          <button type="button" className="btn btn-secondary" onClick={fetchAuctions}>
            <RefreshCw size={15} />
            <span>Refresh</span>
          </button>
          {user?.role === "buyer" && (
            <Link to="/rfqs/new" className="btn btn-primary">
              <PlusCircle size={16} />
              <span>Create RFQ</span>
            </Link>
          )}
        </div>
      </div>

      {error && (
        <div className="alert alert-error">
          <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>{error}</span>
        </div>
      )}

      <section className="panel">
        <div className="panel-header">
          <div className="toolbar" style={{ width: "100%" }}>
            <div className="search-input-wrap">
              <Search size={15} />
              <input
                type="text"
                className="input"
                placeholder="Search by RFQ name or reference ID..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search auctions"
              />
            </div>

            <select
              className="select"
              style={{ width: "auto", minWidth: 160 }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by status"
            >
              <option value="">All statuses</option>
              <option value="Active">Active</option>
              <option value="Scheduled">Scheduled</option>
              <option value="Closed">Closed</option>
              <option value="Force Closed">Force Closed</option>
            </select>

            <select
              className="select"
              style={{ width: "auto", minWidth: 190 }}
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort auctions"
            >
              <option value="close_asc">Closing soonest</option>
              <option value="close_desc">Closing latest</option>
              <option value="lowest_bid_asc">Lowest bid (low to high)</option>
              <option value="lowest_bid_desc">Lowest bid (high to low)</option>
              <option value="newest">Recently created</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="loading-state">
            <div className="spinner" />
            <span>Loading auctions...</span>
          </div>
        ) : auctions.length === 0 ? (
          <div className="empty-state">
            <Gavel size={28} />
            <h3>No matching auctions found</h3>
            <p>
              {search || statusFilter
                ? "Try clearing your search or status filter."
                : user?.role === "buyer"
                  ? "Publish your first RFQ to launch a British Auction."
                  : "There are no auctions published yet. Check back soon."}
            </p>
            {user?.role === "buyer" && !search && !statusFilter && (
              <Link to="/rfqs/new" className="btn btn-primary btn-sm" style={{ marginTop: 6 }}>
                <PlusCircle size={15} />
                <span>Create RFQ</span>
              </Link>
            )}
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>RFQ Name &amp; Reference</th>
                  <th>Status</th>
                  <th className="num">Current Lowest Bid</th>
                  <th>Current Close Time</th>
                  <th>Forced Close Time</th>
                  <th>Trigger</th>
                  <th className="num">Action</th>
                </tr>
              </thead>
              <tbody>
                {auctions.map((auction) => (
                  <tr key={auction.id}>
                    <td>
                      <div className="cell-primary">
                        <Link to={`/auctions/${auction.id}`} style={{ color: "inherit" }}>
                          {auction.rfq_name}
                        </Link>
                      </div>
                      <div className="cell-secondary mono">
                        {auction.reference_id} · {auction.supplier_count} supplier
                        {auction.supplier_count === 1 ? "" : "s"} · {auction.bid_count} bid
                        {auction.bid_count === 1 ? "" : "s"}
                      </div>
                    </td>
                    <td>
                      <StatusBadge status={auction.status} />
                    </td>
                    <td className="num">
                      <strong>{formatCurrency(auction.current_lowest_bid)}</strong>
                    </td>
                    <td className="tabular">
                      <div>{formatDateTime(auction.current_bid_close_at)}</div>
                      {auction.extension_count > 0 && (
                        <div className="cell-secondary" style={{ color: "#92400e" }}>
                          Extended {auction.extension_count}×
                        </div>
                      )}
                    </td>
                    <td className="tabular">{formatDateTime(auction.forced_bid_close_at)}</td>
                    <td>
                      {TRIGGER_TYPE_META[auction.extension_trigger_type]?.label ||
                        auction.extension_trigger_type}
                    </td>
                    <td className="num">
                      <Link to={`/auctions/${auction.id}`} className="btn btn-secondary btn-sm">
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
    </div>
  );
}
