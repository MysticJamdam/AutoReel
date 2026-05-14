import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { reelAPI } from '../api/api';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import './PublishPage.css';

export default function PublishPage() {
    const [platform, setPlatform] = useState('instagram');
    const [scheduleType, setScheduleType] = useState('now');
    const [scheduleDate, setScheduleDate] = useState('');
    const [scheduleTime, setScheduleTime] = useState('');
    const [caption, setCaption] = useState('');
    const [publishing, setPublishing] = useState(false);
    const [published, setPublished] = useState(false);
    const [error, setError] = useState('');
    const { instagram, connectInstagram } = useAuth();
    const navigate = useNavigate();

    const handlePublish = async () => {
        if (platform === 'instagram' && !instagram.connected) {
            setError('Please connect your Instagram account first');
            return;
        }

        setPublishing(true);
        setError('');

        try {
            const schedule = scheduleType === 'schedule'
                ? new Date(`${scheduleDate}T${scheduleTime}`).toISOString()
                : null;
            const reelData = JSON.parse(sessionStorage.getItem('generatedReel') || '{}');
            await reelAPI.publish(reelData.id, platform, schedule, caption);
            setPublished(true);
        } catch (err) {
            setError(err.message || 'Failed to publish');
        } finally {
            setPublishing(false);
        }
    };

    if (published) {
        return (
            <div className="publish-page">
                <div className="publish-container">
                    <Card className="success-card">
                        <div className="success-icon">🎉</div>
                        <h1 className="success-title">Successfully Published!</h1>
                        <p className="success-text">
                            {scheduleType === 'schedule'
                                ? `Your reel is scheduled for ${scheduleDate} at ${scheduleTime}`
                                : 'Your reel has been published to Instagram'}
                        </p>
                        <div className="success-actions">
                            <Button variant="secondary" onClick={() => navigate('/')}>
                                Back to Dashboard
                            </Button>
                            <Button onClick={() => navigate('/upload')}>
                                Create Another Reel
                            </Button>
                        </div>
                    </Card>
                </div>
            </div>
        );
    }

    return (
        <div className="publish-page">
            <div className="publish-container">
                <header className="publish-header">
                    <button className="back-btn" onClick={() => navigate('/generate')}>
                        ← Back
                    </button>
                    <div>
                        <h1 className="publish-title">Publish Your Reel</h1>
                        <p className="publish-subtitle">Choose where and when to share</p>
                    </div>
                </header>

                <Card className="platform-card">
                    <h3 className="section-title">Select Platform</h3>
                    <div className="platform-options">
                        <div
                            className={`platform-option ${platform === 'instagram' ? 'selected' : ''} ${!instagram.connected ? 'disabled' : ''}`}
                            onClick={() => instagram.connected && setPlatform('instagram')}
                        >
                            <div className="platform-icon instagram">
                                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                                    <rect x="2" y="2" width="20" height="20" rx="5" stroke="currentColor" strokeWidth="2" />
                                    <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="2" />
                                    <circle cx="18" cy="6" r="1.5" fill="currentColor" />
                                </svg>
                            </div>
                            <div className="platform-info">
                                <span className="platform-name">Instagram</span>
                                <span className={`platform-status ${instagram.connected ? 'connected' : ''}`}>
                                    {instagram.connected ? `@${instagram.username}` : 'Not Connected'}
                                </span>
                            </div>
                            {platform === 'instagram' && instagram.connected && (
                                <div className="platform-check">✓</div>
                            )}
                        </div>
                    </div>

                    {!instagram.connected && (
                        <div className="connect-prompt">
                            <p>Connect your Instagram to publish directly</p>
                            <Button variant="outline" onClick={connectInstagram}>
                                Connect Instagram
                            </Button>
                        </div>
                    )}
                </Card>

                <Card className="caption-card">
                    <h3 className="section-title">Instagram Caption</h3>
                    <textarea
                        className="caption-input"
                        placeholder="Write a catchy caption... #AutoReel"
                        value={caption}
                        onChange={(e) => setCaption(e.target.value)}
                        rows={4}
                        style={{ 
                            width: '100%', 
                            padding: '12px', 
                            borderRadius: '8px', 
                            border: '1px solid var(--border)', 
                            background: 'var(--bg-secondary)', 
                            color: 'var(--text-primary)', 
                            marginTop: '1rem', 
                            resize: 'vertical', 
                            minHeight: '100px',
                            fontFamily: 'inherit'
                        }}
                    />
                </Card>

                <Card className="schedule-card">
                    <h3 className="section-title">When to Publish</h3>
                    <div className="schedule-options">
                        <label className={`schedule-option ${scheduleType === 'now' ? 'selected' : ''}`}>
                            <input
                                type="radio"
                                name="schedule"
                                value="now"
                                checked={scheduleType === 'now'}
                                onChange={() => setScheduleType('now')}
                            />
                            <div className="option-content">
                                <span className="option-icon">⚡</span>
                                <div>
                                    <span className="option-title">Publish Now</span>
                                    <span className="option-desc">Post immediately</span>
                                </div>
                            </div>
                        </label>

                        <label className={`schedule-option ${scheduleType === 'schedule' ? 'selected' : ''}`}>
                            <input
                                type="radio"
                                name="schedule"
                                value="schedule"
                                checked={scheduleType === 'schedule'}
                                onChange={() => setScheduleType('schedule')}
                            />
                            <div className="option-content">
                                <span className="option-icon">📅</span>
                                <div>
                                    <span className="option-title">Schedule</span>
                                    <span className="option-desc">Pick a date & time</span>
                                </div>
                            </div>
                        </label>
                    </div>

                    {scheduleType === 'schedule' && (
                        <div className="schedule-inputs">
                            <div className="input-group">
                                <label>Date</label>
                                <input
                                    type="date"
                                    value={scheduleDate}
                                    onChange={(e) => setScheduleDate(e.target.value)}
                                    min={new Date().toISOString().split('T')[0]}
                                />
                            </div>
                            <div className="input-group">
                                <label>Time</label>
                                <input
                                    type="time"
                                    value={scheduleTime}
                                    onChange={(e) => setScheduleTime(e.target.value)}
                                />
                            </div>
                        </div>
                    )}
                </Card>

                {error && <div className="publish-error">{error}</div>}

                <div className="publish-actions">
                    <Button variant="secondary" onClick={() => navigate('/generate')}>
                        Back
                    </Button>
                    <Button
                        onClick={handlePublish}
                        loading={publishing}
                        disabled={!instagram.connected || (scheduleType === 'schedule' && (!scheduleDate || !scheduleTime))}
                    >
                        {scheduleType === 'schedule' ? 'Schedule Reel' : 'Publish Now'}
                    </Button>
                </div>
            </div>
        </div>
    );
}
