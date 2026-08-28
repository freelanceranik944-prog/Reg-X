import React from 'react';
import { Shield, Sparkles, BookOpen, UserCircle } from 'lucide-react';

interface FooterProps {
  setCurrentView?: (view: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ setCurrentView }) => {
  return (
    <footer className="mt-16 border-t border-white/10 bg-[#0D0D0D] py-10 text-[#A3A3A3]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl neo-surface border border-[#D4AF37]/30 flex items-center justify-center overflow-hidden">
              <img
                src="https://i.postimg.cc/PfMdp7ZQ/image.png"
                alt="Reg-X Logo"
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
            <div>
              <div className="text-lg font-extrabold gold-gradient-text tracking-tight font-serif">
                Reg-X
              </div>
              <div className="text-xs text-[#737373] font-medium">
                Skill Development User Registration & Course Application Platform
              </div>
            </div>
          </div>

          {/* Highlights */}
          <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-semibold">
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full neo-surface-sm border border-white/5 text-[#E5E5E5]">
              <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>Real-Time Spin System</span>
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full neo-surface-sm border border-white/5 text-[#E5E5E5]">
              <Shield className="w-3.5 h-3.5 text-emerald-400" />
              <span>Server-Secured Authorization</span>
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full neo-surface-sm border border-white/5 text-[#E5E5E5]">
              <BookOpen className="w-3.5 h-3.5 text-[#F5D77F]" />
              <span>Professional Skill Cohorts</span>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-[#737373]">
          <div className="text-center sm:text-left">
            © {new Date().getFullYear()} Reg-X Inc. All rights reserved.
          </div>
          <div className="flex items-center justify-center gap-4">
            {setCurrentView && (
              <button 
                onClick={() => setCurrentView('about-developer')}
                className="flex items-center gap-1.5 text-[#A3A3A3] hover:text-[#D4AF37] transition-colors font-semibold"
              >
                <UserCircle className="w-3.5 h-3.5" />
                <span>About Developer</span>
              </button>
            )}
            <span className="hidden sm:inline-block w-1 h-1 rounded-full bg-white/10"></span>
            <span>Sophisticated Dark Architectural Edition</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
