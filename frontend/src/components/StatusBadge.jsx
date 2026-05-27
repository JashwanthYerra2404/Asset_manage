const STATUS_STYLES = {
  NOT_VERIFIED:          { bg: '#f1f5f9', color: '#64748b', label: 'Not Verified' },
  AVAILABLE:             { bg: '#d1fae5', color: '#065f46', label: 'Available' },
  COULDNT_LOCATE:        { bg: '#fee2e2', color: '#991b1b', label: "Couldn't Locate" },
  OBSOLETE_UNSERVICEABLE:{ bg: '#fef3c7', color: '#92400e', label: 'Obsolete' },
  RELOCATED:             { bg: '#dbeafe', color: '#1e40af', label: 'Relocated' },
  DRAFT:                 { bg: '#f1f5f9', color: '#64748b', label: 'Draft' },
  IN_PROGRESS:           { bg: '#dbeafe', color: '#1e40af', label: 'In Progress' },
  PENDING_HOD:           { bg: '#fef3c7', color: '#92400e', label: 'Pending HOD' },
  PENDING_ADMIN:         { bg: '#ede9fe', color: '#5b21b6', label: 'Pending Admin' },
  COMPLETE:              { bg: '#d1fae5', color: '#065f46', label: 'Complete' },
  OPEN:                  { bg: '#fee2e2', color: '#991b1b', label: 'Open' },
  RESOLVED:              { bg: '#d1fae5', color: '#065f46', label: 'Resolved' },
  REJECTED:              { bg: '#fee2e2', color: '#991b1b', label: 'Rejected' },
};

export default function StatusBadge({ status }) {
  const s = STATUS_STYLES[status] || { bg: '#f1f5f9', color: '#64748b', label: status };
  return (
    <span style={{
      display: 'inline-block', padding: '3px 10px', borderRadius: 20, fontSize: 11,
      fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.4,
      background: s.bg, color: s.color, whiteSpace: 'nowrap',
    }}>
      {s.label}
    </span>
  );
}
