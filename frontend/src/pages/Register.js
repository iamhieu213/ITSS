import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authAPI } from '../services/api';
import './Register.css';

const Register = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      alert('パスワードが一致しません');
      return;
    }

    setError('');
    setLoading(true);
    try {
      await authAPI.register({ name: name || email, email, password, confirmPassword });
      setToast({ message: 'Đăng ký thành công. Vui lòng đăng nhập.', type: 'success' });
      setTimeout(() => setToast(null), 6000);
      navigate('/login');
    } catch (err) {
      const msg = err.message || '登録に失敗しました';
      setError(msg);
      setToast({ message: msg, type: 'error' });
      setTimeout(() => setToast(null), 6000);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="register-container">
      {toast && (
        <div className="toast-container">
          <div className={`toast toast-${toast.type}`}>{toast.message}</div>
        </div>
      )}
      <div className="register-header">
        <h1>新規登録画面</h1>
        <div className="menu-icon">⋮</div>
      </div>

      <form onSubmit={handleSubmit} className="register-form">
        <div className="form-group">
          <label htmlFor="name">お名前</label>
          <input
            id="name"
            type="text"
            placeholder="山田 太郎"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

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

        <button type="submit" className="register-button" disabled={loading}>
          {loading ? '登録中...' : '登録'}
        </button>

        {error && <div className="register-error">{error}</div>}
      </form>
    </div>
  );
};

export default Register;

