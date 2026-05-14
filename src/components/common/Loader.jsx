import './Loader.css';

export default function Loader({ size = 'md', text = '' }) {
    return (
        <div className={`loader loader-${size}`}>
            <div className="loader-spinner">
                <div className="loader-ring" />
                <div className="loader-ring" />
                <div className="loader-ring" />
            </div>
            {text && <p className="loader-text">{text}</p>}
        </div>
    );
}
