import { useForm } from 'react-hook-form';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';
import * as cycleApi from '../../api/cycleApi';
import * as inventoryApi from '../../api/inventoryApi';
import { useState, useMemo } from 'react';
import { DEPARTMENTS } from '../../constants/departments';

export default function CreateCycle() {
  const { register, handleSubmit, formState: { errors }, setValue, watch } = useForm();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');

  // Fetch active departments from uploaded inventory
  const { data: activeDepts } = useQuery({
    queryKey: ['active-departments'],
    queryFn: () => inventoryApi.getActiveDepartments().then(r => r.data),
  });

  const activeSet = useMemo(() => new Set(activeDepts || []), [activeDepts]);

  // Generate FY options — current year ± 5 years
  const fyOptions = useMemo(() => {
    const now = new Date().getFullYear();
    const options = [];
    for (let y = now - 5; y <= now + 2; y++) {
      options.push(`${y}-${String(y + 1).slice(-2)}`);
    }
    return options.reverse();
  }, []);

  const mutation = useMutation({
    mutationFn: (data) => cycleApi.create({ ...data, createdBy: user.userId }),
    onSuccess: () => navigate('/coordinator'),
    onError: (err) => setError(err.response?.data?.error || 'Failed to create cycle'),
  });

  return (
    <div className="page-container fade-in">
      <div className="page-header"><h1>Create Verification Cycle</h1><p>Define scope and time period</p></div>
      <div className="glass-card" style={{ maxWidth: 640 }}>
        <form onSubmit={handleSubmit((data) => mutation.mutate(data))}>
          <div className="form-group"><label className="form-label">Cycle Name *</label><input className="form-input" placeholder="e.g., FY 2024-25 CSE Verification" {...register('name', { required: 'Required' })} />{errors.name && <div className="form-error">{errors.name.message}</div>}</div>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Financial Year *</label>
              <select className="form-select" {...register('financialYear', { required: 'Required' })}>
                <option value="">Select Financial Year</option>
                {fyOptions.map(fy => (
                  <option key={fy} value={fy}>{fy}</option>
                ))}
              </select>
              {errors.financialYear && <div className="form-error">{errors.financialYear.message}</div>}
            </div>
            <div className="form-group">
              <label className="form-label">Department *</label>
              <select className="form-select" {...register('department', { required: 'Required' })}>
                <option value="">Select department</option>
                {DEPARTMENTS.map(d => {
                  const isActive = activeSet.has(d);
                  return (
                    <option key={d} value={d} disabled={!isActive}
                      style={!isActive ? { color: '#999' } : {}}
                    >
                      {d}{!isActive ? ' 🔒' : ''}
                    </option>
                  );
                })}
              </select>
              {!activeDepts && <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>Loading departments...</div>}
              {activeDepts && activeDepts.length === 0 && <div style={{ fontSize: 11, color: 'var(--accent)', marginTop: 4 }}>⚠ No departments have uploaded inventory yet.</div>}
              {errors.department && <div className="form-error">{errors.department.message}</div>}
            </div>
            <div className="form-group"><label className="form-label">Start Date</label><input type="date" className="form-input" {...register('startDate')} /></div>
            <div className="form-group"><label className="form-label">End Date</label><input type="date" className="form-input" {...register('endDate')} /></div>
          </div>
          {error && <div className="form-error" style={{ marginBottom: 16 }}>{error}</div>}
          <button type="submit" className="btn btn-primary" disabled={mutation.isPending}>{mutation.isPending ? 'Creating...' : 'Create Cycle'}</button>
        </form>
      </div>
    </div>
  );
}
