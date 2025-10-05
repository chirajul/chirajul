import React, { useState } from 'react';
import { Heart, User, Lock, Mail, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const SignUpPage = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetch(`${API}/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username: formData.username,
          email: formData.email,
          password: formData.password
        })
      });

      const data = await response.json();

      if (response.ok) {
        // Show success message and redirect to login
        alert('Account created successfully! Please login to continue.');
        navigate('/login');
      } else {
        setError(data.detail || 'An error occurred during sign up');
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
          <h1 className="text-3xl font-bold romantic-text-primary mb-2">Join LoveChat</h1>
          <p className="text-pink-600/70 text-sm">
            Create your account and start meaningful connections
          </p>
        </div>

        {/* Sign Up Form */}
        <div className="romantic-card rounded-2xl p-8 slide-up">
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Username */}
            <div>
              <label className="block text-sm font-medium text-pink-700 mb-2">
                Choose Username
              </label>
              <div className="relative">
                <User className="absolute left-3 top-3 w-5 h-5 text-pink-400" />
                <input
                  data-testid="signup-username-input"
                  type="text"
                  name="username"
                  value={formData.username}
                  onChange={handleInputChange}
                  className="romantic-input w-full pl-10 pr-4 py-3 text-gray-800 placeholder-pink-300"
                  placeholder="Your unique romantic username"
                  required
                  minLength="3"
                />
              </div>
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-pink-700 mb-2">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 w-5 h-5 text-pink-400" />
                <input
                  data-testid="signup-email-input"
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  className="romantic-input w-full pl-10 pr-4 py-3 text-gray-800 placeholder-pink-300"
                  placeholder="your.love@example.com"
                  required
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-medium text-pink-700 mb-2">
                Create Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 w-5 h-5 text-pink-400" />
                <input
                  data-testid="signup-password-input"
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleInputChange}
                  className="romantic-input w-full pl-10 pr-4 py-3 text-gray-800 placeholder-pink-300"
                  placeholder="Choose a strong password"
                  required
                  minLength="6"
                />
              </div>
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block text-sm font-medium text-pink-700 mb-2">
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 w-5 h-5 text-pink-400" />
                <input
                  data-testid="signup-confirm-password-input"
                  type="password"
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleInputChange}
                  className="romantic-input w-full pl-10 pr-4 py-3 text-gray-800 placeholder-pink-300"
                  placeholder="Confirm your password"
                  required
                />
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div data-testid="signup-error-message" className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg text-sm">
                {error}
              </div>
            )}

            {/* Submit Button */}
            <button
              data-testid="signup-submit-button"
              type="submit"
              disabled={loading}
              className="romantic-button w-full py-3 px-6 text-white font-medium rounded-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
            >
              {loading ? (
                <div className="romantic-spinner"></div>
              ) : (
                <>
                  <Heart className="w-4 h-4" fill="currentColor" />
                  <span>Create My Love Account</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Login Link */}
          <div className="mt-6 text-center">
            <p className="text-sm text-pink-600/70">
              Already have an account?{' '}
              <button
                onClick={() => navigate('/login')}
                className="text-pink-600 font-medium hover:text-pink-700 transition-colors"
              >
                Login here
              </button>
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center mt-6">
          <p className="text-xs text-pink-600/50">
            By creating an account, you join our community of love 💕
          </p>
        </div>
      </div>
    </div>
  );
};

export default SignUpPage;