import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import './Login.css';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    // TODO: Implement actual login logic
    console.log('Login:', { email, password });
    // Navigate to list page after login
    navigate('/list');
  };

  return (
    <div className="login-container">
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

        <button type="submit" className="login-button">
          ログイン
        </button>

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

