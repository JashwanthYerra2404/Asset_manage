import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as authApi from '../../api/authApi';
import FileUpload from '../../components/FileUpload';
import api from '../../api/axiosInstance';
import { DEPARTMENTS } from '../../constants/departments';

export default function AssignRoles() {
  const [mode, setMode] = useState('single');
  const [result, setResult] = useState(null);
  const queryClient = useQueryClient();
  const { register, handleSubmit, reset, formState: { errors } } = useForm();

  const { data: users } = useQuery({ queryKey: ['users'], queryFn: () => api.get('/auth/users').then(r => r.data).catch(() => []) });

  const registerMutation = useMutation({
    mutationFn: (data) => authApi.register(data),
    onSuccess: (res) => { setResult({ message: res.data.message || 'User registered' }); reset(); queryClient.invalidateQueries(['users']); },
    onError: (err) => setResult({ error: err.response?.data?.error || 'Registration failed' }),
  });

  const bulkMutation = useMutation({
    mutationFn: (file) => {
      const formData = new FormData();
      formData.append('file', file);
      return api.post('/users/bulk-roles', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
    },
    onSuccess: (res) => { setResult({ message: `Updated ${res.data.length || 0} users` }); queryClient.invalidateQueries(['users']); },
    onError: (err) => setResult({ error: err.response?.data?.error || 'Bulk update failed' }),
  });

  const onSubmit = (data) => registerMutation.mutate(data);

  return (
    <div className="page-container fade-in">
      <div className="page-header">
        <h1>Manage Roles</h1>
        <p>Register users and assign roles</p>
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
        <button className={`btn ${mode === 'single' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setMode('single')}>Register User</button>
        <button className={`btn ${mode === 'bulk' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setMode('bulk')}>Bulk Assign</button>
      </div>

      {result && (
        <div className="glass-card" style={{ marginBottom: 24, borderColor: result.error ? 'var(--danger)' : 'var(--secondary)' }}>
          {result.error ? <span style={{ color: 'var(--danger)' }}>❌ {result.error}</span> : <span style={{ color: 'var(--secondary)' }}>✅ {result.message}</span>}
        </div>
      )}

      {mode === 'single' ? (
        <div className="glass-card">
          <h3 style={{ marginBottom: 20 }}>Register New User</h3>
          <form onSubmit={handleSubmit(onSubmit)}>
            <div className="grid-2">
              <div className="form-group"><label className="form-label">Username *</label><input className="form-input" {...register('username', { required: 'Required' })} />{errors.username && <div className="form-error">{errors.username.message}</div>}</div>
              <div className="form-group"><label className="form-label">Password *</label><input type="password" className="form-input" {...register('password', { required: 'Required', minLength: { value: 6, message: 'Min 6 chars' } })} />{errors.password && <div className="form-error">{errors.password.message}</div>}</div>
              <div className="form-group"><label className="form-label">Full Name</label><input className="form-input" {...register('fullName')} /></div>
              <div className="form-group"><label className="form-label">Email</label><input type="email" className="form-input" {...register('email')} /></div>
              <div className="form-group"><label className="form-label">Role *</label><select className="form-select" {...register('role', { required: 'Required' })}><option value="">Select role</option><option value="ADMIN">Admin</option><option value="COORDINATOR">Coordinator</option><option value="VERIFIER">Verifier</option><option value="CUSTODIAN">Custodian</option><option value="HOD">HOD</option></select></div>
              <div className="form-group"><label className="form-label">Department *</label><select className="form-select" {...register('department', { required: 'Required' })}><option value="">Select department</option>{DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}</select>{errors.department && <div className="form-error">{errors.department.message}</div>}</div>
            </div>
            <button type="submit" className="btn btn-primary" disabled={registerMutation.isPending}>{registerMutation.isPending ? 'Registering...' : 'Register User'}</button>
          </form>
        </div>
      ) : (
        <div className="glass-card">
          <h3 style={{ marginBottom: 16 }}>Bulk Role Assignment</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 20 }}>Excel columns: username | role | department</p>
          <FileUpload label="Drop your Excel file here" accept=".xlsx,.xls" onFileSelect={(file) => bulkMutation.mutate(file)} />
        </div>
      )}
    </div>
  );
}
