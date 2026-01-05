import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authAPI } from '../services/api';
import './Login.css';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);
  const navigate = useNavigate();

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 6000);
  };

  const storedEmail = useMemo(() => localStorage.getItem('lastLoginEmail') || '', []);
  
  useEffect(() => {
    if (storedEmail) setEmail(storedEmail);
  }, [storedEmail]);

  const handleGoogleCallback = useCallback(async (response) => {
    try {
      setGoogleLoading(true);
      setError('');
      
      // Get ID token from response
      const idToken = response.credential;
      
      // Send to backend
      const res = await authAPI.googleLogin(idToken);
      const { accessToken, refreshToken, user } = res.data || {};
      
      if (accessToken) {
        localStorage.setItem('accessToken', accessToken);
      }
      if (refreshToken) {
        localStorage.setItem('refreshToken', refreshToken);
      }
      if (user) {
        localStorage.setItem('user', JSON.stringify(user));
      }
      
      showToast('Googleログイン成功', 'success');
      setTimeout(() => navigate('/list'), 300);
    } catch (err) {
      const msg = err.message || 'Googleログインに失敗しました';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setGoogleLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    // Load and initialize Google Sign-In
    const initializeGoogleSignIn = () => {
      if (window.google && window.google.accounts && process.env.REACT_APP_GOOGLE_CLIENT_ID) {
        window.google.accounts.id.initialize({
          client_id: process.env.REACT_APP_GOOGLE_CLIENT_ID,
          callback: handleGoogleCallback,
        });

        // Render button
        const buttonElement = document.getElementById('google-signin-button');
        if (buttonElement) {
          // Clear any existing content
          buttonElement.innerHTML = '';
          window.google.accounts.id.renderButton(buttonElement, {
            theme: 'outline',
            size: 'large',
            width: '100%',
            text: 'signin_with',
          });
        }
      } else if (!process.env.REACT_APP_GOOGLE_CLIENT_ID) {
        // Fallback button if CLIENT_ID not configured
        const buttonElement = document.getElementById('google-signin-button');
        if (buttonElement) {
          buttonElement.innerHTML = `
            <button 
              type="button" 
              class="google-login-button" 
              disabled
              style="width: 100%; padding: 12px; background-color: #fff; color: #333; border: 1px solid #ccc; border-radius: 4px; font-size: 16px; cursor: not-allowed; opacity: 0.6;"
            >
              Googleでログイン (未設定)
            </button>
          `;
        }
      }
    };

    // Check if script already loaded
    if (window.google && window.google.accounts) {
      initializeGoogleSignIn();
    } else {
      // Load Google Sign-In script (force Japanese locale)
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client?hl=ja';
      script.async = true;
      script.defer = true;
      script.onload = initializeGoogleSignIn;
      document.body.appendChild(script);

      return () => {
        const existingScript = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
        if (existingScript && existingScript.parentNode) {
          existingScript.parentNode.removeChild(existingScript);
        }
      };
    }
  }, [handleGoogleCallback]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await authAPI.login({ email, password });
      // backend trả về { success, message, data: { accessToken, refreshToken, user } }
      const { accessToken, refreshToken, user } = res.data || {};
      if (accessToken) {
        localStorage.setItem('accessToken', accessToken);
      }
      if (refreshToken) {
        localStorage.setItem('refreshToken', refreshToken);
      }
      if (user) {
        localStorage.setItem('user', JSON.stringify(user));
      }
      localStorage.setItem('lastLoginEmail', email);
      showToast('Đăng nhập thành công', 'success');
      // Navigate to list page after login
      setTimeout(() => navigate('/list'), 300);
    } catch (err) {
      const msg = err.message || 'ログインに失敗しました';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      {toast && (
        <div className="toast-container">
          <div className={`toast toast-${toast.type}`}>{toast.message}</div>
        </div>
      )}
      <div className="login-header">
        <h1>ログイン画面</h1>
        <div className="menu-icon">⋮</div>
      </div>

      <form onSubmit={handleSubmit} className="login-form">
        <div className="form-group">
          <label htmlFor="email">メールアドレス</label>
          <input
            id="email"
            type="email"
            placeholder="example@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="password">パスワード</label>
          <input
            id="password"
            type="password"
            placeholder="..........."
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        <button type="submit" className="login-button" disabled={loading}>
          {loading ? 'ログイン中...' : 'ログイン'}
        </button>

        {error && <div className="login-error">{error}</div>}

        <div className="login-divider">
          <span>または</span>
        </div>
        <div id="google-signin-button" style={{ width: '100%', marginTop: '10px', minHeight: '40px' }}></div>
        {googleLoading && (
          <div style={{ textAlign: 'center', marginTop: '10px', color: '#666' }}>
            処理中...
          </div>
        )}
        {!process.env.REACT_APP_GOOGLE_CLIENT_ID && (
          <div style={{ textAlign: 'center', marginTop: '10px', color: '#999', fontSize: '12px' }}>
            Googleログインを有効にするには、REACT_APP_GOOGLE_CLIENT_IDを設定してください
          </div>
        )}

        <div className="login-links">
          <Link to="/register">新規登録はこちら</Link>
          <Link to="/forgot-password">パスワードを忘れた場合</Link>
        </div>
      </form>

      <div className="welcome-message">
        ようこそ、ベトめしガイドへ!
      </div>
    </div>
  );
};

export default Login;

