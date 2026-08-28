import React, { useState } from 'react';
import { useAuth } from '../lib/authContext';
import {
  X,
  LogIn,
  UserPlus,
  Shield,
  User,
  Mail,
  Lock,
  Phone,
  Building,
  GraduationCap,
  Calendar,
  AlertCircle,
  Loader2,
  Sparkles,
} from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  initialMode: 'login' | 'register';
  onClose: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  initialMode,
  onClose,
}) => {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Login Form
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register Form
  const [regData, setRegData] = useState({
    full_name: '',
    email: '',
    password: '',
    confirm_password: '',
    phone: '',
    whatsapp_number: '',
    university: '',
    department: '',
    batch: '',
    student_id: '',
  });

  if (!isOpen) return null;

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!loginEmail || !loginPassword) {
      setError('Please enter your email and password.');
      return;
    }

    setLoading(true);
    try {
      await Promise.race([
        login(loginEmail, loginPassword),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Login request timed out. Please check your connection and try again.')), 15000))
      ]);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Login failed. Check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!regData.full_name || !regData.email || !regData.password) {
      setError('Full Name, Email, and Password are required.');
      return;
    }

    if (regData.password !== regData.confirm_password) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      await Promise.race([
        register(regData),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Registration request timed out. Please check your connection and try again.')), 15000))
      ]);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="w-full max-w-md rounded-3xl neo-surface overflow-hidden border border-[#D4AF37]/30 my-auto shadow-2xl relative animate-in fade-in zoom-in-95 duration-200">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-20 p-2 rounded-full neo-btn text-[#A3A3A3] hover:text-[#F5F5F5]"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Modal Header */}
        <div className="p-6 pb-4 text-center space-y-2 bg-gradient-to-b from-[#1C1A14] to-transparent">
          <div className="w-12 h-12 mx-auto rounded-xl neo-surface border border-[#D4AF37]/30 flex items-center justify-center shadow-sm overflow-hidden">
            <img
              src="https://i.postimg.cc/PfMdp7ZQ/image.png"
              alt="Reg-X Logo"
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          </div>
          <h2 className="text-xl font-extrabold text-[#F5F5F5] tracking-tight font-serif">
            {mode === 'login' ? 'Welcome to Reg-X' : 'Create Reg-X Account'}
          </h2>
          <p className="text-xs text-[#A3A3A3]">
            {mode === 'login'
              ? 'Sign in to access your courses and prize spins'
              : 'Register to apply for skill development courses'}
          </p>

          {/* Mode Switcher Tabs */}
          <div className="p-1 rounded-2xl neo-inset flex gap-1 mt-4 border border-white/5">
            <button
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                mode === 'login'
                  ? 'neo-btn-primary shadow-sm'
                  : 'text-[#A3A3A3] hover:text-[#D4AF37]'
              }`}
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Login</span>
            </button>
            <button
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                mode === 'register'
                  ? 'neo-btn-primary shadow-sm'
                  : 'text-[#A3A3A3] hover:text-[#D4AF37]'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Register</span>
            </button>
          </div>
        </div>

        {/* Form Container */}
        <div className="p-6 pt-2 max-h-[calc(80vh-140px)] overflow-y-auto">
          {error && (
            <div className="mb-4 p-3 rounded-xl bg-rose-950/60 border border-rose-800/60 text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span className="break-word-safe">{error}</span>
            </div>
          )}

          {/* LOGIN FORM */}
          {mode === 'login' ? (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-[#D4D4D4] flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>Email Address</span>
                </label>
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={e => setLoginEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="w-full px-3.5 py-2.5 rounded-xl neo-inset text-xs font-semibold text-[#F5F5F5] placeholder-[#525252] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-[#D4D4D4] flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>Password</span>
                </label>
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={e => setLoginPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full px-3.5 py-2.5 rounded-xl neo-inset text-xs font-semibold text-[#F5F5F5] placeholder-[#525252] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-2xl neo-btn-primary font-bold text-xs flex items-center justify-center gap-2 mt-2 disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Authenticating...</span>
                  </>
                ) : (
                  <>
                    <LogIn className="w-4 h-4" />
                    <span>Sign In to Reg-X</span>
                  </>
                )}
              </button>
            </form>
          ) : (
            /* REGISTER FORM */
            <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
              <div className="space-y-1">
                <label className="text-xs font-bold text-[#D4D4D4] flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>Full Name *</span>
                </label>
                <input
                  type="text"
                  required
                  value={regData.full_name}
                  onChange={e => setRegData({ ...regData, full_name: e.target.value })}
                  placeholder="e.g. Sarah Rahman"
                  className="w-full px-3.5 py-2.5 rounded-xl neo-inset text-xs font-semibold text-[#F5F5F5] placeholder-[#525252] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-[#D4D4D4] flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>Email Address *</span>
                </label>
                <input
                  type="email"
                  required
                  value={regData.email}
                  onChange={e => setRegData({ ...regData, email: e.target.value })}
                  placeholder="e.g. sarah@example.com"
                  className="w-full px-3.5 py-2.5 rounded-xl neo-inset text-xs font-semibold text-[#F5F5F5] placeholder-[#525252] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-[#D4D4D4] flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span>Password *</span>
                  </label>
                  <input
                    type="password"
                    required
                    value={regData.password}
                    onChange={e => setRegData({ ...regData, password: e.target.value })}
                    placeholder="Min 6 chars"
                    className="w-full px-3.5 py-2.5 rounded-xl neo-inset text-xs font-semibold text-[#F5F5F5] placeholder-[#525252] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-[#D4D4D4] flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span>Confirm Password *</span>
                  </label>
                  <input
                    type="password"
                    required
                    value={regData.confirm_password}
                    onChange={e => setRegData({ ...regData, confirm_password: e.target.value })}
                    placeholder="Repeat password"
                    className="w-full px-3.5 py-2.5 rounded-xl neo-inset text-xs font-semibold text-[#F5F5F5] placeholder-[#525252] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-2xl neo-btn-primary font-bold text-xs flex items-center justify-center gap-2 mt-3 disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Creating Account...</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4" />
                    <span>Register Account</span>
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
