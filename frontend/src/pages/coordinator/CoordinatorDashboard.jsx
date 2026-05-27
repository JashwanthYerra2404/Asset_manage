import { useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import Swal from 'sweetalert2';
import * as cycleApi from '../../api/cycleApi';
import StatusBadge from '../../components/StatusBadge';
import DonutChart from '../../components/charts/DonutChart';
import BarChart from '../../components/charts/BarChart';

export default function CoordinatorDashboard() {
  const queryClient = useQueryClient();
  const { data: cycles, isLoading } = useQuery({ queryKey: ['cycles'], queryFn: () => cycleApi.getAll().then(r => r.data) });

  const deleteMutation = useMutation({
    mutationFn: (id) => cycleApi.remove(id),
    onSuccess: () => queryClient.invalidateQueries(['cycles']),
  });

  const handleDelete = (id) => {
    Swal.fire({
      title: 'Are you sure?',
      text: 'Are you sure you want to delete this cycle? This will delete all associated verification tasks as well.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes, delete it'
    }).then((result) => {
      if (result.isConfirmed) {
        deleteMutation.mutate(id);
      }
    });
  };

  const draft = cycles?.filter(c => c.status === 'DRAFT').length || 0;
  const active = cycles?.filter(c => c.status === 'IN_PROGRESS').length || 0;
  const pendingHod = cycles?.filter(c => c.status === 'PENDING_HOD').length || 0;
  const pendingAdmin = cycles?.filter(c => c.status === 'PENDING_ADMIN').length || 0;
  const complete = cycles?.filter(c => c.status === 'COMPLETE').length || 0;

  // Cycle status donut
  const cycleStatusData = useMemo(() => {
    if (!cycles || cycles.length === 0) return [];
    return [
      { label: 'Draft', value: draft, color: '#64748b' },
      { label: 'In Progress', value: active, color: '#3b82f6' },
      { label: 'Pending HOD', value: pendingHod, color: '#f59e0b' },
      { label: 'Pending Admin', value: pendingAdmin, color: '#8b5cf6' },
      { label: 'Complete', value: complete, color: '#10b981' },
    ].filter(d => d.value > 0);
  }, [cycles, draft, active, pendingHod, pendingAdmin, complete]);

  // Department coverage
  const deptCoverage = useMemo(() => {
    if (!cycles) return [];
    const counts = {};
    cycles.forEach(c => {
      if (c.department) {
        counts[c.department] = (counts[c.department] || 0) + 1;
      }
    });
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([label, value]) => ({ label: label.length > 30 ? label.substring(0, 27) + '...' : label, value }));
  }, [cycles]);

  // Completion rate
  const avgCompletion = useMemo(() => {
    if (!cycles || cycles.length === 0) return 0;
    const activeCycles = cycles.filter(c => c.totalItems > 0);
    if (activeCycles.length === 0) return 0;
    const total = activeCycles.reduce((sum, c) => sum + ((c.verifiedItems || 0) / c.totalItems) * 100, 0);
    return Math.round(total / activeCycles.length);
  }, [cycles]);

  return (
    <div className="page-container fade-in">
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div><h1>Coordinator Dashboard</h1><p>Manage verification cycles</p></div>
          <Link to="/coordinator/create-cycle" className="btn btn-primary">+ New Cycle</Link>
        </div>
      </div>

      {/* Stat Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 16, marginBottom: 32 }}>
        <div className="stat-card primary"><div className="stat-value">{cycles?.length || 0}</div><div className="stat-label">Total Cycles</div></div>
        <div className="stat-card" style={{ background: 'linear-gradient(135deg, rgba(59,130,246,0.12), rgba(59,130,246,0.04))' }}><div className="stat-value">{active}</div><div className="stat-label">In Progress</div></div>
        <div className="stat-card accent"><div className="stat-value">{pendingHod + pendingAdmin}</div><div className="stat-label">Awaiting Approval</div></div>
        <div className="stat-card secondary"><div className="stat-value">{complete}</div><div className="stat-label">Completed</div></div>
        <div className="stat-card" style={{ background: 'linear-gradient(135deg, rgba(16,185,129,0.12), rgba(16,185,129,0.04))' }}><div className="stat-value">{avgCompletion}%</div><div className="stat-label">Avg Completion</div></div>
      </div>

      {/* Analytics Charts */}
      {(cycleStatusData.length > 0 || deptCoverage.length > 0) && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 24, marginBottom: 32 }}>
          {cycleStatusData.length > 0 && (
            <div className="glass-card" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '24px 16px' }}>
              <DonutChart data={cycleStatusData} size={170} strokeWidth={24} title="Cycle Status" />
            </div>
          )}
          {deptCoverage.length > 0 && (
            <div className="glass-card" style={{ padding: '24px 16px' }}>
              <BarChart data={deptCoverage} title="Cycles by Department" />
            </div>
          )}
        </div>
      )}

      <div className="glass-card">
        <h3 style={{ marginBottom: 16 }}>All Cycles</h3>
        {isLoading ? <p className="loading-pulse">Loading...</p> : !cycles?.length ? (
          <div className="empty-state"><div className="empty-icon">📋</div><h3>No cycles yet</h3><p>Create your first verification cycle</p></div>
        ) : (
          <table className="data-table">
            <thead><tr><th>Name</th><th>Department</th><th>FY</th><th>Progress</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {cycles.map(c => (
                <tr key={c.id}>
                  <td style={{ fontWeight: 500 }}>{c.name}</td>
                  <td>{c.department || '—'}</td>
                  <td>{c.financialYear}</td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div className="progress-bar" style={{ width: 80 }}>
                        <div className="progress-fill" style={{ width: `${c.totalItems ? (c.verifiedItems / c.totalItems) * 100 : 0}%` }} />
                      </div>
                      <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{c.verifiedItems || 0}/{c.totalItems || 0}</span>
                    </div>
                  </td>
                  <td><StatusBadge status={c.status} /></td>
                  <td>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <Link to={`/coordinator/review-batch/${c.id}`} className="btn btn-ghost btn-sm">Review</Link>
                      <button className="btn btn-danger btn-sm" onClick={() => handleDelete(c.id)} disabled={deleteMutation.isPending}>Delete</button>
                    </div>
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
