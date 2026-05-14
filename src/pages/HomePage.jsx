import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './HomePage.css';

export default function HomePage() {
    const { isAuthenticated } = useAuth();

    return (
        <div className="home-page">
            {/* Navigation */}
            <nav className="home-nav">
                <div className="nav-container">
                    <Link to="/" className="nav-brand">
                        <div className="nav-logo">
                            <svg width="40" height="40" viewBox="0 0 48 48" fill="none">
                                <rect width="48" height="48" rx="10" fill="#2563EB" />
                                <path d="M16 20L24 14L32 20V28L24 34L16 28V20Z" stroke="white" strokeWidth="2" strokeLinejoin="round" />
                                <circle cx="24" cy="24" r="4" fill="white" />
                            </svg>
                        </div>
                        <span className="nav-brand-name">AutoReel</span>
                    </Link>
                    <div className="nav-links">
                        <a href="#features" className="nav-link">Features</a>
                        <a href="#how-it-works" className="nav-link">How it Works</a>
                        <a href="#pricing" className="nav-link">Pricing</a>
                    </div>
                    <div className="nav-cta">
                        {isAuthenticated ? (
                            <Link to="/dashboard" className="btn btn-primary">
                                Go to Dashboard
                            </Link>
                        ) : (
                            <>
                                <Link to="/login" className="btn btn-ghost">Log in</Link>
                                <Link to="/login" className="btn btn-primary">Get Started</Link>
                            </>
                        )}
                    </div>
                </div>
            </nav>

            {/* Hero Section */}
            <section className="hero-section">
                <div className="hero-container">
                    <div className="hero-badge">
                        <span>Automate your reels workflow</span>
                    </div>
                    <h1 className="hero-title">
                        Generate 50 Instagram reels
                        <span className="hero-accent"> in under 60 seconds</span>
                    </h1>
                    <p className="hero-subtitle">
                        Turn any image into a scroll-stopping reel in 3 clicks.
                        Automatically publish to Instagram and grow your audience effortlessly.
                    </p>
                    <div className="hero-cta">
                        <Link to="/login" className="btn btn-primary btn-lg">
                            <span>Start Creating Free</span>
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M5 12h14M12 5l7 7-7 7" />
                            </svg>
                        </Link>
                        <a href="#how-it-works" className="btn btn-outline btn-lg">
                            See How It Works
                        </a>
                    </div>
                    <div className="hero-stats">
                        <div className="stat">
                            <span className="stat-value">10K+</span>
                            <span className="stat-label">Reels Created</span>
                        </div>
                        <div className="stat-divider" />
                        <div className="stat">
                            <span className="stat-value">5K+</span>
                            <span className="stat-label">Happy Creators</span>
                        </div>
                        <div className="stat-divider" />
                        <div className="stat">
                            <span className="stat-value">98%</span>
                            <span className="stat-label">Satisfaction Rate</span>
                        </div>
                    </div>
                </div>
                <div className="hero-visual">
                    <div className="hero-dashboard-mockup">
                        <img src="/dashboard-preview.png" alt="AutoReel Dashboard" className="dashboard-img" />
                    </div>
                </div>
            </section>

            {/* Features Section */}
            <section id="features" className="features-section">
                <div className="section-container">
                    <div className="section-header">
                        <span className="section-badge">Features</span>
                        <h2 className="section-title">Everything you need to automate reels</h2>
                        <p className="section-subtitle">
                            Powerful tools designed to help content creators save time and maximize engagement.
                        </p>
                    </div>
                    <div className="features-grid">
                        <div className="feature-card">
                            <div className="feature-icon">
                                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                                </svg>
                            </div>
                            <h3 className="feature-title">AI Video Generation</h3>
                            <p className="feature-desc">
                                Turn static images into dynamic video content using cutting-edge AI in seconds, not hours.
                            </p>
                        </div>
                        <div className="feature-card">
                            <div className="feature-icon">
                                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <rect x="3" y="3" width="18" height="18" rx="2" />
                                    <circle cx="8.5" cy="8.5" r="1.5" />
                                    <path d="M21 15l-5-5L5 21" />
                                </svg>
                            </div>
                            <h3 className="feature-title">Multiple Styles</h3>
                            <p className="feature-desc">
                                Choose from cinematic, dynamic, subtle, or artistic styles to match your brand aesthetic.
                            </p>
                        </div>
                        <div className="feature-card">
                            <div className="feature-icon">
                                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <rect x="2" y="2" width="20" height="20" rx="5" />
                                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                                    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                                </svg>
                            </div>
                            <h3 className="feature-title">Direct Instagram Publish</h3>
                            <p className="feature-desc">
                                Connect your Instagram account and publish reels directly without leaving the platform.
                            </p>
                        </div>
                        <div className="feature-card">
                            <div className="feature-icon">
                                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
                                </svg>
                            </div>
                            <h3 className="feature-title">Lightning Fast</h3>
                            <p className="feature-desc">
                                Generate professional-quality reels in seconds. Focus on content, not editing.
                            </p>
                        </div>
                        <div className="feature-card">
                            <div className="feature-icon">
                                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                                    <polyline points="14,2 14,8 20,8" />
                                    <line x1="16" y1="13" x2="8" y2="13" />
                                    <line x1="16" y1="17" x2="8" y2="17" />
                                    <polyline points="10,9 9,9 8,9" />
                                </svg>
                            </div>
                            <h3 className="feature-title">Smart Captions</h3>
                            <p className="feature-desc">
                                AI-generated captions and hashtags optimized for maximum reach and engagement.
                            </p>
                        </div>
                        <div className="feature-card">
                            <div className="feature-icon">
                                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                                </svg>
                            </div>
                            <h3 className="feature-title">Secure & Private</h3>
                            <p className="feature-desc">
                                Your content and credentials are protected with enterprise-grade security.
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* How It Works Section */}
            <section id="how-it-works" className="how-section">
                <div className="section-container">
                    <div className="section-header">
                        <span className="section-badge">How It Works</span>
                        <h2 className="section-title">Create reels in 4 simple steps</h2>
                        <p className="section-subtitle">
                            From upload to publish, our streamlined workflow gets your content out faster.
                        </p>
                    </div>
                    <div className="steps-grid">
                        <div className="step-card">
                            <div className="step-number">01</div>
                            <div className="step-content">
                                <h3 className="step-title">Upload Your Content</h3>
                                <p className="step-desc">
                                    Upload your images and add any text or captions you want to include in your reel.
                                </p>
                            </div>
                            <div className="step-icon">
                                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                                    <polyline points="17,8 12,3 7,8" />
                                    <line x1="12" y1="3" x2="12" y2="15" />
                                </svg>
                            </div>
                        </div>
                        <div className="step-card">
                            <div className="step-number">02</div>
                            <div className="step-content">
                                <h3 className="step-title">Choose Your Style</h3>
                                <p className="step-desc">
                                    Select from curated styles: cinematic, dynamic, subtle, or artistic.
                                </p>
                            </div>
                            <div className="step-icon">
                                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                                    <circle cx="12" cy="12" r="3" />
                                    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
                                </svg>
                            </div>
                        </div>
                        <div className="step-card">
                            <div className="step-number">03</div>
                            <div className="step-content">
                                <h3 className="step-title">Generate with AI</h3>
                                <p className="step-desc">
                                    Our AI transforms your content into a stunning animated reel in seconds.
                                </p>
                            </div>
                            <div className="step-icon">
                                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                                    <polygon points="23,7 16,12 23,17 23,7" />
                                    <rect x="1" y="5" width="15" height="14" rx="2" />
                                </svg>
                            </div>
                        </div>
                        <div className="step-card">
                            <div className="step-number">04</div>
                            <div className="step-content">
                                <h3 className="step-title">Publish to Instagram</h3>
                                <p className="step-desc">
                                    Connect your account and publish directly to Instagram with one click.
                                </p>
                            </div>
                            <div className="step-icon">
                                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                                    <rect x="2" y="2" width="20" height="20" rx="5" />
                                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                                    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                                </svg>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Pricing Section */}
            <section id="pricing" className="pricing-section">
                <div className="section-container">
                    <div className="section-header">
                        <span className="section-badge">Pricing</span>
                        <h2 className="section-title">Simple, transparent pricing</h2>
                        <p className="section-subtitle">
                            Start free and scale as you grow. No hidden fees, cancel anytime.
                        </p>
                    </div>
                    <div className="pricing-grid">
                        <div className="pricing-card">
                            <div className="pricing-header">
                                <h3 className="pricing-name">Free</h3>
                                <div className="pricing-price">
                                    <span className="price-amount">$0</span>
                                    <span className="price-period">/month</span>
                                </div>
                                <p className="pricing-desc">Perfect for getting started</p>
                            </div>
                            <ul className="pricing-features">
                                <li><span className="check">✓</span> 5 reels per month</li>
                                <li><span className="check">✓</span> Basic styles</li>
                                <li><span className="check">✓</span> 720p export quality</li>
                                <li><span className="check">✓</span> Watermark included</li>
                            </ul>
                            <Link to="/login" className="btn btn-outline btn-block">Get Started</Link>
                        </div>
                        <div className="pricing-card pricing-featured">
                            <div className="pricing-badge">Most Popular</div>
                            <div className="pricing-header">
                                <h3 className="pricing-name">Pro</h3>
                                <div className="pricing-price">
                                    <span className="price-amount">$19</span>
                                    <span className="price-period">/month</span>
                                </div>
                                <p className="pricing-desc">For serious content creators</p>
                            </div>
                            <ul className="pricing-features">
                                <li><span className="check">✓</span> Unlimited reels</li>
                                <li><span className="check">✓</span> All premium styles</li>
                                <li><span className="check">✓</span> 1080p export quality</li>
                                <li><span className="check">✓</span> No watermark</li>
                                <li><span className="check">✓</span> Priority support</li>
                                <li><span className="check">✓</span> Instagram auto-publish</li>
                            </ul>
                            <Link to="/login" className="btn btn-primary btn-block">Start Free Trial</Link>
                        </div>
                        <div className="pricing-card">
                            <div className="pricing-header">
                                <h3 className="pricing-name">Enterprise</h3>
                                <div className="pricing-price">
                                    <span className="price-amount">$99</span>
                                    <span className="price-period">/month</span>
                                </div>
                                <p className="pricing-desc">For teams and agencies</p>
                            </div>
                            <ul className="pricing-features">
                                <li><span className="check">✓</span> Everything in Pro</li>
                                <li><span className="check">✓</span> 4K export quality</li>
                                <li><span className="check">✓</span> Team collaboration</li>
                                <li><span className="check">✓</span> API access</li>
                                <li><span className="check">✓</span> Custom branding</li>
                                <li><span className="check">✓</span> Dedicated support</li>
                            </ul>
                            <Link to="/login" className="btn btn-outline btn-block">Contact Sales</Link>
                        </div>
                    </div>
                </div>
            </section>

            {/* CTA Section */}
            <section className="cta-section">
                <div className="section-container">
                    <div className="cta-content">
                        <h2 className="cta-title">Start publishing reels today</h2>
                        <p className="cta-subtitle">
                            Join thousands of creators who are already using AutoReel to grow their audience.
                        </p>
                        <Link to="/login" className="btn btn-primary btn-lg">
                            <span>Get Started for Free</span>
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M5 12h14M12 5l7 7-7 7" />
                            </svg>
                        </Link>
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer className="home-footer">
                <div className="footer-container">
                    <div className="footer-brand">
                        <div className="nav-brand">
                            <div className="nav-logo">
                                <svg width="32" height="32" viewBox="0 0 48 48" fill="none">
                                    <rect width="48" height="48" rx="10" fill="#2563EB" />
                                    <path d="M16 20L24 14L32 20V28L24 34L16 28V20Z" stroke="white" strokeWidth="2" strokeLinejoin="round" />
                                    <circle cx="24" cy="24" r="4" fill="white" />
                                </svg>
                            </div>
                            <span className="nav-brand-name">AutoReel</span>
                        </div>
                        <p className="footer-tagline">Automated reel creation and publishing</p>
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
                <div className="footer-bottom">
                    <p>&copy; 2026 AutoReel. All rights reserved.</p>
                </div>
            </footer>
        </div>
    );
}
