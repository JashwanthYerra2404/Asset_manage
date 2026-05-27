import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as inventoryApi from '../../api/inventoryApi';
import api from '../../api/axiosInstance';
import { DEPARTMENTS } from '../../constants/departments';
import { ASSET_CATEGORIES, getCategoryLabel } from '../../constants/categories';
import StatusBadge from '../../components/StatusBadge';

export default function ManageInventory() {
  const [filterDept, setFilterDept] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterUnassigned, setFilterUnassigned] = useState(false);
  const [assigningId, setAssigningId] = useState(null);
  const [selectedCustodian, setSelectedCustodian] = useState('');
  const [result, setResult] = useState(null);
  const queryClient = useQueryClient();

  const { data: items, isLoading } = useQuery({
    queryKey: ['inventory'],
    queryFn: () => inventoryApi.getAll().then(r => r.data),
  });

  const { data: custodians } = useQuery({
    queryKey: ['custodians'],
    queryFn: () => api.get('/users/role/CUSTODIAN').then(r => r.data).catch(() => []),
  });

  // Fetch active departments
  const { data: activeDepts } = useQuery({
    queryKey: ['active-departments'],
    queryFn: () => inventoryApi.getActiveDepartments().then(r => r.data),
  });
  const activeSet = useMemo(() => new Set(activeDepts || []), [activeDepts]);

  const assignMutation = useMutation({
    mutationFn: ({ itemId, custodianId }) => inventoryApi.assignCustodian(itemId, { custodianId }),
    onSuccess: () => {
      setResult({ message: 'Custodian assigned successfully' });
      setAssigningId(null);
      setSelectedCustodian('');
      queryClient.invalidateQueries(['inventory']);
    },
    onError: (err) => setResult({ error: err.response?.data?.error || 'Assignment failed' }),
  });

  // Filter items
  let filtered = items || [];
  if (filterDept) filtered = filtered.filter(i => i.department === filterDept);
  if (filterCategory) filtered = filtered.filter(i => i.assetCategory === filterCategory);
  if (filterUnassigned) filtered = filtered.filter(i => !i.custodianId);

  const unassignedCount = (items || []).filter(i => !i.custodianId).length;

  const custodianMap = useMemo(() => {
    const map = new Map();
    if (custodians) {
      custodians.forEach(c => map.set(c.id, c));
    }
    return map;
  }, [custodians]);

  const getCustodianName = (id) => {
    if (!id) return '—';
    const c = custodianMap.get(id);
    return c ? c.fullName || c.username : `ID: ${id}`;
  };

  return (
    <div className="page-container fade-in">
      <div className="page-header">
        <h1>Manage Inventory</h1>
        <p>View items and assign custodians</p>
      </div>

      {/* Stats */}
      <div className="grid-3" style={{ marginBottom: 24 }}>
        <div className="stat-card primary"><div className="stat-value">{items?.length || 0}</div><div className="stat-label">Total Items</div></div>
        <div className="stat-card secondary"><div className="stat-value">{(items?.length || 0) - unassignedCount}</div><div className="stat-label">Assigned</div></div>
        <div className="stat-card danger"><div className="stat-value">{unassignedCount}</div><div className="stat-label">Unassigned</div></div>
      </div>

      {/* Feedback */}
      {result && (
        <div className="glass-card" style={{ marginBottom: 16, borderColor: result.error ? 'var(--danger)' : 'var(--secondary)' }}>
          {result.error
            ? <span style={{ color: 'var(--danger)' }}>❌ {result.error}</span>
            : <span style={{ color: 'var(--secondary)' }}>✅ {result.message}</span>}
          <button onClick={() => setResult(null)} style={{ float: 'right', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>✕</button>
        </div>
      )}

      {/* Filters */}
      <div className="glass-card" style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: 200 }}>
            <label className="form-label">Filter by Department</label>
            <select className="form-select" value={filterDept} onChange={e => setFilterDept(e.target.value)}>
              <option value="">All Departments</option>
              {DEPARTMENTS.map(d => {
                const isActive = activeSet.has(d);
                return (
                  <option key={d} value={d} disabled={!isActive}>
                    {d}{!isActive ? ' 🔒' : ''}
                  </option>
                );
              })}
            </select>
          </div>
          <div style={{ flex: 1, minWidth: 200 }}>
            <label className="form-label">Filter by Category</label>
            <select className="form-select" value={filterCategory} onChange={e => setFilterCategory(e.target.value)}>
              <option value="">All Categories</option>
              {ASSET_CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingTop: 20 }}>
            <input type="checkbox" id="unassigned-filter" checked={filterUnassigned} onChange={e => setFilterUnassigned(e.target.checked)} style={{ accentColor: 'var(--primary)' }} />
            <label htmlFor="unassigned-filter" style={{ fontSize: 13, color: 'var(--text-secondary)', cursor: 'pointer' }}>Show only unassigned items</label>
          </div>
        </div>
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="empty-state loading-pulse"><p>Loading inventory...</p></div>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📦</div>
          <h3>No items found</h3>
          <p>Try adjusting your filters</p>
        </div>
      ) : (
        <div className="glass-card" style={{ overflow: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Asset Tag</th>
                <th>Name</th>
                <th>Category</th>
                <th>FY</th>
                <th>Department</th>
                <th>Value (₹)</th>
                <th>Owner</th>
                <th>Status</th>
                <th style={{ width: 140 }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(item => (
                <tr key={item.id}>
                  <td style={{ fontFamily: 'monospace', fontSize: 13, fontWeight: 500 }}>{item.assetTagNumber}</td>
                  <td>{item.assetName}</td>
                  <td style={{ fontSize: 12 }} title={getCategoryLabel(item.assetCategory)}>
                    {item.assetCategory || '—'}
                  </td>
                  <td style={{ fontSize: 12, whiteSpace: 'nowrap' }}>{item.financialYear || '—'}</td>
                  <td style={{ fontSize: 12 }}>{item.department || '—'}</td>
                  <td style={{ fontSize: 12, whiteSpace: 'nowrap' }}>
                    {item.assetValue != null ? `₹${Number(item.assetValue).toLocaleString('en-IN')}` : '—'}
                  </td>
                  <td>
                    {assigningId === item.id ? (
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                        <select
                          className="form-select"
                          value={selectedCustodian}
                          onChange={e => setSelectedCustodian(e.target.value)}
                          style={{ padding: '6px 8px', fontSize: 12, minWidth: 140 }}
                        >
                          <option value="">Pick custodian</option>
                          {(custodians || []).map(c => (
                            <option key={c.id} value={c.id}>{c.fullName || c.username}</option>
                          ))}
                        </select>
                        <button
                          className="btn btn-primary btn-sm"
                          disabled={!selectedCustodian || assignMutation.isPending}
                          onClick={() => assignMutation.mutate({ itemId: item.id, custodianId: Number(selectedCustodian) })}
                        >
                          {assignMutation.isPending ? '...' : '✓'}
                        </button>
                        <button className="btn btn-ghost btn-sm" onClick={() => { setAssigningId(null); setSelectedCustodian(''); }}>✕</button>
                      </div>
                    ) : (
                      <span style={{ color: item.custodianId ? 'var(--secondary)' : 'var(--text-muted)' }}>
                        {getCustodianName(item.custodianId)}
                      </span>
                    )}
                  </td>
                  <td><StatusBadge status={item.status} /></td>
                  <td>
                    {assigningId !== item.id && (
                      <button className="btn btn-ghost btn-sm" onClick={() => { setAssigningId(item.id); setSelectedCustodian(''); }}>
                        {item.custodianId ? 'Reassign' : 'Assign'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div style={{ padding: '12px 16px', fontSize: 12, color: 'var(--text-muted)', borderTop: '1px solid var(--border-subtle)' }}>
            Showing {filtered.length} of {items?.length || 0} items
          </div>
        </div>
      )}
    </div>
  );
}
