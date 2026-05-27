import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useAuth } from '../../auth/AuthContext';
import * as userApi from '../../api/userApi';
import * as certificateApi from '../../api/certificateApi';
import Swal from 'sweetalert2';

export default function AdminCertificates() {
  const { user } = useAuth();
  const [selectedCustodianId, setSelectedCustodianId] = useState('');

  const { data: custodians } = useQuery({
    queryKey: ['custodians'],
    queryFn: () => userApi.getUsersByRole('CUSTODIAN').then(r => r.data).catch(() => []),
  });
    
  const { data: certificates, refetch } = useQuery({
    queryKey: ['all-certificates'],
    queryFn: () => certificateApi.getAllRequests().then(r => r.data).catch(() => []),
  });

  const requestMutation = useMutation({
    mutationFn: (data) => certificateApi.requestCertificate(data),
    onSuccess: () => {
      alert('Certificate requested successfully.');
      setSelectedCustodianId('');
      refetch();
    },
    onError: () => alert('Failed to request certificate.'),
  });

  const handleRequest = () => {
    if (!selectedCustodianId) return;
    requestMutation.mutate({ custodianId: Number(selectedCustodianId), adminId: user.userId });
  };

  const handleRequestAll = async () => {
    if (!custodians || custodians.length === 0) return;
    Swal.fire({
      title: 'Confirm',
      text: `Request inventory certificates from all ${custodians.length} custodians?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Yes, Request All'
    }).then(async (result) => {
      if (result.isConfirmed) {
        for (const custodian of custodians) {
          try {
            await certificateApi.requestCertificate({ custodianId: custodian.id, adminId: user.userId });
          } catch (err) {
            console.error('Failed to request for', custodian.id);
          }
        }
        Swal.fire('Success', 'Certificates requested from all custodians.', 'success');
        refetch();
      }
    });
  };

  const getCustodianName = (id) => custodians?.find(c => c.id === id)?.fullName || `Custodian #${id}`;

  return (
    <div className="page-container fade-in">
      <div className="page-header">
        <h1>Inventory Certificates</h1>
        <p>Request and manage Inventory Certificates from Custodians.</p>
      </div>

      <div className="grid-2">
        <div className="glass-card">
          <h3 style={{ marginBottom: 16 }}>Request Individual Certificate</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginBottom: 16 }}>
            Select a custodian to request a signed inventory certificate.
          </p>
          <div style={{ display: 'flex', gap: 12 }}>
            <select
              className="form-select"
              value={selectedCustodianId}
              onChange={e => setSelectedCustodianId(e.target.value)}
              style={{ flex: 1, padding: '10px 16px', borderRadius: 8, background: 'var(--bg-primary)', border: '1px solid var(--border-glass)' }}
            >
              <option value="">Choose a custodian...</option>
              {custodians?.map(c => (
                <option key={c.id} value={c.id}>{c.fullName} — {c.department}</option>
              ))}
            </select>
            <button
              className="btn btn-primary"
              disabled={!selectedCustodianId || requestMutation.isPending}
              onClick={handleRequest}
            >
              Request
            </button>
          </div>
        </div>

        <div className="glass-card">
          <h3 style={{ marginBottom: 16 }}>Request All Certificates</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginBottom: 16 }}>
            Trigger a request to every registered custodian in the system.
          </p>
          <button className="btn btn-secondary" onClick={handleRequestAll} disabled={!custodians?.length}>
            Request All
          </button>
        </div>
      </div>

      <div className="glass-card" style={{ marginTop: 32 }}>
        <h3 style={{ marginBottom: 16 }}>Certificate Requests</h3>
        {(!certificates || certificates.length === 0) ? (
          <p style={{ color: 'var(--text-muted)' }}>No certificate requests found.</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Custodian</th>
                <th>Status</th>
                <th>Requested At</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {certificates.map(cert => (
                <tr key={cert.id}>
                  <td>{cert.id}</td>
                  <td>{getCustodianName(cert.custodianId)}</td>
                  <td>
                    <span style={{ 
                      padding: '4px 8px', borderRadius: 12, fontSize: 12, fontWeight: 600,
                      backgroundColor: cert.status === 'SUBMITTED' ? '#d1fae5' : '#fef3c7',
                      color: cert.status === 'SUBMITTED' ? '#059669' : '#d97706'
                    }}>
                      {cert.status}
                    </span>
                  </td>
                  <td>{new Date(cert.createdAt).toLocaleDateString()}</td>
                  <td>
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
                      Download PDF
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
