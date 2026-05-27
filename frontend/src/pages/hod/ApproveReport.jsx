import { useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import SignatureCanvas from 'react-signature-canvas';
import Swal from 'sweetalert2';
import * as cycleApi from '../../api/cycleApi';
import * as verificationApi from '../../api/verificationApi';
import * as reportApi from '../../api/reportApi';
import StatusBadge from '../../components/StatusBadge';

export default function ApproveReport() {
  const { cycleId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const sigPad = useRef({});
  const [showSignModal, setShowSignModal] = useState(false);
  const [signatureMethod, setSignatureMethod] = useState('draw');
  const [uploadedSignatureUrl, setUploadedSignatureUrl] = useState('');

  const { data: cycle } = useQuery({ queryKey: ['cycle', cycleId], queryFn: () => cycleApi.getById(cycleId).then(r => r.data) });
  const { data: tasks } = useQuery({ queryKey: ['tasks', cycleId], queryFn: () => verificationApi.getByCycle(cycleId).then(r => r.data) });

  const approveMutation = useMutation({
    mutationFn: (signature) => cycleApi.complete(cycleId, signature),
    onSuccess: () => { queryClient.invalidateQueries(); navigate('/hod'); }
  });
  const recheckMutation = useMutation({ mutationFn: () => cycleApi.recheck(cycleId), onSuccess: () => { queryClient.invalidateQueries(); navigate('/hod'); } });

  const handlePdf = async () => {
    const { data } = await reportApi.downloadPdf(cycleId);
    const url = window.URL.createObjectURL(new Blob([data]));
    const link = document.createElement('a'); link.href = url; link.download = `report-${cycleId}.pdf`; link.click();
  };

  const handleApproveClick = () => {
    setShowSignModal(true);
  };

  const handleSignAndApprove = () => {
    let signatureBase64 = '';
    if (signatureMethod === 'draw') {
      if (sigPad.current.isEmpty()) {
        alert('Please provide your signature before approving.');
        return;
      }
      signatureBase64 = sigPad.current.getCanvas().toDataURL('image/png');
    } else {
      if (!uploadedSignatureUrl) {
        alert('Please upload a signature image before approving.');
        return;
      }
      signatureBase64 = uploadedSignatureUrl;
    }
    approveMutation.mutate(signatureBase64);
  };

  const available = tasks?.filter(t => t.status === 'AVAILABLE').length || 0;
  const issues = tasks?.filter(t => t.status && t.status !== 'AVAILABLE' && t.status !== 'NOT_VERIFIED').length || 0;

  return (
    <div className="page-container fade-in">
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div><h1>Approve Report</h1><p>{cycle?.name} — {cycle?.department}</p></div>
          <button className="btn btn-ghost" onClick={handlePdf}>📄 Download PDF</button>
        </div>
      </div>

      <div className="grid-4" style={{ marginBottom: 24 }}>
        <div className="stat-card primary"><div className="stat-value">{tasks?.length || 0}</div><div className="stat-label">Total</div></div>
        <div className="stat-card secondary"><div className="stat-value">{available}</div><div className="stat-label">Available</div></div>
        <div className="stat-card danger"><div className="stat-value">{issues}</div><div className="stat-label">Issues</div></div>
        <div className="stat-card accent"><div className="stat-value">{cycle?.verifiedItems || 0}</div><div className="stat-label">Verified</div></div>
      </div>

      <div className="glass-card" style={{ marginBottom: 24 }}>
        <h3 style={{ marginBottom: 16 }}>Verification Summary</h3>
        <table className="data-table">
          <thead><tr><th>Item</th><th>Status</th><th>Remarks</th><th>Custodian</th></tr></thead>
          <tbody>
            {(tasks || []).map(t => (
              <tr key={t.id}>
                <td>#{t.inventoryItemId}</td>
                <td>{t.status ? <StatusBadge status={t.status} /> : '—'}</td>
                <td>{t.remarks || '—'}</td>
                <td>{t.custodianAccepted === true ? '✅' : t.custodianAccepted === false ? '❌' : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="glass-card">
        <h3 style={{ marginBottom: 16 }}>Decision</h3>
        <p style={{ color: 'var(--text-muted)', marginBottom: 20, fontSize: 14 }}>Approving will send the report to the Admin for final sign-off. Your e-signature is required. Rejecting will fully restart the cycle — all verification data will be cleared and the coordinator will need to re-assign verifiers.</p>
        <div style={{ display: 'flex', gap: 12 }}>
          <button className="btn btn-secondary" style={{ fontSize: 16, padding: '14px 32px' }} onClick={handleApproveClick} disabled={approveMutation.isPending}>✅ Approve & Send to Admin</button>
          <button className="btn btn-danger" onClick={() => {
            Swal.fire({
              title: 'Are you sure?',
              text: 'This will fully restart the cycle. All verification tasks will be deleted and the coordinator will need to start fresh.',
              icon: 'warning',
              showCancelButton: true,
              confirmButtonText: 'Yes, Reject & Restart'
            }).then((result) => {
              if (result.isConfirmed) recheckMutation.mutate();
            });
          }} disabled={recheckMutation.isPending}>↩ Reject & Restart Cycle</button>
        </div>
      </div>

      {showSignModal && (
        <div className="modal-overlay">
          <div className="modal fade-in" style={{ maxWidth: 600 }}>
            <h2>Sign & Send to Admin</h2>
            <p style={{ marginBottom: 16 }}>Please provide your e-signature below to approve this verification cycle and forward it to the Admin for final sign-off. Your signature will be embedded in the final PDF report.</p>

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
                onClick={handleSignAndApprove}
                disabled={approveMutation.isPending}
              >
                {approveMutation.isPending ? 'Approving...' : 'Sign & Approve'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
