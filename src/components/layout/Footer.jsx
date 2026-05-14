import { Link } from 'react-router-dom';
import './Footer.css';

export default function Footer() {
    return (
        <footer className="site-footer">
            <div className="container footer-container">
                <div className="footer-brand-col">
                    <div className="footer-brand">
                        <div className="logo-icon">
                            <svg width="28" height="28" viewBox="0 0 48 48" fill="none">
                                <rect width="48" height="48" rx="10" fill="#2563EB" />
                                <path d="M16 20L24 14L32 20V28L24 34L16 28V20Z" stroke="white" strokeWidth="2" strokeLinejoin="round" />
                                <circle cx="24" cy="24" r="4" fill="white" />
                            </svg>
                        </div>
                        <span className="brand-name">AutoReel</span>
                    </div>
                    <p className="footer-tagline">Automated reel creation and publishing</p>
                    <div className="footer-socials">
                        <a href="#" className="social-icon-link" aria-label="Twitter">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z" />
                            </svg>
                        </a>
                        <a href="#" className="social-icon-link" aria-label="Instagram">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <rect x="2" y="2" width="20" height="20" rx="5" />
                                <circle cx="12" cy="12" r="4" />
                                <circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" />
                            </svg>
                        </a>
                        <a href="#" className="social-icon-link" aria-label="YouTube">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19.13C5.12 19.56 12 19.56 12 19.56s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.43z" />
                                <polygon points="9.75,15.02 15.5,11.75 9.75,8.48" />
                            </svg>
                        </a>
                    </div>
                </div>

                <div className="footer-links">
                    <div className="footer-column">
                        <h4>Product</h4>
                        <a href="#features">Features</a>
                        <a href="#pricing">Pricing</a>
                        <a href="#how-it-works">How it Works</a>
                    </div>
                    <div className="footer-column">
                        <h4>Company</h4>
                        <a href="#">About</a>
                        <a href="#">Blog</a>
                        <a href="#">Careers</a>
                    </div>
                    <div className="footer-column">
                        <h4>Legal</h4>
                        <a href="#">Privacy</a>
                        <a href="#">Terms</a>
                        <a href="#">Contact</a>
                    </div>
                </div>
            </div>
            <div className="container footer-bottom">
                <p>&copy; 2026 AutoReel. All rights reserved.</p>
            </div>
        </footer>
    );
}
