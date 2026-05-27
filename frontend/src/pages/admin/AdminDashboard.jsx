import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import * as inventoryApi from '../../api/inventoryApi';
import * as cycleApi from '../../api/cycleApi';
import * as reportApi from '../../api/reportApi';
import StatusBadge from '../../components/StatusBadge';
import DonutChart from '../../components/charts/DonutChart';
import BarChart from '../../components/charts/BarChart';

export default function AdminDashboard() {
  const { data: items } = useQuery({ queryKey: ['inventory'], queryFn: () => inventoryApi.getAll().then(r => r.data) });
  const { data: cycles } = useQuery({ queryKey: ['cycles'], queryFn: () => cycleApi.getAll().then(r => r.data).catch(() => []) });

  const totalItems = items?.length || 0;
  const available = items?.filter(i => i.status === 'AVAILABLE').length || 0;
  const notVerified = items?.filter(i => i.status === 'NOT_VERIFIED').length || 0;
  const issues = items?.filter(i => i.status !== 'AVAILABLE' && i.status !== 'NOT_VERIFIED').length || 0;
  const pendingCycles = cycles?.filter(c => c.status === 'PENDING_ADMIN') || [];
  const completedCycles = cycles?.filter(c => c.status === 'COMPLETE') || [];
  const activeCycles = cycles?.filter(c => c.status !== 'COMPLETE').length || 0;

  // Total asset value
  const totalValue = useMemo(() => {
    if (!items) return 0;
    return items.reduce((sum, i) => sum + (i.assetValue || 0), 0);
  }, [items]);

  // Department-wise distribution
  const deptData = useMemo(() => {
    if (!items) return [];
    const counts = {};
    items.forEach(i => {
      const dept = i.department || 'Unassigned';
      counts[dept] = (counts[dept] || 0) + 1;
    });
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([label, value]) => ({ label: label.length > 30 ? label.substring(0, 27) + '...' : label, value }));
  }, [items]);

  // Cycle status breakdown
  const cycleStatusData = useMemo(() => {
    if (!cycles) return [];
    const counts = {};
    cycles.forEach(c => {
      counts[c.status] = (counts[c.status] || 0) + 1;
    });
    const colors = { DRAFT: '#64748b', IN_PROGRESS: '#3b82f6', PENDING_HOD: '#f59e0b', PENDING_ADMIN: '#8b5cf6', COMPLETE: '#10b981' };
    const labels = { DRAFT: 'Draft', IN_PROGRESS: 'In Progress', PENDING_HOD: 'Pending HOD', PENDING_ADMIN: 'Pending Admin', COMPLETE: 'Complete' };
    return Object.entries(counts).map(([status, value]) => ({
      label: labels[status] || status,
      value,
      color: colors[status] || '#7c5cfc',
    }));
  }, [cycles]);

  // Asset status breakdown
  const assetStatusData = useMemo(() => {
    if (!items) return [];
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

  const handleDownloadPdf = async (cycleId, cycleName) => {
    try {
      const { data } = await reportApi.downloadPdf(cycleId);
      const url = window.URL.createObjectURL(new Blob([data]));
      const link = document.createElement('a');
      link.href = url;
      link.download = `${cycleName || 'report-' + cycleId}.pdf`;
      link.click();
      window.URL.revokeObjectURL(url);
    } catch {
      alert('Failed to download PDF report.');
    }
  };

  return (
    <div className="page-container fade-in">
      <div className="page-header">
        <h1>Admin Dashboard</h1>
        <p>System overview and management</p>
      </div>

      {/* Top Stats */}
      <div className="grid-4" style={{ marginBottom: 32 }}>
        <div className="stat-card primary">
          <div className="stat-value">{totalItems}</div>
          <div className="stat-label">Total Assets</div>
        </div>
        <div className="stat-card secondary">
          <div className="stat-value">{available}</div>
          <div className="stat-label">Available</div>
        </div>
        <div className="stat-card danger">
          <div className="stat-value">{issues}</div>
          <div className="stat-label">Issues Found</div>
        </div>
        <div className="stat-card accent">
          <div className="stat-value">₹{totalValue > 100000 ? `${(totalValue / 100000).toFixed(1)}L` : totalValue.toLocaleString('en-IN')}</div>
          <div className="stat-label">Total Value</div>
        </div>
      </div>

      {/* Analytics Charts */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 24, marginBottom: 32 }}>
        <div className="glass-card" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '24px 16px' }}>
          <DonutChart data={assetStatusData} size={180} strokeWidth={26} title="Asset Status" />
        </div>
        <div className="glass-card" style={{ padding: '24px 16px' }}>
          <BarChart data={deptData} title="Assets by Department (Top 8)" />
        </div>
        {cycleStatusData.length > 0 && (
          <div className="glass-card" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '24px 16px' }}>
            <DonutChart data={cycleStatusData} size={180} strokeWidth={26} title="Cycle Status" />
          </div>
        )}
      </div>

      {pendingCycles.length > 0 && (
        <div className="glass-card" style={{ marginBottom: 32, borderLeft: '4px solid var(--primary)' }}>
          <h3 style={{ marginBottom: 16 }}>📋 Reports Awaiting Your Approval</h3>
          <table className="data-table">
            <thead><tr><th>Cycle</th><th>Department</th><th>FY</th><th>Items</th><th>Action</th></tr></thead>
            <tbody>
              {pendingCycles.map(c => (
                <tr key={c.id}>
                  <td style={{ fontWeight: 500 }}>{c.name}</td>
                  <td>{c.department}</td>
                  <td>{c.financialYear}</td>
                  <td>{c.totalItems}</td>
                  <td><Link to={`/admin/review/${c.id}`} className="btn btn-primary btn-sm">Review & Finalize</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="grid-3" style={{ marginBottom: 32 }}>
        <Link to="/admin/upload-inventory" className="glass-card" style={{ textDecoration: 'none' }}>
          <div style={{ fontSize: 32, marginBottom: 12 }}>📦</div>
          <h3 style={{ marginBottom: 4 }}>Upload Inventory</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>Bulk Excel upload or add items individually</p>
        </Link>
        <Link to="/admin/manage-inventory" className="glass-card" style={{ textDecoration: 'none' }}>
          <div style={{ fontSize: 32, marginBottom: 12 }}>🔗</div>
          <h3 style={{ marginBottom: 4 }}>Manage Inventory</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>View items and assign custodians</p>
        </Link>
        <Link to="/admin/assign-roles" className="glass-card" style={{ textDecoration: 'none' }}>
          <div style={{ fontSize: 32, marginBottom: 12 }}>👥</div>
          <h3 style={{ marginBottom: 4 }}>Manage Roles</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>Assign roles to users individually or in bulk</p>
        </Link>
      </div>

      {completedCycles.length > 0 && (
        <div className="glass-card" style={{ marginBottom: 32, borderLeft: '4px solid var(--secondary)' }}>
          <h3 style={{ marginBottom: 4 }}>📁 Completed Reports Archive</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 16 }}>Finalized and cryptographically sealed verification reports</p>
          <table className="data-table">
            <thead><tr><th>Cycle</th><th>Department</th><th>FY</th><th>Items</th><th>Verified</th><th>Status</th><th>Report</th></tr></thead>
            <tbody>
              {completedCycles.map(c => (
                <tr key={c.id}>
                  <td style={{ fontWeight: 500 }}>{c.name}</td>
                  <td>{c.department}</td>
                  <td>{c.financialYear}</td>
                  <td>{c.totalItems}</td>
                  <td>{c.verifiedItems || 0}</td>
                  <td><StatusBadge status={c.status} /></td>
                  <td>
                    <button className="btn btn-ghost btn-sm" onClick={() => handleDownloadPdf(c.id, c.name)}>
                      📄 Download PDF
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {items && items.length > 0 && (
        <div className="glass-card">
          <h3 style={{ marginBottom: 16 }}>Recent Inventory Items</h3>
          <table className="data-table">
            <thead><tr><th>Asset Tag</th><th>Name</th><th>Department</th><th>Status</th></tr></thead>
            <tbody>
              {items.slice(0, 8).map(item => (
                <tr key={item.id}>
                  <td style={{ fontWeight: 500, fontFamily: 'monospace', fontSize: 13 }}>{item.assetTagNumber}</td>
                  <td>{item.assetName}</td>
                  <td>{item.department || '—'}</td>
                  <td><StatusBadge status={item.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
