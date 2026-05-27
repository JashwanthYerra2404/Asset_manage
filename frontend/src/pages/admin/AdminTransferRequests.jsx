import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as transferApi from '../../api/transferApi';
import StatusBadge from '../../components/StatusBadge';

const STATUS_CONFIG = {
  PENDING:  { label: 'Pending',  color: '#d97706', bg: '#fef3c7', icon: '⏳' },
  APPROVED: { label: 'Approved', color: '#059669', bg: '#d1fae5', icon: '✅' },
  DECLINED: { label: 'Declined', color: '#dc2626', bg: '#fee2e2', icon: '❌' },
};

function TransferStatusPill({ status }) {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.PENDING;
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      padding: '4px 10px', borderRadius: 20, fontSize: 12, fontWeight: 600,
      color: cfg.color, background: cfg.bg,
    }}>
      {cfg.icon} {cfg.label}
    </span>
  );
}

function RemarksModal({ request, action, onClose, onConfirm, isPending }) {
  const [remarks, setRemarks] = useState('');
  return (
    <div onClick={onClose} style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)',
      backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center',
      justifyContent: 'center', zIndex: 400, padding: 16,
    }}>
      <div onClick={e => e.stopPropagation()} className="fade-in" style={{
        background: 'var(--bg-secondary)', border: '1px solid var(--border-glass)',
        borderRadius: 20, width: '100%', maxWidth: 480,
        boxShadow: '0 24px 80px rgba(0,0,0,0.6)',
      }}>
        <div style={{
          padding: '22px 26px 18px', borderBottom: '1px solid var(--border-glass)',
          background: action === 'approve' ? 'rgba(93,202,165,0.06)' : 'rgba(240,153,123,0.06)',
          borderRadius: '20px 20px 0 0',
        }}>
          <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>
            {action === 'approve' ? '✅ Approve Transfer' : '❌ Decline Transfer'}
          </h3>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--text-muted)' }}>Request #{request.id}</p>
        </div>
        <div style={{ padding: '20px 26px' }}>
          <div style={{ marginBottom: 16, padding: '12px 14px', borderRadius: 10, background: 'var(--bg-primary)' }}>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              Transferring <strong style={{ color: 'var(--text-primary)' }}>{request.items?.length || 0} asset(s)</strong>
            </div>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>
              From <strong style={{ color: 'var(--text-primary)' }}>{request.fromCustodianName}</strong>
              {' → '}
              <strong style={{ color: 'var(--text-primary)' }}>{request.toCustodianName}</strong>
            </div>
          </div>
          <label style={{
            display: 'block', fontSize: 11, fontWeight: 600, textTransform: 'uppercase',
            letterSpacing: 0.8, color: 'var(--text-muted)', marginBottom: 8,
          }}>
            Remarks (optional)
          </label>
          <textarea
            value={remarks}
            onChange={e => setRemarks(e.target.value)}
            placeholder={action === 'approve' ? 'e.g. Approved for department relocation...' : 'e.g. Assets still needed in current location...'}
            rows={3}
            style={{
              width: '100%', padding: '10px 14px', borderRadius: 10,
              background: 'var(--bg-primary)', border: '1px solid var(--border-glass)',
              color: 'var(--text-primary)', fontFamily: 'Inter, sans-serif', fontSize: 14,
              outline: 'none', resize: 'vertical',
            }}
          />
        </div>
        <div style={{
          padding: '14px 26px 20px', display: 'flex', justifyContent: 'flex-end', gap: 12,
        }}>
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button
            disabled={isPending}
            onClick={() => onConfirm(remarks)}
            style={{
              padding: '10px 22px', borderRadius: 8, border: 'none', cursor: 'pointer',
              fontFamily: 'Inter, sans-serif', fontWeight: 600, fontSize: 14,
              background: action === 'approve' ? 'var(--secondary)' : 'var(--danger)',
              color: '#fff', opacity: isPending ? 0.6 : 1,
            }}
          >
            {isPending ? 'Processing...' : action === 'approve' ? 'Approve Transfer' : 'Decline Transfer'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AdminTransferRequests() {
  const queryClient = useQueryClient();
  const [actionModal, setActionModal] = useState(null); // { request, action }
  const [expandedId, setExpandedId] = useState(null);

  const { data: requests, isLoading } = useQuery({
    queryKey: ['pending-transfers'],
    queryFn: () => transferApi.getPendingRequests().then(r => r.data).catch(() => []),
  });

  const approveMutation = useMutation({
    mutationFn: ({ id, remarks }) => transferApi.approveRequest(id, remarks),
    onSuccess: () => {
      queryClient.invalidateQueries(['pending-transfers']);
      setActionModal(null);
    },
    onError: (err) => alert(err.response?.data?.error || 'Failed to approve'),
  });

  const declineMutation = useMutation({
    mutationFn: ({ id, remarks }) => transferApi.declineRequest(id, remarks),
    onSuccess: () => {
      queryClient.invalidateQueries(['pending-transfers']);
      setActionModal(null);
    },
    onError: (err) => alert(err.response?.data?.error || 'Failed to decline'),
  });

  const handleConfirm = (remarks) => {
    const { request, action } = actionModal;
    if (action === 'approve') approveMutation.mutate({ id: request.id, remarks });
    else declineMutation.mutate({ id: request.id, remarks });
  };

  const isMutating = approveMutation.isPending || declineMutation.isPending;

  return (
    <div className="page-container fade-in">
      <div style={{ marginBottom: 32 }}>
        <h1 style={{
          fontSize: 28, fontWeight: 700, letterSpacing: '-0.5px',
          background: 'linear-gradient(135deg, var(--text-primary), var(--text-secondary))',
          WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
        }}>Asset Transfer Requests</h1>
        <p style={{ color: 'var(--text-secondary)', marginTop: 4, fontSize: 15 }}>
          Review and approve pending asset transfer requests from custodians
        </p>
      </div>

      {/* Stat */}
      <div className="grid-3" style={{ marginBottom: 28 }}>
        <div className="stat-card primary">
          <div className="stat-value">{requests?.length || 0}</div>
          <div className="stat-label">Pending Requests</div>
        </div>
        <div className="stat-card secondary">
          <div className="stat-value">{requests?.reduce((a, r) => a + (r.items?.length || 0), 0) || 0}</div>
          <div className="stat-label">Assets Affected</div>
        </div>
        <div className="stat-card accent">
          <div className="stat-value">{new Set(requests?.map(r => r.fromCustodianId)).size || 0}</div>
          <div className="stat-label">Custodians Requesting</div>
        </div>
      </div>

      <div className="glass-card">
        <h3 style={{ margin: '0 0 20px', fontSize: 17, fontWeight: 600 }}>Pending Approvals</h3>

        {isLoading ? (
          <p className="loading-pulse" style={{ textAlign: 'center', padding: '50px 0', color: 'var(--text-muted)' }}>Loading requests...</p>
        ) : !requests?.length ? (
          <div className="empty-state">
            <div className="empty-icon">🎉</div>
            <h3>All clear!</h3>
            <p style={{ fontSize: 14 }}>No pending transfer requests at the moment.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {requests.map(req => {
              const isExpanded = expandedId === req.id;
              return (
                <div key={req.id} style={{
                  background: 'var(--bg-primary)', border: '1px solid var(--border-glass)',
                  borderRadius: 14, overflow: 'hidden',
                  borderLeft: '3px solid var(--accent)',
                  boxShadow: '0 2px 12px rgba(0,0,0,0.2)',
                }}>
                  {/* Request Header */}
                  <div style={{
                    padding: '16px 20px', display: 'flex',
                    justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12,
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                      <div style={{
                        width: 44, height: 44, borderRadius: 10,
                        background: 'rgba(239,159,39,0.12)', display: 'flex',
                        alignItems: 'center', justifyContent: 'center', fontSize: 20, flexShrink: 0,
                      }}>⇄</div>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 15 }}>
                          Transfer Request #{req.id}
                          <TransferStatusPill status={req.status} />
                        </div>
                        <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 3, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                          <span>
                            <span style={{ color: 'var(--text-muted)' }}>From: </span>
                            <strong style={{ color: 'var(--text-primary)' }}>{req.fromCustodianName}</strong>
                            {req.fromCustodianDept && <span style={{ color: 'var(--text-muted)' }}> ({req.fromCustodianDept})</span>}
                          </span>
                          <span style={{ color: 'var(--text-muted)' }}>→</span>
                          <span>
                            <span style={{ color: 'var(--text-muted)' }}>To: </span>
                            <strong style={{ color: 'var(--text-primary)' }}>{req.toCustodianName}</strong>
                            {req.toCustodianDept && <span style={{ color: 'var(--text-muted)' }}> ({req.toCustodianDept})</span>}
                          </span>
                          <span style={{ color: 'var(--text-muted)' }}>·</span>
                          <span style={{ color: 'var(--text-muted)' }}>{req.items?.length || 0} asset(s)</span>
                          {req.createdAt && (
                            <><span style={{ color: 'var(--text-muted)' }}>·</span>
                            <span style={{ color: 'var(--text-muted)' }}>
                              {new Date(req.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                            </span></>
                          )}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <button
                        onClick={() => setExpandedId(isExpanded ? null : req.id)}
                        className="btn btn-ghost btn-sm"
                      >
                        {isExpanded ? '▲ Hide' : '▼ Details'}
                      </button>
                      <button
                        className="btn btn-sm"
                        onClick={() => setActionModal({ request: req, action: 'decline' })}
                        style={{
                          background: 'rgba(240,153,123,0.15)', color: 'var(--danger)',
                          border: '1px solid rgba(240,153,123,0.3)',
                        }}
                      >
                        ❌ Decline
                      </button>
                      <button
                        className="btn btn-sm"
                        onClick={() => setActionModal({ request: req, action: 'approve' })}
                        style={{
                          background: 'rgba(93,202,165,0.15)', color: 'var(--secondary)',
                          border: '1px solid rgba(93,202,165,0.3)',
                        }}
                      >
                        ✅ Approve
                      </button>
                    </div>
                  </div>

                  {/* Expanded Asset List */}
                  {isExpanded && (
                    <div style={{
                      borderTop: '1px solid var(--border-glass)',
                      background: 'var(--bg-primary)',
                      padding: '0 0 4px',
                    }}>
                      <div style={{ padding: '12px 20px 6px', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.8, color: 'var(--text-muted)' }}>
                        Assets in this request
                      </div>
                      {(req.items || []).map((item, idx) => (
                        <div key={item.id} style={{
                          display: 'flex', alignItems: 'center', gap: 14,
                          padding: '10px 20px',
                          borderTop: idx > 0 ? '1px solid var(--border-subtle)' : 'none',
                        }}>
                          <div style={{
                            width: 8, height: 8, borderRadius: '50%',
                            background: 'var(--primary)', flexShrink: 0,
                          }} />
                          <div style={{ flex: 1 }}>
                            <span style={{ fontWeight: 600, fontSize: 14 }}>{item.assetName}</span>
                            <span style={{ fontSize: 12, color: 'var(--text-muted)', marginLeft: 8, fontFamily: 'monospace' }}>
                              #{item.assetTagNumber}
                            </span>
                            {item.assetLocation && (
                              <span style={{ fontSize: 12, color: 'var(--text-muted)', marginLeft: 8 }}>· {item.assetLocation}</span>
                            )}
                          </div>
                          <StatusBadge status={item.status} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Confirm Action Modal */}
      {actionModal && (
        <RemarksModal
          request={actionModal.request}
          action={actionModal.action}
          onClose={() => setActionModal(null)}
          onConfirm={handleConfirm}
          isPending={isMutating}
        />
      )}
    </div>
  );
}
