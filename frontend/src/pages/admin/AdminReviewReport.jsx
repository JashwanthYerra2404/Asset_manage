import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as cycleApi from '../../api/cycleApi';
import * as verificationApi from '../../api/verificationApi';
import * as reportApi from '../../api/reportApi';
import StatusBadge from '../../components/StatusBadge';
import Swal from 'sweetalert2';

export default function AdminReviewReport() {
  const { cycleId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: cycle } = useQuery({ queryKey: ['cycle', cycleId], queryFn: () => cycleApi.getById(cycleId).then(r => r.data) });
  const { data: tasks } = useQuery({ queryKey: ['tasks', cycleId], queryFn: () => verificationApi.getByCycle(cycleId).then(r => r.data) });

  const finalizeMutation = useMutation({
    mutationFn: () => cycleApi.finalize(cycleId),
    onSuccess: () => { queryClient.invalidateQueries(); navigate('/admin'); }
  });

  const handlePdf = async () => {
    const { data } = await reportApi.downloadPdf(cycleId);
    const url = window.URL.createObjectURL(new Blob([data]));
    const link = document.createElement('a'); link.href = url; link.download = `report-${cycleId}.pdf`; link.click();
  };

  const available = tasks?.filter(t => t.status === 'AVAILABLE').length || 0;
  const issues = tasks?.filter(t => t.status && t.status !== 'AVAILABLE' && t.status !== 'NOT_VERIFIED').length || 0;

  return (
    <div className="page-container fade-in">
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div><h1>Review & Finalize Report</h1><p>{cycle?.name} — {cycle?.department}</p></div>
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
        <h3 style={{ marginBottom: 16 }}>Signatures</h3>
        <div style={{ display: 'flex', gap: 32 }}>
          <div>
            <p style={{ fontWeight: 600, marginBottom: 8 }}>Verifier Signature(s)</p>
            {cycle?.verifierSignatureUrls ? (
              <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                {cycle.verifierSignatureUrls.split(',').filter(url => url).map((url, i) => (
                  <img key={i} src={url} alt={`Verifier Signature ${i + 1}`} style={{ maxWidth: 200, border: '1px solid var(--border)', borderRadius: 8, padding: 8, background: '#fff' }} />
                ))}
              </div>
            ) : cycle?.verifierSignatureUrl ? (
              <img src={cycle.verifierSignatureUrl} alt="Verifier Signature" style={{ maxWidth: 200, border: '1px solid var(--border)', borderRadius: 8, padding: 8, background: '#fff' }} />
            ) : (
              <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>Not yet signed</p>
            )}
          </div>
          <div>
            <p style={{ fontWeight: 600, marginBottom: 8 }}>HOD Signature</p>
            {cycle?.hodSignatureUrl ? (
              <img src={cycle.hodSignatureUrl} alt="HOD Signature" style={{ maxWidth: 200, border: '1px solid var(--border)', borderRadius: 8, padding: 8, background: '#fff' }} />
            ) : (
              <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>Not yet signed</p>
            )}
          </div>
        </div>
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
        <h3 style={{ marginBottom: 16 }}>Final Decision</h3>
        <p style={{ color: 'var(--text-muted)', marginBottom: 20, fontSize: 14 }}>
          Finalizing will lock all department inventory data and cryptographically seal the PDF report. This action cannot be undone.
        </p>
        <button
          className="btn btn-primary"
          style={{ fontSize: 16, padding: '14px 32px' }}
          onClick={() => {
            Swal.fire({
              title: 'Are you sure?',
              text: 'Are you sure you want to finalize this cycle? This will lock all inventory data.',
              icon: 'warning',
              showCancelButton: true,
              confirmButtonText: 'Yes, Finalize & Lock'
            }).then((result) => {
              if (result.isConfirmed) finalizeMutation.mutate();
            });
          }}
          disabled={finalizeMutation.isPending}
        >
          {finalizeMutation.isPending ? 'Finalizing...' : '🔒 Finalize & Lock'}
        </button>
      </div>
    </div>
  );
}
