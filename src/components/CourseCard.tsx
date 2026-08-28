import React, { useState } from 'react';
import { Course, SpinResult, Application } from '../types';
import { BookOpen, Clock, Tag, User, Sparkles, CheckCircle2, ArrowRight, ShieldCheck } from 'lucide-react';

interface CourseCardProps {
  course: Course;
  userSpin?: SpinResult | null;
  userApplication?: Application | null;
  onViewDetails: (course: Course) => void;
  onApply: (course: Course) => void;
  isAdmin?: boolean;
}

export const CourseCard: React.FC<CourseCardProps> = ({
  course,
  userSpin,
  userApplication,
  onViewDetails,
  onApply,
  isAdmin = false,
}) => {
  const [imageError, setImageError] = useState(false);

  // Calculate fee display
  const hasDiscount = Boolean(userSpin && userSpin.discount_percentage > 0);
  const finalFee = hasDiscount ? userSpin!.final_payable_amount : course.fee;

  const fallbackImage = 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=800&q=80';

  return (
    <div
      id={`course-card-${course.id}`}
      className="rounded-3xl neo-surface overflow-hidden flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 group border border-white/10 hover:border-[#D4AF37]/40"
    >
      <div>
        {/* Course Hero Image with Direct URL & Robust Fallback */}
        <div className="relative h-48 sm:h-52 w-full overflow-hidden bg-[#1A1A1A]">
          <img
            src={imageError || !course.hero_image_url ? fallbackImage : course.hero_image_url}
            alt={course.title}
            onError={() => setImageError(true)}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 opacity-90 group-hover:opacity-100"
            referrerPolicy="no-referrer"
          />

          <div className="absolute inset-0 bg-gradient-to-t from-[#141414] via-black/40 to-black/60" />

          {/* Publisher Badge */}
          <div className="absolute top-3 left-3 flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#141414]/90 backdrop-blur-md text-[11px] font-bold text-[#F5F5F5] border border-white/10 shadow-md">
            <User className="w-3 h-3 text-[#D4AF37]" />
            <span className="truncate max-w-[150px]">{course.publisher_name}</span>
          </div>

          {/* Status / Discount Tag */}
          <div className="absolute top-3 right-3 flex items-center gap-1">
            {course.discount_spin_enabled && (
              <span className="px-2.5 py-1 rounded-full bg-gradient-to-r from-[#E5C158] to-[#C49C2C] text-[#0A0A0A] text-[11px] font-extrabold flex items-center gap-1 shadow-md">
                <Sparkles className="w-3 h-3" />
                <span>Spin Available</span>
              </span>
            )}
            {isAdmin && (
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                course.status === 'published' ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-700/60' : 'bg-amber-950/80 text-amber-300 border border-amber-700/60'
              }`}>
                {course.status}
              </span>
            )}
          </div>

          {/* Bottom Overlay Info on Hero */}
          <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between text-white">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#D4D4D4]">
              <Clock className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>{course.duration}</span>
            </div>

            <div className="text-right">
              {hasDiscount ? (
                <div>
                  <span className="text-[11px] text-[#A3A3A3] line-through mr-1.5">
                    ৳{course.fee}
                  </span>
                  <span className="text-lg font-black text-emerald-400">
                    ৳{finalFee}
                  </span>
                </div>
              ) : (
                <span className="text-lg font-black text-[#F5D77F]">
                  ৳{course.fee} BDT
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-5 sm:p-6 space-y-3">
          <h3 className="text-lg font-bold text-[#F5F5F5] leading-snug break-word-safe group-hover:text-[#F5D77F] transition-colors font-serif">
            {course.title}
          </h3>

          <p className="text-xs text-[#A3A3A3] line-clamp-2 leading-relaxed break-word-safe">
            {course.short_description || course.description}
          </p>

          {/* Quick Details Chips */}
          <div className="pt-2 flex flex-wrap items-center gap-2 text-[11px] text-[#D4D4D4]">
            <span className="px-2.5 py-1 rounded-lg neo-surface-sm border border-white/5 flex items-center gap-1">
              <Tag className="w-3 h-3 text-[#D4AF37]" />
              <span>{course.eligibility || 'Open to all'}</span>
            </span>

            {userApplication && (
              <span className="px-2.5 py-1 rounded-lg bg-emerald-950/60 text-emerald-400 font-bold border border-emerald-800/60 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                <span>Applied</span>
              </span>
            )}

            {userSpin && !userApplication && (
              <span className="px-2.5 py-1 rounded-lg bg-[#D4AF37]/15 text-[#F5D77F] font-bold border border-[#D4AF37]/40 flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-[#D4AF37]" />
                <span>{userSpin.discount_label} Won</span>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="p-5 sm:p-6 pt-0 grid grid-cols-2 gap-2.5">
        <button
          id={`view-details-btn-${course.id}`}
          onClick={() => onViewDetails(course)}
          className="w-full py-2.5 px-3 rounded-xl text-xs font-bold neo-btn text-[#E5E5E5] hover:text-[#D4AF37] flex items-center justify-center gap-1.5"
        >
          <BookOpen className="w-3.5 h-3.5 text-[#D4AF37]" />
          <span>Details</span>
        </button>

        {!isAdmin ? (
          <button
            id={`apply-now-btn-${course.id}`}
            onClick={() => onApply(course)}
            className={`w-full py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 ${
              userApplication
                ? 'neo-surface text-emerald-400 border border-emerald-800/60'
                : 'neo-btn-primary'
            }`}
          >
            {userApplication ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>View Status</span>
              </>
            ) : (
              <>
                <span>Apply</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        ) : (
          <button
            id={`admin-edit-course-btn-${course.id}`}
            onClick={() => onViewDetails(course)}
            className="w-full py-2.5 px-3 rounded-xl text-xs font-bold neo-btn-primary flex items-center justify-center gap-1.5"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Manage</span>
          </button>
        )}
      </div>
    </div>
  );
};
