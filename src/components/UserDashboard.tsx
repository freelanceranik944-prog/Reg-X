import React, { useState } from 'react';
import { Course, Application, SpinResult } from '../types';
import { useAuth } from '../lib/authContext';
import { CourseCard } from './CourseCard';
import {
  BookOpen,
  Sparkles,
  UserCheck,
  Building,
  GraduationCap,
  Phone,
  Mail,
  Calendar,
  Clock,
  MessageCircle,
  ExternalLink,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Trophy,
} from 'lucide-react';

interface UserDashboardProps {
  activeTab: 'overview' | 'courses' | 'applications' | 'profile';
  setActiveTab: (tab: 'overview' | 'courses' | 'applications' | 'profile') => void;
  courses: Course[];
  applications: Application[];
  userSpins: Record<string, SpinResult>;
  onViewCourseDetails: (course: Course) => void;
  onApplyCourse: (course: Course) => void;
}

export const UserDashboard: React.FC<UserDashboardProps> = ({
  activeTab,
  setActiveTab,
  courses,
  applications,
  userSpins,
  onViewCourseDetails,
  onApplyCourse,
}) => {
  const { user, updateProfile, showToast } = useAuth();

  // Profile Form state
  const [profileForm, setProfileForm] = useState({
    full_name: user?.full_name || '',
    phone: user?.phone || '',
    whatsapp_number: user?.whatsapp_number || '',
    university: user?.university || '',
    department: user?.department || '',
    batch: user?.batch || '',
    student_id: user?.student_id || '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await updateProfile(profileForm);
    } catch {
      showToast('Failed to update profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  // Published Courses only
  const publishedCourses = courses.filter(c => c.status === 'published');

  // Stats calculation
  const totalApplied = applications.length;
  const spinsWon = (Object.values(userSpins) as SpinResult[]).filter(s => s && s.discount_percentage > 0);
  const totalSavings = applications.reduce((sum, app) => {
    return sum + Math.max(0, app.course_fee - app.final_payable_amount);
  }, 0);

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="p-6 sm:p-8 rounded-3xl neo-surface relative overflow-hidden border border-[#D4AF37]/30">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#D4AF37]/15 text-[#F5D77F] border border-[#D4AF37]/30">
                Student Portal
              </span>
              <span className="text-xs text-[#A3A3A3] font-medium">
                {user?.university ? `${user.university} (${user?.department || 'Student'})` : 'Reg-X Skill Learner'}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#F5F5F5] font-serif tracking-tight">
              Welcome, {user?.full_name}!
            </h1>
            <p className="text-xs sm:text-sm text-[#A3A3A3] max-w-xl">
              Explore industry-standard professional skill development courses, spin for exclusive scholarships, and track your active enrollments.
            </p>
          </div>

          {/* Quick Metrics */}
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3 shrink-0">
            <div className="p-3 rounded-2xl neo-inset-sm text-center border border-white/5">
              <div className="text-[10px] uppercase font-bold text-[#737373]">Available</div>
              <div className="text-lg sm:text-xl font-black text-[#F5D77F] font-serif">{publishedCourses.length}</div>
            </div>
            <div className="p-3 rounded-2xl neo-inset-sm text-center border border-white/5">
              <div className="text-[10px] uppercase font-bold text-[#737373]">Applied</div>
              <div className="text-lg sm:text-xl font-black text-emerald-400 font-serif">{totalApplied}</div>
            </div>
            <div className="p-3 rounded-2xl neo-inset-sm text-center border border-white/5">
              <div className="text-[10px] uppercase font-bold text-[#737373]">Saved</div>
              <div className="text-sm sm:text-base font-black text-[#D4AF37] font-serif">৳{totalSavings}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 rounded-2xl neo-inset border border-white/5">
        <button
          onClick={() => setActiveTab('courses')}
          className={`py-2 px-4 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeTab === 'courses' ? 'neo-btn-primary shadow-sm' : 'text-[#A3A3A3] hover:text-[#D4AF37]'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>Available Courses ({publishedCourses.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('applications')}
          className={`py-2 px-4 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeTab === 'applications' ? 'neo-btn-primary shadow-sm' : 'text-[#A3A3A3] hover:text-[#D4AF37]'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>My Applications ({applications.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('profile')}
          className={`py-2 px-4 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeTab === 'profile' ? 'neo-btn-primary shadow-sm' : 'text-[#A3A3A3] hover:text-[#D4AF37]'
          }`}
        >
          <UserCheck className="w-3.5 h-3.5" />
          <span>My Academic Profile</span>
        </button>
      </div>

      {/* TAB 1: AVAILABLE COURSES */}
      {activeTab === 'courses' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-[#F5F5F5] font-serif">
              Published Skill Development Courses
            </h2>
            <span className="text-xs text-[#737373] font-medium">
              Showing {publishedCourses.length} active courses
            </span>
          </div>

          {publishedCourses.length === 0 ? (
            <div className="p-12 text-center neo-surface border border-white/10 rounded-3xl space-y-3">
              <BookOpen className="w-12 h-12 text-[#525252] mx-auto" />
              <h3 className="text-base font-bold text-[#D4D4D4] font-serif">No courses available yet</h3>
              <p className="text-xs text-[#737373]">Check back soon as instructors publish new cohorts.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {publishedCourses.map(course => {
                const userSpin = userSpins[course.id] || null;
                const userApp = applications.find(a => a.course_id === course.id) || null;
                return (
                  <CourseCard
                    key={course.id}
                    course={course}
                    userSpin={userSpin}
                    userApplication={userApp}
                    onViewDetails={onViewCourseDetails}
                    onApply={onApplyCourse}
                  />
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: MY APPLICATIONS */}
      {activeTab === 'applications' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-[#F5F5F5] font-serif">
              My Submitted Course Applications
            </h2>
            <span className="text-xs text-[#737373] font-medium">
              {applications.length} submitted
            </span>
          </div>

          {applications.length === 0 ? (
            <div className="p-12 text-center neo-surface border border-white/10 rounded-3xl space-y-4">
              <Sparkles className="w-12 h-12 text-[#525252] mx-auto" />
              <div className="space-y-1">
                <h3 className="text-base font-bold text-[#D4D4D4] font-serif">No applications yet</h3>
                <p className="text-xs text-[#737373] max-w-sm mx-auto">
                  You have not applied for any course yet. Browse our catalog and take your lucky discount spin!
                </p>
              </div>
              <button
                onClick={() => setActiveTab('courses')}
                className="py-2.5 px-6 rounded-2xl neo-btn-primary text-xs font-bold"
              >
                Browse Courses
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {applications.map(app => {
                const cleanPhone = (app.publisher_whatsapp || '').replace(/[^0-9]/g, '');
                const waLink = cleanPhone ? `https://wa.me/${cleanPhone}` : null;
                const mailLink = app.publisher_email ? `mailto:${app.publisher_email}` : null;

                return (
                  <div
                    key={app.id}
                    className="p-5 sm:p-6 rounded-3xl neo-surface border border-white/10 space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-3">
                      <div>
                        <span className="text-[11px] font-bold text-[#D4AF37] uppercase tracking-wider font-serif">
                          Course Application #{app.id.slice(-6)}
                        </span>
                        <h3 className="text-base sm:text-lg font-bold text-[#F5F5F5] font-serif break-word-safe">
                          {app.course_title}
                        </h3>
                        <p className="text-xs text-[#737373]">
                          Instructor: <strong className="text-[#E5E5E5]">{app.publisher_name}</strong>
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className={`px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider ${
                          app.status === 'approved' || app.status === 'enrolled'
                            ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-800/60'
                            : 'bg-amber-950/80 text-amber-300 border border-amber-800/60'
                        }`}>
                          {app.status}
                        </span>
                      </div>
                    </div>

                    {/* Breakdown details */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                      <div className="p-3 rounded-xl neo-inset-sm border border-white/5">
                        <div className="text-[10px] text-[#737373] font-semibold">Regular Fee</div>
                        <div className="font-bold text-[#E5E5E5] font-serif">৳{app.course_fee} BDT</div>
                      </div>

                      <div className="p-3 rounded-xl neo-inset-sm border border-white/5">
                        <div className="text-[10px] text-[#737373] font-semibold">Discount Won</div>
                        <div className="font-extrabold text-[#F5D77F] flex items-center gap-1">
                          <Trophy className="w-3.5 h-3.5 text-[#D4AF37]" />
                          <span>{app.discount_label} ({app.discount_percentage}%)</span>
                        </div>
                      </div>

                      <div className="p-3 rounded-xl neo-inset-sm border border-white/5">
                        <div className="text-[10px] text-[#737373] font-semibold">Final Payable Fee</div>
                        <div className="font-black text-emerald-400 text-sm font-serif">৳{app.final_payable_amount} BDT</div>
                      </div>

                      <div className="p-3 rounded-xl neo-inset-sm border border-white/5">
                        <div className="text-[10px] text-[#737373] font-semibold">Submitted On</div>
                        <div className="font-bold text-[#E5E5E5]">
                          {new Date(app.applied_at || app.created_at).toLocaleDateString()}
                        </div>
                      </div>
                    </div>

                    {/* Publisher Action CTAs */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                      <div className="text-xs text-[#737373] flex items-center gap-1.5">
                        <UserCheck className="w-4 h-4 text-emerald-400" />
                        <span>Registered as: <strong className="text-[#F5F5F5]">{app.full_name}</strong> ({app.student_id})</span>
                      </div>

                      <div className="flex items-center gap-2">
                        {mailLink && (
                          <a
                            href={mailLink}
                            className="py-2 px-3 rounded-xl neo-btn text-xs font-bold text-[#E5E5E5] hover:text-[#D4AF37] flex items-center gap-1.5"
                          >
                            <Mail className="w-3.5 h-3.5 text-[#D4AF37]" />
                            <span>Email Instructor</span>
                          </a>
                        )}
                        {waLink && (
                          <a
                            href={waLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="py-2 px-3 rounded-xl neo-btn text-xs font-bold text-emerald-400 hover:bg-emerald-950/40 flex items-center gap-1.5"
                          >
                            <MessageCircle className="w-3.5 h-3.5 text-emerald-400" />
                            <span>WhatsApp</span>
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: MY ACADEMIC PROFILE */}
      {activeTab === 'profile' && (
        <div className="max-w-2xl mx-auto space-y-6">
          <div className="p-6 sm:p-8 rounded-3xl neo-surface border border-[#D4AF37]/30 space-y-6">
            <div>
              <h2 className="text-lg font-extrabold text-[#F5F5F5] font-serif">
                Academic & Contact Profile
              </h2>
              <p className="text-xs text-[#737373]">
                Keep your student details up to date. These details are automatically filled when you apply for courses.
              </p>
            </div>

            <form onSubmit={handleProfileSave} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-[#D4D4D4]">Full Name</label>
                <input
                  type="text"
                  required
                  value={profileForm.full_name}
                  onChange={e => setProfileForm({ ...profileForm, full_name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl neo-inset text-xs font-semibold text-[#F5F5F5] placeholder-[#525252] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-[#D4D4D4]">Phone Number</label>
                  <input
                    type="tel"
                    value={profileForm.phone}
                    onChange={e => setProfileForm({ ...profileForm, phone: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl neo-inset text-xs font-semibold text-[#F5F5F5] placeholder-[#525252] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-[#D4D4D4]">WhatsApp Number</label>
                  <input
                    type="tel"
                    value={profileForm.whatsapp_number}
                    onChange={e => setProfileForm({ ...profileForm, whatsapp_number: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl neo-inset text-xs font-semibold text-[#F5F5F5] placeholder-[#525252] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-[#D4D4D4]">University / Institution</label>
                  <input
                    type="text"
                    value={profileForm.university}
                    onChange={e => setProfileForm({ ...profileForm, university: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl neo-inset text-xs font-semibold text-[#F5F5F5] placeholder-[#525252] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-[#D4D4D4]">Department</label>
                  <input
                    type="text"
                    value={profileForm.department}
                    onChange={e => setProfileForm({ ...profileForm, department: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl neo-inset text-xs font-semibold text-[#F5F5F5] placeholder-[#525252] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-[#D4D4D4]">Batch / Graduation Year</label>
                  <input
                    type="text"
                    value={profileForm.batch}
                    onChange={e => setProfileForm({ ...profileForm, batch: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl neo-inset text-xs font-semibold text-[#F5F5F5] placeholder-[#525252] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-[#D4D4D4]">Student ID</label>
                  <input
                    type="text"
                    value={profileForm.student_id}
                    onChange={e => setProfileForm({ ...profileForm, student_id: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl neo-inset text-xs font-semibold text-[#F5F5F5] placeholder-[#525252] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="py-3 px-8 rounded-2xl neo-btn-primary font-bold text-xs flex items-center gap-2"
                >
                  {savingProfile ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Saving Profile...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Save Changes</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
