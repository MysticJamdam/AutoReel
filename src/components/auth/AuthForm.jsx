import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Input from '../common/Input';
import Button from '../common/Button';
import './AuthForm.css';

export default function AuthForm() {
    const [isLogin, setIsLogin] = useState(true);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [name, setName] = useState('');
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);
    const [submitError, setSubmitError] = useState('');

    const { login, signup } = useAuth();
    const navigate = useNavigate();

    const validate = () => {
        const newErrors = {};
        if (!email) newErrors.email = 'Email is required';
        else if (!/\S+@\S+\.\S+/.test(email)) newErrors.email = 'Invalid email format';
        if (!password) newErrors.password = 'Password is required';
        else if (password.length < 6) newErrors.password = 'Password must be at least 6 characters';
        if (!isLogin && !name) newErrors.name = 'Name is required';
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitError('');
        if (!validate()) return;

        setLoading(true);
        try {
            if (isLogin) {
                await login(email, password);
            } else {
                await signup(email, password, name);
            }
            navigate('/dashboard');
        } catch (err) {
            setSubmitError(err.message || 'Something went wrong');
        } finally {
            setLoading(false);
        }
    };

    const toggleMode = () => {
        setIsLogin(!isLogin);
        setErrors({});
        setSubmitError('');
    };

    return (
        <div className="auth-form-container">
            <div className="auth-form-header">
                <h1 className="auth-title">{isLogin ? 'Welcome back' : 'Create account'}</h1>
                <p className="auth-subtitle">
                    {isLogin ? 'Sign in to continue to AutoReel' : 'Start creating amazing reels'}
                </p>
            </div>

            <form onSubmit={handleSubmit} className="auth-form">
                {!isLogin && (
                    <Input
                        id="name"
                        label="Full Name"
                        placeholder="John Doe"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        error={errors.name}
                    />
                )}
                <Input
                    id="email"
                    type="email"
                    label="Email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    error={errors.email}
                />
                <Input
                    id="password"
                    type="password"
                    label="Password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    error={errors.password}
                />

                {submitError && <div className="auth-error">{submitError}</div>}

                <Button type="submit" fullWidth loading={loading}>
                    {isLogin ? 'Sign In' : 'Create Account'}
                </Button>
            </form>

            <div className="auth-toggle">
                <span>{isLogin ? "Don't have an account?" : 'Already have an account?'}</span>
                <button type="button" className="auth-toggle-btn" onClick={toggleMode}>
                    {isLogin ? 'Sign up' : 'Sign in'}
                </button>
            </div>
        </div>
    );
}
