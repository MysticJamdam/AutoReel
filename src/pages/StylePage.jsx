import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import './StylePage.css';

const STYLES = [
    {
        id: 'cinematic',
        name: 'Cinematic',
        description: 'Dramatic transitions with film-like color grading',
        preview: '🎬',
        gradient: 'linear-gradient(135deg, #0f0c29, #302b63, #24243e)'
    },
    {
        id: 'upbeat',
        name: 'Upbeat & Fun',
        description: 'Fast cuts, vibrant colors, energetic vibe',
        preview: '🎉',
        gradient: 'linear-gradient(135deg, #ff6b6b, #feca57, #48dbfb)'
    },
    {
        id: 'minimal',
        name: 'Minimal Clean',
        description: 'Simple transitions, white space, elegant',
        preview: '✨',
        gradient: 'linear-gradient(135deg, #2c3e50, #3498db)'
    },
    {
        id: 'retro',
        name: 'Retro Vibes',
        description: 'VHS effects, vintage filters, nostalgic feel',
        preview: '📼',
        gradient: 'linear-gradient(135deg, #f093fb, #f5576c)'
    },
    {
        id: 'nature',
        name: 'Natural Flow',
        description: 'Smooth organic transitions, earthy tones',
        preview: '🌿',
        gradient: 'linear-gradient(135deg, #11998e, #38ef7d)'
    },
    {
        id: 'tech',
        name: 'Tech Modern',
        description: 'Glitch effects, futuristic, digital aesthetics',
        preview: '💫',
        gradient: 'linear-gradient(135deg, #667eea, #764ba2)'
    }
];

export default function StylePage() {
    const [selectedStyle, setSelectedStyle] = useState(null);
    const [customPrompt, setCustomPrompt] = useState('');
    const navigate = useNavigate();

    const handleContinue = () => {
        if (!selectedStyle) return;
        sessionStorage.setItem('selectedStyle', JSON.stringify({
            style: selectedStyle,
            customPrompt
        }));
        navigate('/generate');
    };

    return (
        <div className="style-page">
            <div className="style-container">
                <header className="style-header">
                    <button className="back-btn" onClick={() => navigate('/upload')}>
                        ← Back
                    </button>
                    <div>
                        <h1 className="style-title">Choose Your Style</h1>
                        <p className="style-subtitle">Select a visual style for your reel</p>
                    </div>
                </header>

                <div className="style-grid">
                    {STYLES.map(style => (
                        <Card
                            key={style.id}
                            className={`style-card ${selectedStyle === style.id ? 'selected' : ''}`}
                            hoverable
                            onClick={() => setSelectedStyle(style.id)}
                        >
                            <div className="style-preview" style={{ background: style.gradient }}>
                                <span className="style-emoji">{style.preview}</span>
                            </div>
                            <div className="style-info">
                                <h3 className="style-name">{style.name}</h3>
                                <p className="style-desc">{style.description}</p>
                            </div>
                            {selectedStyle === style.id && (
                                <div className="style-check">✓</div>
                            )}
                        </Card>
                    ))}
                </div>

                <Card className="custom-prompt-card">
                    <h3 className="prompt-label">Custom Style Instructions (Optional)</h3>
                    <Input
                        id="customPrompt"
                        placeholder="E.g., 'Add beach vibes with sunset colors' or 'Make it feel like a travel vlog'"
                        value={customPrompt}
                        onChange={(e) => setCustomPrompt(e.target.value)}
                    />
                    <p className="prompt-hint">
                        Add specific instructions to customize the AI generation
                    </p>
                </Card>

                <div className="style-actions">
                    <Button variant="secondary" onClick={() => navigate('/upload')}>Back</Button>
                    <Button onClick={handleContinue} disabled={!selectedStyle}>
                        Generate Reel
                    </Button>
                </div>
            </div>
        </div>
    );
}
