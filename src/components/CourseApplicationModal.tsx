import React, { useState } from 'react';
import { Course, SpinResult, Application } from '../types';
import { useAuth } from '../lib/authContext';
import { api } from '../lib/api';
import { SpinWheel } from './SpinWheel';
import {
  X,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Building,
  GraduationCap,
  Phone,
  Mail,
  User,
  ShieldAlert,
  Send,
  Loader2,
  Calendar,
} from 'lucide-react';

interface CourseApplicationModalProps {
  course: Course;
  initialSpin: SpinResult | null;
  existingApplication: Application | null;
  onClose: () => void;
  onApplicationSuccess: (application: Application) => void;
}

export const CourseApplicationModal: React.FC<CourseApplicationModalProps> = ({
  course,
  initialSpin,
  existingApplication,
  onClose,
  onApplicationSuccess,
}) => {
  const { user, showToast } = useAuth();

  const [currentSpin, setCurrentSpin] = useState<SpinResult | null>(initialSpin);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedApp, setSubmittedApp] = useState<Application | null>(existingApplication);

  // Form State initialized with User's profile data
  const [formData, setFormData] = useState({
    full_name: user?.full_name || '',
    university: user?.university || '',
    department: user?.department || '',
    batch: user?.batch || '',
    student_id: user?.student_id || '',
    email: user?.email || '',
    phone: user?.phone || '',
    whatsapp_number: user?.whatsapp_number || user?.phone || '',
  });

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSpinRequest = async () => {
    const res = await api.spinDiscount(course.id);
    return {
      spin: res.spin,
      selectedOptionIndex: res.selectedOptionIndex,
    };
  };

  const handleSpinSuccess = (result: SpinResult) => {
    setCurrentSpin(result);
    showToast(`Spin locked: ${result.discount_label}!`, 'success');
  };

  const calculateFinalFee = () => {
    if (currentSpin && currentSpin.discount_percentage > 0) {
      return currentSpin.final_payable_amount;
    }
    return course.fee;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Validation
    if (!formData.full_name || !formData.email || !formData.phone || !formData.university || !formData.department || !formData.student_id) {
      setError('Please fill in all required academic and contact fields.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        course_id: course.id,
        ...formData,
      };

      const res = await api.submitApplication(payload);
      setSubmittedApp(res.application);
      onApplicationSuccess(res.application);
      showToast('Application successfully submitted!', 'success');
    } catch (err: any) {
      setError(err.message || 'Failed to submit application.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div
        id={`application-modal-${course.id}`}
        className="w-full max-w-2xl rounded-3xl neo-surface overflow-hidden border border-[#D4AF37]/30 my-auto shadow-2xl relative animate-in fade-in zoom-in-95 duration-200"
      >
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-white/10 flex items-center justify-between bg-gradient-to-r from-[#1C1A14] to-[#141414]">
          <div>
            <span className="text-[11px] uppercase font-bold tracking-wider text-[#D4AF37] font-serif">
              Course Enrollment
            </span>
            <h2 className="text-lg sm:text-xl font-black text-[#F5F5F5] font-serif break-word-safe">
              {course.title}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full neo-btn text-[#A3A3A3] hover:text-[#F5F5F5] shrink-0"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Container */}
        <div className="p-5 sm:p-7 max-h-[calc(85vh-160px)] overflow-y-auto space-y-6">
          {/* If already submitted, show confirmation status card */}
          {submittedApp ? (
            <div className="text-center py-6 space-y-5 animate-in fade-in zoom-in-95 duration-300">
              <div className="w-16 h-16 mx-auto rounded-3xl neo-surface border border-[#D4AF37]/40 flex items-center justify-center text-[#D4AF37]">
                <CheckCircle2 className="w-10 h-10" />
              </div>

              <div className="space-y-1">
                <h3 className="text-2xl font-black text-[#F5F5F5] font-serif">Application Submitted!</h3>
                <p className="text-xs sm:text-sm text-[#A3A3A3] max-w-md mx-auto">
                  Your application for <strong>{course.title}</strong> has been registered in the database.
                </p>
              </div>

              {/* Summary Card */}
              <div className="p-5 rounded-2xl neo-inset border border-white/5 text-left space-y-3 text-xs text-[#D4D4D4]">
                <div className="flex justify-between border-b border-white/10 pb-2">
                  <span className="text-[#737373]">Applicant:</span>
                  <span className="font-bold text-[#F5F5F5]">{submittedApp.full_name}</span>
                </div>
                <div className="flex justify-between border-b border-white/10 pb-2">
                  <span className="text-[#737373]">University & Dept:</span>
                  <span className="font-semibold text-right text-[#F5F5F5]">
                    {submittedApp.university} ({submittedApp.department})
                  </span>
                </div>
                <div className="flex justify-between border-b border-white/10 pb-2">
                  <span className="text-[#737373]">Student ID / Batch:</span>
                  <span className="font-semibold text-[#F5F5F5]">
                    {submittedApp.student_id} {submittedApp.batch ? `(${submittedApp.batch})` : ''}
                  </span>
                </div>
                <div className="flex justify-between border-b border-white/10 pb-2">
                  <span className="text-[#737373]">Discount Applied:</span>
                  <span className="font-extrabold text-[#F5D77F]">
                    {submittedApp.discount_label} ({submittedApp.discount_percentage}% OFF)
                  </span>
                </div>
                <div className="flex justify-between text-emerald-400 font-extrabold text-sm pt-1">
                  <span>Final Payable Fee:</span>
                  <span className="font-serif">৳{submittedApp.final_payable_amount} BDT</span>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#1A1812] border border-[#D4AF37]/30 text-xs text-[#E5E5E5] text-left flex items-start gap-2">
                <Mail className="w-4 h-4 shrink-0 mt-0.5 text-[#D4AF37]" />
                <span>
                  The publisher ({course.publisher_name}) has been notified. You can reach them directly via WhatsApp or Email for payment instructions and cohort onboarding.
                </span>
              </div>

              <button
                onClick={onClose}
                className="w-full py-3 rounded-2xl neo-btn-primary font-bold text-sm"
              >
                Done
              </button>
            </div>
          ) : (
            /* Normal Application & Spin Form */
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Discount Spin Section if Enabled */}
              {course.discount_spin_enabled && (
                <div className="p-4 sm:p-5 rounded-3xl neo-surface border border-[#D4AF37]/20 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-[#D4AF37]" />
                      <h4 className="text-sm font-black text-[#F5F5F5] font-serif">
                        Reg-X Lucky Discount Spin
                      </h4>
                    </div>
                    <span className="text-[10px] uppercase font-bold px-2.5 py-0.5 rounded-full bg-[#D4AF37]/15 border border-[#D4AF37]/30 text-[#F5D77F]">
                      1 Spin Allowed
                    </span>
                  </div>

                  <p className="text-xs text-[#A3A3A3] leading-relaxed">
                    Spin the wheel below to unlock up to <strong>100% scholarship discount</strong> on this course. Your result is generated securely on the server and permanently saved to your application.
                  </p>

                  <SpinWheel
                    courseId={course.id}
                    courseTitle={course.title}
                    courseFee={course.fee}
                    spinOptions={course.spin_options}
                    existingSpin={currentSpin}
                    onSpinRequest={handleSpinRequest}
                    onSpinSuccess={handleSpinSuccess}
                  />
                </div>
              )}

              {/* Student Information Form Fields */}
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-white/10 pb-2">
                  <h4 className="text-xs font-bold text-[#D4AF37] uppercase tracking-wider font-serif">
                    Student Registration Information
                  </h4>
                  <span className="text-[11px] text-[#737373] font-medium">All fields required</span>
                </div>

                {error && (
                  <div className="p-3.5 rounded-xl bg-rose-950/60 border border-rose-800/60 text-rose-300 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Full Name */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-[#D4D4D4] flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-[#D4AF37]" />
                      <span>Full Name *</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.full_name}
                      onChange={e => handleInputChange('full_name', e.target.value)}
                      placeholder="e.g. Sarah Rahman"
                      className="w-full px-3.5 py-2.5 rounded-xl neo-inset text-xs font-semibold text-[#F5F5F5] placeholder-[#525252] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                    />
                  </div>

                  {/* Email */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-[#D4D4D4] flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-[#D4AF37]" />
                      <span>Email Address *</span>
                    </label>
                    <input
                      type="email"
                      required
                      value={formData.email}
                      onChange={e => handleInputChange('email', e.target.value)}
                      placeholder="e.g. student@regx.edu"
                      className="w-full px-3.5 py-2.5 rounded-xl neo-inset text-xs font-semibold text-[#F5F5F5] placeholder-[#525252] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                    />
                  </div>

                  {/* University */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-[#D4D4D4] flex items-center gap-1.5">
                      <Building className="w-3.5 h-3.5 text-[#D4AF37]" />
                      <span>University / Institute *</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.university}
                      onChange={e => handleInputChange('university', e.target.value)}
                      placeholder="e.g. University of Dhaka"
                      className="w-full px-3.5 py-2.5 rounded-xl neo-inset text-xs font-semibold text-[#F5F5F5] placeholder-[#525252] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                    />
                  </div>

                  {/* Department */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-[#D4D4D4] flex items-center gap-1.5">
                      <GraduationCap className="w-3.5 h-3.5 text-[#D4AF37]" />
                      <span>Department / Major *</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.department}
                      onChange={e => handleInputChange('department', e.target.value)}
                      placeholder="e.g. Computer Science"
                      className="w-full px-3.5 py-2.5 rounded-xl neo-inset text-xs font-semibold text-[#F5F5F5] placeholder-[#525252] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                    />
                  </div>

                  {/* Batch */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-[#D4D4D4] flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#D4AF37]" />
                      <span>Batch / Year</span>
                    </label>
                    <input
                      type="text"
                      value={formData.batch}
                      onChange={e => handleInputChange('batch', e.target.value)}
                      placeholder="e.g. 2024"
                      className="w-full px-3.5 py-2.5 rounded-xl neo-inset text-xs font-semibold text-[#F5F5F5] placeholder-[#525252] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                    />
                  </div>

                  {/* Student ID */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-[#D4D4D4] flex items-center gap-1.5">
                      <GraduationCap className="w-3.5 h-3.5 text-[#D4AF37]" />
                      <span>Student ID *</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.student_id}
                      onChange={e => handleInputChange('student_id', e.target.value)}
                      placeholder="e.g. DU-CSE-2024-89"
                      className="w-full px-3.5 py-2.5 rounded-xl neo-inset text-xs font-semibold text-[#F5F5F5] placeholder-[#525252] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                    />
                  </div>

                  {/* Phone Number */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-[#D4D4D4] flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-[#D4AF37]" />
                      <span>Phone Number *</span>
                    </label>
                    <input
                      type="tel"
                      required
                      value={formData.phone}
                      onChange={e => handleInputChange('phone', e.target.value)}
                      placeholder="e.g. +8801712345678"
                      className="w-full px-3.5 py-2.5 rounded-xl neo-inset text-xs font-semibold text-[#F5F5F5] placeholder-[#525252] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                    />
                  </div>

                  {/* WhatsApp Number */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-[#D4D4D4] flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-emerald-400" />
                      <span>WhatsApp Number</span>
                    </label>
                    <input
                      type="tel"
                      value={formData.whatsapp_number}
                      onChange={e => handleInputChange('whatsapp_number', e.target.value)}
                      placeholder="e.g. 8801712345678"
                      className="w-full px-3.5 py-2.5 rounded-xl neo-inset text-xs font-semibold text-[#F5F5F5] placeholder-[#525252] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                    />
                  </div>
                </div>
              </div>

              {/* Pricing Summary */}
              <div className="p-4 rounded-2xl neo-surface border border-white/5 space-y-2">
                <div className="flex justify-between text-xs text-[#A3A3A3]">
                  <span>Original Course Fee:</span>
                  <span className="font-semibold text-[#F5F5F5]">৳{course.fee} BDT</span>
                </div>
                <div className="flex justify-between text-xs text-[#A3A3A3]">
                  <span>Spin Discount Applied:</span>
                  <span className="font-bold text-[#F5D77F]">
                    {currentSpin ? `${currentSpin.discount_label} (${currentSpin.discount_percentage}%)` : 'None / 0%'}
                  </span>
                </div>
                <div className="border-t border-white/10 pt-2 flex justify-between text-sm font-extrabold text-[#F5F5F5]">
                  <span>Final Payable Amount:</span>
                  <span className="text-emerald-400 font-black text-base font-serif">
                    ৳{calculateFinalFee()} BDT
                  </span>
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="py-3 px-5 rounded-2xl neo-btn text-xs font-bold text-[#E5E5E5] hover:text-[#D4AF37]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="py-3 px-7 rounded-2xl neo-btn-primary text-xs font-extrabold flex items-center gap-2 disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Submitting...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>Submit Application</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
