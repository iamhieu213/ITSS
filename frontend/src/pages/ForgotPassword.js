import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authAPI } from '../services/api';
import './ForgotPassword.css';

const ForgotPassword = () => {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);
  const navigate = useNavigate();

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 6000);
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await authAPI.sendOtp(email);
      showToast('Mã OTP đã được gửi đến email của bạn', 'success');
      setStep(2);
    } catch (err) {
      const msg = err.message || 'Gửi OTP thất bại';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await authAPI.verifyOtp(email, otp);
      if (res.token) {
        setToken(res.token);
        showToast('Xác thực OTP thành công', 'success');
        setStep(3);
      }
    } catch (err) {
      const msg = err.message || 'Xác thực OTP thất bại';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');

    if (newPassword !== confirmPassword) {
      setError('Mật khẩu không khớp');
      showToast('Mật khẩu không khớp', 'error');
      return;
    }

    if (newPassword.length < 6) {
      setError('Mật khẩu phải có ít nhất 6 ký tự');
      showToast('Mật khẩu phải có ít nhất 6 ký tự', 'error');
      return;
    }

    setLoading(true);
    try {
      await authAPI.resetPassword(token, newPassword);
      showToast('Đặt lại mật khẩu thành công', 'success');
      setTimeout(() => navigate('/login'), 2000);
    } catch (err) {
      const msg = err.message || 'Đặt lại mật khẩu thất bại';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="forgot-password-container">
      {toast && (
        <div className="toast-container">
          <div className={`toast toast-${toast.type}`}>{toast.message}</div>
        </div>
      )}
      <div className="forgot-password-header">
        <h1>パスワードを忘れた場合</h1>
        <div className="menu-icon">⋮</div>
      </div>

      <div className="forgot-password-form-wrapper">
        {step === 1 && (
          <form onSubmit={handleSendOtp} className="forgot-password-form">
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
            <button type="submit" className="forgot-password-button" disabled={loading}>
              {loading ? '送信中...' : 'OTPを送信'}
            </button>
            {error && <div className="forgot-password-error">{error}</div>}
            <div className="forgot-password-links">
              <Link to="/login">ログインページに戻る</Link>
            </div>
          </form>
        )}

        {step === 2 && (
          <form onSubmit={handleVerifyOtp} className="forgot-password-form">
            <div className="form-group">
              <label htmlFor="otp">OTPコード</label>
              <input
                id="otp"
                type="text"
                placeholder="6桁のコードを入力"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                required
                maxLength={6}
              />
              <p className="form-hint">メールに送信された6桁のコードを入力してください</p>
            </div>
            <button type="submit" className="forgot-password-button" disabled={loading}>
              {loading ? '確認中...' : '確認'}
            </button>
            <button
              type="button"
              className="forgot-password-button-secondary"
              onClick={() => setStep(1)}
              disabled={loading}
            >
              メールアドレスを変更
            </button>
            {error && <div className="forgot-password-error">{error}</div>}
          </form>
        )}

        {step === 3 && (
          <form onSubmit={handleResetPassword} className="forgot-password-form">
            <div className="form-group">
              <label htmlFor="newPassword">新しいパスワード</label>
              <input
                id="newPassword"
                type="password"
                placeholder="••••••••••"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                minLength={6}
              />
            </div>
            <div className="form-group">
              <label htmlFor="confirmPassword">パスワード確認</label>
              <input
                id="confirmPassword"
                type="password"
                placeholder="••••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                minLength={6}
              />
            </div>
            <button type="submit" className="forgot-password-button" disabled={loading}>
              {loading ? '処理中...' : 'パスワードをリセット'}
            </button>
            {error && <div className="forgot-password-error">{error}</div>}
          </form>
        )}
      </div>
    </div>
  );
};

export default ForgotPassword;

