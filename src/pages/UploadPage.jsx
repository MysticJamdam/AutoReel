import { useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { uploadAPI } from '../api/api';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import './UploadPage.css';

const MAX_FILES = 10;
const MAX_SIZE_MB = 10;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

export default function UploadPage() {
    const [files, setFiles] = useState([]);
    const [dragActive, setDragActive] = useState(false);
    const [error, setError] = useState('');
    const [uploading, setUploading] = useState(false);
    const inputRef = useRef(null);
    const navigate = useNavigate();

    const validateFiles = (newFiles) => {
        const validFiles = [];
        for (const file of newFiles) {
            if (!ALLOWED_TYPES.includes(file.type)) {
                setError(`${file.name} is not a supported image format`);
                continue;
            }
            if (file.size > MAX_SIZE_MB * 1024 * 1024) {
                setError(`${file.name} exceeds ${MAX_SIZE_MB}MB limit`);
                continue;
            }
            validFiles.push(file);
        }
        return validFiles;
    };

    const handleFiles = useCallback((newFiles) => {
        setError('');
        const fileArray = Array.from(newFiles);

        if (files.length + fileArray.length > MAX_FILES) {
            setError(`Maximum ${MAX_FILES} images allowed`);
            return;
        }

        const validated = validateFiles(fileArray);
        if (validated.length > 0) {
            setFiles(prev => [...prev, ...validated.map(file => ({
                file,
                id: Date.now() + Math.random(),
                preview: URL.createObjectURL(file)
            }))]);
        }
    }, [files.length]);

    const handleDrag = useCallback((e) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === 'dragenter' || e.type === 'dragover') {
            setDragActive(true);
        } else if (e.type === 'dragleave') {
            setDragActive(false);
        }
    }, []);

    const handleDrop = useCallback((e) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);
        if (e.dataTransfer.files?.length) {
            handleFiles(e.dataTransfer.files);
        }
    }, [handleFiles]);

    const handleInputChange = (e) => {
        if (e.target.files?.length) {
            handleFiles(e.target.files);
        }
    };

    const removeFile = (id) => {
        setFiles(prev => {
            const file = prev.find(f => f.id === id);
            if (file) URL.revokeObjectURL(file.preview);
            return prev.filter(f => f.id !== id);
        });
    };

    const handleContinue = async () => {
        if (files.length === 0) {
            setError('Please upload at least one image');
            return;
        }

        setUploading(true);
        setError('');

        try {
            // Upload files to the backend
            const result = await uploadAPI.upload(files.map(f => f.file));

            // Store upload IDs and file info in sessionStorage
            sessionStorage.setItem('uploadedFiles', JSON.stringify({
                files: result.files,
                uploadIds: result.files.map(f => f.id)
            }));

            navigate('/style');
        } catch (err) {
            setError(err.message || 'Failed to upload files');
        } finally {
            setUploading(false);
        }
    };

    return (
        <div className="upload-page">
            <div className="upload-container">
                <header className="upload-header">
                    <button className="back-btn" onClick={() => navigate('/dashboard')}>
                        ← Back
                    </button>
                    <div>
                        <h1 className="upload-title">Upload Images</h1>
                        <p className="upload-subtitle">Add up to {MAX_FILES} images for your reel</p>
                    </div>
                </header>

                <Card
                    className={`dropzone ${dragActive ? 'active' : ''} ${files.length > 0 ? 'has-files' : ''}`}
                    onDragEnter={handleDrag}
                    onDragOver={handleDrag}
                    onDragLeave={handleDrag}
                    onDrop={handleDrop}
                    onClick={() => inputRef.current?.click()}
                >
                    <input
                        ref={inputRef}
                        type="file"
                        multiple
                        accept={ALLOWED_TYPES.join(',')}
                        onChange={handleInputChange}
                        className="file-input"
                    />

                    <div className="dropzone-content">
                        <div className="dropzone-icon">
                            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                                <path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242" />
                                <path d="M12 12v9" />
                                <path d="m8 17 4-4 4 4" />
                            </svg>
                        </div>
                        <p className="dropzone-text">
                            <span className="dropzone-highlight">Click to upload</span> or drag and drop
                        </p>
                        <p className="dropzone-hint">PNG, JPG, WebP or GIF (max {MAX_SIZE_MB}MB each)</p>
                    </div>
                </Card>

                {error && <div className="upload-error">{error}</div>}

                {files.length > 0 && (
                    <div className="preview-section">
                        <div className="preview-header">
                            <h2>Selected Images ({files.length}/{MAX_FILES})</h2>
                            <button className="clear-btn" onClick={() => setFiles([])}>Clear all</button>
                        </div>
                        <div className="preview-grid">
                            {files.map((item, index) => (
                                <div key={item.id} className="preview-item">
                                    <img src={item.preview} alt={`Preview ${index + 1}`} />
                                    <div className="preview-order">{index + 1}</div>
                                    <button
                                        className="preview-remove"
                                        onClick={(e) => { e.stopPropagation(); removeFile(item.id); }}
                                    >
                                        ×
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                <div className="upload-actions">
                    <Button variant="secondary" onClick={() => navigate('/dashboard')}>Cancel</Button>
                    <Button onClick={handleContinue} disabled={files.length === 0 || uploading}>
                        {uploading ? 'Uploading...' : 'Continue to Style Selection'}
                    </Button>
                </div>
            </div>
        </div>
    );
}
