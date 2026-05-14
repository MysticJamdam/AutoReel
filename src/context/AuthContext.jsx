import { createContext, useContext, useState, useEffect } from 'react';
import { authAPI, socialAPI } from '../api/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(() => localStorage.getItem('auth_token'));
    const [loading, setLoading] = useState(true);
    const [instagram, setInstagram] = useState({ connected: false, username: null });

    useEffect(() => {
        if (token) {
            authAPI.getMe(token)
                .then(userData => {
                    setUser(userData);
                    return socialAPI.getInstagramStatus();
                })
                .then(igStatus => setInstagram(igStatus))
                .catch(() => {
                    localStorage.removeItem('auth_token');
                    setToken(null);
                })
                .finally(() => setLoading(false));
        } else {
            setLoading(false);
        }
    }, [token]);

    const login = async (email, password) => {
        const { token: newToken, user: userData } = await authAPI.login(email, password);
        localStorage.setItem('auth_token', newToken);
        setToken(newToken);
        setUser(userData);
        const igStatus = await socialAPI.getInstagramStatus();
        setInstagram(igStatus);
        return userData;
    };

    const signup = async (email, password, name) => {
        const { token: newToken, user: userData } = await authAPI.signup(email, password, name);
        localStorage.setItem('auth_token', newToken);
        setToken(newToken);
        setUser(userData);
        return userData;
    };

    const logout = () => {
        localStorage.removeItem('auth_token');
        localStorage.removeItem('user_info');
        setToken(null);
        setUser(null);
        setInstagram({ connected: false, username: null });
    };

    const connectInstagram = async () => {
        const url = await socialAPI.getInstagramConnectURL();
        window.location.href = url;
    };

    const disconnectInstagram = async () => {
        await socialAPI.disconnectInstagram();
        setInstagram({ connected: false, username: null });
    };

    const refreshInstagramStatus = async () => {
        const status = await socialAPI.getInstagramStatus();
        setInstagram(status);
        return status;
    };

    return (
        <AuthContext.Provider value={{
            user,
            token,
            loading,
            instagram,
            isAuthenticated: !!user,
            login,
            signup,
            logout,
            connectInstagram,
            disconnectInstagram,
            refreshInstagramStatus
        }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) throw new Error('useAuth must be used within AuthProvider');
    return context;
}
