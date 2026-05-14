import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { reelAPI } from '../api/api';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Loader from '../components/common/Loader';
import './GeneratePage.css';

const GENERATION_STEPS = [
    'Analyzing images...',
    'Applying style template...',
    'Creating Ken Burns effects...',
    'Adding transitions...',
    'Rendering final video...'
];

export default function GeneratePage() {
    const [status, setStatus] = useState('generating');
    const [currentStep, setCurrentStep] = useState(0);
    const [progress, setProgress] = useState(0);
    const [reelData, setReelData] = useState(null);
    const [error, setError] = useState('');
    const navigate = useNavigate();

    useEffect(() => {
        const styleData = sessionStorage.getItem('selectedStyle');
        const uploadData = sessionStorage.getItem('uploadedFiles');

        if (!styleData) {
            navigate('/style');
            return;
        }

        if (!uploadData) {
            navigate('/upload');
            return;
        }

        generateReel();
    }, []);

    const generateReel = async () => {
        setStatus('generating');
        setError('');
        setProgress(0);
        setCurrentStep(0);

        // Get data from sessionStorage
        const styleData = JSON.parse(sessionStorage.getItem('selectedStyle'));
        const uploadData = JSON.parse(sessionStorage.getItem('uploadedFiles'));

        const uploadIds = uploadData?.uploadIds || [];
        const style = styleData?.style || 'cinematic';
        const customPrompt = styleData?.customPrompt || '';

        if (uploadIds.length === 0) {
            setError('No images found. Please upload images first.');
            setStatus('error');
            return;
        }

        const progressInterval = setInterval(() => {
            setProgress(prev => {
                if (prev >= 95) {
                    clearInterval(progressInterval);
                    return prev;
                }
                return prev + Math.random() * 5;
            });
            setCurrentStep(prev => Math.min(prev + 1, GENERATION_STEPS.length - 1));
        }, 2000);

        try {
            console.log('Generating reel with:', { uploadIds, style, customPrompt });
            const result = await reelAPI.generateReel(uploadIds, style, customPrompt);

            // Poll for completion if status is GENERATING
            if (result.status === 'GENERATING') {
                await pollForCompletion(result.id, progressInterval);
            } else {
                clearInterval(progressInterval);
                setProgress(100);
                setReelData(result);
                setStatus('complete');
            }
        } catch (err) {
            clearInterval(progressInterval);
            console.error('Generation error:', err);
            setError(err.message || 'Failed to generate reel');
            setStatus('error');
        }
    };

    const pollForCompletion = async (reelId, progressInterval) => {
        const maxAttempts = 60; // 2 minutes max
        let attempts = 0;

        const poll = async () => {
            try {
                const result = await reelAPI.getReelStatus(reelId);

                if (result.status === 'COMPLETED') {
                    clearInterval(progressInterval);
                    setProgress(100);
                    setReelData(result);
                    setStatus('complete');
                    return;
                } else if (result.status === 'FAILED') {
                    clearInterval(progressInterval);
                    setError('Video generation failed. Please try again.');
                    setStatus('error');
                    return;
                }

                attempts++;
                if (attempts < maxAttempts) {
                    setTimeout(poll, 2000);
                } else {
                    clearInterval(progressInterval);
                    setError('Generation timed out. Please try again.');
                    setStatus('error');
                }
            } catch (err) {
                clearInterval(progressInterval);
                setError(err.message || 'Failed to check generation status');
                setStatus('error');
            }
        };

        await poll();
    };

    const handleRegenerate = () => {
        generateReel();
    };

    return (
        <div className="generate-page">
            <div className="generate-container">
                <header className="generate-header">
                    <button className="back-btn" onClick={() => navigate('/style')}>
                        ← Back
                    </button>
                    <div>
                        <h1 className="generate-title">
                            {status === 'generating' ? 'Creating Your Reel' :
                                status === 'complete' ? 'Your Reel is Ready!' : 'Generation Failed'}
                        </h1>
                        <p className="generate-subtitle">
                            {status === 'generating' ? 'Ken Burns magic in progress...' :
                                status === 'complete' ? 'Preview and publish your masterpiece' : 'Something went wrong'}
                        </p>
                    </div>
                </header>

                {status === 'generating' && (
                    <Card className="generating-card">
                        <div className="generating-animation">
                            <Loader size="lg" />
                        </div>
                        <div className="generating-progress">
                            <div className="progress-bar">
                                <div
                                    className="progress-fill"
                                    style={{ width: `${Math.min(progress, 100)}%` }}
                                />
                            </div>
                            <span className="progress-text">{Math.round(progress)}%</span>
                        </div>
                        <p className="generating-step">{GENERATION_STEPS[currentStep]}</p>
                    </Card>
                )}

                {status === 'complete' && reelData && (
                    <>
                        <Card className="preview-card">
                            <div className="video-container">
                                <video
                                    src={reelData.videoUrl || reelData.previewUrl}
                                    controls
                                    autoPlay
                                    loop
                                    muted
                                    className="preview-video"
                                />
                            </div>
                        </Card>

                        <div className="generate-actions">
                            <Button variant="secondary" onClick={handleRegenerate}>
                                🔄 Regenerate
                            </Button>
                            <Button onClick={() => navigate('/publish')}>
                                Continue to Publish →
                            </Button>
                        </div>
                    </>
                )}

                {status === 'error' && (
                    <Card className="error-card">
                        <div className="error-icon">⚠️</div>
                        <h3>Generation Failed</h3>
                        <p>{error}</p>
                        <Button onClick={handleRegenerate}>Try Again</Button>
                    </Card>
                )}
            </div>
        </div>
    );
}
