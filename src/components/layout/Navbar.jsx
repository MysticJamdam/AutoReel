import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import './Navbar.css';

export default function Navbar() {
    const { theme, toggleTheme } = useTheme();
    const { isAuthenticated, logout } = useAuth();
    const location = useLocation();
    const [scrolled, setScrolled] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    useEffect(() => {
        const handleScroll = () => {
            setScrolled(window.scrollY > 20);
        };
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    // Close mobile menu on route change
    useEffect(() => {
        if (mobileMenuOpen) {
            const timer = setTimeout(() => setMobileMenuOpen(false), 0);
            return () => clearTimeout(timer);
        }
    }, [location, mobileMenuOpen]);

    return (
        <nav className={`navbar ${scrolled ? 'scrolled' : ''}`}>
            <div className="container navbar-container">
                <Link to="/" className="navbar-brand">
                    <div className="logo-icon">
                        <svg width="28" height="28" viewBox="0 0 48 48" fill="none">
                            <rect width="48" height="48" rx="10" fill="#2563EB" />
                            <path d="M16 20L24 14L32 20V28L24 34L16 28V20Z" stroke="white" strokeWidth="2" strokeLinejoin="round" />
                            <circle cx="24" cy="24" r="4" fill="white" />
                        </svg>
                    </div>
                    <span className="brand-name">AutoReel</span>
                </Link>

                <div className="navbar-content">
                    {/* Desktop Links */}
                    <div className="nav-links desktop-only">
                        <a href="#features" className="nav-link">Features</a>
                        <a href="#pricing" className="nav-link">Pricing</a>
                        {isAuthenticated && (
                            <Link to="/dashboard" className="nav-link">Dashboard</Link>
                        )}
                    </div>

                    <div className="nav-actions">
                        <button
                            onClick={toggleTheme}
                            className="theme-toggle"
                            aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
                        >
                            {theme === 'light' ? (
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
                                </svg>
                            ) : (
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <circle cx="12" cy="12" r="5"></circle>
                                    <line x1="12" y1="1" x2="12" y2="3"></line>
                                    <line x1="12" y1="21" x2="12" y2="23"></line>
                                    <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
                                    <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
                                    <line x1="1" y1="12" x2="3" y2="12"></line>
                                    <line x1="21" y1="12" x2="23" y2="12"></line>
                                    <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>
                                    <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>
                                </svg>
                            )}
                        </button>

                        <div className="desktop-only">
                            {isAuthenticated ? (
                                <button onClick={logout} className="btn btn-outline btn-sm">Sign Out</button>
                            ) : (
                                <div className="auth-buttons">
                                    <Link to="/login" className="btn btn-ghost btn-sm">Log in</Link>
                                    <Link to="/login" className="btn btn-primary btn-sm">Get Started</Link>
                                </div>
                            )}
                        </div>

                        {/* Mobile Menu Toggle */}
                        <button
                            className="mobile-toggle"
                            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                        >
                            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                {mobileMenuOpen ? (
                                    <path d="M18 6L6 18M6 6l12 12" />
                                ) : (
                                    <path d="M3 12h18M3 6h18M3 18h18" />
                                )}
                            </svg>
                        </button>
                    </div>
                </div>
            </div>

            {/* Mobile Menu */}
            <div className={`mobile-menu ${mobileMenuOpen ? 'open' : ''}`}>
                <div className="mobile-links">
                    <a href="#features" className="mobile-link">Features</a>
                    <a href="#pricing" className="mobile-link">Pricing</a>
                    {isAuthenticated && (
                        <Link to="/dashboard" className="mobile-link">Dashboard</Link>
                    )}
                    <div className="mobile-divider" />
                    {isAuthenticated ? (
                        <button onClick={logout} className="btn btn-outline btn-block">Sign Out</button>
                    ) : (
                        <>
                            <Link to="/login" className="btn btn-ghost btn-block">Log in</Link>
                            <Link to="/login" className="btn btn-primary btn-block">Get Started</Link>
                        </>
                    )}
                </div>
            </div>
        </nav>
    );
}
