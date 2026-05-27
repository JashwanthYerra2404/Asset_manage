import { useState, useRef } from 'react';

export default function FileUpload({ onFileSelect, accept = '.xlsx,.xls', label = 'Upload File' }) {
  const [dragActive, setDragActive] = useState(false);
  const [fileName, setFileName] = useState('');
  const inputRef = useRef(null);

  const handleDrag = (e) => { e.preventDefault(); e.stopPropagation(); setDragActive(e.type === 'dragenter' || e.type === 'dragover'); };
  const handleDrop = (e) => { e.preventDefault(); e.stopPropagation(); setDragActive(false); if (e.dataTransfer.files?.[0]) handleFile(e.dataTransfer.files[0]); };
  const handleChange = (e) => { if (e.target.files?.[0]) handleFile(e.target.files[0]); };
  const handleFile = (file) => { setFileName(file.name); onFileSelect(file); };

  return (
    <div className={`file-drop-zone ${dragActive ? 'active' : ''}`}
      onDragEnter={handleDrag} onDragLeave={handleDrag} onDragOver={handleDrag} onDrop={handleDrop}
      onClick={() => inputRef.current?.click()}>
      <input ref={inputRef} type="file" accept={accept} onChange={handleChange} style={{ display: 'none' }} />
      <div className="drop-icon">📁</div>
      <div className="drop-text">{fileName || label}</div>
      <div className="drop-hint">Drag & drop or click to browse • {accept}</div>
    </div>
  );
}
