const STATUS_CLASS = {
  Active: "status-active",
  Scheduled: "status-scheduled",
  Closed: "status-closed",
  "Force Closed": "status-force-closed",
};

export default function StatusBadge({ status }) {
  const cls = STATUS_CLASS[status] || "status-closed";
  return (
    <span className={`status-badge ${cls}`}>
      <span className="status-dot" />
      {status}
    </span>
  );
}
