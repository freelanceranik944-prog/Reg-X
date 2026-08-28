import React, { useState } from 'react';
import { Course, SpinResult, Application } from '../types';
import { useAuth } from '../lib/authContext';
import {
  X,
  User,
  Mail,
  MessageCircle,
  Clock,
  Calendar,
  DollarSign,
  Tag,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';

interface CourseDetailsModalProps {
  course: Course;
  userSpin: SpinResult | null;
  userApplication: Application | null;
  onClose: () => void;
  onApply: (course: Course) => void;
  openAuthModal: (mode: 'login' | 'register') => void;
}

export const CourseDetailsModal: React.FC<CourseDetailsModalProps> = ({
  course,
  userSpin,
  userApplication,
  onClose,
  onApply,
  openAuthModal,
}) => {
  const { user, isAdmin, isUser } = useAuth();
  const [imageError, setImageError] = useState(false);

  const fallbackImage = 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1200&q=80';

  // Format WhatsApp Link
  const cleanPhone = (course.publisher_whatsapp || '').replace(/[^0-9]/g, '');
  const whatsappUrl = cleanPhone
    ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(`Hello, I would like to inquire about the course: "${course.title}".`)}`
    : null;

  const mailtoUrl = course.publisher_email
    ? `mailto:${course.publisher_email}?subject=${encodeURIComponent(`Inquiry: ${course.title}`)}&body=${encodeURIComponent(`Hello ${course.publisher_name},\n\nI am interested in learning more about the "${course.title}" course on Reg-X.`)}`
    : null;

  const hasDiscount = Boolean(userSpin && userSpin.discount_percentage > 0);
  const finalFee = hasDiscount ? userSpin!.final_payable_amount : course.fee;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div
        id={`course-details-modal-${course.id}`}
        className="w-full max-w-3xl rounded-3xl neo-surface overflow-hidden border border-[#D4AF37]/30 my-auto shadow-2xl relative animate-in fade-in zoom-in-95 duration-200"
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-20 p-2.5 rounded-full bg-[#141414]/90 backdrop-blur-md text-[#F5F5F5] hover:text-[#D4AF37] border border-white/10 shadow-md transition-all hover:scale-105"
          aria-label="Close modal"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Hero Section with Direct Image URL */}
        <div className="relative h-56 sm:h-72 w-full bg-[#1A1A1A]">
          <img
            src={imageError || !course.hero_image_url ? fallbackImage : course.hero_image_url}
            alt={course.title}
            onError={() => setImageError(true)}
            className="w-full h-full object-cover opacity-85"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#141414] via-black/40 to-black/60" />

          {/* Hero Content Overlay */}
          <div className="absolute bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-6 text-white space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-[#141414]/90 border border-white/10 text-[#F5F5F5] text-xs font-bold backdrop-blur-md flex items-center gap-1">
                <User className="w-3 h-3 text-[#D4AF37]" />
                <span>{course.publisher_name}</span>
              </span>

              {course.discount_spin_enabled && (
                <span className="px-3 py-1 rounded-full bg-gradient-to-r from-[#E5C158] to-[#C49C2C] text-[#0A0A0A] text-xs font-extrabold flex items-center gap-1 backdrop-blur-md shadow-md">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Discount Spin Active</span>
                </span>
              )}
            </div>

            <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight text-[#F5F5F5] font-serif leading-tight break-word-safe">
              {course.title}
            </h1>
          </div>
        </div>

        {/* Modal Body Container */}
        <div className="p-5 sm:p-7 space-y-6 max-h-[calc(85vh-250px)] overflow-y-auto">
          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-2xl neo-surface-sm text-center border border-white/5">
              <div className="text-[11px] font-semibold text-[#737373] flex items-center justify-center gap-1 mb-0.5">
                <DollarSign className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>Course Fee</span>
              </div>
              {hasDiscount ? (
                <div>
                  <span className="text-xs text-[#737373] line-through mr-1">৳{course.fee}</span>
                  <span className="text-base font-extrabold text-emerald-400">৳{finalFee}</span>
                </div>
              ) : (
                <div className="text-base font-extrabold text-[#F5D77F]">৳{course.fee} BDT</div>
              )}
            </div>

            <div className="p-3 rounded-2xl neo-surface-sm text-center border border-white/5">
              <div className="text-[11px] font-semibold text-[#737373] flex items-center justify-center gap-1 mb-0.5">
                <Clock className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>Duration</span>
              </div>
              <div className="text-sm font-bold text-[#F5F5F5] truncate">{course.duration}</div>
            </div>

            <div className="p-3 rounded-2xl neo-surface-sm text-center border border-white/5">
              <div className="text-[11px] font-semibold text-[#737373] flex items-center justify-center gap-1 mb-0.5">
                <Calendar className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>Schedule</span>
              </div>
              <div className="text-xs font-bold text-[#F5F5F5] truncate">
                {course.schedule || 'Flexible Online'}
              </div>
            </div>

            <div className="p-3 rounded-2xl neo-surface-sm text-center border border-white/5">
              <div className="text-[11px] font-semibold text-[#737373] flex items-center justify-center gap-1 mb-0.5">
                <Tag className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>Eligibility</span>
              </div>
              <div className="text-xs font-bold text-[#F5F5F5] truncate">
                {course.eligibility || 'Open to all'}
              </div>
            </div>
          </div>

          {/* User Spin Status Alert if unlocked */}
          {userSpin && (
            <div className="p-4 rounded-2xl neo-surface border border-[#D4AF37]/30 bg-[#1A1812] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <Sparkles className="w-6 h-6 text-[#D4AF37] shrink-0" />
                <div>
                  <div className="text-xs font-bold text-[#F5D77F]">
                    Your Unlocked Discount: {userSpin.discount_label}
                  </div>
                  <div className="text-[11px] text-[#A3A3A3]">
                    Calculated final payable fee: <strong className="text-emerald-400">৳{userSpin.final_payable_amount} BDT</strong>
                  </div>
                </div>
              </div>
              <span className="px-2.5 py-1 text-xs font-extrabold rounded-full bg-emerald-950/80 text-emerald-300 border border-emerald-800/60 shrink-0">
                {userSpin.discount_percentage}% OFF
              </span>
            </div>
          )}

          {/* Course Description */}
          <div className="space-y-2">
            <h2 className="text-xs font-bold text-[#D4AF37] uppercase tracking-wider font-serif">
              Course Overview & Syllabus
            </h2>
            <div className="text-sm text-[#D4D4D4] leading-relaxed break-word-safe whitespace-pre-line p-4 rounded-2xl neo-inset border border-white/5">
              {course.description || course.short_description}
            </div>
          </div>

          {/* Key Course Benefits */}
          {course.benefits && course.benefits.length > 0 && (
            <div className="space-y-2">
              <h2 className="text-xs font-bold text-[#D4AF37] uppercase tracking-wider font-serif">
                What You'll Gain
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {course.benefits.map((benefit, index) => (
                  <div key={index} className="p-3 rounded-xl neo-surface-sm border border-white/5 flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span className="text-xs font-medium text-[#D4D4D4] leading-normal break-word-safe">
                      {benefit}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Publisher Direct Contact Section */}
          <div className="p-5 rounded-2xl neo-surface border border-white/10 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-[#F5F5F5] font-serif">Direct Publisher Inquiries</h3>
                <p className="text-xs text-[#737373]">Contact the instructor or coordinator directly</p>
              </div>
              <span className="text-xs font-semibold text-[#D4AF37]">{course.publisher_name}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {mailtoUrl ? (
                <a
                  href={mailtoUrl}
                  className="py-2.5 px-4 rounded-xl neo-btn text-xs font-bold text-[#E5E5E5] flex items-center justify-center gap-2 hover:text-[#D4AF37] transition-colors"
                >
                  <Mail className="w-4 h-4 text-[#D4AF37]" />
                  <span className="truncate">Email ({course.publisher_email})</span>
                </a>
              ) : (
                <div className="py-2.5 px-4 rounded-xl neo-inset text-xs text-[#737373] text-center border border-white/5">
                  Email not provided
                </div>
              )}

              {whatsappUrl ? (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2.5 px-4 rounded-xl neo-btn text-xs font-bold text-emerald-400 flex items-center justify-center gap-2 hover:bg-emerald-950/40 transition-colors"
                >
                  <MessageCircle className="w-4 h-4 text-emerald-400" />
                  <span className="truncate">WhatsApp Chat</span>
                </a>
              ) : (
                <div className="py-2.5 px-4 rounded-xl neo-inset text-xs text-[#737373] text-center border border-white/5">
                  WhatsApp not provided
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Modal Footer CTA */}
        <div className="p-5 sm:p-6 bg-[#0D0D0D] border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-center sm:text-left w-full sm:w-auto">
            <div className="text-xs text-[#737373]">Total Investment</div>
            <div className="text-xl font-black text-[#F5F5F5]">
              {hasDiscount ? (
                <span>
                  <span className="text-sm line-through text-[#737373] mr-2">৳{course.fee}</span>
                  <span className="text-emerald-400 font-serif">৳{finalFee} BDT</span>
                </span>
              ) : (
                <span className="text-[#F5D77F] font-serif">৳{course.fee} BDT</span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
            <button
              onClick={onClose}
              className="py-3 px-5 rounded-2xl neo-btn text-xs font-bold text-[#E5E5E5] hover:text-[#D4AF37] w-full sm:w-auto"
            >
              Close
            </button>

            {!isAdmin ? (
              user ? (
                <button
                  id="modal-apply-btn"
                  onClick={() => {
                    onClose();
                    onApply(course);
                  }}
                  className="py-3 px-7 rounded-2xl neo-btn-primary text-xs font-extrabold flex items-center justify-center gap-2 w-full sm:w-auto"
                >
                  {userApplication ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>View Application</span>
                    </>
                  ) : (
                    <>
                      <span>Apply for this Course</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              ) : (
                <button
                  id="modal-login-to-apply-btn"
                  onClick={() => {
                    onClose();
                    openAuthModal('login');
                  }}
                  className="py-3 px-6 rounded-2xl neo-btn-primary text-xs font-bold flex items-center justify-center gap-1.5 w-full sm:w-auto"
                >
                  <span>Login to Apply</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )
            ) : (
              <div className="px-4 py-2.5 rounded-xl neo-surface-sm text-xs font-bold text-amber-300 border border-amber-800/60 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-amber-400" />
                <span>Admin View</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
