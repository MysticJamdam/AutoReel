import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { reelAPI } from '../api/api';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import StepProgress from '../components/common/StepProgress';
import './TextOverlayPage.css';

const POSITION_PRESETS = [
    { label: 'Top Center', x: '(w-text_w)/2', y: '40', icon: '⬆️' },
    { label: 'Center', x: '(w-text_w)/2', y: '(h-text_h)/2', icon: '⏺️' },
    { label: 'Bottom Center', x: '(w-text_w)/2', y: 'h-th-40', icon: '⬇️' },
    { label: 'Top Left', x: '40', y: '40', icon: '↖️' },
    { label: 'Top Right', x: 'w-text_w-40', y: '40', icon: '↗️' },
    { label: 'Bottom Left', x: '40', y: 'h-th-40', icon: '↙️' },
    { label: 'Bottom Right', x: 'w-text_w-40', y: 'h-th-40', icon: '↘️' },
];

const FONT_SIZES = [24, 32, 40, 48, 56, 64, 72];

const COLOR_PRESETS = [
    { label: 'White', value: 'white', css: '#ffffff' },
    { label: 'Black', value: 'black', css: '#000000' },
    { label: 'Red', value: '#FF3B30', css: '#FF3B30' },
    { label: 'Orange', value: '#FF9500', css: '#FF9500' },
    { label: 'Yellow', value: '#FFCC00', css: '#FFCC00' },
    { label: 'Green', value: '#34C759', css: '#34C759' },
    { label: 'Cyan', value: '#5AC8FA', css: '#5AC8FA' },
    { label: 'Blue', value: '#007AFF', css: '#007AFF' },
    { label: 'Purple', value: '#AF52DE', css: '#AF52DE' },
    { label: 'Pink', value: '#FF2D55', css: '#FF2D55' },
];

const BG_PRESETS = [
    { label: 'None', value: '', css: 'transparent' },
    { label: 'Dark', value: 'black@0.5', css: 'rgba(0,0,0,0.5)' },
    { label: 'Darker', value: 'black@0.7', css: 'rgba(0,0,0,0.7)' },
    { label: 'Solid Black', value: 'black', css: '#000000' },
    { label: 'White Glass', value: 'white@0.3', css: 'rgba(255,255,255,0.3)' },
    { label: 'Red Glass', value: '#FF3B30@0.4', css: 'rgba(255,59,48,0.4)' },
    { label: 'Blue Glass', value: '#007AFF@0.4', css: 'rgba(0,122,255,0.4)' },
];

function createDefaultOverlay() {
    return {
        id: Date.now() + Math.random(),
        text: '',
        x: '(w-text_w)/2',
        y: 'h-th-40',
        fontSize: 48,
        fontColor: 'white',
        bgColor: 'black@0.5',
        bgPadding: 12,
        startTime: 0,
        endTime: -1,
        outline: true,
        outlineColor: 'black',
        outlineWidth: 2,
        // UI-only fields for preview positioning:
        _posLabel: 'Bottom Center',
    };
}

export default function TextOverlayPage() {
    const navigate = useNavigate();
    const [reelData, setReelData] = useState(null);
    const [overlays, setOverlays] = useState([createDefaultOverlay()]);
    const [activeOverlayIdx, setActiveOverlayIdx] = useState(0);
    const [applying, setApplying] = useState(false);
    const [error, setError] = useState('');
    const [ffmpegAvailable, setFfmpegAvailable] = useState(null);
    const [videoDuration, setVideoDuration] = useState(0);
    const videoRef = useRef(null);

    // Detect if the reel was uploaded directly (not AI-generated)
    const isUploadedVideo = reelData?.style === 'uploaded' || reelData?.style === 'imported';

    // Load reel data from session
    useEffect(() => {
        const savedReel = sessionStorage.getItem('generatedReel');
        const manualVideoUrl = sessionStorage.getItem('manualVideoUrl');
        
        if (savedReel) {
            setReelData(JSON.parse(savedReel));
        } else if (manualVideoUrl) {
            // Manual upload flow — create synthetic reel data
            const manualReel = {
                id: null,
                style: 'uploaded',
                videoUrl: manualVideoUrl,
                fileName: sessionStorage.getItem('manualVideoFile') || 'uploaded_video.mp4',
            };
            setReelData(manualReel);
            // Also save as generatedReel so the rest of the flow works
            sessionStorage.setItem('generatedReel', JSON.stringify(manualReel));
        } else {
            navigate('/dashboard');
            return;
        }
    }, [navigate]);

    // Check FFmpeg availability
    useEffect(() => {
        reelAPI.checkFfmpegStatus()
            .then(status => setFfmpegAvailable(status.available))
            .catch(() => setFfmpegAvailable(false));
    }, []);

    // Get video duration
    const handleVideoLoaded = () => {
        if (videoRef.current) {
            setVideoDuration(videoRef.current.duration || 0);
        }
    };

    const activeOverlay = overlays[activeOverlayIdx] || null;

    const updateOverlay = (field, value) => {
        setOverlays(prev => prev.map((o, i) =>
            i === activeOverlayIdx ? { ...o, [field]: value } : o
        ));
    };

    const addOverlay = () => {
        const newOverlay = createDefaultOverlay();
        setOverlays(prev => [...prev, newOverlay]);
        setActiveOverlayIdx(overlays.length);
    };

    const removeOverlay = (idx) => {
        if (overlays.length <= 1) return;
        setOverlays(prev => prev.filter((_, i) => i !== idx));
        setActiveOverlayIdx(Math.max(0, activeOverlayIdx - 1));
    };

    const setPosition = (preset) => {
        updateOverlay('x', preset.x);
        updateOverlay('y', preset.y);
        updateOverlay('_posLabel', preset.label);
    };

    // Apply text overlays via backend FFmpeg
    const handleApplyOverlays = async () => {
        const validOverlays = overlays.filter(o => o.text.trim() !== '');
        if (validOverlays.length === 0) {
            setError('Please add at least one text overlay');
            return;
        }

        setApplying(true);
        setError('');

        try {
            // Strip UI-only fields before sending
            const apiOverlays = validOverlays.map(o => ({
                text: o.text,
                x: o.x,
                y: o.y,
                fontSize: o.fontSize,
                fontColor: o.fontColor,
                bgColor: o.bgColor,
                bgPadding: o.bgPadding,
                startTime: o.startTime,
                endTime: o.endTime,
                outline: o.outline,
                outlineColor: o.outlineColor,
                outlineWidth: o.outlineWidth,
            }));

            const result = await reelAPI.applyTextOverlay(reelData.id, apiOverlays);

            // Update session storage with new video URL
            const updatedReel = { ...reelData, videoUrl: result.videoUrl };
            sessionStorage.setItem('generatedReel', JSON.stringify(updatedReel));
            setReelData(updatedReel);

            // Navigate to publish
            navigate('/publish');
        } catch (err) {
            setError(err.message || 'Failed to apply text overlays');
        } finally {
            setApplying(false);
        }
    };

    // Skip text overlay — go directly to publish
    const handleSkip = () => {
        navigate('/publish');
    };

    // Map position label to CSS for preview
    const getPreviewPosition = (overlay) => {
        const y = overlay.y;
        const x = overlay.x;
        const style = {};

        // Vertical
        if (y === '40') style.top = '40px';
        else if (y === '(h-text_h)/2') { style.top = '50%'; style.transform = 'translate(-50%, -50%)'; }
        else style.bottom = '40px';

        // Horizontal
        if (x === '40') style.left = '40px';
        else if (x === 'w-text_w-40') style.right = '40px';
        else { style.left = '50%'; if (!style.transform) style.transform = 'translateX(-50%)'; }

        return style;
    };

    const getBgCss = (bgColor) => {
        const preset = BG_PRESETS.find(p => p.value === bgColor);
        return preset ? preset.css : 'transparent';
    };

    if (!reelData) return null;

    return (
        <div className="text-overlay-page">
            <div className="text-overlay-container">
                <StepProgress currentStep={3} />

                <header className="text-overlay-header">
                    <button className="back-btn" onClick={() => navigate(isUploadedVideo ? '/dashboard' : '/generate')}>
                        ← Back
                    </button>
                    <div>
                        <h1 className="text-overlay-title">Edit Text Overlays</h1>
                        <p className="text-overlay-subtitle">
                            Add text to your video using FFmpeg — perfect, crisp text every time
                        </p>
                    </div>
                </header>

                {/* FFmpeg Status Banner */}
                {ffmpegAvailable === false && (
                    <div className="ffmpeg-warning">
                        <span className="ffmpeg-warning-icon">⚠️</span>
                        <div>
                            <strong>FFmpeg not installed</strong>
                            <p>Text overlays require FFmpeg on the server. You can still skip this step.</p>
                        </div>
                    </div>
                )}

                {error && (
                    <div className="overlay-error">
                        <span>{error}</span>
                        <button className="overlay-error-dismiss" onClick={() => setError('')}>×</button>
                    </div>
                )}

                <div className="editor-layout">
                    {/* Video Preview with Overlays */}
                    <div className="preview-section">
                        <Card className="video-preview-card">
                            <div className="video-preview-wrapper">
                                <video
                                    ref={videoRef}
                                    src={reelData.videoUrl}
                                    controls
                                    loop
                                    muted
                                    className="overlay-preview-video"
                                    onLoadedMetadata={handleVideoLoaded}
                                />
                                {/* Text overlay previews */}
                                {overlays.map((overlay, idx) => (
                                    overlay.text && (
                                        <div
                                            key={overlay.id}
                                            className={`preview-text-overlay ${idx === activeOverlayIdx ? 'active' : ''}`}
                                            style={{
                                                ...getPreviewPosition(overlay),
                                                fontSize: `${Math.max(12, overlay.fontSize / 4)}px`,
                                                color: COLOR_PRESETS.find(c => c.value === overlay.fontColor)?.css || overlay.fontColor,
                                                backgroundColor: getBgCss(overlay.bgColor),
                                                padding: `${overlay.bgPadding / 3}px ${overlay.bgPadding / 2}px`,
                                                textShadow: overlay.outline
                                                    ? `0 0 ${overlay.outlineWidth}px ${overlay.outlineColor}, 0 0 ${overlay.outlineWidth * 2}px ${overlay.outlineColor}`
                                                    : 'none',
                                            }}
                                            onClick={() => setActiveOverlayIdx(idx)}
                                        >
                                            {overlay.text}
                                        </div>
                                    )
                                ))}
                            </div>
                        </Card>

                        {/* Overlay layers list */}
                        <Card className="layers-card">
                            <div className="layers-header">
                                <h3>Text Layers</h3>
                                <button className="add-layer-btn" onClick={addOverlay}>
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                        <line x1="12" y1="5" x2="12" y2="19" />
                                        <line x1="5" y1="12" x2="19" y2="12" />
                                    </svg>
                                    Add Text
                                </button>
                            </div>
                            <div className="layers-list">
                                {overlays.map((overlay, idx) => (
                                    <div
                                        key={overlay.id}
                                        className={`layer-item ${idx === activeOverlayIdx ? 'active' : ''}`}
                                        onClick={() => setActiveOverlayIdx(idx)}
                                    >
                                        <span className="layer-icon">🔤</span>
                                        <span className="layer-text">
                                            {overlay.text || 'Empty text...'}
                                        </span>
                                        {overlays.length > 1 && (
                                            <button
                                                className="layer-delete"
                                                onClick={(e) => { e.stopPropagation(); removeOverlay(idx); }}
                                            >
                                                ×
                                            </button>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </Card>
                    </div>

                    {/* Text Properties Panel */}
                    {activeOverlay && (
                        <div className="properties-section">
                            {/* Text Content */}
                            <Card className="prop-card">
                                <h3 className="prop-title">Text Content</h3>
                                <textarea
                                    className="text-input"
                                    placeholder="Enter your text here..."
                                    value={activeOverlay.text}
                                    onChange={(e) => updateOverlay('text', e.target.value)}
                                    rows={3}
                                />
                            </Card>

                            {/* Position */}
                            <Card className="prop-card">
                                <h3 className="prop-title">Position</h3>
                                <div className="position-grid">
                                    {POSITION_PRESETS.map(preset => (
                                        <button
                                            key={preset.label}
                                            className={`position-btn ${activeOverlay._posLabel === preset.label ? 'active' : ''}`}
                                            onClick={() => setPosition(preset)}
                                            title={preset.label}
                                        >
                                            <span className="position-btn-icon">{preset.icon}</span>
                                            <span className="position-btn-label">{preset.label}</span>
                                        </button>
                                    ))}
                                </div>
                            </Card>

                            {/* Font Size */}
                            <Card className="prop-card">
                                <h3 className="prop-title">
                                    Font Size
                                    <span className="prop-value">{activeOverlay.fontSize}px</span>
                                </h3>
                                <div className="size-options">
                                    {FONT_SIZES.map(size => (
                                        <button
                                            key={size}
                                            className={`size-btn ${activeOverlay.fontSize === size ? 'active' : ''}`}
                                            onClick={() => updateOverlay('fontSize', size)}
                                        >
                                            {size}
                                        </button>
                                    ))}
                                </div>
                                <input
                                    type="range"
                                    min="16"
                                    max="96"
                                    value={activeOverlay.fontSize}
                                    onChange={(e) => updateOverlay('fontSize', parseInt(e.target.value))}
                                    className="size-slider"
                                />
                            </Card>

                            {/* Font Color */}
                            <Card className="prop-card">
                                <h3 className="prop-title">Font Color</h3>
                                <div className="color-grid">
                                    {COLOR_PRESETS.map(color => (
                                        <button
                                            key={color.value}
                                            className={`color-swatch ${activeOverlay.fontColor === color.value ? 'active' : ''}`}
                                            style={{ background: color.css }}
                                            onClick={() => updateOverlay('fontColor', color.value)}
                                            title={color.label}
                                        />
                                    ))}
                                </div>
                            </Card>

                            {/* Background */}
                            <Card className="prop-card">
                                <h3 className="prop-title">Background</h3>
                                <div className="bg-options">
                                    {BG_PRESETS.map(bg => (
                                        <button
                                            key={bg.value}
                                            className={`bg-btn ${activeOverlay.bgColor === bg.value ? 'active' : ''}`}
                                            onClick={() => updateOverlay('bgColor', bg.value)}
                                        >
                                            <span className="bg-preview" style={{
                                                background: bg.css,
                                                border: bg.value === '' ? '1px dashed var(--text-muted)' : 'none'
                                            }} />
                                            <span>{bg.label}</span>
                                        </button>
                                    ))}
                                </div>
                            </Card>

                            {/* Outline */}
                            <Card className="prop-card">
                                <h3 className="prop-title">Text Outline</h3>
                                <div className="outline-controls">
                                    <label className="toggle-label">
                                        <input
                                            type="checkbox"
                                            checked={activeOverlay.outline}
                                            onChange={(e) => updateOverlay('outline', e.target.checked)}
                                        />
                                        <span className="toggle-switch" />
                                        <span>Enable outline</span>
                                    </label>
                                    {activeOverlay.outline && (
                                        <div className="outline-settings">
                                            <label className="inline-label">
                                                Width
                                                <input
                                                    type="number"
                                                    min="1"
                                                    max="8"
                                                    value={activeOverlay.outlineWidth}
                                                    onChange={(e) => updateOverlay('outlineWidth', parseInt(e.target.value))}
                                                    className="num-input"
                                                />
                                            </label>
                                        </div>
                                    )}
                                </div>
                            </Card>

                            {/* Timing */}
                            <Card className="prop-card">
                                <h3 className="prop-title">Timing</h3>
                                <p className="timing-hint">
                                    Leave end time at -1 to show for entire video
                                    {videoDuration > 0 && ` (${videoDuration.toFixed(1)}s)`}
                                </p>
                                <div className="timing-controls">
                                    <label className="inline-label">
                                        Start (s)
                                        <input
                                            type="number"
                                            min="0"
                                            step="0.5"
                                            max={videoDuration || 999}
                                            value={activeOverlay.startTime}
                                            onChange={(e) => updateOverlay('startTime', parseFloat(e.target.value) || 0)}
                                            className="num-input"
                                        />
                                    </label>
                                    <label className="inline-label">
                                        End (s)
                                        <input
                                            type="number"
                                            min="-1"
                                            step="0.5"
                                            max={videoDuration || 999}
                                            value={activeOverlay.endTime}
                                            onChange={(e) => updateOverlay('endTime', parseFloat(e.target.value))}
                                            className="num-input"
                                        />
                                    </label>
                                </div>
                            </Card>
                        </div>
                    )}
                </div>

                {/* Action Buttons */}
                <div className="overlay-actions">
                    <Button variant="secondary" onClick={handleSkip}>
                        Skip (No Text) →
                    </Button>
                    <Button
                        onClick={handleApplyOverlays}
                        disabled={applying || ffmpegAvailable === false}
                        loading={applying}
                    >
                        {applying ? 'Applying Text...' : '✨ Apply Text & Continue'}
                    </Button>
                </div>

                {/* Processing overlay */}
                {applying && (
                    <div className="processing-overlay">
                        <Card className="processing-card">
                            <div className="processing-animation">
                                <div className="proc-ring proc-ring-1" />
                                <div className="proc-ring proc-ring-2" />
                                <div className="proc-ring-center">
                                    <span>🔤</span>
                                </div>
                            </div>
                            <h3>Burning text into video...</h3>
                            <p>FFmpeg is processing your text overlays. This usually takes 10–30 seconds.</p>
                        </Card>
                    </div>
                )}
            </div>
        </div>
    );
}
