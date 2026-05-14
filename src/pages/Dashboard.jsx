import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { socialAPI, reelAPI } from '../api/api';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Loader from '../components/common/Loader';
import './Dashboard.css';

export default function Dashboard() {
    const { user, instagram, connectInstagram, disconnectInstagram, logout, loading, refreshInstagramStatus } = useAuth();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    const [showCredentialsForm, setShowCredentialsForm] = useState(false);
    const [clientId, setClientId] = useState('');
    const [clientSecret, setClientSecret] = useState('');
    const [hasCredentials, setHasCredentials] = useState(false);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [reels, setReels] = useState([]);

    useEffect(() => {
        reelAPI.getUserReels()
            .then(data => Array.isArray(data) ? setReels(data) : null)
            .catch(console.error);
    }, []);

    useEffect(() => {
        // Check for callback params
        const instagramParam = searchParams.get('instagram');
        if (instagramParam === 'connected') {
            setMessage({ type: 'success', text: 'Instagram connected successfully!' });
            refreshInstagramStatus();
        } else if (instagramParam === 'error') {
            setMessage({ type: 'error', text: searchParams.get('message') || 'Failed to connect Instagram' });
        }
    }, [searchParams, refreshInstagramStatus]);

    useEffect(() => {
        // Check if user has saved credentials
        if (!instagram.connected) {
            socialAPI.hasCredentials()
                .then(setHasCredentials)
                .catch(() => setHasCredentials(false));
        }
    }, [instagram.connected]);

    const handleSaveCredentials = async () => {
        if (!clientId.trim() || !clientSecret.trim()) {
            setMessage({ type: 'error', text: 'Please enter both Client ID and Client Secret' });
            return;
        }
        setSaving(true);
        try {
            await socialAPI.saveInstagramCredentials(clientId.trim(), clientSecret.trim());
            setHasCredentials(true);
            setShowCredentialsForm(false);
            setMessage({ type: 'success', text: 'Credentials saved! You can now connect to Instagram.' });
        } catch (error) {
            setMessage({ type: 'error', text: error.message });
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="page-loader">
                <Loader size="lg" />
            </div>
        );
    }

    return (
        <div className="dashboard">
            <header className="dashboard-header">
                <div className="dashboard-brand">
                    <svg width="36" height="36" viewBox="0 0 48 48" fill="none">
                        <rect width="48" height="48" rx="10" fill="#2563EB" />
                        <path d="M16 20L24 14L32 20V28L24 34L16 28V20Z" stroke="white" strokeWidth="2" strokeLinejoin="round" />
                        <circle cx="24" cy="24" r="4" fill="white" />
                    </svg>
                    <span className="brand-text">AutoReel</span>
                </div>
                <div className="dashboard-user">
                    <span className="user-name">{user?.email}</span>
                    <Button variant="secondary" onClick={logout}>Logout</Button>
                </div>
            </header>

            <main className="dashboard-main">
                {message && (
                    <div className={`message-banner ${message.type}`}>
                        {message.text}
                        <button onClick={() => setMessage(null)}>×</button>
                    </div>
                )}

                <section className="welcome-section">
                    <h1 className="welcome-title">
                        Welcome back, <span className="highlight">{user?.name || 'Creator'}</span>
                    </h1>
                    <p className="welcome-subtitle">
                        Create stunning AI-powered reels in minutes
                    </p>
                </section>

                <div className="dashboard-grid">
                    <Card className="cta-card" hoverable onClick={() => navigate('/upload')}>
                        <div className="cta-icon">
                            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M12 5v14M5 12h14" />
                            </svg>
                        </div>
                        <h2 className="cta-title">Create New Reel</h2>
                        <p className="cta-desc">Upload images and let AI create magic</p>
                        <div className="cta-arrow">→</div>
                    </Card>

                    <Card className="cta-card" hoverable onClick={() => !uploading && document.getElementById('manual-video-upload').click()}>
                        <input
                            type="file"
                            id="manual-video-upload"
                            accept="video/*"
                            style={{ display: 'none' }}
                            onChange={async (e) => {
                                const file = e.target.files[0];
                                if (!file) return;
                                setUploading(true);
                                setMessage({ type: 'info', text: 'Uploading video...' });
                                try {
                                    const result = await reelAPI.uploadVideo(file);
                                    sessionStorage.setItem('generatedReel', JSON.stringify(result));
                                    sessionStorage.removeItem('manualVideoUrl');
                                    navigate('/edit-text');
                                } catch (err) {
                                    setMessage({ type: 'error', text: err.message || 'Upload failed' });
                                    setUploading(false);
                                }
                            }}
                        />
                        <div className="cta-icon" style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
                            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="2">
                                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                                <polyline points="17,8 12,3 7,8" />
                                <line x1="12" y1="3" x2="12" y2="15" />
                            </svg>
                        </div>
                        <h2 className="cta-title">{uploading ? 'Uploading...' : 'Upload Video'}</h2>
                        <p className="cta-desc">Upload your own video and publish directly</p>
                        <div className="cta-arrow">→</div>
                    </Card>

                    <Card className="instagram-card">
                        <div className="instagram-header">
                            <div className="instagram-icon">
                                <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                                    <rect x="2" y="2" width="20" height="20" rx="5" stroke="currentColor" strokeWidth="2" />
                                    <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="2" />
                                    <circle cx="18" cy="6" r="1.5" fill="currentColor" />
                                </svg>
                            </div>
                            <div>
                                <h3 className="instagram-title">Instagram</h3>
                                <span className={`instagram-status ${instagram.connected ? 'connected' : 'disconnected'}`}>
                                    {instagram.connected ? `@${instagram.username}` : 'Not Connected'}
                                </span>
                            </div>
                        </div>

                        {instagram.connected ? (
                            <>
                                <p className="instagram-desc">
                                    Your account is linked. You can publish reels directly to Instagram.
                                </p>
                                <Button variant="danger" onClick={disconnectInstagram} fullWidth>
                                    Disconnect Instagram
                                </Button>
                            </>
                        ) : showCredentialsForm ? (
                            <div className="credentials-form">
                                <p className="instagram-desc">
                                    Enter your Instagram API credentials from <a href="https://developers.facebook.com/" target="_blank" rel="noopener noreferrer">Meta Developers</a>
                                </p>
                                <input
                                    type="text"
                                    placeholder="Client ID"
                                    value={clientId}
                                    onChange={(e) => setClientId(e.target.value)}
                                    className="credentials-input"
                                />
                                <input
                                    type="password"
                                    placeholder="Client Secret"
                                    value={clientSecret}
                                    onChange={(e) => setClientSecret(e.target.value)}
                                    className="credentials-input"
                                />
                                <div className="credentials-buttons">
                                    <Button variant="secondary" onClick={() => setShowCredentialsForm(false)}>
                                        Cancel
                                    </Button>
                                    <Button variant="primary" onClick={handleSaveCredentials} disabled={saving}>
                                        {saving ? 'Saving...' : 'Save Credentials'}
                                    </Button>
                                </div>
                            </div>
                        ) : hasCredentials ? (
                            <>
                                <p className="instagram-desc">
                                    Credentials saved. Click below to authorize with Instagram.
                                </p>
                                <Button variant="primary" onClick={connectInstagram} fullWidth>
                                    Connect Instagram
                                </Button>
                                <button className="credentials-link" onClick={() => setShowCredentialsForm(true)}>
                                    Update credentials
                                </button>
                            </>
                        ) : (
                            <>
                                <p className="instagram-desc">
                                    To connect Instagram, you need to provide your own API credentials.
                                </p>
                                <Button variant="primary" onClick={() => setShowCredentialsForm(true)} fullWidth>
                                    Setup Instagram Credentials
                                </Button>
                            </>
                        )}
                    </Card>
                </div>

                <section className="stats-section">
                    <Card className="stat-card">
                        <span className="stat-value">{reels.length}</span>
                        <span className="stat-label">Reels Created</span>
                    </Card>
                    <Card className="stat-card">
                        <span className="stat-value">{reels.filter(r => r.status === 'PUBLISHED').length}</span>
                        <span className="stat-label">Published</span>
                    </Card>
                    <Card className="stat-card">
                        <span className="stat-value">{reels.filter(r => r.status !== 'PUBLISHED' && r.status !== 'FAILED').length}</span>
                        <span className="stat-label">Drafts</span>
                    </Card>
                </section>

                {/* Recent Reels */}
                {reels && reels.length > 0 && (
                    <section className="recent-reels-section" style={{ marginTop: '3rem', paddingBottom: '2rem' }}>
                        <h2 className="section-title">Recent Reels & Drafts</h2>
                        <div className="reels-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1.5rem', marginTop: '1.5rem' }}>
                            {reels.slice(0, 6).map(reel => (
                                <Card key={reel.id} className="reel-card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', padding: '1.5rem' }}>
                                    <div className="reel-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <span className={`status-badge ${reel.status?.toLowerCase()}`} style={{ fontSize: '0.8rem', padding: '0.3rem 0.8rem', borderRadius: '2rem', background: 'var(--bg-secondary)', fontWeight: '600', textTransform: 'capitalize', border: '1px solid var(--border)' }}>
                                            {reel.status?.toLowerCase()}
                                        </span>
                                        <span className="reel-date" style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                                            {new Date(reel.createdAt || Date.now()).toLocaleDateString()}
                                        </span>
                                    </div>
                                    <div className="reel-details">
                                        <p style={{ margin: '0.5rem 0', fontWeight: '500', fontSize: '1.1rem' }}>{reel.style === 'uploaded' ? 'Manual Upload' : `Style: ${reel.style}`}</p>
                                        {reel.customPrompt && (
                                            <p style={{ margin: '0', fontSize: '0.85rem', color: 'var(--text-muted)', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                                                "{reel.customPrompt}"
                                            </p>
                                        )}
                                    </div>
                                    <div style={{ marginTop: 'auto', paddingTop: '1rem' }}>
                                        {reel.status !== 'PUBLISHED' && reel.status !== 'FAILED' && reel.status !== 'GENERATING' && (
                                            <Button variant="outline" fullWidth onClick={() => {
                                                sessionStorage.setItem('generatedReel', JSON.stringify(reel));
                                                sessionStorage.removeItem('manualVideoUrl');
                                                navigate('/edit-text');
                                            }}>
                                                Resume Draft
                                            </Button>
                                        )}
                                        {reel.status === 'PUBLISHED' && (
                                            <Button variant="secondary" fullWidth disabled>
                                                Published
                                            </Button>
                                        )}
                                        {reel.status === 'FAILED' && (
                                            <Button variant="danger" fullWidth disabled>
                                                Failed
                                            </Button>
                                        )}
                                        {reel.status === 'GENERATING' && (
                                            <Button variant="secondary" fullWidth disabled>
                                                Generating...
                                            </Button>
                                        )}
                                    </div>
                                </Card>
                            ))}
                        </div>
                    </section>
                )}
            </main>
        </div>
    );
}
