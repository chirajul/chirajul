import React, { useState } from 'react';
import { Heart, User, Lock } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const AuthPage = ({ onLogin }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    username: '',
    password: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    setError(''); // Clear error when user types
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const endpoint = isLogin ? '/login' : '/register';
      const response = await fetch(`${API}${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData)
      });

      const data = await response.json();

      if (response.ok) {
        onLogin(data.user, data.access_token);
      } else {
        setError(data.detail || 'An error occurred');
      }
    } catch (err) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen romantic-gradient flex items-center justify-center p-4 floating-hearts">
      <div className="max-w-md w-full">
        {/* Logo/Header */}
        <div className="text-center mb-8 fade-in">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-white rounded-full shadow-lg mb-4 heart-beat">
            <Heart className="w-8 h-8 text-pink-500" fill="currentColor" />
          </div>
          <h1 className="text-3xl font-bold romantic-text-primary mb-2">LoveChat</h1>
          <p className="text-pink-600/70 text-sm">
            {isLogin ? 'Welcome back to your romantic conversations' : 'Join the world of love and connection'}
          </p>
        </div>

        {/* Auth Form */}
        <div className="romantic-card rounded-2xl p-8 slide-up">
          <div className="flex mb-6">
            <button
              data-testid="login-tab"
              onClick={() => {
                setIsLogin(true);
                setError('');
                setFormData({ username: '', password: '' });
              }}
              className={`flex-1 py-2 text-center font-medium rounded-l-lg transition-all ${
                isLogin
                  ? 'bg-pink-500 text-white shadow-md'
                  : 'bg-pink-50 text-pink-600 hover:bg-pink-100'
              }`}
            >
              Sign In
            </button>
            <button
              data-testid="register-tab"
              onClick={() => {
                setIsLogin(false);
                setError('');
                setFormData({ username: '', password: '' });
              }}
              className={`flex-1 py-2 text-center font-medium rounded-r-lg transition-all ${
                !isLogin
                  ? 'bg-pink-500 text-white shadow-md'
                  : 'bg-pink-50 text-pink-600 hover:bg-pink-100'
              }`}
            >
              Sign Up
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Username */}
            <div>
              <label className="block text-sm font-medium text-pink-700 mb-2">
                Username
              </label>
              <div className="relative">
                <User className="absolute left-3 top-3 w-5 h-5 text-pink-400" />
                <input
                  data-testid="username-input"
                  type="text"
                  name="username"
                  value={formData.username}
                  onChange={handleInputChange}
                  className="romantic-input w-full pl-10 pr-4 py-3 text-gray-800 placeholder-pink-300"
                  placeholder="Choose your romantic username"
                  required
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-medium text-pink-700 mb-2">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 w-5 h-5 text-pink-400" />
                <input
                  data-testid="password-input"
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleInputChange}
                  className="romantic-input w-full pl-10 pr-4 py-3 text-gray-800 placeholder-pink-300"
                  placeholder="Enter your secret password"
                  required
                />
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div data-testid="error-message" className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg text-sm">
                {error}
              </div>
            )}

            {/* Submit Button */}
            <button
              data-testid="auth-submit-button"
              type="submit"
              disabled={loading}
              className="romantic-button w-full py-3 px-6 text-white font-medium rounded-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
            >
              {loading ? (
                <div className="romantic-spinner"></div>
              ) : (
                <>
                  <Heart className="w-4 h-4" fill="currentColor" />
                  <span>{isLogin ? 'Sign In to Love' : 'Join Love Community'}</span>
                </>
              )}
            </button>
          </form>

          {/* Additional Info */}
          <div className="mt-6 text-center">
            <p className="text-xs text-pink-600/60">
              {isLogin
                ? 'Connect with your loved ones through secure, romantic conversations'
                : 'Create beautiful memories with people who matter most'
              }
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center mt-6">
          <p className="text-xs text-pink-600/50">
            Made with 💕 for meaningful conversations
          </p>
        </div>
      </div>
    </div>
  );
};

export default AuthPage;