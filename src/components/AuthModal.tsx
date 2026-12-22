'use client';

import React, { useState } from 'react';
import { X, Mail, Lock, User, Phone, ShieldCheck } from 'lucide-react';
import { useAuth } from './AuthProvider';
import { useToast } from './ToastProvider';

export function AuthModal() {
  const { authModalMode, openAuthModal, closeAuthModal, refreshUser } = useAuth();
  const { showToast } = useToast();

  const [identifier, setIdentifier] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!authModalMode) return null;

  const isLogin = authModalMode === 'login';

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';
      const payload = isLogin
        ? { identifier, password }
        : { name, email: email || null, phone: phone || null, password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        showToast(data.error || 'Authentication failed', 'error');
        return;
      }

      await refreshUser();
      showToast(isLogin ? 'Welcome back to GameHub!' : 'Account created! +1 Welcome Spin Token', 'success');
      closeAuthModal();
    } catch {
      showToast('Network error. Please try again.', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  async function quickDemoLogin(demoEmail: string, demoPassword: string) {
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: demoEmail, password: demoPassword }),
      });
      if (res.ok) {
        await refreshUser();
        showToast(`Logged in as ${demoEmail}`, 'success');
        closeAuthModal();
      } else {
        showToast('Demo login failed', 'error');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[1000] bg-black/80 flex items-center justify-center p-4"
      onClick={closeAuthModal}
    >
      <div
        className="bg-[#1e1e1e] border border-white/10 rounded-xl max-w-md w-full p-6 relative shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={closeAuthModal}
          className="absolute top-4 right-4 text-gray-400 hover:text-white cursor-pointer"
          aria-label="Close modal"
        >
          <X className="w-6 h-6" />
        </button>

        <h2 className="text-2xl font-bold text-center text-white mb-2">
          {isLogin ? 'Login to GameHub' : 'Create GameHub Account'}
        </h2>
        <p className="text-center text-sm text-gray-400 mb-6">
          {isLogin ? 'Access your wallet, orders & lucky spins' : 'Get 1 Free Spin Token upon registration'}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {!isLogin && (
            <div>
              <label className="block text-sm font-medium mb-1">Display Name</label>
              <div className="relative">
                <User className="w-4 h-4 absolute left-3 top-3.5 text-gray-400" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="ProGamer2026"
                  className="w-full pl-10 pr-3 py-2.5 bg-[#333] border border-[#444] rounded text-white focus:outline-none focus:border-[#4a6fa5]"
                />
              </div>
            </div>
          )}

          {isLogin ? (
            <div>
              <label className="block text-sm font-medium mb-1">Email or Phone</label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3 top-3.5 text-gray-400" />
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="gamer@gamehub.com"
                  className="w-full pl-10 pr-3 py-2.5 bg-[#333] border border-[#444] rounded text-white focus:outline-none focus:border-[#4a6fa5]"
                />
              </div>
            </div>
          ) : (
            <>
              <div>
                <label className="block text-sm font-medium mb-1">Email</label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3 top-3.5 text-gray-400" />
                  <input
                    type="email"
                    required={!phone}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full pl-10 pr-3 py-2.5 bg-[#333] border border-[#444] rounded text-white focus:outline-none focus:border-[#4a6fa5]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Phone (optional)</label>
                <div className="relative">
                  <Phone className="w-4 h-4 absolute left-3 top-3.5 text-gray-400" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+84901234567"
                    className="w-full pl-10 pr-3 py-2.5 bg-[#333] border border-[#444] rounded text-white focus:outline-none focus:border-[#4a6fa5]"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block text-sm font-medium mb-1">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3 top-3.5 text-gray-400" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-3 py-2.5 bg-[#333] border border-[#444] rounded text-white focus:outline-none focus:border-[#4a6fa5]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 bg-[#4a6fa5] hover:bg-[#3c5b8a] text-white font-semibold rounded transition cursor-pointer disabled:opacity-50"
          >
            {submitting ? 'Processing...' : isLogin ? 'Login' : 'Create Account'}
          </button>
        </form>

        {/* Demo Quick Login */}
        <div className="mt-5 pt-4 border-t border-white/10">
          <p className="text-xs text-gray-400 text-center mb-2 flex items-center justify-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-[#4a6fa5]" /> Quick Demo Accounts
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={submitting}
              onClick={() => quickDemoLogin('gamer@gamehub.com', 'gamer123')}
              className="py-2 px-3 bg-[#2e7d32]/80 hover:bg-[#2e7d32] text-white text-xs font-medium rounded cursor-pointer"
            >
              Demo User ($350)
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => quickDemoLogin('admin@gamehub.com', 'admin123')}
              className="py-2 px-3 bg-[#4a6fa5]/80 hover:bg-[#4a6fa5] text-white text-xs font-medium rounded cursor-pointer"
            >
              Demo Admin
            </button>
          </div>
        </div>

        <p className="text-center text-sm text-gray-400 mt-4">
          {isLogin ? "Don't have an account? " : 'Already have an account? '}
          <button
            type="button"
            onClick={() => openAuthModal(isLogin ? 'register' : 'login')}
            className="text-[#4a6fa5] hover:underline font-medium cursor-pointer"
          >
            {isLogin ? 'Register' : 'Login'}
          </button>
        </p>
      </div>
    </div>
  );
}
