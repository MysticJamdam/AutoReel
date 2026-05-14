import './Button.css';

export default function Button({
    children,
    variant = 'primary',
    loading = false,
    disabled = false,
    fullWidth = false,
    type = 'button',
    onClick,
    ...props
}) {
    return (
        <button
            type={type}
            className={`btn btn-${variant} ${fullWidth ? 'btn-full' : ''}`}
            disabled={disabled || loading}
            onClick={onClick}
            {...props}
        >
            {loading ? <span className="btn-spinner" /> : children}
        </button>
    );
}
