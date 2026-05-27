import { useState, useMemo, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import SignatureCanvas from 'react-signature-canvas';
import Swal from 'sweetalert2';
import { useAuth } from '../../auth/AuthContext';
import * as verificationApi from '../../api/verificationApi';
import * as cycleApi from '../../api/cycleApi';
import * as inventoryApi from '../../api/inventoryApi';
import StatusBadge from '../../components/StatusBadge';
import DonutChart from '../../components/charts/DonutChart';

export default function VerifierDashboard() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const sigPad = useRef({});
  const [filterIncomplete, setFilterIncomplete] = useState(false);
  const [selectedTasks, setSelectedTasks] = useState([]);
  const [showSignModal, setShowSignModal] = useState(false);
  const [signingCycleId, setSigningCycleId] = useState('');
  const [signatureMethod, setSignatureMethod] = useState('draw');
  const [uploadedSignatureUrl, setUploadedSignatureUrl] = useState('');

  // Fetch tasks for the verifier
  const { data: tasks, isLoading: isLoadingTasks } = useQuery({
    queryKey: ['my-tasks'],
    queryFn: () => verificationApi.getMyTasks(user.userId).then(r => r.data)
  });

  // Fetch inventory items to display asset details
  const { data: inventoryItems, isLoading: isLoadingInventory } = useQuery({
    queryKey: ['inventory'],
    queryFn: () => inventoryApi.getAll().then(r => r.data)
  });

  // Fetch all cycles to show cycle names instead of IDs
  const { data: allCycles } = useQuery({
    queryKey: ['all-cycles-list'],
    queryFn: () => cycleApi.getAll().then(r => r.data)
  });

  const cycleMap = useMemo(() => {
    const map = new Map();
    if (allCycles) {
      allCycles.forEach(c => {
        map.set(c.id, c);
        map.set(String(c.id), c); // Also set string version just in case
      });
    }
    return map;
  }, [allCycles]);

  // Bulk verification mutation
  const bulkSubmitMutation = useMutation({
    mutationFn: (taskIds) => verificationApi.bulkSubmit(taskIds),
    onSuccess: () => {
      queryClient.invalidateQueries(['my-tasks']);
      setSelectedTasks([]);
      alert('Selected assets verified as Good condition successfully!');
    },
    onError: (err) => {
      alert(err.response?.data?.error || 'Failed to bulk verify assets');
    }
  });

  const signCycleMutation = useMutation({
    mutationFn: ({ cycleId, signature }) => cycleApi.verifierSubmit(cycleId, user.userId, signature),
    onSuccess: () => {
      setShowSignModal(false);
      setSigningCycleId('');
      alert('Verification report signed successfully!');
    },
    onError: (err) => {
      alert(err.response?.data?.error || 'Failed to submit signature');
    }
  });

  const pending = tasks?.filter(t => !t.submitted).length || 0;
  const done = tasks?.filter(t => t.submitted).length || 0;

  const inventoryMap = useMemo(() => {
    const map = new Map();
    if (inventoryItems) {
      inventoryItems.forEach(i => map.set(i.id, i));
    }
    return map;
  }, [inventoryItems]);

  const getItemDetails = (itemId) => inventoryMap.get(itemId) || null;

  // Filter tasks based on the checkbox
  let filteredTasks = tasks || [];
  if (filterIncomplete) {
    filteredTasks = filteredTasks.filter(t => !t.submitted);
  }

  // Handle row selection
  const toggleSelection = (taskId) => {
    setSelectedTasks(prev =>
      prev.includes(taskId) ? prev.filter(id => id !== taskId) : [...prev, taskId]
    );
  };

  // Handle select all
  const handleSelectAll = (e) => {
    if (e.target.checked) {
      const selectableIds = filteredTasks.filter(t => !t.submitted).map(t => t.id);
      setSelectedTasks(selectableIds);
    } else {
      setSelectedTasks([]);
    }
  };

  const handleBulkVerify = () => {
    if (!selectedTasks.length) return;
    Swal.fire({
      title: 'Confirm',
      text: `Are you sure you want to verify ${selectedTasks.length} assets as Good Condition?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Yes, Verify'
    }).then((result) => {
      if (result.isConfirmed) {
        bulkSubmitMutation.mutate(selectedTasks);
      }
    });
  };

  const handleSignSubmit = () => {
    if (!signingCycleId) {
      alert('Please select a cycle to sign for.');
      return;
    }
    let signatureBase64 = '';
    if (signatureMethod === 'draw') {
      if (sigPad.current.isEmpty()) {
        alert('Please provide a signature.');
        return;
      }
      signatureBase64 = sigPad.current.getCanvas().toDataURL('image/png');
    } else {
      if (!uploadedSignatureUrl) {
        alert('Please upload a signature image.');
        return;
      }
      signatureBase64 = uploadedSignatureUrl;
    }
    signCycleMutation.mutate({ cycleId: signingCycleId, signature: signatureBase64 });
  };

  const isLoading = isLoadingTasks || isLoadingInventory;
  
  const uniqueCycles = useMemo(() => {
    if (!tasks) return [];
    // Get unique cycle IDs that the current verifier is assigned to
    const cycles = new Set(tasks.map(t => t.cycleId));
    return Array.from(cycles).filter(id => {
      const cycle = cycleMap.get(id);
      
      // Only show cycles that are still IN_PROGRESS (verifier stage)
      // AND that the current verifier has NOT signed yet
      if (cycle?.status !== 'IN_PROGRESS') return false;
      
      const signedList = cycle?.signedVerifiers ? cycle.signedVerifiers.split(',') : [];
      if (signedList.includes(String(user.userId))) return false;

      // Only show the cycle for signing if the current verifier has completed ALL their tasks in it
      const myTasksInCycle = tasks.filter(t => t.cycleId === id);
      const allDone = myTasksInCycle.length > 0 && myTasksInCycle.every(t => t.submitted);
      
      return allDone;
    });
  }, [tasks, cycleMap, user.userId]);

  // Analytics data
  const statusBreakdown = useMemo(() => {
    if (!tasks) return [];
    const statusCounts = {};
    tasks.forEach(t => {
      const s = t.submitted ? (t.status || 'AVAILABLE') : 'PENDING';
      statusCounts[s] = (statusCounts[s] || 0) + 1;
    });
    const colors = { AVAILABLE: '#10b981', PENDING: '#f59e0b', COULDNT_LOCATE: '#ef4444', OBSOLETE_UNSERVICEABLE: '#8b5cf6', RELOCATED: '#06b6d4' };
    return Object.entries(statusCounts).map(([label, value]) => ({
      label: label.replace(/_/g, ' '),
      value,
      color: colors[label] || '#7c5cfc',
    }));
  }, [tasks]);

  return (
    <div className="page-container fade-in">
      <div className="page-header">
        <h1>Verifier Dashboard</h1>
        <p>Your assigned verification tasks</p>
      </div>

      {/* Analytics Section */}
      <div style={{ display: 'flex', gap: 24, marginBottom: 32, flexWrap: 'wrap' }}>
        <div className="grid-3" style={{ flex: 2, minWidth: 300 }}>
          <div className="stat-card primary">
            <div className="stat-value">{tasks?.length || 0}</div>
            <div className="stat-label">Total Tasks</div>
          </div>
          <div className="stat-card accent">
            <div className="stat-value">{pending}</div>
            <div className="stat-label">Pending</div>
          </div>
          <div className="stat-card secondary">
            <div className="stat-value">{done}</div>
            <div className="stat-label">Completed</div>
          </div>
        </div>
        {statusBreakdown.length > 0 && (
          <div className="glass-card" style={{ flex: 1, minWidth: 220, display: 'flex', justifyContent: 'center', alignItems: 'center', padding: 20 }}>
            <DonutChart data={statusBreakdown} size={160} strokeWidth={24} title="Verification Status" />
          </div>
        )}
      </div>

      <div className="glass-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h3 style={{ margin: 0 }}>My Tasks</h3>
          <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 14 }}>
              <input
                type="checkbox"
                checked={filterIncomplete}
                onChange={e => setFilterIncomplete(e.target.checked)}
                style={{ accentColor: 'var(--primary)', width: 16, height: 16 }}
              />
              Show Incomplete Only
            </label>
            <button
              className="btn btn-primary btn-sm"
              disabled={selectedTasks.length === 0 || bulkSubmitMutation.isPending}
              onClick={handleBulkVerify}
            >
              {bulkSubmitMutation.isPending ? 'Verifying...' : `Bulk Verify Selected (${selectedTasks.length})`}
            </button>
            {uniqueCycles.length > 0 && (
              <button className="btn btn-secondary btn-sm" onClick={() => setShowSignModal(true)}>
                Sign Report
              </button>
            )}
          </div>
        </div>

        {isLoading ? (
          <p className="loading-pulse">Loading data...</p>
        ) : !tasks?.length ? (
          <div className="empty-state">
            <div className="empty-icon">📋</div>
            <h3>No tasks assigned</h3>
          </div>
        ) : filteredTasks.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">🎉</div>
            <h3>All caught up!</h3>
            <p>No incomplete tasks to show.</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: 40, textAlign: 'center' }}>
                    <input
                      type="checkbox"
                      onChange={handleSelectAll}
                      checked={
                        selectedTasks.length > 0 &&
                        selectedTasks.length === filteredTasks.filter(t => !t.submitted).length
                      }
                      style={{ accentColor: 'var(--primary)', width: 16, height: 16, cursor: 'pointer' }}
                    />
                  </th>
                  <th>Task ID</th>
                  <th>Asset Tag</th>
                  <th>Name</th>
                  <th>Location</th>
                  <th>Status</th>
                  <th>Submitted</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredTasks.map(t => {
                  const item = getItemDetails(t.inventoryItemId);
                  return (
                    <tr key={t.id}>
                      <td style={{ textAlign: 'center' }}>
                        <input
                          type="checkbox"
                          checked={selectedTasks.includes(t.id)}
                          onChange={() => toggleSelection(t.id)}
                          disabled={t.submitted}
                          style={{ accentColor: 'var(--primary)', width: 16, height: 16, cursor: t.submitted ? 'not-allowed' : 'pointer' }}
                        />
                      </td>
                      <td>#{t.id}</td>
                      <td style={{ fontFamily: 'monospace', fontWeight: 500 }}>{item?.assetTagNumber || '—'}</td>
                      <td>{item?.assetName || '—'}</td>
                      <td>{item?.assetLocation || '—'}</td>
                      <td>{t.status ? <StatusBadge status={t.status} /> : item?.status ? <StatusBadge status={item.status} /> : '—'}</td>
                      <td>{t.submitted ? '✅' : '⏳'}</td>
                      <td>
                        {!t.submitted && (
                          <Link to={`/verifier/verify/${t.id}`} className="btn btn-primary btn-sm">
                            Verify
                          </Link>
                        )}
                        {t.submitted && (
                          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Verified</span>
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

      {showSignModal && (
        <div className="modal-overlay">
          <div className="modal fade-in" style={{ maxWidth: 600 }}>
            <h2>Sign Verification Report</h2>
            <p style={{ marginBottom: 16 }}>Please select the cycle you are completing and provide your e-signature below. This signature will be attached to the final PDF report.</p>
            
            <div className="form-group">
              <label>Select Cycle</label>
              <select value={signingCycleId} onChange={(e) => setSigningCycleId(e.target.value)} className="input-field" style={{ marginBottom: 16 }}>
                <option value="">-- Select Cycle --</option>
                {uniqueCycles.map(id => {
                  const cycle = cycleMap.get(id);
                  return (
                    <option key={id} value={id}>
                      {cycle ? `${cycle.name} (${cycle.department})` : `Cycle #${id}`}
                    </option>
                  );
                })}
              </select>
            </div>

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
              <>
                <div style={{ border: '2px dashed var(--border-glass)', borderRadius: 8, background: '#fff' }}>
                  <SignatureCanvas 
                    ref={sigPad} 
                    penColor="black"
                    canvasProps={{ width: 560, height: 200, className: 'sigCanvas' }} 
                  />
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8 }}>
                  <button className="btn btn-ghost btn-sm" onClick={() => sigPad.current.clear()}>Clear Signature</button>
                </div>
              </>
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
                    <img src={uploadedSignatureUrl} alt="Signature Preview" style={{ maxHeight: 150, marginTop: 10 }} />
                  </div>
                )}
              </div>
            )}

            <div className="modal-actions" style={{ marginTop: 24 }}>
              <button className="btn btn-secondary" onClick={() => setShowSignModal(false)}>Cancel</button>
              <button 
                className="btn btn-primary" 
                onClick={handleSignSubmit}
                disabled={signCycleMutation.isPending}
              >
                {signCycleMutation.isPending ? 'Submitting...' : 'Submit Signature'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
