import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../auth/AuthContext';
import * as verificationApi from '../../api/verificationApi';
import * as disputeApi from '../../api/disputeApi';
import * as inventoryApi from '../../api/inventoryApi';
import StatusBadge from '../../components/StatusBadge';

export default function ReviewVerification() {
  const { taskId: itemId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [disputeReason, setDisputeReason] = useState('');
  const [showDispute, setShowDispute] = useState(false);
  const [newLocation, setNewLocation] = useState('');

  const { data: task } = useQuery({ queryKey: ['task-by-item', itemId], queryFn: () => verificationApi.getByItemId(itemId).then(r => r.data).catch(() => null) });
  const actualTaskId = task?.id;

  const { data: images } = useQuery({ queryKey: ['images', actualTaskId], queryFn: () => verificationApi.getImages(actualTaskId).then(r => r.data), enabled: !!actualTaskId });

  const acceptMutation = useMutation({ mutationFn: () => verificationApi.accept(actualTaskId), onSuccess: () => navigate('/custodian') });
  const disputeMutation = useMutation({
    mutationFn: () => disputeApi.raise({ verificationTaskId: actualTaskId, raisedById: user.userId, reason: disputeReason, evidence: '' }),
    onSuccess: () => navigate('/custodian'),
  });

  const updateLocationMutation = useMutation({
    mutationFn: () => inventoryApi.updateLocation(itemId, newLocation),
    onSuccess: () => {
      alert('Location updated successfully!');
      setNewLocation('');
      queryClient.invalidateQueries(['my-items']);
    }
  });

  return (
    <div className="page-container fade-in">
      <div className="page-header"><h1>Review Verification</h1><p>{actualTaskId ? `Task #${actualTaskId}` : 'No verification task found for this item yet'}</p></div>

      {task && (
        <div className="glass-card" style={{ marginBottom: 24 }}>
          <div className="grid-2">
            <div><span className="form-label">Status</span><p>{task.status ? <StatusBadge status={task.status} /> : '—'}</p></div>
            <div><span className="form-label">Submitted</span><p>{task.submitted ? '✅ Yes' : '⏳ No'}</p></div>
            <div><span className="form-label">Remarks</span><p>{task.remarks || '—'}</p></div>
            <div><span className="form-label">Comments</span><p>{task.comments || '—'}</p></div>
            {task.submitted && task.custodianAccepted === null && (
              <div style={{ gridColumn: 'span 2', marginTop: 12 }}>
                <div style={{ 
                  background: 'rgba(239,159,39,0.08)',
                  padding: '12px 16px',
                  borderRadius: 10,
                  border: '1px solid rgba(239,159,39,0.2)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  width: 'fit-content'
                }}>
                  <span style={{ fontSize: 20 }}>⏱️</span>
                  <div>
                    <span style={{ display: 'block', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.8, color: 'var(--accent)', marginBottom: 2 }}>Auto-Approval Deadline</span>
                    <span style={{ fontSize: 15, fontWeight: 700, color: 'var(--accent)' }}>
                      {(() => {
                        const expiry = new Date(new Date(task.updatedAt).getTime() + 48 * 60 * 60 * 1000);
                        const now = new Date();
                        const diff = expiry - now;
                        if (diff <= 0) return 'Auto-approving soon...';
                        const hrs = Math.floor(diff / (1000 * 60 * 60));
                        const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
                        return `${hrs}h ${mins}m remaining`;
                      })()}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {task?.status === 'RELOCATED' && (
        <div className="glass-card" style={{ marginBottom: 24, borderColor: 'var(--accent)', borderWidth: 1 }}>
          <h3 style={{ marginBottom: 12 }}>Update Asset Location</h3>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 16 }}>The verifier has marked this asset as relocated. Please update its present location in the system.</p>
          <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
            <div style={{ flex: 1 }}>
              <input 
                type="text" 
                className="form-input" 
                placeholder="Enter new location (e.g. Room 102)" 
                value={newLocation} 
                onChange={e => setNewLocation(e.target.value)}
              />
            </div>
            <button 
              className="btn btn-primary" 
              onClick={() => updateLocationMutation.mutate()} 
              disabled={!newLocation || updateLocationMutation.isPending}
            >
              {updateLocationMutation.isPending ? 'Updating...' : 'Update Location'}
            </button>
          </div>
        </div>
      )}

      {images?.images?.length > 0 && (
        <div className="glass-card" style={{ marginBottom: 24 }}>
          <h3 style={{ marginBottom: 12 }}>Verification Images</h3>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            {images.images.map((url, i) => <img key={i} src={url} alt={`Verification ${i + 1}`} style={{ maxWidth: 200, borderRadius: 8, border: '1px solid var(--border-glass)' }} />)}
          </div>
        </div>
      )}

      <div className="glass-card">
        <div style={{ display: 'flex', gap: 12 }}>
          <button className="btn btn-secondary" onClick={() => acceptMutation.mutate()} disabled={!actualTaskId || acceptMutation.isPending}>✅ Accept Verification</button>
          <button className="btn btn-danger" onClick={() => setShowDispute(!showDispute)} disabled={!actualTaskId}>⚠ Raise Dispute</button>
        </div>

        {showDispute && (
          <div style={{ marginTop: 20 }}>
            <div className="form-group"><label className="form-label">Reason for Dispute *</label><textarea className="form-input" value={disputeReason} onChange={(e) => setDisputeReason(e.target.value)} placeholder="Explain why you are disputing the verifier's remarks..." /></div>
            <button className="btn btn-danger" onClick={() => disputeMutation.mutate()} disabled={!disputeReason || disputeMutation.isPending}>Submit Dispute</button>
          </div>
        )}
      </div>
    </div>
  );
}
