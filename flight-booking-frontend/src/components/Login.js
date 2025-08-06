// src/components/Login.js
import React, { useState } from 'react';
import '../App.css';

const Login = ({ onLoginSuccess }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = (e) => {
    e.preventDefault();
    if (email && password) {
      onLoginSuccess();
    }
  };

  return (
    <div className="login-container">
      <div className="login-box">
        <div className="login-header">
          <div className="logo">✈️ FlightBooking</div>
          <p className="subtitle">Đăng nhập để tiếp tục</p>
        </div>
        <form onSubmit={handleLogin}>
          <label className="label">Email</label>
          <input
            type="email"
            placeholder="Nhập email..."
            className="input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <label className="label">Mật khẩu</label>
          <input
            type="password"
            placeholder="Nhập mật khẩu..."
            className="input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          <button type="submit" className="button">
            Đăng nhập
          </button>
        </form>
        <div className="footer">
          Bạn chưa có tài khoản? <span className="link">Đăng ký</span>
        </div>
      </div>
    </div>
  );
};

export default Login;
