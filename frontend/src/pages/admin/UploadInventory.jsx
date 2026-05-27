import { useState, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as inventoryApi from '../../api/inventoryApi';
import FileUpload from '../../components/FileUpload';
import { ASSET_CATEGORIES } from '../../constants/categories';
import { DEPARTMENTS } from '../../constants/departments';

export default function UploadInventory() {
  const [mode, setMode] = useState('bulk');
  const [result, setResult] = useState(null);
  const queryClient = useQueryClient();
  const { register, handleSubmit, reset, formState: { errors } } = useForm();

  // Fetch active departments from uploaded inventory
  const { data: activeDepts } = useQuery({
    queryKey: ['active-departments'],
    queryFn: () => inventoryApi.getActiveDepartments().then(r => r.data),
  });
  const activeSet = useMemo(() => new Set(activeDepts || []), [activeDepts]);

  const bulkMutation = useMutation({
    mutationFn: (file) => inventoryApi.bulkUpload(file),
    onSuccess: (res) => {
      setResult(res.data);
      queryClient.invalidateQueries(['inventory']);
      queryClient.invalidateQueries(['active-departments']); // Refresh active depts after upload
    },
    onError: (err) => setResult({ error: err.response?.data?.error || 'Upload failed' }),
  });

  const singleMutation = useMutation({
    mutationFn: (data) => inventoryApi.create(data),
    onSuccess: () => {
      setResult({ message: 'Item created successfully' });
      reset();
      queryClient.invalidateQueries(['inventory']);
      queryClient.invalidateQueries(['active-departments']);
    },
    onError: (err) => setResult({ error: err.response?.data?.error || 'Creation failed' }),
  });

  const onSingleSubmit = (data) => {
    const payload = { ...data };
    if (data.assetValue) payload.assetValue = parseFloat(data.assetValue) || null;
    singleMutation.mutate(payload);
  };

  return (
    <div className="page-container fade-in">
      <div className="page-header">
        <h1>Upload Inventory</h1>
        <p>Add assets via Excel upload or manual entry</p>
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
        <button className={`btn ${mode === 'bulk' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setMode('bulk')}>Bulk Upload</button>
        <button className={`btn ${mode === 'single' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setMode('single')}>Single Entry</button>
      </div>

      {result && (
        <div className="glass-card" style={{ marginBottom: 24, borderColor: result.error ? 'var(--danger)' : 'var(--secondary)' }}>
          {result.error ? <span style={{ color: 'var(--danger)' }}>❌ {result.error}</span> : <span style={{ color: 'var(--secondary)' }}>✅ {result.message || `Imported ${result.count} items`}</span>}
        </div>
      )}

      {mode === 'bulk' ? (
        <div className="glass-card">
          <h3 style={{ marginBottom: 16 }}>Excel Upload</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 20 }}>Columns: Asset Tag | Asset Name | Asset Category | Financial Year | Supplier Name | PO Number | PO Date | Invoice Number | Invoice Date | Asset Value | Asset Department | Asset Owner | Asset Location | Status | Comments</p>
          <FileUpload label="Drop your Excel file here" accept=".xlsx,.xls" onFileSelect={(file) => bulkMutation.mutate(file)} />
          {bulkMutation.isPending && <p className="loading-pulse" style={{ marginTop: 16, textAlign: 'center' }}>Uploading...</p>}
        </div>
      ) : (
        <div className="glass-card">
          <h3 style={{ marginBottom: 20 }}>Add Single Item</h3>
          <form onSubmit={handleSubmit(onSingleSubmit)}>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Asset Tag *</label>
                <input className="form-input" {...register('assetTagNumber', { required: 'Required' })} />
                {errors.assetTagNumber && <div className="form-error">{errors.assetTagNumber.message}</div>}
              </div>
              <div className="form-group">
                <label className="form-label">Asset Name *</label>
                <input className="form-input" {...register('assetName', { required: 'Required' })} />
                {errors.assetName && <div className="form-error">{errors.assetName.message}</div>}
              </div>
              <div className="form-group">
                <label className="form-label">Asset Category</label>
                <select className="form-select" {...register('assetCategory')}>
                  <option value="">Select Category...</option>
                  {ASSET_CATEGORIES.map(c => (
                    <option key={c.id} value={c.id}>{c.label}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Financial Year</label>
                <input className="form-input" placeholder="e.g. 2023-24" {...register('financialYear')} />
              </div>
              <div className="form-group">
                <label className="form-label">Supplier Name</label>
                <input className="form-input" {...register('supplierName')} />
              </div>
              <div className="form-group">
                <label className="form-label">PO Number</label>
                <input className="form-input" {...register('poNumber')} />
              </div>
              <div className="form-group">
                <label className="form-label">PO Date</label>
                <input className="form-input" type="date" {...register('poDate')} />
              </div>
              <div className="form-group">
                <label className="form-label">Invoice Number</label>
                <input className="form-input" {...register('invoiceNumber')} />
              </div>
              <div className="form-group">
                <label className="form-label">Invoice Date</label>
                <input className="form-input" type="date" {...register('invoiceDate')} />
              </div>
              <div className="form-group">
                <label className="form-label">Asset Value (₹)</label>
                <input className="form-input" type="number" step="0.01" {...register('assetValue')} />
              </div>
              <div className="form-group">
                <label className="form-label">Asset Department</label>
                <select className="form-select" {...register('department')}>
                  <option value="">Select Department...</option>
                  {DEPARTMENTS.map(d => {
                    const isActive = activeSet.has(d);
                    return (
                      <option key={d} value={d}>
                        {d}{!isActive && activeDepts ? ' (new)' : ''}
                      </option>
                    );
                  })}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Asset Location</label>
                <input className="form-input" {...register('assetLocation')} />
              </div>
            </div>
            <button type="submit" className="btn btn-primary" style={{ marginTop: 8 }} disabled={singleMutation.isPending}>
              {singleMutation.isPending ? 'Creating...' : 'Add Item'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
