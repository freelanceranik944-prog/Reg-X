import React, { useState, useEffect, useCallback } from 'react';
import { AuthProvider, useAuth } from './lib/authContext';
import { api } from './lib/api';
import { Course, Application, User, AdminStats, SpinResult } from './types';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { CourseCard } from './components/CourseCard';
import { CourseDetailsModal } from './components/CourseDetailsModal';
import { CourseApplicationModal } from './components/CourseApplicationModal';
import { AuthModal } from './components/AuthModal';
import { UserDashboard } from './components/UserDashboard';
import { AdminDashboard } from './components/AdminDashboard';
import { ToastContainer } from './components/Toast';
import { AboutDeveloper } from './components/AboutDeveloper';
import {
  BookOpen,
  Sparkles,
  Search,
  CheckCircle2,
  Shield,
  Layers,
  ArrowRight,
  RefreshCw,
  Trophy,
  Users,
} from 'lucide-react';

const MainApp: React.FC = () => {
  const { user, isAdmin, isUser, loading: authLoading, showToast } = useAuth();

  // Navigation View: 'courses' | 'user-dashboard' | 'my-applications' | 'profile' | 'admin'
  const [currentView, setCurrentView] = useState<string>('courses');

  // Core Data
  const [courses, setCourses] = useState<Course[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [adminUsers, setAdminUsers] = useState<(User & { application_count: number; spin_count: number })[]>([]);
  const [adminStats, setAdminStats] = useState<AdminStats | null>(null);
  const [userSpins, setUserSpins] = useState<Record<string, SpinResult>>({});

  // Loading States
  const [loadingData, setLoadingData] = useState<boolean>(true);
  const [catalogSearch, setCatalogSearch] = useState<string>('');

  // Modals
  const [selectedCourseForDetails, setSelectedCourseForDetails] = useState<Course | null>(null);
  const [selectedCourseForApply, setSelectedCourseForApply] = useState<Course | null>(null);
  const [authModal, setAuthModal] = useState<{ isOpen: boolean; mode: 'login' | 'register' }>({
    isOpen: false,
    mode: 'login',
  });

  // Sync initial view when role changes
  useEffect(() => {
    if (isAdmin) {
      setCurrentView('admin');
    } else if (isUser) {
      setCurrentView('user-dashboard');
    } else {
      setCurrentView('courses');
    }
  }, [isAdmin, isUser]);

  // Load all application data
  const loadData = useCallback(async () => {
    try {
      // 1. Load Courses
      const coursesRes = await api.getCourses();
      setCourses(coursesRes.courses || []);

      // 2. If user is authenticated normal user, load my applications
      if (user && user.role === 'user') {
        const myApps = await api.getMyApplications();
        setApplications(myApps.applications || []);

        // Fetch user spins per course
        const spinsMap: Record<string, SpinResult> = {};
        for (const course of coursesRes.courses) {
          try {
            const detail = await api.getCourse(course.id);
            if (detail.userSpin) {
              spinsMap[course.id] = detail.userSpin;
            }
          } catch {
            // ignore
          }
        }
        setUserSpins(spinsMap);
      }

      // 3. If user is Admin, load all users, all applications, and stats
      if (user && user.role === 'admin' && user.email === 'briu@cc.com') {
        const [statsRes, appsRes, usersRes] = await Promise.all([
          api.getAdminStats(),
          api.getAdminApplications(),
          api.getAdminUsers(),
        ]);
        setAdminStats(statsRes);
        setApplications(appsRes.applications || []);
        setAdminUsers(usersRes.users || []);
      }
    } catch (err) {
      console.error('Error fetching platform data:', err);
    } finally {
      setLoadingData(false);
    }
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // ==========================================
  // Real-Time Server-Sent Events (SSE) Listener
  // ==========================================
  useEffect(() => {
    let eventSource: EventSource | null = null;
    try {
      eventSource = new EventSource('/api/realtime/stream');

      eventSource.addEventListener('connected', () => {
        // SSE connected
      });

      eventSource.addEventListener('course_created', (e: any) => {
        try {
          const newCourse = JSON.parse(e.data);
          setCourses(prev => [newCourse, ...(prev || []).filter(c => c.id !== newCourse.id)]);
          showToast(`New course published: "${newCourse.title}"`, 'info');
        } catch {}
      });

      eventSource.addEventListener('course_updated', (e: any) => {
        try {
          const updatedCourse = JSON.parse(e.data);
          setCourses(prev => prev.map(c => (c.id === updatedCourse.id ? updatedCourse : c)));
        } catch {}
      });

      eventSource.addEventListener('course_deleted', (e: any) => {
        try {
          const data = JSON.parse(e.data);
          setCourses(prev => (prev || []).filter(c => c.id !== data.id));
        } catch {}
      });

      eventSource.addEventListener('application_created', (e: any) => {
        try {
          const newApp = JSON.parse(e.data);
          setApplications(prev => [newApp, ...(prev || []).filter(a => a.id !== newApp.id)]);
          // Refresh admin stats if admin
          if (user?.role === 'admin') {
            api.getAdminStats().then(setAdminStats).catch(() => {});
            showToast(`New application received for "${newApp.course_title}"!`, 'success');
          }
        } catch {}
      });

      eventSource.addEventListener('user_created', () => {
        if (user?.role === 'admin') {
          api.getAdminUsers().then(res => setAdminUsers(res.users)).catch(() => {});
          api.getAdminStats().then(setAdminStats).catch(() => {});
        }
      });

      eventSource.addEventListener('user_deleted', () => {
        if (user?.role === 'admin') {
          api.getAdminUsers().then(res => setAdminUsers(res.users)).catch(() => {});
          api.getAdminStats().then(setAdminStats).catch(() => {});
        }
      });
    } catch (err) {
      console.warn('Realtime SSE stream unavailable:', err);
    }

    return () => {
      if (eventSource) {
        eventSource.close();
      }
    };
  }, [user, showToast]);

  // Filter published courses for public / user view
  const filteredCatalog = courses.filter(c => {
    const isPub = isAdmin ? true : c.status === 'published';
    const matchSearch =
      c.title.toLowerCase().includes(catalogSearch.toLowerCase()) ||
      c.publisher_name.toLowerCase().includes(catalogSearch.toLowerCase()) ||
      c.short_description.toLowerCase().includes(catalogSearch.toLowerCase());
    return isPub && matchSearch;
  });

  const handleApplyClick = (course: Course) => {
    if (!user) {
      setAuthModal({ isOpen: true, mode: 'login' });
      return;
    }
    if (isAdmin) {
      showToast('Admin accounts manage courses rather than applying as students.', 'info');
      return;
    }
    setSelectedCourseForApply(course);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0A0A0A] text-[#F5F5F5] antialiased selection:bg-[#D4AF37] selection:text-black">
      {/* Navigation Bar */}
      <Navbar
        currentView={currentView}
        setCurrentView={setCurrentView}
        openAuthModal={(mode) => setAuthModal({ isOpen: true, mode })}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* ========================================================= */}
        {/* VIEW: ADMIN PANEL */}
        {/* ========================================================= */}
        {currentView === 'admin' && isAdmin && (
          <AdminDashboard
            stats={adminStats}
            courses={courses}
            applications={applications}
            users={adminUsers}
            onRefreshData={loadData}
            onViewCourseDetails={setSelectedCourseForDetails}
          />
        )}

        {/* ========================================================= */}
        {/* VIEW: USER DASHBOARD / MY APPLICATIONS / PROFILE */}
        {/* ========================================================= */}
        {isUser && ['user-dashboard', 'my-applications', 'profile'].includes(currentView) && (
          <UserDashboard
            activeTab={
              currentView === 'my-applications'
                ? 'applications'
                : currentView === 'profile'
                ? 'profile'
                : 'courses'
            }
            setActiveTab={(tab) => {
              if (tab === 'courses') setCurrentView('user-dashboard');
              else if (tab === 'applications') setCurrentView('my-applications');
              else if (tab === 'profile') setCurrentView('profile');
              else setCurrentView('user-dashboard');
            }}
            courses={courses}
            applications={applications}
            userSpins={userSpins}
            onViewCourseDetails={setSelectedCourseForDetails}
            onApplyCourse={handleApplyClick}
          />
        )}

        {/* ========================================================= */}
        {/* VIEW: AVAILABLE COURSES CATALOG */}
        {/* ========================================================= */}
        {currentView === 'courses' && (
          <div className="space-y-8">
            {/* Hero Banner with Sophisticated Dark Accent */}
            <div className="p-6 sm:p-10 rounded-3xl neo-surface border border-[#D4AF37]/20 relative overflow-hidden space-y-4">
              <div className="absolute -right-16 -top-16 w-64 h-64 bg-[#D4AF37]/5 rounded-full blur-3xl pointer-events-none" />
              <div className="max-w-2xl space-y-3 relative z-10">
                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#D4AF37]/15 text-[#F5D77F] border border-[#D4AF37]/30 flex items-center gap-1.5 shadow-sm">
                    <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span>Skill Development Registration Platform</span>
                  </span>
                </div>
                <h1 className="text-2xl sm:text-4xl font-extrabold text-[#F5F5F5] tracking-tight leading-tight">
                  Accelerate Your Career with Industry-Led Masterclasses
                </h1>
                <p className="text-xs sm:text-sm text-[#A3A3A3] leading-relaxed">
                  Join verified professional courses with live project mentorship. Spin the lucky wheel for up to <strong className="text-[#F5D77F]">100% scholarship discounts</strong> on every course.
                </p>

                {/* Quick Action Buttons for Visitors */}
                {!user && (
                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <button
                      onClick={() => setAuthModal({ isOpen: true, mode: 'register' })}
                      className="py-3 px-6 rounded-2xl neo-btn-primary font-extrabold text-xs flex items-center gap-2 shadow-md"
                    >
                      <span>Create Free Student Account</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setAuthModal({ isOpen: true, mode: 'login' })}
                      className="py-3 px-6 rounded-2xl neo-btn font-bold text-xs text-[#E5E5E5] hover:text-[#D4AF37]"
                    >
                      Login to Existing Account
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Search and Filters */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-[#737373] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={catalogSearch}
                  onChange={e => setCatalogSearch(e.target.value)}
                  placeholder="Search courses, skills, or instructors..."
                  className="w-full pl-10 pr-4 py-3 rounded-2xl neo-inset text-xs font-semibold text-[#F5F5F5] placeholder-[#737373] focus:outline-none focus:border-[#D4AF37]/50 focus:ring-2 focus:ring-[#D4AF37]/20"
                />
              </div>

              <div className="flex items-center gap-2 text-xs text-[#A3A3A3] font-semibold">
                <span className="px-3 py-2 rounded-xl neo-surface-sm border border-white/5">
                  Showing <strong className="text-[#F5F5F5]">{filteredCatalog.length}</strong> available courses
                </span>
                <button
                  onClick={loadData}
                  className="p-2.5 rounded-xl neo-btn text-[#A3A3A3] hover:text-[#D4AF37]"
                  title="Refresh catalog"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Courses Grid */}
            {filteredCatalog.length === 0 ? (
              <div className="p-12 text-center neo-surface rounded-3xl space-y-3 border border-white/10">
                <BookOpen className="w-12 h-12 text-[#737373] mx-auto" />
                <h3 className="text-base font-bold text-[#E5E5E5]">No courses match your query</h3>
                <p className="text-xs text-[#737373]">Try searching for different keywords or clear your search input.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredCatalog.map(course => {
                  const userSpin = userSpins[course.id] || null;
                  const userApp = applications.find(a => a.course_id === course.id) || null;
                  return (
                    <CourseCard
                      key={course.id}
                      course={course}
                      userSpin={userSpin}
                      userApplication={userApp}
                      onViewDetails={setSelectedCourseForDetails}
                      onApply={handleApplyClick}
                      isAdmin={isAdmin}
                    />
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ========================================================= */}
        {/* VIEW: ABOUT DEVELOPER */}
        {/* ========================================================= */}
        {currentView === 'about-developer' && (
          <AboutDeveloper setCurrentView={setCurrentView} />
        )}
      </main>

      {/* Footer */}
      <Footer setCurrentView={setCurrentView} />

      {/* ========================================================= */}
      {/* MODALS */}
      {/* ========================================================= */}

      {/* 1. Course Details Modal */}
      {selectedCourseForDetails && (
        <CourseDetailsModal
          course={selectedCourseForDetails}
          userSpin={userSpins[selectedCourseForDetails.id] || null}
          userApplication={applications.find(a => a.course_id === selectedCourseForDetails.id) || null}
          onClose={() => setSelectedCourseForDetails(null)}
          onApply={handleApplyClick}
          openAuthModal={(mode) => setAuthModal({ isOpen: true, mode })}
        />
      )}

      {/* 2. Course Application & Lucky Spin Modal */}
      {selectedCourseForApply && (
        <CourseApplicationModal
          course={selectedCourseForApply}
          initialSpin={userSpins[selectedCourseForApply.id] || null}
          existingApplication={applications.find(a => a.course_id === selectedCourseForApply.id) || null}
          onClose={() => setSelectedCourseForApply(null)}
          onApplicationSuccess={(newApp) => {
            setApplications(prev => [newApp, ...prev]);
            loadData();
          }}
        />
      )}

      {/* 3. Authentication Modal (Single Login & Registration) */}
      <AuthModal
        isOpen={authModal.isOpen}
        initialMode={authModal.mode}
        onClose={() => setAuthModal({ isOpen: false, mode: 'login' })}
      />

      {/* Toast Notification Container */}
      <ToastContainer />
    </div>
  );
};

export function App() {
  return (
    <AuthProvider>
      <MainApp />
    </AuthProvider>
  );
}

export default App;
