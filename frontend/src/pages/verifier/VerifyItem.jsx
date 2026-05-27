import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import * as verificationApi from '../../api/verificationApi';
import * as inventoryApi from '../../api/inventoryApi';
import FileUpload from '../../components/FileUpload';

export default function VerifyItem() {
  const { taskId } = useParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState('AVAILABLE');
  const [remarks, setRemarks] = useState('');
  const [comments, setComments] = useState('');
  const [uploadMsg, setUploadMsg] = useState('');

  const { data: task } = useQuery({ queryKey: ['task', taskId], queryFn: () => verificationApi.getById(taskId).then(r => r.data) });
  const { data: item } = useQuery({ queryKey: ['item', task?.inventoryItemId], queryFn: () => inventoryApi.getById(task.inventoryItemId).then(r => r.data), enabled: !!task?.inventoryItemId });

  const submitMutation = useMutation({
    mutationFn: () => verificationApi.submit(taskId, { status, remarks, comments }),
    onSuccess: () => navigate('/verifier'),
  });

  const uploadMutation = useMutation({
    mutationFn: (file) => verificationApi.uploadImage(taskId, file),
    onSuccess: () => setUploadMsg('✅ Image uploaded'),
    onError: () => setUploadMsg('❌ Upload failed'),
  });

  return (
    <div className="page-container fade-in">
      <div className="page-header"><h1>Verify Item</h1><p>Task #{taskId}</p></div>

      {item && (
        <div className="glass-card" style={{ marginBottom: 24 }}>
          <h3 style={{ marginBottom: 12 }}>Asset Details</h3>
          <div className="grid-3">
            <div><span className="form-label">Tag Number</span><p style={{ fontFamily: 'monospace' }}>{item.assetTagNumber}</p></div>
            <div><span className="form-label">Asset Name</span><p>{item.assetName}</p></div>
            <div><span className="form-label">Location</span><p>{item.assetLocation || '—'}</p></div>
            <div><span className="form-label">Department</span><p>{item.department || '—'}</p></div>
            <div><span className="form-label">Supplier</span><p>{item.supplierName || '—'}</p></div>
            <div><span className="form-label">Value</span><p>{item.assetValue != null ? `₹${Number(item.assetValue).toLocaleString('en-IN')}` : '—'}</p></div>
          </div>
        </div>
      )}

      <div className="grid-2">
        <div className="glass-card">
          <h3 style={{ marginBottom: 16 }}>Verification</h3>
          <div className="form-group">
            <label className="form-label">Status *</label>
            <select className="form-select" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="AVAILABLE">Available</option>
              <option value="COULDNT_LOCATE">Couldn't Locate</option>
              <option value="OBSOLETE_UNSERVICEABLE">Obsolete / Unserviceable</option>
              <option value="RELOCATED">Relocated</option>
            </select>
          </div>
          <div className="form-group"><label className="form-label">Remarks</label><textarea className="form-input" value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Verification remarks..." /></div>
          <div className="form-group"><label className="form-label">Comments</label><textarea className="form-input" value={comments} onChange={(e) => setComments(e.target.value)} placeholder="Additional comments..." /></div>
          <button className="btn btn-primary" onClick={() => submitMutation.mutate()} disabled={submitMutation.isPending}>{submitMutation.isPending ? 'Submitting...' : 'Submit Verification'}</button>
        </div>

        <div className="glass-card">
          <h3 style={{ marginBottom: 8 }}>Upload Image <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 400 }}>(optional)</span></h3>
          <p style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 16 }}>Verification images are optional — submission is never blocked.</p>
          <FileUpload label="Upload verification image" accept="image/*" onFileSelect={(file) => uploadMutation.mutate(file)} />
          {uploadMsg && <p style={{ marginTop: 12, fontSize: 13 }}>{uploadMsg}</p>}
        </div>
      </div>
    </div>
  );
}
