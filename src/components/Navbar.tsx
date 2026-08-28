import React, { useState } from 'react';
import { useAuth } from '../lib/authContext';
import {
  Menu,
  X,
  BookOpen,
  LayoutDashboard,
  UserCheck,
  LogOut,
  LogIn,
  UserPlus,
  Shield,
  FileSpreadsheet,
  Users,
  Sparkles,
} from 'lucide-react';

interface NavbarProps {
  currentView: string;
  setCurrentView: (view: string) => void;
  openAuthModal: (mode: 'login' | 'register') => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentView,
  setCurrentView,
  openAuthModal,
}) => {
  const { user, isAdmin, isUser, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavClick = (view: string) => {
    setCurrentView(view);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#0D0D0D]/95 backdrop-blur-md border-b border-white/10 shadow-[0_4px_20px_rgba(0,0,0,0.8)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-18">
          {/* Brand Logo & Name */}
          <div
            onClick={() => handleNavClick(isAdmin ? 'admin' : (isUser ? 'user-dashboard' : 'courses'))}
            className="flex items-center gap-3 cursor-pointer select-none group"
            id="brand-logo-btn"
          >
            <div className="w-11 h-11 rounded-xl neo-surface border border-[#D4AF37]/30 flex items-center justify-center overflow-hidden transition-transform group-hover:scale-105">
              <img
                src="https://i.postimg.cc/PfMdp7ZQ/image.png"
                alt="Reg-X Logo"
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl sm:text-2xl font-extrabold gold-gradient-text tracking-tight font-serif">
                  Reg-X
                </span>
                {isAdmin && (
                  <span className="px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider rounded-full bg-amber-950/70 text-amber-300 border border-amber-700/60">
                    Admin
                  </span>
                )}
                {isUser && (
                  <span className="hidden xs:inline-block px-2 py-0.5 text-[11px] font-semibold rounded-full bg-[#D4AF37]/15 text-[#F5D77F] border border-[#D4AF37]/30">
                    Student
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[#A3A3A3] font-medium tracking-tight -mt-0.5 hidden xs:block">
                Skill Development Platform
              </p>
            </div>
          </div>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-2">
            {!isAdmin ? (
              <>
                <button
                  id="nav-courses"
                  onClick={() => handleNavClick('courses')}
                  className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 transition-all ${
                    currentView === 'courses'
                      ? 'neo-inset text-[#F5D77F] border-[#D4AF37]/40 font-bold'
                      : 'text-[#A3A3A3] hover:text-[#D4AF37] neo-btn'
                  }`}
                >
                  <BookOpen className="w-4 h-4" />
                  <span>Available Courses</span>
                </button>

                {isUser && (
                  <>
                    <button
                      id="nav-user-dash"
                      onClick={() => handleNavClick('user-dashboard')}
                      className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 transition-all ${
                        currentView === 'user-dashboard'
                          ? 'neo-inset text-[#F5D77F] border-[#D4AF37]/40 font-bold'
                          : 'text-[#A3A3A3] hover:text-[#D4AF37] neo-btn'
                      }`}
                    >
                      <LayoutDashboard className="w-4 h-4" />
                      <span>Dashboard</span>
                    </button>
                    <button
                      id="nav-my-apps"
                      onClick={() => handleNavClick('my-applications')}
                      className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 transition-all ${
                        currentView === 'my-applications'
                          ? 'neo-inset text-[#F5D77F] border-[#D4AF37]/40 font-bold'
                          : 'text-[#A3A3A3] hover:text-[#D4AF37] neo-btn'
                      }`}
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>My Applications</span>
                    </button>
                    <button
                      id="nav-my-profile"
                      onClick={() => handleNavClick('profile')}
                      className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 transition-all ${
                        currentView === 'profile'
                          ? 'neo-inset text-[#F5D77F] border-[#D4AF37]/40 font-bold'
                          : 'text-[#A3A3A3] hover:text-[#D4AF37] neo-btn'
                      }`}
                    >
                      <UserCheck className="w-4 h-4" />
                      <span>My Profile</span>
                    </button>
                  </>
                )}
              </>
            ) : (
              /* Admin Desktop Navigation */
              <>
                <button
                  id="admin-nav-dash"
                  onClick={() => handleNavClick('admin')}
                  className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 transition-all ${
                    currentView === 'admin'
                      ? 'neo-inset text-[#F5D77F] border-[#D4AF37]/40 font-bold'
                      : 'text-[#A3A3A3] hover:text-[#D4AF37] neo-btn'
                  }`}
                >
                  <Shield className="w-4 h-4 text-[#D4AF37]" />
                  <span>Admin Panel</span>
                </button>
                <button
                  id="admin-nav-courses"
                  onClick={() => handleNavClick('courses')}
                  className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 transition-all ${
                    currentView === 'courses'
                      ? 'neo-inset text-[#F5D77F] border-[#D4AF37]/40 font-bold'
                      : 'text-[#A3A3A3] hover:text-[#D4AF37] neo-btn'
                  }`}
                >
                  <BookOpen className="w-4 h-4" />
                  <span>Preview Course Catalog</span>
                </button>
              </>
            )}
          </nav>

          {/* Desktop User / Auth Actions */}
          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <div className="text-sm font-bold text-[#F5F5F5] leading-tight max-w-[140px] truncate">
                    {user.full_name}
                  </div>
                  <div className="text-[11px] text-[#A3A3A3] truncate max-w-[140px]">
                    {user.email}
                  </div>
                </div>
                <button
                  id="logout-btn-desktop"
                  onClick={logout}
                  className="p-2.5 rounded-xl neo-btn text-rose-400 hover:text-rose-300 hover:bg-rose-950/40"
                  title="Log Out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  id="login-btn-desktop"
                  onClick={() => openAuthModal('login')}
                  className="px-4 py-2 rounded-xl text-sm font-semibold neo-btn text-[#E5E5E5] hover:text-[#D4AF37] flex items-center gap-1.5"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Login</span>
                </button>
                <button
                  id="register-btn-desktop"
                  onClick={() => openAuthModal('register')}
                  className="px-4 py-2 rounded-xl text-sm font-semibold neo-btn-primary flex items-center gap-1.5"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Register</span>
                </button>
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="flex md:hidden items-center gap-2">
            {user && (
              <div className="text-xs font-semibold text-[#A3A3A3] max-w-[100px] truncate">
                {user.full_name.split(' ')[0]}
              </div>
            )}
            <button
              id="mobile-menu-toggle"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2.5 rounded-xl neo-btn text-[#F5F5F5]"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-white/10 bg-[#121212] px-4 pt-3 pb-6 space-y-2 shadow-2xl animate-in fade-in slide-in-from-top-2 duration-200">
          {!isAdmin ? (
            <>
              <button
                onClick={() => handleNavClick('courses')}
                className={`w-full px-4 py-3 rounded-xl text-sm font-semibold flex items-center gap-3 ${
                  currentView === 'courses' ? 'neo-inset text-[#F5D77F] font-bold' : 'neo-btn text-[#E5E5E5]'
                }`}
              >
                <BookOpen className="w-4 h-4 text-[#D4AF37]" />
                <span>Available Courses</span>
              </button>

              {isUser && (
                <>
                  <button
                    onClick={() => handleNavClick('user-dashboard')}
                    className={`w-full px-4 py-3 rounded-xl text-sm font-semibold flex items-center gap-3 ${
                      currentView === 'user-dashboard' ? 'neo-inset text-[#F5D77F] font-bold' : 'neo-btn text-[#E5E5E5]'
                    }`}
                  >
                    <LayoutDashboard className="w-4 h-4 text-[#D4AF37]" />
                    <span>Dashboard</span>
                  </button>
                  <button
                    onClick={() => handleNavClick('my-applications')}
                    className={`w-full px-4 py-3 rounded-xl text-sm font-semibold flex items-center gap-3 ${
                      currentView === 'my-applications' ? 'neo-inset text-[#F5D77F] font-bold' : 'neo-btn text-[#E5E5E5]'
                    }`}
                  >
                    <Sparkles className="w-4 h-4 text-[#D4AF37]" />
                    <span>My Applications</span>
                  </button>
                  <button
                    onClick={() => handleNavClick('profile')}
                    className={`w-full px-4 py-3 rounded-xl text-sm font-semibold flex items-center gap-3 ${
                      currentView === 'profile' ? 'neo-inset text-[#F5D77F] font-bold' : 'neo-btn text-[#E5E5E5]'
                    }`}
                  >
                    <UserCheck className="w-4 h-4 text-[#D4AF37]" />
                    <span>My Profile</span>
                  </button>
                </>
              )}
            </>
          ) : (
            <>
              <button
                onClick={() => handleNavClick('admin')}
                className={`w-full px-4 py-3 rounded-xl text-sm font-semibold flex items-center gap-3 ${
                  currentView === 'admin' ? 'neo-inset text-[#F5D77F] font-bold' : 'neo-btn text-[#E5E5E5]'
                }`}
              >
                <Shield className="w-4 h-4 text-[#D4AF37]" />
                <span>Admin Panel</span>
              </button>
              <button
                onClick={() => handleNavClick('courses')}
                className={`w-full px-4 py-3 rounded-xl text-sm font-semibold flex items-center gap-3 ${
                  currentView === 'courses' ? 'neo-inset text-[#F5D77F] font-bold' : 'neo-btn text-[#E5E5E5]'
                }`}
              >
                <BookOpen className="w-4 h-4 text-[#D4AF37]" />
                <span>Preview Course Catalog</span>
              </button>
            </>
          )}

          {/* User Auth Mobile Section */}
          <div className="pt-3 border-t border-white/10 mt-3 space-y-2">
            {user ? (
              <>
                <div className="px-3 py-2 rounded-xl neo-surface-sm flex items-center justify-between">
                  <div className="min-w-0 pr-2">
                    <div className="text-xs font-bold text-[#F5F5F5] truncate">{user.full_name}</div>
                    <div className="text-[10px] text-[#A3A3A3] truncate">{user.email}</div>
                  </div>
                  <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-[#D4AF37]/15 text-[#F5D77F] border border-[#D4AF37]/30">
                    {user.role}
                  </span>
                </div>
                <button
                  onClick={() => {
                    logout();
                    setMobileMenuOpen(false);
                  }}
                  className="w-full px-4 py-2.5 rounded-xl text-sm font-semibold neo-btn text-rose-400 flex items-center justify-center gap-2"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Log Out</span>
                </button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => {
                    openAuthModal('login');
                    setMobileMenuOpen(false);
                  }}
                  className="w-full py-2.5 rounded-xl text-sm font-semibold neo-btn text-[#E5E5E5] hover:text-[#D4AF37] flex items-center justify-center gap-1.5"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Login</span>
                </button>
                <button
                  onClick={() => {
                    openAuthModal('register');
                    setMobileMenuOpen(false);
                  }}
                  className="w-full py-2.5 rounded-xl text-sm font-semibold neo-btn-primary flex items-center justify-center gap-1.5"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Register</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
