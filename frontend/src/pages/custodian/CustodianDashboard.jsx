import { useState, useMemo, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';
import * as inventoryApi from '../../api/inventoryApi';
import * as verificationApi from '../../api/verificationApi';
import * as userApi from '../../api/userApi';
import * as transferApi from '../../api/transferApi';
import * as certificateApi from '../../api/certificateApi';
import StatusBadge from '../../components/StatusBadge';
import SignatureCanvas from 'react-signature-canvas';
import DonutChart from '../../components/charts/DonutChart';

const STATUS_CONFIG = {
  PENDING:  { label: 'Pending Review', color: '#d97706', bg: '#fef3c7', icon: '⏳' },
  APPROVED: { label: 'Approved',       color: '#059669', bg: '#d1fae5', icon: '✅' },
  DECLINED: { label: 'Declined',       color: '#dc2626', bg: '#fee2e2', icon: '❌' },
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

export default function CustodianDashboard() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [selectedTasks, setSelectedTasks] = useState([]);
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [selectedForTransfer, setSelectedForTransfer] = useState([]);
  const [targetCustodianId, setTargetCustodianId] = useState('');
  const [activeTab, setActiveTab] = useState('assets'); // 'assets' | 'transfers' | 'certificates'
  const [signingCertId, setSigningCertId] = useState(null);
  const [signatureMethod, setSignatureMethod] = useState('draw'); // 'draw' | 'upload'
  const [uploadedSignatureUrl, setUploadedSignatureUrl] = useState('');
  const sigPad = useRef(null);

  const { data: items, isLoading: isItemsLoading } = useQuery({
    queryKey: ['my-items', user.userId],
    queryFn: () => inventoryApi.getByCustodian(user.userId).then(r => r.data).catch(() => [])
  });

  const { data: tasks, isLoading: isTasksLoading } = useQuery({
    queryKey: ['my-tasks', user.userId],
    queryFn: () => verificationApi.getByCustodian(user.userId).then(r => r.data).catch(() => [])
  });

  const { data: myTransferRequests, isLoading: isTransferLoading } = useQuery({
    queryKey: ['my-transfer-requests', user.userId],
    queryFn: () => transferApi.getRequestsByCustodian(user.userId).then(r => r.data).catch(() => []),
  });

  const { data: myCertificates, isLoading: isCertsLoading, refetch: refetchCerts } = useQuery({
    queryKey: ['my-certificates', user.userId],
    queryFn: () => certificateApi.getCustodianRequests(user.userId).then(r => r.data).catch(() => []),
  });

  const { data: custodians } = useQuery({
    queryKey: ['custodians'],
    queryFn: () => userApi.getUsersByRole('CUSTODIAN').then(r => r.data).catch(() => []),
    enabled: isTransferModalOpen,
  });

  const bulkAcceptMutation = useMutation({
    mutationFn: (taskIds) => verificationApi.bulkAccept(taskIds),
    onSuccess: () => {
      queryClient.invalidateQueries(['my-tasks']);
      setSelectedTasks([]);
    },
    onError: (err) => alert(err.response?.data?.error || 'Failed to bulk accept assets'),
  });

  const transferMutation = useMutation({
    mutationFn: (data) => transferApi.createRequest(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['my-transfer-requests']);
      setIsTransferModalOpen(false);
      setSelectedForTransfer([]);
      setTargetCustodianId('');
      setActiveTab('transfers');
    },
    onError: (err) => alert(err.response?.data?.error || 'Failed to submit transfer request'),
  });

  const taskMap = useMemo(() => {
    const map = new Map();
    if (tasks) tasks.forEach(t => {
      const existing = map.get(t.inventoryItemId);
      if (!existing || t.id > existing.id) map.set(t.inventoryItemId, t);
    });
    return map;
  }, [tasks]);

  const selectableTasksCount = items?.filter(i => {
    const t = taskMap.get(i.id);
    return t && t.submitted && t.custodianAccepted === null;
  }).length || 0;

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      const ids = items.map(i => taskMap.get(i.id))
        .filter(t => t && t.submitted && t.custodianAccepted === null)
        .map(t => t.id);
      setSelectedTasks(ids);
    } else setSelectedTasks([]);
  };

  const toggleSelection = (taskId) =>
    setSelectedTasks(prev => prev.includes(taskId) ? prev.filter(id => id !== taskId) : [...prev, taskId]);

  const toggleTransferSelection = (itemId) =>
    setSelectedForTransfer(prev => prev.includes(itemId) ? prev.filter(id => id !== itemId) : [...prev, itemId]);

  const handleBulkAccept = () => {
    if (!selectedTasks.length) return;
    Swal.fire({
      title: 'Confirm',
      text: `Accept verification for ${selectedTasks.length} asset(s)?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Yes, Accept'
    }).then((result) => {
      if (result.isConfirmed) {
        bulkAcceptMutation.mutate(selectedTasks);
      }
    });
  };

  const handleTransferSubmit = () => {
    if (!targetCustodianId) { alert('Please select a target custodian'); return; }
    if (!selectedForTransfer.length) { alert('Please select at least one asset'); return; }
    transferMutation.mutate({
      fromCustodianId: user.userId,
      toCustodianId: Number(targetCustodianId),
      itemIds: selectedForTransfer,
    });
  };

  const closeModal = () => {
    setIsTransferModalOpen(false);
    setSelectedForTransfer([]);
    setTargetCustodianId('');
  };

  const isLoading = isItemsLoading || isTasksLoading;
  const pendingTransfers = myTransferRequests?.filter(r => r.status === 'PENDING').length || 0;
  const pendingCerts = myCertificates?.filter(r => r.status === 'PENDING').length || 0;

  return (
    <div className="page-container fade-in">
      {/* ── Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 32 }}>
        <div>
          <h1 style={{
            fontSize: 28, fontWeight: 700, letterSpacing: '-0.5px',
            background: 'linear-gradient(135deg, var(--text-primary), var(--text-secondary))',
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
          }}>Custodian Dashboard</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: 4, fontSize: 15 }}>Manage and transfer your assigned assets</p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => setIsTransferModalOpen(true)}
          style={{ gap: 8, boxShadow: '0 4px 20px rgba(124,92,252,0.35)' }}
        >
          <span style={{ fontSize: 16 }}>⇄</span> Transfer Assets
        </button>
      </div>

      {/* ── Stat Cards + Analytics ── */}
      <div style={{ display: 'flex', gap: 24, marginBottom: 32, flexWrap: 'wrap' }}>
        <div className="grid-3" style={{ flex: 2, minWidth: 300 }}>
          <div className="stat-card primary">
            <div className="stat-value">{items?.length || 0}</div>
            <div className="stat-label">Total Assets</div>
          </div>
          <div className="stat-card secondary">
            <div className="stat-value">{items?.filter(i => i.status === 'AVAILABLE').length || 0}</div>
            <div className="stat-label">Available</div>
          </div>
          <div className="stat-card accent">
            <div className="stat-value">{pendingTransfers}</div>
            <div className="stat-label">Pending Transfers</div>
          </div>
        </div>
        {items && items.length > 0 && (
          <div className="glass-card" style={{ flex: 1, minWidth: 220, display: 'flex', justifyContent: 'center', alignItems: 'center', padding: 20 }}>
            <DonutChart
              data={(() => {
                const counts = {};
                items.forEach(i => { const s = i.status || 'NOT_VERIFIED'; counts[s] = (counts[s] || 0) + 1; });
                const colors = { AVAILABLE: '#10b981', NOT_VERIFIED: '#64748b', COULDNT_LOCATE: '#ef4444', OBSOLETE_UNSERVICEABLE: '#f59e0b', RELOCATED: '#3b82f6', Verified: '#06b6d4', UnVerified: '#8b5cf6' };
                const labels = { AVAILABLE: 'Available', NOT_VERIFIED: 'Not Verified', COULDNT_LOCATE: "Can't Locate", OBSOLETE_UNSERVICEABLE: 'Obsolete', RELOCATED: 'Relocated', Verified: 'Verified', UnVerified: 'Unverified' };
                return Object.entries(counts).map(([status, value]) => ({ label: labels[status] || status, value, color: colors[status] || '#7c5cfc' }));
              })()}
              size={160}
              strokeWidth={22}
              title="Asset Status"
            />
          </div>
        )}
      </div>

      {/* ── Tab Navigation ── */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 24, borderBottom: '1px solid var(--border-glass)', paddingBottom: 0 }}>
        {[
          { key: 'assets', label: '📦 My Assets' },
          { key: 'transfers', label: `🔄 Transfer Requests${pendingTransfers > 0 ? ` (${pendingTransfers})` : ''}` },
          { key: 'certificates', label: `📜 Certificates${pendingCerts > 0 ? ` (${pendingCerts})` : ''}` },
        ].map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            style={{
              padding: '10px 20px', border: 'none', cursor: 'pointer', fontFamily: 'inherit',
              fontSize: 14, fontWeight: 600, borderRadius: '8px 8px 0 0',
              background: activeTab === tab.key ? 'var(--bg-primary)' : 'transparent',
              color: activeTab === tab.key ? 'var(--primary)' : 'var(--text-secondary)',
              borderBottom: activeTab === tab.key ? '2px solid var(--primary)' : '2px solid transparent',
              transition: 'all 0.18s ease',
            }}
          >{tab.label}</button>
        ))}
      </div>

      {/* ── ASSETS TAB ── */}
      {activeTab === 'assets' && (
        <div className="glass-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <h3 style={{ margin: 0, fontSize: 17, fontWeight: 600 }}>My Assigned Assets</h3>
            <button
              className="btn btn-primary btn-sm"
              disabled={selectedTasks.length === 0 || bulkAcceptMutation.isPending}
              onClick={handleBulkAccept}
            >
              {bulkAcceptMutation.isPending ? 'Accepting...' : `Bulk Accept (${selectedTasks.length})`}
            </button>
          </div>
          {isLoading ? (
            <p className="loading-pulse" style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)' }}>Loading assets...</p>
          ) : !items?.length ? (
            <div className="empty-state">
              <div className="empty-icon">📦</div>
              <h3>No assets assigned</h3>
              <p style={{ fontSize: 14 }}>Assets assigned to you will appear here.</p>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th style={{ width: 40, textAlign: 'center' }}>
                      <input type="checkbox" onChange={handleSelectAll}
                        checked={selectedTasks.length > 0 && selectedTasks.length === selectableTasksCount}
                        disabled={selectableTasksCount === 0}
                        style={{ accentColor: 'var(--primary)', width: 15, height: 15, cursor: 'pointer' }}
                      />
                    </th>
                    <th>Tag #</th>
                    <th>Asset Name</th>
                    <th>Location</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map(i => {
                    const task = taskMap.get(i.id);
                    const isReviewable = task && task.submitted && task.custodianAccepted === null;
                    const isReviewed = task && task.custodianAccepted !== null;
                    const isPending = !task || !task.submitted;
                    return (
                      <tr key={i.id}>
                        <td style={{ textAlign: 'center' }}>
                          <input type="checkbox"
                            checked={task ? selectedTasks.includes(task.id) : false}
                            onChange={() => task && toggleSelection(task.id)}
                            disabled={!isReviewable}
                            style={{ accentColor: 'var(--primary)', width: 15, height: 15, cursor: isReviewable ? 'pointer' : 'not-allowed' }}
                          />
                        </td>
                        <td style={{ fontFamily: 'monospace', fontSize: 13, color: 'var(--primary)' }}>{i.assetTagNumber}</td>
                        <td style={{ fontWeight: 500 }}>{i.assetName}</td>
                        <td style={{ color: 'var(--text-secondary)' }}>{i.assetLocation || '—'}</td>
                        <td>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                            <StatusBadge status={i.status} />
                            {isReviewable && (
                              <div style={{ 
                                fontSize: 11, 
                                color: 'var(--accent)', 
                                fontWeight: 600, 
                                display: 'flex', 
                                alignItems: 'center', 
                                gap: 4,
                                background: 'rgba(239,159,39,0.08)',
                                padding: '2px 8px',
                                borderRadius: 4,
                                width: 'fit-content'
                              }}>
                                ⏱️ {(() => {
                                  const expiry = new Date(new Date(task.updatedAt).getTime() + 48 * 60 * 60 * 1000);
                                  const now = new Date();
                                  const diff = expiry - now;
                                  if (diff <= 0) return 'Auto-approving...';
                                  const hrs = Math.floor(diff / (1000 * 60 * 60));
                                  const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
                                  return `${hrs}h ${mins}m left`;
                                })()}
                              </div>
                            )}
                          </div>
                        </td>
                        <td>
                          {isReviewed ? (
                            <span style={{ fontSize: 12, color: 'var(--secondary)' }}>✓ Reviewed</span>
                          ) : isPending ? (
                            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Pending Verification</span>
                          ) : (
                            <Link to={`/custodian/review/${i.id}`} className="btn btn-ghost btn-sm">Review</Link>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ── TRANSFERS TAB ── */}
      {activeTab === 'transfers' && (
        <div className="glass-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <h3 style={{ margin: 0, fontSize: 17, fontWeight: 600 }}>My Transfer Requests</h3>
            <button className="btn btn-primary btn-sm" onClick={() => setIsTransferModalOpen(true)}>
              + New Request
            </button>
          </div>
          {isTransferLoading ? (
            <p className="loading-pulse" style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)' }}>Loading...</p>
          ) : !myTransferRequests?.length ? (
            <div className="empty-state">
              <div className="empty-icon">🔄</div>
              <h3>No transfer requests</h3>
              <p style={{ fontSize: 14 }}>Click "Transfer Assets" to request an asset transfer to another custodian.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {myTransferRequests.map(req => (
                <div key={req.id} style={{
                  background: 'var(--bg-primary)', border: '1px solid var(--border-glass)',
                  borderRadius: 12, padding: '16px 20px',
                  borderLeft: `3px solid ${STATUS_CONFIG[req.status]?.color || '#7c5cfc'}`,
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                        <span style={{ fontWeight: 700, fontSize: 14 }}>
                          {req.fromCustodianId === user.userId ? 'Outgoing' : 'Incoming'} Transfer #{req.id}
                        </span>
                        <TransferStatusPill status={req.status} />
                      </div>
                      <div style={{ fontSize: 13, color: 'var(--text-secondary)', display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                        <span>
                          <span style={{ color: 'var(--text-muted)' }}>From: </span>
                          <strong style={{ color: 'var(--text-primary)' }}>{req.fromCustodianName || 'You'}</strong>
                          {req.fromCustodianDept && <span style={{ color: 'var(--text-muted)' }}> · {req.fromCustodianDept}</span>}
                        </span>
                        <span style={{ color: 'var(--text-muted)' }}>→</span>
                        <span>
                          <span style={{ color: 'var(--text-muted)' }}>To: </span>
                          <strong style={{ color: 'var(--text-primary)' }}>{req.toCustodianName}</strong>
                          {req.toCustodianDept && <span style={{ color: 'var(--text-muted)' }}> · {req.toCustodianDept}</span>}
                        </span>
                      </div>
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', textAlign: 'right' }}>
                      {req.createdAt && new Date(req.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </div>
                  </div>

                  {/* Assets list */}
                  <div style={{ marginTop: 12, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {(req.items || []).map(item => (
                      <span key={item.id} style={{
                        padding: '3px 10px', borderRadius: 20, fontSize: 12,
                        background: 'var(--chip-bg)', color: 'var(--chip-color)',
                        border: '1px solid var(--chip-border)',
                      }}>
                        {item.assetName} <span style={{ opacity: 0.6 }}>({item.assetTagNumber})</span>
                      </span>
                    ))}
                  </div>

                  {req.adminRemarks && (
                    <div style={{
                      marginTop: 12, padding: '8px 12px', borderRadius: 8, fontSize: 13,
                      background: 'var(--bg-primary)', color: 'var(--text-secondary)',
                      borderLeft: '2px solid var(--border-glass)',
                    }}>
                      <span style={{ color: 'var(--text-muted)', fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.5 }}>Admin Remarks: </span>
                      {req.adminRemarks}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── CERTIFICATES TAB ── */}
      {activeTab === 'certificates' && (
        <div className="glass-card">
          <h3 style={{ margin: 0, fontSize: 17, fontWeight: 600, marginBottom: 20 }}>Inventory Certificates</h3>
          {isCertsLoading ? (
            <p className="loading-pulse" style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)' }}>Loading certificates...</p>
          ) : !myCertificates?.length ? (
            <div className="empty-state">
              <div className="empty-icon">📜</div>
              <h3>No certificate requests</h3>
              <p style={{ fontSize: 14 }}>When the admin requests an inventory certificate, it will appear here.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {myCertificates.map(cert => (
                <div key={cert.id} style={{
                  background: 'var(--bg-primary)', border: '1px solid var(--border-glass)',
                  borderRadius: 12, padding: '16px 20px',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <h4 style={{ margin: '0 0 4px' }}>Certificate Request #{cert.id}</h4>
                      <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>
                        Requested on: {new Date(cert.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                      <span style={{ fontSize: 13, fontWeight: 600, color: cert.status === 'SUBMITTED' ? 'var(--secondary)' : 'var(--accent)' }}>
                        {cert.status}
                      </span>
                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={async () => {
                          try {
                            const res = await certificateApi.previewCertificate(cert.id);
                            const url = window.URL.createObjectURL(new Blob([res.data]));
                            const link = document.createElement('a');
                            link.href = url;
                            link.download = `Certificate_${cert.id}.pdf`;
                            link.click();
                            window.URL.revokeObjectURL(url);
                          } catch (e) {
                            alert('Failed to preview PDF');
                          }
                        }}
                      >
                        Preview PDF
                      </button>
                      {cert.status !== 'SUBMITTED' && (
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => setSigningCertId(cert.id)}
                        >
                          Sign & Submit
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Transfer Modal ── */}
      {isTransferModalOpen && (
        <div
          onClick={closeModal}
          style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)',
            backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center',
            justifyContent: 'center', zIndex: 300, padding: 16,
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            className="fade-in"
            style={{
              background: 'var(--bg-secondary)', border: '1px solid var(--border-glass)',
              borderRadius: 20, width: '100%', maxWidth: 680, maxHeight: '90vh',
              overflow: 'hidden', display: 'flex', flexDirection: 'column',
              boxShadow: '0 24px 80px rgba(0,0,0,0.6)',
            }}
          >
            {/* Modal Header */}
            <div style={{
              padding: '24px 28px 20px', borderBottom: '1px solid var(--border-glass)',
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              background: 'rgba(124,92,252,0.05)',
            }}>
              <div>
                <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>⇄ Request Asset Transfer</h2>
                <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--text-muted)' }}>
                  Select assets and target custodian. Admin approval is required.
                </p>
              </div>
              <button onClick={closeModal} style={{
                background: 'var(--bg-primary)', border: '1px solid var(--border-glass)',
                color: 'var(--text-secondary)', borderRadius: 8, width: 36, height: 36,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: 'pointer', fontSize: 18, lineHeight: 1,
              }}>×</button>
            </div>

            {/* Modal Body */}
            <div style={{ padding: '24px 28px', overflowY: 'auto', flex: 1 }}>

              {/* Step 1 – Target Custodian */}
              <div style={{ marginBottom: 24 }}>
                <label style={{
                  display: 'block', fontSize: 11, fontWeight: 600, textTransform: 'uppercase',
                  letterSpacing: 0.8, color: 'var(--text-muted)', marginBottom: 8,
                }}>
                  Step 1 — Select Target Custodian
                </label>
                <select
                  className="form-select"
                  value={targetCustodianId}
                  onChange={e => setTargetCustodianId(e.target.value)}
                  style={{
                    width: '100%', padding: '12px 16px', borderRadius: 10,
                    background: 'var(--bg-primary)', border: '1px solid var(--border-glass)',
                    color: targetCustodianId ? 'var(--text-primary)' : 'var(--text-muted)',
                    fontSize: 14, outline: 'none', cursor: 'pointer',
                  }}
                >
                  <option value="">Choose a custodian...</option>
                  {custodians?.filter(c => c.id !== user.userId).map(c => (
                    <option key={c.id} value={c.id}>{c.fullName} — {c.department}</option>
                  ))}
                </select>
              </div>

              {/* Step 2 – Select Assets */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <label style={{
                    fontSize: 11, fontWeight: 600, textTransform: 'uppercase',
                    letterSpacing: 0.8, color: 'var(--text-muted)',
                  }}>
                    Step 2 — Select Assets to Transfer
                  </label>
                  {selectedForTransfer.length > 0 && (
                    <span style={{
                      fontSize: 12, fontWeight: 600, color: 'var(--primary)',
                      background: 'var(--primary-light)', padding: '2px 10px', borderRadius: 20,
                    }}>
                      {selectedForTransfer.length} selected
                    </span>
                  )}
                </div>

                {!items?.length ? (
                  <div style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)', fontSize: 14 }}>
                    No assets to transfer.
                  </div>
                ) : (
                  <div style={{
                    maxHeight: 280, overflowY: 'auto', borderRadius: 12,
                    border: '1px solid var(--border-glass)', background: 'var(--bg-primary)',
                  }}>
                    {items.map((item, idx) => {
                      const selected = selectedForTransfer.includes(item.id);
                      return (
                        <label
                          key={item.id}
                          htmlFor={`transfer-item-${item.id}`}
                          style={{
                            display: 'flex', alignItems: 'center', gap: 14,
                            padding: '13px 16px', cursor: 'pointer',
                            borderBottom: idx < items.length - 1 ? '1px solid var(--border-subtle)' : 'none',
                            background: selected ? 'rgba(124,92,252,0.08)' : 'transparent',
                            transition: 'background 0.2s',
                          }}
                        >
                          <input
                            type="checkbox"
                            id={`transfer-item-${item.id}`}
                            checked={selected}
                            onChange={() => toggleTransferSelection(item.id)}
                            style={{ accentColor: 'var(--primary)', width: 16, height: 16, cursor: 'pointer', flexShrink: 0 }}
                          />
                          <div style={{ flex: 1 }}>
                            <div style={{ fontWeight: 600, fontSize: 14 }}>{item.assetName}</div>
                            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                              Tag: <span style={{ fontFamily: 'monospace', color: 'var(--primary)' }}>{item.assetTagNumber}</span>
                              {item.assetLocation && <span> · {item.assetLocation}</span>}
                            </div>
                          </div>
                          <StatusBadge status={item.status} />
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Admin approval notice */}
              <div style={{
                marginTop: 18, padding: '12px 16px', borderRadius: 10,
                background: 'rgba(239,159,39,0.08)', border: '1px solid rgba(239,159,39,0.2)',
                display: 'flex', gap: 10, alignItems: 'flex-start',
              }}>
                <span style={{ fontSize: 16 }}>ℹ️</span>
                <span style={{ fontSize: 13, color: 'var(--accent)', lineHeight: 1.5 }}>
                  This transfer request will be sent to the <strong>Admin</strong> for approval. Assets will only be transferred after admin approval.
                </span>
              </div>
            </div>

            {/* Modal Footer */}
            <div style={{
              padding: '16px 28px', borderTop: '1px solid var(--border-glass)',
              display: 'flex', justifyContent: 'flex-end', gap: 12,
              background: 'var(--bg-primary)',
            }}>
              <button className="btn btn-ghost" onClick={closeModal}>Cancel</button>
              <button
                className="btn btn-primary"
                disabled={transferMutation.isPending || !selectedForTransfer.length || !targetCustodianId}
                onClick={handleTransferSubmit}
              >
                {transferMutation.isPending ? '⏳ Submitting...' : `Submit Request (${selectedForTransfer.length} asset${selectedForTransfer.length !== 1 ? 's' : ''})`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Signature Modal ── */}
      {signingCertId && (
        <div onClick={() => setSigningCertId(null)} style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)',
          backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center',
          justifyContent: 'center', zIndex: 300, padding: 16,
        }}>
          <div onClick={e => e.stopPropagation()} className="fade-in glass-card" style={{ maxWidth: 500, width: '100%', padding: 24 }}>
            <h3 style={{ marginBottom: 16 }}>Sign Certificate</h3>
            
            <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
              <button 
                className={`btn btn-sm ${signatureMethod === 'draw' ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => setSignatureMethod('draw')}
              >
                Draw Signature
              </button>
              <button 
                className={`btn btn-sm ${signatureMethod === 'upload' ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => setSignatureMethod('upload')}
              >
                Upload Image
              </button>
            </div>

            {signatureMethod === 'draw' ? (
              <div style={{ border: '1px solid var(--border-glass)', borderRadius: 8, background: '#fff' }}>
                <SignatureCanvas 
                  ref={sigPad} 
                  canvasProps={{ width: 450, height: 150, className: 'sigCanvas' }} 
                  penColor="black"
                />
              </div>
            ) : (
              <div style={{ padding: 20, border: '1px dashed var(--border-glass)', borderRadius: 8, textAlign: 'center' }}>
                <input 
                  type="file" 
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onloadend = () => {
                        setUploadedSignatureUrl(reader.result);
                      };
                      reader.readAsDataURL(file);
                    }
                  }}
                  style={{ marginBottom: 10 }}
                />
                {uploadedSignatureUrl && (
                  <div>
                    <img src={uploadedSignatureUrl} alt="Signature Preview" style={{ maxHeight: 100, marginTop: 10 }} />
                  </div>
                )}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: 24 }}>
              <button className="btn btn-ghost" onClick={() => setSigningCertId(null)}>Cancel</button>
              {signatureMethod === 'draw' && (
                <button className="btn btn-ghost" onClick={() => sigPad.current?.clear()}>Clear</button>
              )}
              <button 
                className="btn btn-primary"
                onClick={async () => {
                  try {
                    let sigBase64 = '';
                    if (signatureMethod === 'draw') {
                      if (sigPad.current?.isEmpty()) {
                        alert('Please provide a signature.');
                        return;
                      }
                      sigBase64 = sigPad.current.getCanvas().toDataURL('image/png');
                    } else {
                      if (!uploadedSignatureUrl) {
                        alert('Please upload a signature image.');
                        return;
                      }
                      sigBase64 = uploadedSignatureUrl;
                    }
                    
                    await certificateApi.signCertificate(signingCertId, sigBase64);
                    await certificateApi.submitCertificate(signingCertId);
                    refetchCerts();
                    setSigningCertId(null);
                    setUploadedSignatureUrl('');
                    if (sigPad.current) sigPad.current.clear();
                    alert('Certificate submitted!');
                  } catch (err) {
                    alert('Failed to submit certificate');
                  }
                }}
              >
                Submit Signature
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
