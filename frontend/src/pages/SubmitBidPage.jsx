import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AlertCircle, ArrowLeft, Info } from "lucide-react";
import StatusBadge from "../components/StatusBadge";
import { extractApiError, rfqApi } from "../services/api";
import { formatCurrency, formatDateTime } from "../utils/format";

function getDefaultValidity() {
  const date = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  return date.toISOString().slice(0, 10);
}

export default function SubmitBidPage() {
  const { rfqId } = useParams();
  const navigate = useNavigate();

  const [rfq, setRfq] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const [form, setForm] = useState({
    carrier_name: "",
    freight_charges: "",
    origin_charges: "0",
    destination_charges: "0",
    transit_time_days: "",
    quote_validity: getDefaultValidity(),
  });

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await rfqApi.get(rfqId);
        if (active) setRfq(res.data);
      } catch (err) {
        if (active) setError(extractApiError(err, "Unable to load auction details."));
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [rfqId]);

  const parsedAmounts = useMemo(() => {
    const freight = Number(form.freight_charges || 0);
    const origin = Number(form.origin_charges || 0);
    const dest = Number(form.destination_charges || 0);
    const valid =
      !Number.isNaN(freight) && !Number.isNaN(origin) && !Number.isNaN(dest);
    return {
      freight: Number.isNaN(freight) ? 0 : freight,
      origin: Number.isNaN(origin) ? 0 : origin,
      dest: Number.isNaN(dest) ? 0 : dest,
      total: valid ? freight + origin + dest : 0,
    };
  }, [form.freight_charges, form.origin_charges, form.destination_charges]);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    setError("");
  };

  const validate = () => {
    const errors = {};
    if (!form.carrier_name.trim()) errors.carrier_name = "Carrier name is required.";

    for (const key of ["freight_charges", "origin_charges", "destination_charges"]) {
      const raw = form[key];
      const num = Number(raw);
      if (raw === "" || Number.isNaN(num) || num < 0) {
        errors[key] = "Enter a valid non-negative amount.";
      }
    }

    const transit = Number(form.transit_time_days);
    if (!Number.isInteger(transit) || transit <= 0) {
      errors.transit_time_days = "Transit time must be a positive number of days.";
    }

    if (!form.quote_validity) {
      errors.quote_validity = "Quote validity date is required.";
    }

    if (
      rfq?.user_best_bid !== null &&
      rfq?.user_best_bid !== undefined &&
      parsedAmounts.total >= Number(rfq.user_best_bid)
    ) {
      errors.freight_charges = `Your new total (${formatCurrency(
        parsedAmounts.total
      )}) must be strictly lower than your previous best (${formatCurrency(rfq.user_best_bid)}).`;
    }

    return errors;
  };

  const handlePreSubmit = (e) => {
    e.preventDefault();
    setError("");
    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    setConfirmOpen(true);
  };

  const handleConfirmedSubmit = async () => {
    setSubmitting(true);
    setError("");
    try {
      const payload = {
        carrier_name: form.carrier_name.trim(),
        freight_charges: Number(form.freight_charges).toFixed(2),
        origin_charges: Number(form.origin_charges).toFixed(2),
        destination_charges: Number(form.destination_charges).toFixed(2),
        transit_time_days: Number(form.transit_time_days),
        quote_validity: form.quote_validity,
      };
      const res = await rfqApi.submitBid(rfqId, payload);
      navigate(`/auctions/${rfqId}`, { state: { bidFeedback: res.data } });
    } catch (err) {
      setConfirmOpen(false);
      setError(extractApiError(err, "Failed to submit quotation."));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-state">
        <div className="spinner" />
        <span>Loading RFQ for quotation...</span>
      </div>
    );
  }

  if (!rfq) {
    return (
      <div>
        <Link to="/auctions" className="btn btn-ghost btn-sm" style={{ marginBottom: 12 }}>
          <ArrowLeft size={15} />
          <span>Back to auctions</span>
        </Link>
        <div className="alert alert-error">
          <AlertCircle size={16} />
          <span>{error || "Auction not found."}</span>
        </div>
      </div>
    );
  }

  const biddingAllowed = rfq.status === "Active";

  return (
    <div>
      <div className="page-header">
        <div>
          <Link
            to={`/auctions/${rfq.id}`}
            className="btn btn-ghost btn-sm"
            style={{ marginBottom: 6, paddingLeft: 0 }}
          >
            <ArrowLeft size={15} />
            <span>Back to auction details</span>
          </Link>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <h1 className="page-title">Submit Quotation</h1>
            <StatusBadge status={rfq.status} />
          </div>
          <p className="page-subtitle">
            {rfq.rfq_name} (<span className="mono">{rfq.reference_id}</span>)
          </p>
        </div>
      </div>

      {!biddingAllowed && (
        <div className="alert alert-warning">
          <Info size={16} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>
            This auction is currently <strong>{rfq.status}</strong>. Bids can only be submitted
            while the auction is Active.
          </span>
        </div>
      )}

      {error && (
        <div className="alert alert-error" role="alert">
          <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>{error}</span>
        </div>
      )}

      <div className="quote-layout">
        <form className="panel" onSubmit={handlePreSubmit} noValidate>
          <div className="panel-header">
            <h2 className="panel-title">Quotation Breakdown</h2>
            <span className="cell-secondary">Accepted bids cannot be edited later</span>
          </div>
          <div className="panel-body">
            <div className="form-grid">
              <div className="form-group span-2">
                <label className="label" htmlFor="carrier_name">
                  Carrier Name <span className="required-mark">*</span>
                </label>
                <input
                  id="carrier_name"
                  type="text"
                  className={`input ${fieldErrors.carrier_name ? "error" : ""}`}
                  placeholder="e.g. Maersk Line, Hapag-Lloyd, MSC"
                  value={form.carrier_name}
                  onChange={handleChange("carrier_name")}
                  disabled={!biddingAllowed}
                />
                {fieldErrors.carrier_name && (
                  <span className="field-error">{fieldErrors.carrier_name}</span>
                )}
              </div>

              <div className="form-group">
                <label className="label" htmlFor="freight_charges">
                  Freight Charges (INR) <span className="required-mark">*</span>
                </label>
                <input
                  id="freight_charges"
                  type="number"
                  min="0"
                  step="0.01"
                  className={`input tabular ${fieldErrors.freight_charges ? "error" : ""}`}
                  placeholder="0.00"
                  value={form.freight_charges}
                  onChange={handleChange("freight_charges")}
                  disabled={!biddingAllowed}
                />
                {fieldErrors.freight_charges && (
                  <span className="field-error">{fieldErrors.freight_charges}</span>
                )}
              </div>

              <div className="form-group">
                <label className="label" htmlFor="origin_charges">
                  Origin Charges (INR) <span className="required-mark">*</span>
                </label>
                <input
                  id="origin_charges"
                  type="number"
                  min="0"
                  step="0.01"
                  className={`input tabular ${fieldErrors.origin_charges ? "error" : ""}`}
                  placeholder="0.00"
                  value={form.origin_charges}
                  onChange={handleChange("origin_charges")}
                  disabled={!biddingAllowed}
                />
                {fieldErrors.origin_charges && (
                  <span className="field-error">{fieldErrors.origin_charges}</span>
                )}
              </div>

              <div className="form-group">
                <label className="label" htmlFor="destination_charges">
                  Destination Charges (INR) <span className="required-mark">*</span>
                </label>
                <input
                  id="destination_charges"
                  type="number"
                  min="0"
                  step="0.01"
                  className={`input tabular ${fieldErrors.destination_charges ? "error" : ""}`}
                  placeholder="0.00"
                  value={form.destination_charges}
                  onChange={handleChange("destination_charges")}
                  disabled={!biddingAllowed}
                />
                {fieldErrors.destination_charges && (
                  <span className="field-error">{fieldErrors.destination_charges}</span>
                )}
              </div>

              <div className="form-group">
                <label className="label" htmlFor="transit_time_days">
                  Transit Time (Days) <span className="required-mark">*</span>
                </label>
                <input
                  id="transit_time_days"
                  type="number"
                  min="1"
                  step="1"
                  className={`input tabular ${fieldErrors.transit_time_days ? "error" : ""}`}
                  placeholder="e.g. 18"
                  value={form.transit_time_days}
                  onChange={handleChange("transit_time_days")}
                  disabled={!biddingAllowed}
                />
                {fieldErrors.transit_time_days && (
                  <span className="field-error">{fieldErrors.transit_time_days}</span>
                )}
              </div>

              <div className="form-group span-2">
                <label className="label" htmlFor="quote_validity">
                  Validity of Quote <span className="required-mark">*</span>
                </label>
                <input
                  id="quote_validity"
                  type="date"
                  className={`input ${fieldErrors.quote_validity ? "error" : ""}`}
                  value={form.quote_validity}
                  onChange={handleChange("quote_validity")}
                  disabled={!biddingAllowed}
                />
                {fieldErrors.quote_validity && (
                  <span className="field-error">{fieldErrors.quote_validity}</span>
                )}
              </div>
            </div>

            <div className="form-actions">
              <Link to={`/auctions/${rfq.id}`} className="btn btn-secondary">
                Cancel
              </Link>
              <button type="submit" className="btn btn-primary" disabled={!biddingAllowed}>
                Review &amp; Submit Quote
              </button>
            </div>
          </div>
        </form>

        {/* Live Total Summary Sidebar */}
        <aside className="panel">
          <div className="panel-header">
            <h2 className="panel-title">Total Bid Preview</h2>
          </div>
          <div className="panel-body">
            <div className="total-summary-row">
              <span>Freight Charges</span>
              <span className="tabular">{formatCurrency(parsedAmounts.freight)}</span>
            </div>
            <div className="total-summary-row">
              <span>Origin Charges</span>
              <span className="tabular">{formatCurrency(parsedAmounts.origin)}</span>
            </div>
            <div className="total-summary-row">
              <span>Destination Charges</span>
              <span className="tabular">{formatCurrency(parsedAmounts.dest)}</span>
            </div>
            <div className="total-summary-grand">
              <span>Total Bid</span>
              <span>{formatCurrency(parsedAmounts.total)}</span>
            </div>

            <hr className="form-divider" />

            <div className="total-summary-row">
              <span>Current Lowest Bid (L1)</span>
              <strong className="tabular">{formatCurrency(rfq.current_lowest_bid)}</strong>
            </div>
            <div className="total-summary-row">
              <span>Your Previous Best</span>
              <strong className="tabular">{formatCurrency(rfq.user_best_bid)}</strong>
            </div>
            <div className="total-summary-row">
              <span>Current Close Time</span>
              <span className="tabular">{formatDateTime(rfq.current_bid_close_at)}</span>
            </div>
          </div>
        </aside>
      </div>

      {/* Confirmation Modal */}
      {confirmOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <h3 className="modal-title">Confirm Quotation Submission</h3>
            <p className="modal-desc">
              Accepted bids are stored permanently as historical records and cannot be edited or
              deleted.
            </p>
            <div className="total-summary-row">
              <span>Carrier</span>
              <strong>{form.carrier_name.trim()}</strong>
            </div>
            <div className="total-summary-row">
              <span>Total Bid Amount</span>
              <strong className="tabular" style={{ color: "#1d4ed8", fontSize: 16 }}>
                {formatCurrency(parsedAmounts.total)}
              </strong>
            </div>
            <div className="total-summary-row">
              <span>Transit Time</span>
              <span>{form.transit_time_days} days</span>
            </div>
            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setConfirmOpen(false)}
                disabled={submitting}
              >
                Go back
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleConfirmedSubmit}
                disabled={submitting}
              >
                {submitting ? "Submitting..." : "Confirm & Submit"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
