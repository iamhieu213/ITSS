import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import './Register.css';

const Register = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (password !== confirmPassword) {
      alert('パスワードが一致しません');
      return;
    }

    // TODO: Implement actual registration logic
    console.log('Register:', { email, password });
    // Navigate to login after registration
    navigate('/login');
  };

  return (
    <div className="register-container">
      <div className="register-header">
        <h1>新規登録画面</h1>
        <div className="menu-icon">⋮</div>
      </div>

      <form onSubmit={handleSubmit} className="register-form">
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
            placeholder="••••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="confirmPassword">確認用パスワード</label>
          <input
            id="confirmPassword"
            type="password"
            placeholder=""
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />
        </div>

        <div className="register-links">
          <Link to="/login">ログインページへのリンク</Link>
          <Link to="/forgot-password">パスワードを忘れた場合</Link>
        </div>

        <button type="submit" className="register-button">
          登録
        </button>
      </form>
    </div>
  );
};

export default Register;

