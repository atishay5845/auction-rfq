import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, ArrowLeft } from "lucide-react";
import { extractApiError, rfqApi } from "../services/api";
import { toLocalDateTimeInput, TRIGGER_TYPE_META } from "../utils/format";

function getInitialDefaults() {
  const now = new Date();
  const start = new Date(now.getTime() + 5 * 60 * 1000);
  const close = new Date(now.getTime() + 65 * 60 * 1000);
  const forced = new Date(now.getTime() + 95 * 60 * 1000);
  const pickup = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  return {
    rfq_name: "",
    reference_id: "",
    pickup_service_date: pickup.toISOString().slice(0, 10),
    bid_start_at: toLocalDateTimeInput(start),
    bid_close_at: toLocalDateTimeInput(close),
    forced_bid_close_at: toLocalDateTimeInput(forced),
    trigger_window_minutes: "10",
    extension_duration_minutes: "5",
    extension_trigger_type: "l1_rank_change",
  };
}

export default function CreateRFQPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState(getInitialDefaults);
  const [fieldErrors, setFieldErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    setApiError("");
  };

  const validate = () => {
    const errors = {};
    if (!form.rfq_name.trim()) errors.rfq_name = "RFQ name is required.";
    if (!form.reference_id.trim()) errors.reference_id = "RFQ reference ID is required.";
    if (!form.pickup_service_date) errors.pickup_service_date = "Pickup / service date is required.";

    const startDate = new Date(form.bid_start_at);
    const closeDate = new Date(form.bid_close_at);
    const forcedDate = new Date(form.forced_bid_close_at);

    if (!form.bid_start_at || Number.isNaN(startDate.getTime())) {
      errors.bid_start_at = "Valid bid start date & time is required.";
    }
    if (!form.bid_close_at || Number.isNaN(closeDate.getTime())) {
      errors.bid_close_at = "Valid bid close date & time is required.";
    }
    if (!form.forced_bid_close_at || Number.isNaN(forcedDate.getTime())) {
      errors.forced_bid_close_at = "Valid forced bid close date & time is required.";
    }

    if (!errors.bid_start_at && !errors.bid_close_at && startDate >= closeDate) {
      errors.bid_close_at = "Bid close time must be strictly after bid start time.";
    }
    if (!errors.bid_close_at && !errors.forced_bid_close_at && forcedDate <= closeDate) {
      errors.forced_bid_close_at =
        "Forced bid close time must be strictly later than the initial bid close time.";
    }

    const triggerWin = Number(form.trigger_window_minutes);
    if (!Number.isInteger(triggerWin) || triggerWin <= 0) {
      errors.trigger_window_minutes = "Trigger window must be a positive whole number of minutes.";
    }

    const extDur = Number(form.extension_duration_minutes);
    if (!Number.isInteger(extDur) || extDur <= 0) {
      errors.extension_duration_minutes =
        "Extension duration must be a positive whole number of minutes.";
    }

    return errors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError("");
    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        rfq_name: form.rfq_name.trim(),
        reference_id: form.reference_id.trim(),
        pickup_service_date: form.pickup_service_date,
        // Convert user's local datetime inputs into explicit UTC ISO strings
        bid_start_at: new Date(form.bid_start_at).toISOString(),
        bid_close_at: new Date(form.bid_close_at).toISOString(),
        forced_bid_close_at: new Date(form.forced_bid_close_at).toISOString(),
        trigger_window_minutes: Number(form.trigger_window_minutes),
        extension_duration_minutes: Number(form.extension_duration_minutes),
        extension_trigger_type: form.extension_trigger_type,
      };
      const res = await rfqApi.create(payload);
      navigate(`/auctions/${res.data.id}`);
    } catch (err) {
      setApiError(extractApiError(err, "Failed to create RFQ. Please review your entries."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <Link to="/auctions" className="btn btn-ghost btn-sm" style={{ marginBottom: 6, paddingLeft: 0 }}>
            <ArrowLeft size={15} />
            <span>Back to auctions</span>
          </Link>
          <h1 className="page-title">Create British Auction RFQ</h1>
          <p className="page-subtitle">
            Define schedule windows and automatic extension rules. Timestamps are stored in UTC.
          </p>
        </div>
      </div>

      {apiError && (
        <div className="alert alert-error" role="alert">
          <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>{apiError}</span>
        </div>
      )}

      <form className="panel" onSubmit={handleSubmit} noValidate>
        <div className="panel-body">
          <h2 className="form-section-title">1. Basic RFQ Information</h2>
          <p className="form-section-desc">
            Provide a clear shipment or service description and a unique internal reference ID.
          </p>

          <div className="form-grid">
            <div className="form-group span-2">
              <label className="label" htmlFor="rfq_name">
                RFQ Name <span className="required-mark">*</span>
              </label>
              <input
                id="rfq_name"
                type="text"
                className={`input ${fieldErrors.rfq_name ? "error" : ""}`}
                placeholder="e.g. Mumbai (INNSA) to Hamburg (DEHAM) - 40ft HC FCL"
                value={form.rfq_name}
                onChange={handleChange("rfq_name")}
              />
              {fieldErrors.rfq_name && <span className="field-error">{fieldErrors.rfq_name}</span>}
            </div>

            <div className="form-group">
              <label className="label" htmlFor="reference_id">
                RFQ Reference ID <span className="required-mark">*</span>
              </label>
              <input
                id="reference_id"
                type="text"
                className={`input mono ${fieldErrors.reference_id ? "error" : ""}`}
                placeholder="e.g. RFQ-2026-205"
                value={form.reference_id}
                onChange={handleChange("reference_id")}
              />
              <span className="field-hint">Must be unique across all auctions.</span>
              {fieldErrors.reference_id && (
                <span className="field-error">{fieldErrors.reference_id}</span>
              )}
            </div>

            <div className="form-group">
              <label className="label" htmlFor="pickup_service_date">
                Pickup / Service Date <span className="required-mark">*</span>
              </label>
              <input
                id="pickup_service_date"
                type="date"
                className={`input ${fieldErrors.pickup_service_date ? "error" : ""}`}
                value={form.pickup_service_date}
                onChange={handleChange("pickup_service_date")}
              />
              {fieldErrors.pickup_service_date && (
                <span className="field-error">{fieldErrors.pickup_service_date}</span>
              )}
            </div>
          </div>

          <hr className="form-divider" />

          <h2 className="form-section-title">2. Auction Schedule</h2>
          <p className="form-section-desc">
            Times are entered in your local timezone and automatically converted to UTC on submit.
          </p>

          <div className="form-grid-3">
            <div className="form-group">
              <label className="label" htmlFor="bid_start_at">
                Bid Start Date &amp; Time <span className="required-mark">*</span>
              </label>
              <input
                id="bid_start_at"
                type="datetime-local"
                className={`input ${fieldErrors.bid_start_at ? "error" : ""}`}
                value={form.bid_start_at}
                onChange={handleChange("bid_start_at")}
              />
              {fieldErrors.bid_start_at && (
                <span className="field-error">{fieldErrors.bid_start_at}</span>
              )}
            </div>

            <div className="form-group">
              <label className="label" htmlFor="bid_close_at">
                Bid Close Date &amp; Time <span className="required-mark">*</span>
              </label>
              <input
                id="bid_close_at"
                type="datetime-local"
                className={`input ${fieldErrors.bid_close_at ? "error" : ""}`}
                value={form.bid_close_at}
                onChange={handleChange("bid_close_at")}
              />
              {fieldErrors.bid_close_at && (
                <span className="field-error">{fieldErrors.bid_close_at}</span>
              )}
            </div>

            <div className="form-group">
              <label className="label" htmlFor="forced_bid_close_at">
                Forced Bid Close Date &amp; Time <span className="required-mark">*</span>
              </label>
              <input
                id="forced_bid_close_at"
                type="datetime-local"
                className={`input ${fieldErrors.forced_bid_close_at ? "error" : ""}`}
                value={form.forced_bid_close_at}
                onChange={handleChange("forced_bid_close_at")}
              />
              <span className="field-hint">Hard ceiling; extensions never pass this time.</span>
              {fieldErrors.forced_bid_close_at && (
                <span className="field-error">{fieldErrors.forced_bid_close_at}</span>
              )}
            </div>
          </div>

          <hr className="form-divider" />

          <h2 className="form-section-title">3. British Auction Extension Configuration</h2>
          <p className="form-section-desc">
            Configure anti-sniping auto-extension rules evaluated by the backend after each valid
            bid.
          </p>

          <div className="form-grid" style={{ marginBottom: 18 }}>
            <div className="form-group">
              <label className="label" htmlFor="trigger_window_minutes">
                Trigger Window — X (minutes) <span className="required-mark">*</span>
              </label>
              <input
                id="trigger_window_minutes"
                type="number"
                min="1"
                step="1"
                className={`input tabular ${fieldErrors.trigger_window_minutes ? "error" : ""}`}
                value={form.trigger_window_minutes}
                onChange={handleChange("trigger_window_minutes")}
              />
              <span className="field-hint">
                Monitoring window before the current bid close time.
              </span>
              {fieldErrors.trigger_window_minutes && (
                <span className="field-error">{fieldErrors.trigger_window_minutes}</span>
              )}
            </div>

            <div className="form-group">
              <label className="label" htmlFor="extension_duration_minutes">
                Extension Duration — Y (minutes) <span className="required-mark">*</span>
              </label>
              <input
                id="extension_duration_minutes"
                type="number"
                min="1"
                step="1"
                className={`input tabular ${fieldErrors.extension_duration_minutes ? "error" : ""}`}
                value={form.extension_duration_minutes}
                onChange={handleChange("extension_duration_minutes")}
              />
              <span className="field-hint">
                Minutes added to the current close time when triggered.
              </span>
              {fieldErrors.extension_duration_minutes && (
                <span className="field-error">{fieldErrors.extension_duration_minutes}</span>
              )}
            </div>
          </div>

          <div className="form-group">
            <span className="label">
              Extension Trigger Type <span className="required-mark">*</span>
            </span>
            <div className="trigger-options">
              {Object.entries(TRIGGER_TYPE_META).map(([key, meta]) => {
                const selected = form.extension_trigger_type === key;
                return (
                  <label
                    key={key}
                    className={`trigger-option ${selected ? "selected" : ""}`}
                  >
                    <div className="trigger-option-header">
                      <input
                        type="radio"
                        name="extension_trigger_type"
                        value={key}
                        checked={selected}
                        onChange={handleChange("extension_trigger_type")}
                      />
                      <span>{meta.title}</span>
                    </div>
                    <span className="trigger-option-desc">{meta.description}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="form-actions">
            <Link to="/auctions" className="btn btn-secondary">
              Cancel
            </Link>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? "Publishing RFQ..." : "Publish RFQ"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
