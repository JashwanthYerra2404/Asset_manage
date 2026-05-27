import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';
import * as cycleApi from '../../api/cycleApi';
import * as inventoryApi from '../../api/inventoryApi';
import StatusBadge from '../../components/StatusBadge';
import DonutChart from '../../components/charts/DonutChart';
import BarChart from '../../components/charts/BarChart';

export default function HodDashboard() {
  const { user } = useAuth();
  const hodDepartment = user?.department;

  const { data: allCycles, isLoading } = useQuery({ queryKey: ['cycles'], queryFn: () => cycleApi.getAll().then(r => r.data) });
  const { data: allItems } = useQuery({ queryKey: ['inventory'], queryFn: () => inventoryApi.getAll().then(r => r.data).catch(() => []) });

  // Filter to HOD's department only
  const cycles = useMemo(() => {
    if (!allCycles) return [];
    if (!hodDepartment) return allCycles; // fallback: show all if dept not set
    return allCycles.filter(c => c.department === hodDepartment);
  }, [allCycles, hodDepartment]);

  const items = useMemo(() => {
    if (!allItems) return [];
    if (!hodDepartment) return allItems;
    return allItems.filter(i => i.department === hodDepartment);
  }, [allItems, hodDepartment]);

  const pendingReview = cycles.filter(c => c.status === 'PENDING_HOD');
  const completed = cycles.filter(c => c.status === 'COMPLETE');
  const active = cycles.filter(c => c.status === 'IN_PROGRESS');

  // Asset health summary
  const assetHealth = useMemo(() => {
    if (!items || items.length === 0) return [];
    const counts = {};
    items.forEach(i => {
      const s = i.status || 'NOT_VERIFIED';
      counts[s] = (counts[s] || 0) + 1;
    });
    const colors = { AVAILABLE: '#10b981', NOT_VERIFIED: '#64748b', COULDNT_LOCATE: '#ef4444', OBSOLETE_UNSERVICEABLE: '#f59e0b', RELOCATED: '#3b82f6', Verified: '#06b6d4', UnVerified: '#8b5cf6' };
    const labels = { AVAILABLE: 'Available', NOT_VERIFIED: 'Not Verified', COULDNT_LOCATE: "Can't Locate", OBSOLETE_UNSERVICEABLE: 'Obsolete', RELOCATED: 'Relocated', Verified: 'Verified', UnVerified: 'Unverified' };
    return Object.entries(counts).map(([status, value]) => ({
      label: labels[status] || status,
      value,
      color: colors[status] || '#7c5cfc',
    }));
  }, [items]);

  // Cycle timeline
  const cycleTimeline = useMemo(() => {
    if (!cycles || cycles.length === 0) return [];
    return [
      { label: 'Draft', value: cycles.filter(c => c.status === 'DRAFT').length, color: '#64748b' },
      { label: 'In Progress', value: active.length, color: '#3b82f6' },
      { label: 'Pending HOD', value: pendingReview.length, color: '#f59e0b' },
      { label: 'Pending Admin', value: cycles.filter(c => c.status === 'PENDING_ADMIN').length, color: '#8b5cf6' },
      { label: 'Complete', value: completed.length, color: '#10b981' },
    ].filter(d => d.value > 0);
  }, [cycles, active, pendingReview, completed]);

  return (
    <div className="page-container fade-in">
      <div className="page-header">
        <h1>HOD Dashboard</h1>
        <p>
          {hodDepartment
            ? <>Department: <strong>{hodDepartment}</strong> — Review and approve verification reports</>
            : 'Review and approve verification reports'}
        </p>
      </div>

      {/* Stat Cards */}
      <div className="grid-4" style={{ marginBottom: 32 }}>
        <div className="stat-card accent"><div className="stat-value">{pendingReview.length}</div><div className="stat-label">Pending Review</div></div>
        <div className="stat-card primary"><div className="stat-value">{active.length}</div><div className="stat-label">Active Cycles</div></div>
        <div className="stat-card secondary"><div className="stat-value">{completed.length}</div><div className="stat-label">Approved</div></div>
        <div className="stat-card" style={{ background: 'linear-gradient(135deg, rgba(6,182,212,0.12), rgba(6,182,212,0.04))' }}><div className="stat-value">{items.length}</div><div className="stat-label">Dept Assets</div></div>
      </div>

      {/* Analytics */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 24, marginBottom: 32 }}>
        {assetHealth.length > 0 && (
          <div className="glass-card" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '24px 16px' }}>
            <DonutChart data={assetHealth} size={170} strokeWidth={24} title="Asset Health" />
          </div>
        )}
        {cycleTimeline.length > 0 && (
          <div className="glass-card" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '24px 16px' }}>
            <DonutChart data={cycleTimeline} size={170} strokeWidth={24} title="Cycle Pipeline" />
          </div>
        )}
      </div>

      {pendingReview.length > 0 && (
        <div className="glass-card" style={{ marginBottom: 24, borderLeft: '4px solid var(--accent)' }}>
          <h3 style={{ marginBottom: 16, color: 'var(--accent)' }}>⏳ Pending Your Approval</h3>
          <table className="data-table">
            <thead><tr><th>Name</th><th>Department</th><th>FY</th><th>Progress</th><th>Action</th></tr></thead>
            <tbody>
              {pendingReview.map(c => (
                <tr key={c.id}>
                  <td style={{ fontWeight: 500 }}>{c.name}</td>
                  <td>{c.department}</td>
                  <td>{c.financialYear}</td>
                  <td>{c.verifiedItems || 0}/{c.totalItems || 0}</td>
                  <td><Link to={`/hod/approve/${c.id}`} className="btn btn-primary btn-sm">Review</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pendingReview.length === 0 && !isLoading && (
        <div className="glass-card" style={{ marginBottom: 24, textAlign: 'center', padding: 40 }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>✅</div>
          <h3>No pending approvals</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>
            {hodDepartment ? `All cycles for ${hodDepartment} are up to date.` : 'No cycles pending your review.'}
          </p>
        </div>
      )}

      <div className="glass-card">
        <h3 style={{ marginBottom: 16 }}>All {hodDepartment ? hodDepartment + ' ' : ''}Cycles</h3>
        {isLoading ? <p className="loading-pulse">Loading...</p> : cycles.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📋</div>
            <h3>No cycles found</h3>
            <p>{hodDepartment ? `No verification cycles exist for ${hodDepartment} yet.` : 'No cycles available.'}</p>
          </div>
        ) : (
          <table className="data-table">
            <thead><tr><th>Name</th><th>Department</th><th>FY</th><th>Progress</th><th>Status</th></tr></thead>
            <tbody>
              {cycles.map(c => (
                <tr key={c.id}>
                  <td style={{ fontWeight: 500 }}>{c.name}</td>
                  <td>{c.department}</td>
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
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
