'use client';

import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { X, Lock, Mail, User as UserIcon, KeyRound, ArrowLeft } from 'lucide-react';
import { useUIStore } from '../../store/ui.store';
import { useAuthStore } from '../../store/auth.store';
import { api } from '../../lib/api';

export const AuthModal: React.FC = () => {
  const {
    isAuthModalOpen,
    closeAuthModal,
    authModalMode,
    openAuthModal,
    emailForOtpReset,
    setEmailForOtpReset,
  } = useUIStore();
  const { setAuth } = useAuthStore();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const loginMutation = useMutation({
    mutationFn: () => api.post<any>('/auth/login', { email, password }),
    onSuccess: (data) => {
      setAuth(data.user, data.tokens);
      closeAuthModal();
    },
    onError: (err: Error) => setErrorMessage(err.message),
  });

  const registerMutation = useMutation({
    mutationFn: () => api.post<any>('/auth/register', { email, password, name }),
    onSuccess: (data) => {
      setAuth(data.user, data.tokens);
      closeAuthModal();
    },
    onError: (err: Error) => setErrorMessage(err.message),
  });

  const forgotPasswordMutation = useMutation({
    mutationFn: () => api.post<any>('/auth/forgot-password', { email }),
    onSuccess: () => {
      setEmailForOtpReset(email);
      setSuccessMessage('A 6-digit OTP has been sent to your email.');
      openAuthModal('reset_password');
    },
    onError: (err: Error) => setErrorMessage(err.message),
  });

  const resetPasswordMutation = useMutation({
    mutationFn: () =>
      api.post<any>('/auth/reset-password', {
        email: emailForOtpReset || email,
        otp,
        newPassword,
      }),
    onSuccess: () => {
      setSuccessMessage('Password reset successfully! Please log in.');
      openAuthModal('login');
    },
    onError: (err: Error) => setErrorMessage(err.message),
  });

  if (!isAuthModalOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (authModalMode === 'login') loginMutation.mutate();
    else if (authModalMode === 'register') registerMutation.mutate();
    else if (authModalMode === 'forgot_password') forgotPasswordMutation.mutate();
    else if (authModalMode === 'reset_password') resetPasswordMutation.mutate();
  };

  return (
    <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-card border border-border rounded-2xl p-6 shadow-2xl relative">
        <button
          onClick={closeAuthModal}
          className="absolute right-4 top-4 p-1.5 rounded-lg text-muted-foreground hover:bg-secondary"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Title */}
        <div className="text-center mb-6">
          <h3 className="text-lg font-bold text-foreground">
            {authModalMode === 'login' && 'Sign in to Do.mate'}
            {authModalMode === 'register' && 'Create Do.mate Account'}
            {authModalMode === 'forgot_password' && 'Forgot Password'}
            {authModalMode === 'reset_password' && 'Enter Verification OTP'}
          </h3>
          <p className="text-xs text-muted-foreground mt-1">
            {authModalMode === 'login' && 'Enter your credentials to access your task workspace'}
            {authModalMode === 'register' && 'Experience conversational execution operating system'}
            {authModalMode === 'forgot_password' && 'We will send a 6-digit OTP to your registered email'}
            {authModalMode === 'reset_password' && 'Enter the OTP sent via email and choose a new password'}
          </p>
        </div>

        {errorMessage && (
          <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs mb-4">
            {errorMessage}
          </div>
        )}

        {successMessage && (
          <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs mb-4">
            {successMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {authModalMode === 'register' && (
            <div>
              <label className="block text-xs font-semibold text-muted-foreground mb-1">Full Name</label>
              <div className="relative">
                <UserIcon className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Rahul Sharma"
                  className="w-full bg-secondary/50 border border-border rounded-xl pl-9 pr-3 py-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
            </div>
          )}

          {authModalMode !== 'reset_password' && (
            <div>
              <label className="block text-xs font-semibold text-muted-foreground mb-1">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full bg-secondary/50 border border-border rounded-xl pl-9 pr-3 py-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
            </div>
          )}

          {(authModalMode === 'login' || authModalMode === 'register') && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-muted-foreground">Password</label>
                {authModalMode === 'login' && (
                  <button
                    type="button"
                    onClick={() => openAuthModal('forgot_password')}
                    className="text-[11px] text-primary hover:underline"
                  >
                    Forgot?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-secondary/50 border border-border rounded-xl pl-9 pr-3 py-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
            </div>
          )}

          {authModalMode === 'reset_password' && (
            <>
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1">6-Digit OTP</label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    placeholder="123456"
                    className="w-full bg-secondary/50 border border-border rounded-xl pl-9 pr-3 py-2 text-sm tracking-widest text-foreground font-bold focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1">New Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="password"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-secondary/50 border border-border rounded-xl pl-9 pr-3 py-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
              </div>
            </>
          )}

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs shadow-md transition-all active:scale-98 mt-2"
          >
            {authModalMode === 'login' && 'Sign In'}
            {authModalMode === 'register' && 'Register Account'}
            {authModalMode === 'forgot_password' && 'Send Reset Code'}
            {authModalMode === 'reset_password' && 'Confirm & Reset Password'}
          </button>
        </form>

        {/* Footer Toggle */}
        <div className="text-center pt-4 border-t border-border mt-4 text-xs text-muted-foreground">
          {authModalMode === 'login' ? (
            <p>
              Don&apos;t have an account?{' '}
              <button
                type="button"
                onClick={() => openAuthModal('register')}
                className="text-primary font-semibold hover:underline"
              >
                Sign Up
              </button>
            </p>
          ) : (
            <button
              type="button"
              onClick={() => openAuthModal('login')}
              className="text-primary font-semibold hover:underline flex items-center gap-1 mx-auto"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign In
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
