import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AuthForm from '../components/auth/AuthForm';
import Card from '../components/common/Card';
import Loader from '../components/common/Loader';
import './LoginPage.css';

export default function LoginPage() {
    const { isAuthenticated, loading } = useAuth();

    if (loading) {
        return (
            <div className="page-loader">
                <Loader size="lg" />
            </div>
        );
    }

    if (isAuthenticated) {
        return <Navigate to="/dashboard" replace />;
    }

    return (
        <div className="login-page">
            <div className="login-content">
                <div className="login-brand">
                    <div className="brand-logo">
                        <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
                            <rect width="48" height="48" rx="10" fill="#2563EB" />
                            <path d="M16 20L24 14L32 20V28L24 34L16 28V20Z" stroke="white" strokeWidth="2" strokeLinejoin="round" />
                            <circle cx="24" cy="24" r="4" fill="white" />
                        </svg>
                    </div>
                    <span className="brand-name">AutoReel</span>
                </div>

                <Card className="login-card">
                    <AuthForm />
                </Card>

                <p className="login-footer">
                    Automated reel creation and publishing
                </p>
            </div>
        </div>
    );
}
