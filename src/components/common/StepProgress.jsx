import './StepProgress.css';

const STEPS = [
    { label: 'Upload', path: '/upload' },
    { label: 'Style', path: '/style' },
    { label: 'Generate', path: '/generate' },
    { label: 'Edit Text', path: '/edit-text' },
    { label: 'Publish', path: '/publish' }
];

export default function StepProgress({ currentStep = 0 }) {
    return (
        <div className="step-progress">
            {STEPS.map((step, index) => (
                <div key={step.label} className="step-progress-item">
                    <div className={`step-dot ${index < currentStep ? 'completed' : ''} ${index === currentStep ? 'active' : ''}`}>
                        {index < currentStep ? (
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                                <polyline points="20,6 9,17 4,12" />
                            </svg>
                        ) : (
                            <span>{index + 1}</span>
                        )}
                    </div>
                    <span className={`step-label ${index <= currentStep ? 'active' : ''}`}>
                        {step.label}
                    </span>
                    {index < STEPS.length - 1 && (
                        <div className={`step-connector ${index < currentStep ? 'completed' : ''}`} />
                    )}
                </div>
            ))}
        </div>
    );
}
