import React from 'react';
import { ArrowLeft, User, Code, GraduationCap, Sparkles, Mail } from 'lucide-react';

interface AboutDeveloperProps {
  setCurrentView: (view: string) => void;
}

export const AboutDeveloper: React.FC<AboutDeveloperProps> = ({ setCurrentView }) => {
  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Top Action Bar */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => setCurrentView('courses')}
          className="flex items-center gap-2 py-2 px-4 rounded-xl neo-btn text-xs font-bold text-[#E5E5E5] hover:text-[#D4AF37] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Catalog</span>
        </button>
      </div>

      <div className="text-center md:text-left pt-2 pb-4">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#F5F5F5] tracking-tight">
          About the Developer
        </h1>
      </div>

      {/* Main Profile Card */}
      <div className="p-6 sm:p-10 rounded-3xl neo-surface border border-[#D4AF37]/20 relative overflow-hidden group">
        <div className="absolute -right-16 -top-16 w-64 h-64 bg-[#D4AF37]/5 rounded-full blur-3xl pointer-events-none transition-all group-hover:bg-[#D4AF37]/10" />
        
        <div className="relative z-10 flex flex-col md:flex-row gap-8 items-center md:items-start">
          
          {/* Profile Image Section */}
          <div className="flex flex-col items-center gap-4 shrink-0">
            <div className="w-32 h-32 sm:w-40 sm:h-40 rounded-full neo-surface border-2 border-[#D4AF37]/40 flex items-center justify-center overflow-hidden shadow-xl p-1 relative">
              <div className="absolute inset-0 bg-gradient-to-tr from-[#D4AF37]/10 to-transparent rounded-full animate-pulse opacity-50" />
              <img
                src="https://i.postimg.cc/cLCh6FCj/Linkedin-Profile-Pic.jpg"
                alt="Bayazid Rahman"
                className="w-full h-full object-cover rounded-full z-10 relative bg-[#1A1A1A]"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  const target = e.target as HTMLImageElement;
                  target.style.display = 'none';
                  target.nextElementSibling?.classList.remove('hidden');
                }}
              />
              <div className="hidden absolute inset-0 z-0 flex items-center justify-center bg-[#1A1A1A] rounded-full">
                <User className="w-16 h-16 text-[#D4AF37]/50" />
              </div>
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold bg-[#D4AF37]/10 text-[#F5D77F] border border-[#D4AF37]/20">
              <Code className="w-3.5 h-3.5" />
              <span>Developer Profile</span>
            </div>
          </div>

          {/* Details Section */}
          <div className="flex-1 space-y-5 text-center md:text-left">
            <div>
              <div className="flex items-center justify-center md:justify-start gap-4">
                <h1 className="text-3xl sm:text-4xl font-extrabold text-[#F5F5F5] font-serif tracking-tight">
                  Bayazid Rahman
                </h1>
                <a
                  href="mailto:bayazid.rahman@outlook.com"
                  className="p-2 rounded-full neo-surface-sm border border-[#D4AF37]/30 text-[#D4AF37] hover:bg-[#D4AF37]/10 transition-colors shadow-sm"
                  title="Email Developer"
                >
                  <Mail className="w-4 h-4" />
                </a>
              </div>
              <h2 className="text-sm sm:text-base font-bold text-[#D4AF37] mt-2">
                Creator & Developer of Reg-X
              </h2>
              <div className="flex items-center justify-center md:justify-start gap-2 text-xs text-[#A3A3A3] mt-2 font-medium">
                <GraduationCap className="w-4 h-4 text-[#F5D77F]" />
                <span>Department of CSE, Brahmaputra International University (BRIU)</span>
              </div>
            </div>

            <div className="w-12 h-0.5 bg-gradient-to-r from-[#D4AF37]/50 to-transparent mx-auto md:mx-0 rounded-full" />

            <div className="space-y-4 text-sm text-[#E5E5E5] leading-relaxed text-justify">
              <p>
                Hello! I’m Bayazid Rahman, the creator of Reg-X.
              </p>
              <p>
                I am a student of the Department of Computer Science & Engineering (CSE), Brahmaputra International University (BRIU). I have a strong interest in software development, web technologies, UI/UX design, and digital innovation. I enjoy learning new technologies and turning creative ideas into practical and user-friendly solutions.
              </p>
              <p>
                Reg-X is a project that I developed with the vision of making things simpler, more organized, and convenient for its users. Through this project, I have tried to combine my technical knowledge, creativity, and passion for software development to build a useful digital platform.
              </p>
              <p>
                I believe that learning is a continuous journey. I’m always exploring new technologies, improving my skills, and working on new ideas that can solve real-world problems.
              </p>
              <p className="font-bold text-[#F5D77F] flex items-center justify-center md:justify-start gap-2 pt-2 text-left">
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>Thank you for using Reg-X and being a part of this journey.</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
