import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useAuth } from '../../auth/AuthContext';
import * as cycleApi from '../../api/cycleApi';
import * as verificationApi from '../../api/verificationApi';
import * as reportApi from '../../api/reportApi';
import * as disputeApi from '../../api/disputeApi';
import api from '../../api/axiosInstance';
import * as userApi from '../../api/userApi';
import Swal from 'sweetalert2';
import StatusBadge from '../../components/StatusBadge';

export default function ReviewBatch() {
  const { cycleId } = useParams();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [selectedVerifiers, setSelectedVerifiers] = useState([]);
  const [assignError, setAssignError] = useState('');
  const [resolveText, setResolveText] = useState({});

  const { data: cycle } = useQuery({ queryKey: ['cycle', cycleId], queryFn: () => cycleApi.getById(cycleId).then(r => r.data) });
  const { data: tasks } = useQuery({ queryKey: ['tasks', cycleId], queryFn: () => verificationApi.getByCycle(cycleId).then(r => r.data).catch(() => []) });
  const { data: completion } = useQuery({ queryKey: ['completion', cycleId], queryFn: () => verificationApi.getCompletion(cycleId).then(r => r.data).catch(() => ({ completionPercentage: 0 })) });
  const { data: disputes } = useQuery({ queryKey: ['disputes', cycleId], queryFn: () => disputeApi.getByCycle(cycleId).then(r => r.data).catch(() => []) });

  // Check if HOD exists for this cycle's department
  const { data: hodCheck } = useQuery({
    queryKey: ['hod-check', cycle?.department],
    queryFn: () => cycleApi.checkHod(cycle.department).then(r => r.data),
    enabled: !!cycle?.department && cycle?.status === 'IN_PROGRESS',
  });
  const hasHod = hodCheck?.exists ?? true; // default to true while loading

  const hasOpenDisputes = disputes?.some(d => d.status === 'OPEN');
  const hasVerifierSignature = !!cycle?.verifierSignatureUrl;
  const allCustodiansResponded = tasks?.length > 0 && tasks.every(t => t.custodianAccepted !== null);
  const canSubmit = !hasOpenDisputes && hasHod && hasVerifierSignature && allCustodiansResponded;
  const canDownloadPdf = hasVerifierSignature && allCustodiansResponded;
  const [submitError, setSubmitError] = useState('');

  const { data: inventoryItems } = useQuery({
    queryKey: ['inventory', cycle?.department],
    queryFn: () => api.get(`/inventory/department/${cycle.department}`).then(r => r.data).catch(() => []),
    enabled: !!cycle?.department
  });

  // Fetch verifiers for the assignment dropdown
  const { data: verifiers } = useQuery({
    queryKey: ['verifiers'],
    queryFn: () => api.get('/users/role/VERIFIER').then(r => r.data).catch(() => []),
    enabled: !!cycle,
  });

  const assignMutation = useMutation({
    mutationFn: () => cycleApi.assignAndStart(cycleId, selectedVerifiers.map(v => v.id)),
    onSuccess: () => {
      queryClient.invalidateQueries(['cycle', cycleId]);
      queryClient.invalidateQueries(['tasks', cycleId]);
      setAssignError('');
    },
    onError: (err) => setAssignError(err.response?.data?.error || 'Failed to assign and start cycle'),
  });

  const submitMutation = useMutation({
    mutationFn: () => cycleApi.submitToHod(cycleId),
    onSuccess: () => { setSubmitError(''); queryClient.invalidateQueries(['cycle', cycleId]); },
    onError: (err) => setSubmitError(err.response?.data?.error || 'Failed to submit to HOD'),
  });

  const deleteMutation = useMutation({
    mutationFn: () => cycleApi.remove(cycleId),
    onSuccess: () => navigate('/coordinator'),
  });

  const resolveDisputeMutation = useMutation({
    mutationFn: ({ id, resolution }) => disputeApi.resolve(id, { resolution, resolvedById: user.userId }),
    onSuccess: () => queryClient.invalidateQueries(['disputes', cycleId])
  });

  const rejectDisputeMutation = useMutation({
    mutationFn: ({ id, resolution }) => disputeApi.rejectDispute(id, { resolution, resolvedById: user.userId }),
    onSuccess: () => queryClient.invalidateQueries(['disputes', cycleId])
  });

  const handleDownloadPdf = async () => {
    try {
      const { data } = await reportApi.downloadPdf(cycleId);
      const url = window.URL.createObjectURL(new Blob([data]));
      const link = document.createElement('a'); link.href = url; link.download = `report-${cycle?.name || cycleId}.pdf`; link.click();
    } catch (e) { alert('Failed to download PDF'); }
  };

  return (
    <div className="page-container fade-in">
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h1>{cycle?.name || 'Review Batch'}</h1>
            <p>{cycle?.department} — FY {cycle?.financialYear}</p>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <StatusBadge status={cycle?.status} />
            {cycle?.status !== 'DRAFT' && (
              <div style={{ position: 'relative' }}>
                <button
                  className="btn btn-ghost"
                  onClick={handleDownloadPdf}
                  disabled={!canDownloadPdf}
                  title={!canDownloadPdf ? 'Awaiting completion of all reviews' : 'Download PDF Report'}
                >
                  📄 PDF
                </button>
                {!canDownloadPdf && (
                  <span style={{ fontSize: 10, color: 'var(--accent)', position: 'absolute', bottom: -16, left: 0, right: 0, textAlign: 'center', whiteSpace: 'nowrap' }}>
                    {!hasVerifierSignature ? 'Awaiting verifier signature' : 'Awaiting custodian review'}
                  </span>
                )}
              </div>
            )}
            {cycle?.status === 'IN_PROGRESS' && (
              <div style={{ position: 'relative' }}>
                <button 
                  className="btn btn-primary" 
                  onClick={() => submitMutation.mutate()} 
                  disabled={submitMutation.isPending || !canSubmit}
                >
                  Submit to HOD
                </button>
                {!canSubmit && (
                  <span style={{ fontSize: 11, color: 'var(--danger)', position: 'absolute', bottom: -18, left: 0, right: 0, textAlign: 'center', whiteSpace: 'nowrap' }}>
                    {hasOpenDisputes ? 'Resolve disputes first' : 
                     !hasHod ? 'No HOD for this dept' : 
                     !hasVerifierSignature ? 'Awaiting signature' : 
                     'Awaiting custodian review'}
                  </span>
                )}
              </div>
            )}
            <button className="btn btn-danger btn-sm" onClick={() => {
              Swal.fire({
                title: 'Are you sure?',
                text: 'Delete this cycle? This will delete all associated verification tasks as well.',
                icon: 'warning',
                showCancelButton: true,
                confirmButtonText: 'Yes, delete it'
              }).then((result) => {
                if (result.isConfirmed) deleteMutation.mutate();
              });
            }}>Delete Cycle</button>
          </div>
        </div>
      </div>

      {/* Warning: No HOD for department */}
      {!hasHod && cycle?.status === 'IN_PROGRESS' && (
        <div className="glass-card" style={{ marginBottom: 16, borderLeft: '4px solid var(--danger)', background: 'rgba(239,68,68,0.06)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: 24 }}>⚠️</span>
            <div>
              <p style={{ margin: 0, fontWeight: 600, color: 'var(--danger)' }}>No HOD found for "{cycle?.department}"</p>
              <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--text-muted)' }}>Please ask the Admin to create an HOD user for this department before forwarding the cycle.</p>
            </div>
          </div>
        </div>
      )}

      {/* Submit error feedback */}
      {submitError && (
        <div className="glass-card" style={{ marginBottom: 16, borderLeft: '4px solid var(--danger)', background: 'rgba(239,68,68,0.06)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ color: 'var(--danger)', fontSize: 14 }}>❌ {submitError}</span>
            <button onClick={() => setSubmitError('')} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 16 }}>✕</button>
          </div>
        </div>
      )}

      {/* DRAFT: Show Assign Verifier panel */}
      {cycle?.status === 'DRAFT' && (
        <div className="glass-card" style={{ marginBottom: 24, borderColor: 'var(--primary)', borderWidth: 2 }}>
          <h3 style={{ marginBottom: 4, display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 24 }}>🎯</span> Assign Verifier & Start Cycle
          </h3>
          <p style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 16 }}>
            Select a verifier to assign all items in <strong>{cycle?.department}</strong> for verification. This will create one task per inventory item and start the cycle.
          </p>

          <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', flexWrap: 'wrap' }}>
            <div style={{ flex: 1, minWidth: 240 }}>
              <label className="form-label">Add Verifiers</label>
              <select
                className="form-select"
                value=""
                onChange={e => {
                  const val = e.target.value;
                  if (!val) return;
                  const verifier = verifiers.find(v => v.id === Number(val));
                  if (verifier && !selectedVerifiers.some(sv => sv.id === verifier.id)) {
                    setSelectedVerifiers([...selectedVerifiers, verifier]);
                  }
                }}
              >
                <option value="">Select verifiers to add...</option>
                {(verifiers || []).map(v => (
                  <option key={v.id} value={v.id}>
                    {v.fullName || v.username} {v.department ? `(${v.department})` : ''}
                  </option>
                ))}
              </select>

              {selectedVerifiers.length > 0 && (
                <div style={{ marginTop: 12, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {selectedVerifiers.map(v => (
                    <div key={v.id} style={{ 
                      display: 'flex', alignItems: 'center', gap: 8, 
                      padding: '4px 10px', background: 'var(--primary-light)', 
                      borderRadius: 20, fontSize: 13, color: 'var(--primary)' 
                    }}>
                      <span>{v.fullName || v.username}</span>
                      <button 
                        onClick={() => setSelectedVerifiers(selectedVerifiers.filter(sv => sv.id !== v.id))}
                        style={{ border: 'none', background: 'none', color: 'inherit', cursor: 'pointer', fontWeight: 'bold', padding: 0 }}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <button
              className="btn btn-primary"
              disabled={selectedVerifiers.length === 0 || assignMutation.isPending}
              onClick={() => assignMutation.mutate()}
              style={{ marginTop: 28 }}
            >
              {assignMutation.isPending ? 'Assigning...' : '🚀 Assign & Start'}
            </button>
          </div>

          {assignError && <div className="form-error" style={{ marginTop: 12 }}>{assignError}</div>}

          {!verifiers?.length && (
            <div style={{ marginTop: 12, padding: '10px 14px', background: 'var(--danger-glow)', borderRadius: 'var(--radius-sm)', fontSize: 13, color: 'var(--danger)' }}>
              ⚠️ No verifiers registered yet. Ask the Admin to create a user with the VERIFIER role first.
            </div>
          )}
        </div>
      )}

      {/* Stats */}
      {cycle?.status !== 'DRAFT' && (
        <div className="grid-3" style={{ marginBottom: 24 }}>
          <div className="stat-card primary"><div className="stat-value">{completion?.completionPercentage || 0}%</div><div className="stat-label">Completion</div></div>
          <div className="stat-card secondary"><div className="stat-value">{tasks?.filter(t => t.submitted).length || 0}</div><div className="stat-label">Verified</div></div>
          <div className="stat-card accent"><div className="stat-value">{tasks?.filter(t => !t.submitted).length || 0}</div><div className="stat-label">Pending</div></div>
        </div>
      )}

      {/* Tasks table */}
      <div className="glass-card" style={{ marginBottom: 24 }}>
        <h3 style={{ marginBottom: 16 }}>Verification Tasks</h3>
        {cycle?.status === 'DRAFT' ? (
          <div className="empty-state">
            <div className="empty-icon">⏳</div>
            <h3>Waiting for verifier assignment</h3>
            <p>Assign a verifier above to generate tasks for all items in this department</p>
          </div>
        ) : !tasks?.length ? (
          <div className="empty-state"><h3>No tasks found</h3></div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Task ID</th>
                  <th>Asset Tag</th>
                  <th>Name</th>
                  <th>Verifier</th>
                  <th>Remarks</th>
                  <th>Submitted</th>
                  <th>Custodian Status</th>
                </tr>
              </thead>
              <tbody>
                {tasks.map(t => {
                  const item = inventoryItems?.find(i => i.id === t.inventoryItemId);
                  return (
                    <tr key={t.id}>
                      <td>#{t.id}</td>
                      <td style={{ fontFamily: 'monospace', fontWeight: 500 }}>{item?.assetTagNumber || `Item #${t.inventoryItemId}`}</td>
                      <td>{item?.assetName || '—'}</td>
                      <td>
                        {(() => {
                          const v = verifiers?.find(v => v.id === t.verifierId);
                          return v ? v.fullName || v.username : `Verifier #${t.verifierId}`;
                        })()}
                      </td>
                      <td style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis' }}>{t.remarks || '—'}</td>
                      <td>{t.submitted ? '✅' : '⏳'}</td>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                          <span style={{ fontSize: 13, fontWeight: 500 }}>{item?.department || 'Unknown'}</span>
                          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                            {t.custodianAccepted === true ? '✅ Accepted' : t.custodianAccepted === false ? '❌ Rejected' : '⏳ Pending'}
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Disputes section */}
      {disputes?.length > 0 && (
        <div className="glass-card">
          <h3 style={{ marginBottom: 16 }}>Custodian Disputes</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {disputes.map(d => (
              <div key={d.id} style={{ padding: 16, border: '1px solid var(--border-glass)', borderRadius: 8, background: 'var(--bg-glass-hover)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
                  <div>
                    <span style={{ fontWeight: 600 }}>Dispute #{d.id}</span>
                    <span style={{ margin: '0 8px', color: 'var(--text-muted)' }}>|</span>
                    <span style={{ fontSize: 13 }}>Task #{d.verificationTaskId}</span>
                  </div>
                  <StatusBadge status={d.status} />
                </div>
                
                <div style={{ marginBottom: 16 }}>
                  <span style={{ display: 'block', fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>Reason from Custodian:</span>
                  <p style={{ margin: 0, padding: 12, background: 'var(--bg-dark)', borderRadius: 4, fontSize: 14 }}>{d.reason}</p>
                </div>

                {d.status === 'OPEN' ? (
                  <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                    <div style={{ flex: 1 }}>
                      <input 
                        type="text" 
                        className="form-input" 
                        placeholder="Resolution / Notes..." 
                        value={resolveText[d.id] || ''} 
                        onChange={e => setResolveText(prev => ({...prev, [d.id]: e.target.value}))}
                      />
                    </div>
                    <button 
                      className="btn btn-secondary btn-sm" 
                      onClick={() => resolveDisputeMutation.mutate({ id: d.id, resolution: resolveText[d.id] || '' })}
                      disabled={resolveDisputeMutation.isPending || !resolveText[d.id]}
                    >
                      Resolve
                    </button>
                    <button 
                      className="btn btn-danger btn-sm" 
                      onClick={() => rejectDisputeMutation.mutate({ id: d.id, resolution: resolveText[d.id] || '' })}
                      disabled={rejectDisputeMutation.isPending || !resolveText[d.id]}
                    >
                      Reject
                    </button>
                  </div>
                ) : (
                  <div>
                    <span style={{ display: 'block', fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>Coordinator Resolution:</span>
                    <p style={{ margin: 0, fontStyle: 'italic', color: d.status === 'RESOLVED' ? 'var(--secondary)' : 'var(--danger)' }}>{d.resolution || 'No notes provided.'}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
