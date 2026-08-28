import React, { useState, useMemo } from 'react';
import { Course, Application, User, AdminStats, SpinOption } from '../types';
import { api } from '../lib/api';
import { useAuth } from '../lib/authContext';
import {
  Shield,
  Users,
  BookOpen,
  FileSpreadsheet,
  Plus,
  Trash2,
  Edit,
  Download,
  Search,
  CheckCircle,
  XCircle,
  Eye,
  Sparkles,
  Trophy,
  Filter,
  DollarSign,
  Layers,
  AlertTriangle,
  Radio,
  CheckCircle2,
  Clock,
  Loader2,
  X,
} from 'lucide-react';

interface AdminDashboardProps {
  stats: AdminStats | null;
  courses: Course[];
  applications: Application[];
  users: (User & { application_count: number; spin_count: number })[];
  onRefreshData: () => void;
  onViewCourseDetails: (course: Course) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  stats,
  courses,
  applications,
  users,
  onRefreshData,
  onViewCourseDetails,
}) => {
  const { showToast } = useAuth();

  const [activeTab, setActiveTab] = useState<'overview' | 'courses' | 'users' | 'applications'>('overview');

  // Modals state
  const [isCourseModalOpen, setIsCourseModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [selectedApplication, setSelectedApplication] = useState<Application | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{ type: 'course' | 'user'; id: string; name: string } | null>(null);

  // Search & Filters
  const [userSearch, setUserSearch] = useState('');
  const [appSearch, setAppSearch] = useState('');
  const [appCourseFilter, setAppCourseFilter] = useState('all');
  const [appDiscountFilter, setAppDiscountFilter] = useState('all');
  const [courseSearch, setCourseSearch] = useState('');

  // -------------------------------------------------------------
  // Course Form State with Advanced Probability Validation
  // -------------------------------------------------------------
  const [courseForm, setCourseForm] = useState<{
    title: string;
    publisher_name: string;
    publisher_email: string;
    publisher_whatsapp: string;
    hero_image_url: string;
    short_description: string;
    description: string;
    fee: number;
    duration: string;
    schedule: string;
    eligibility: string;
    benefitsStr: string;
    status: 'draft' | 'published' | 'unpublished';
    discount_spin_enabled: boolean;
    advanced_spin_enabled: boolean;
    spin_options: SpinOption[];
  }>({
    title: '',
    publisher_name: '',
    publisher_email: 'trainers@regx.academy',
    publisher_whatsapp: '8801700112233',
    hero_image_url: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1200&q=80',
    short_description: '',
    description: '',
    fee: 10000,
    duration: '8 Weeks',
    schedule: 'Sat & Wed 8:00 PM',
    eligibility: 'Basic computer literacy',
    benefitsStr: 'Live interactive classes\nCapstone project certificate\nJob interview mentorship',
    status: 'published',
    discount_spin_enabled: true,
    advanced_spin_enabled: false,
    spin_options: [
      { id: '1', label: '100% Discount', discount_percentage: 100, probability: 5, color: '#3b82f6' },
      { id: '2', label: '90% Discount', discount_percentage: 90, probability: 10, color: '#60a5fa' },
      { id: '3', label: '75% Discount', discount_percentage: 75, probability: 15, color: '#93c5fd' },
      { id: '4', label: '50% Discount', discount_percentage: 50, probability: 25, color: '#2563eb' },
      { id: '5', label: '25% Discount', discount_percentage: 25, probability: 30, color: '#1d4ed8' },
      { id: '6', label: 'Better Luck Next Time', discount_percentage: 0, probability: 15, color: '#64748b' },
    ],
  });

  const [courseFormError, setCourseFormError] = useState<string | null>(null);
  const [submittingCourse, setSubmittingCourse] = useState(false);

  // Calculate live probability sum for advanced spin setup
  const currentProbabilitySum = useMemo(() => {
    return courseForm.spin_options.reduce((sum, opt) => sum + (Number(opt.probability) || 0), 0);
  }, [courseForm.spin_options]);

  const openAddCourseModal = () => {
    setEditingCourse(null);
    setCourseForm({
      title: '',
      publisher_name: 'Reg-X Academy',
      publisher_email: 'trainers@regx.academy',
      publisher_whatsapp: '8801700112233',
      hero_image_url: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1200&q=80',
      short_description: '',
      description: '',
      fee: 10000,
      duration: '8 Weeks',
      schedule: 'Sat & Wed 8:00 PM',
      eligibility: 'Open to all students',
      benefitsStr: 'Live interactive classes\nCapstone project certificate\nCareer mentorship',
      status: 'published',
      discount_spin_enabled: true,
      advanced_spin_enabled: false,
      spin_options: [
        { id: '1', label: '100% Discount', discount_percentage: 100, probability: 5, color: '#3b82f6' },
        { id: '2', label: '90% Discount', discount_percentage: 90, probability: 10, color: '#60a5fa' },
        { id: '3', label: '75% Discount', discount_percentage: 75, probability: 15, color: '#93c5fd' },
        { id: '4', label: '50% Discount', discount_percentage: 50, probability: 25, color: '#2563eb' },
        { id: '5', label: '25% Discount', discount_percentage: 25, probability: 30, color: '#1d4ed8' },
        { id: '6', label: 'Better Luck Next Time', discount_percentage: 0, probability: 15, color: '#64748b' },
      ],
    });
    setCourseFormError(null);
    setIsCourseModalOpen(true);
  };

  const openEditCourseModal = (course: Course) => {
    setEditingCourse(course);
    setCourseForm({
      title: course.title,
      publisher_name: course.publisher_name,
      publisher_email: course.publisher_email || '',
      publisher_whatsapp: course.publisher_whatsapp || '',
      hero_image_url: course.hero_image_url || '',
      short_description: course.short_description || '',
      description: course.description || '',
      fee: course.fee,
      duration: course.duration || '8 Weeks',
      schedule: course.schedule || '',
      eligibility: course.eligibility || '',
      benefitsStr: (course.benefits || []).join('\n'),
      status: course.status,
      discount_spin_enabled: course.discount_spin_enabled,
      advanced_spin_enabled: course.advanced_spin_enabled,
      spin_options: course.spin_options && course.spin_options.length > 0 ? course.spin_options : [
        { id: '1', label: '100% Discount', discount_percentage: 100, probability: 5, color: '#3b82f6' },
        { id: '2', label: '90% Discount', discount_percentage: 90, probability: 10, color: '#60a5fa' },
        { id: '3', label: '75% Discount', discount_percentage: 75, probability: 15, color: '#93c5fd' },
        { id: '4', label: '50% Discount', discount_percentage: 50, probability: 25, color: '#2563eb' },
        { id: '5', label: '25% Discount', discount_percentage: 25, probability: 30, color: '#1d4ed8' },
        { id: '6', label: 'Better Luck Next Time', discount_percentage: 0, probability: 15, color: '#64748b' },
      ],
    });
    setCourseFormError(null);
    setIsCourseModalOpen(true);
  };

  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    setCourseFormError(null);

    if (!courseForm.title || !courseForm.publisher_name || courseForm.fee < 0) {
      setCourseFormError('Please enter a valid course title, publisher name, and non-negative fee.');
      return;
    }

    if (courseForm.discount_spin_enabled && courseForm.advanced_spin_enabled) {
      if (Math.round(currentProbabilitySum) !== 100) {
        setCourseFormError(`Total probability must equal exactly 100%. Current sum is ${currentProbabilitySum}%.`);
        return;
      }
    }

    setSubmittingCourse(true);
    try {
      const payload: Partial<Course> = {
        title: courseForm.title,
        publisher_name: courseForm.publisher_name,
        publisher_email: courseForm.publisher_email,
        publisher_whatsapp: courseForm.publisher_whatsapp,
        hero_image_url: courseForm.hero_image_url,
        short_description: courseForm.short_description,
        description: courseForm.description,
        fee: Number(courseForm.fee),
        duration: courseForm.duration,
        schedule: courseForm.schedule,
        eligibility: courseForm.eligibility,
        benefits: courseForm.benefitsStr.split('\n').map(b => b.trim()).filter(b => b.length > 0),
        status: courseForm.status,
        discount_spin_enabled: courseForm.discount_spin_enabled,
        advanced_spin_enabled: courseForm.advanced_spin_enabled,
        spin_options: courseForm.spin_options,
      };

      if (editingCourse) {
        await api.updateCourse(editingCourse.id, payload);
        showToast('Course updated successfully!', 'success');
      } else {
        await api.createCourse(payload);
        showToast('Course created and published successfully!', 'success');
      }

      setIsCourseModalOpen(false);
      onRefreshData();
    } catch (err: any) {
      setCourseFormError(err.message || 'Failed to save course.');
    } finally {
      setSubmittingCourse(false);
    }
  };

  // -------------------------------------------------------------
  // Add User Form State
  // -------------------------------------------------------------
  const [newUserForm, setNewUserForm] = useState({
    full_name: '',
    email: '',
    password: '',
    phone: '',
    whatsapp_number: '',
    university: '',
    department: '',
    batch: '',
    student_id: '',
  });
  const [userFormError, setUserFormError] = useState<string | null>(null);
  const [submittingUser, setSubmittingUser] = useState(false);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setUserFormError(null);

    if (!newUserForm.full_name || !newUserForm.email || !newUserForm.password) {
      setUserFormError('Full Name, Email, and Password are required.');
      return;
    }

    setSubmittingUser(true);
    try {
      await api.createAdminUser(newUserForm);
      showToast('User created successfully in database!', 'success');
      setIsUserModalOpen(false);
      setNewUserForm({
        full_name: '',
        email: '',
        password: '',
        phone: '',
        whatsapp_number: '',
        university: '',
        department: '',
        batch: '',
        student_id: '',
      });
      onRefreshData();
    } catch (err: any) {
      setUserFormError(err.message || 'Failed to create user.');
    } finally {
      setSubmittingUser(false);
    }
  };

  // -------------------------------------------------------------
  // Delete Handler
  // -------------------------------------------------------------
  const handleExecuteDelete = async () => {
    if (!deleteConfirm) return;
    try {
      if (deleteConfirm.type === 'course') {
        await api.deleteCourse(deleteConfirm.id);
        showToast(`Course "${deleteConfirm.name}" deleted.`, 'info');
      } else {
        await api.deleteAdminUser(deleteConfirm.id);
        showToast(`User "${deleteConfirm.name}" and associated records deleted.`, 'info');
      }
      setDeleteConfirm(null);
      onRefreshData();
    } catch (err: any) {
      showToast(err.message || 'Delete operation failed.', 'error');
    }
  };

  // -------------------------------------------------------------
  // Filtered Lists
  // -------------------------------------------------------------
  const filteredUsers = useMemo(() => {
    return users.filter(u => {
      const q = userSearch.toLowerCase();
      return (
        u.full_name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.university && u.university.toLowerCase().includes(q)) ||
        (u.student_id && u.student_id.toLowerCase().includes(q))
      );
    });
  }, [users, userSearch]);

  const filteredApplications = useMemo(() => {
    return applications.filter(a => {
      const q = appSearch.toLowerCase();
      const matchSearch =
        a.full_name.toLowerCase().includes(q) ||
        a.email.toLowerCase().includes(q) ||
        a.course_title.toLowerCase().includes(q) ||
        a.student_id.toLowerCase().includes(q) ||
        a.university.toLowerCase().includes(q);

      const matchCourse = appCourseFilter === 'all' || a.course_id === appCourseFilter;
      const matchDiscount =
        appDiscountFilter === 'all' ||
        (appDiscountFilter === '100' && a.discount_percentage === 100) ||
        (appDiscountFilter === '75+' && a.discount_percentage >= 75) ||
        (appDiscountFilter === '50+' && a.discount_percentage >= 50) ||
        (appDiscountFilter === '0' && a.discount_percentage === 0);

      return matchSearch && matchCourse && matchDiscount;
    });
  }, [applications, appSearch, appCourseFilter, appDiscountFilter]);

  const filteredCourses = useMemo(() => {
    return courses.filter(c => {
      const q = courseSearch.toLowerCase();
      return c.title.toLowerCase().includes(q) || c.publisher_name.toLowerCase().includes(q);
    });
  }, [courses, courseSearch]);

  return (
    <div className="space-y-6">
      {/* Top Header & Realtime Live Status Banner */}
      <div className="p-6 sm:p-8 rounded-3xl neo-surface border border-[#D4AF37]/30 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-[#D4AF37]/15 text-[#F5D77F] border border-[#D4AF37]/30 flex items-center gap-1.5 shadow-sm">
              <Shield className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>Primary Admin Control Panel</span>
            </span>
            <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-950/80 text-emerald-300 border border-emerald-800/60 flex items-center gap-1.5">
              <Radio className="w-3 h-3 text-emerald-400 animate-pulse" />
              <span>Real-Time Sync Active</span>
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#F5F5F5] font-serif tracking-tight">
            Reg-X Administration System
          </h1>
          <p className="text-xs sm:text-sm text-[#A3A3A3]">
            Real-time management for skill development courses, student accounts, prize spin distributions, and applications.
          </p>
        </div>

        {/* Global CSV Download Quick Actions */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <a
            href={api.exportUsersCsvUrl()}
            download="reg-x-users.csv"
            className="py-2.5 px-4 rounded-xl neo-btn text-xs font-bold text-[#E5E5E5] flex items-center gap-1.5 hover:text-[#D4AF37] transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>Export Users CSV</span>
          </a>
          <a
            href={api.exportApplicationsCsvUrl()}
            download="reg-x-course-applications.csv"
            className="py-2.5 px-4 rounded-xl neo-btn-primary text-xs font-bold flex items-center gap-1.5 shadow-sm"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Export Applications CSV</span>
          </a>
        </div>
      </div>

      {/* Overview Metric Cards (6 Neomorphic Cards) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <div className="p-4 rounded-2xl neo-surface border border-white/5 space-y-1">
          <div className="flex items-center justify-between text-[#737373]">
            <span className="text-[11px] font-bold uppercase tracking-wider">Total Users</span>
            <Users className="w-4 h-4 text-[#D4AF37]" />
          </div>
          <div className="text-2xl font-black text-[#F5F5F5] font-serif">{stats?.totalUsers ?? users.length}</div>
          <div className="text-[10px] text-[#737373]">Registered Students</div>
        </div>

        <div className="p-4 rounded-2xl neo-surface border border-white/5 space-y-1">
          <div className="flex items-center justify-between text-[#737373]">
            <span className="text-[11px] font-bold uppercase tracking-wider">Total Courses</span>
            <BookOpen className="w-4 h-4 text-[#D4AF37]" />
          </div>
          <div className="text-2xl font-black text-[#F5F5F5] font-serif">{stats?.totalCourses ?? courses.length}</div>
          <div className="text-[10px] text-[#737373]">{stats?.publishedCourses ?? courses.filter(c => c.status === 'published').length} Published</div>
        </div>

        <div className="p-4 rounded-2xl neo-surface border border-white/5 space-y-1">
          <div className="flex items-center justify-between text-[#737373]">
            <span className="text-[11px] font-bold uppercase tracking-wider">Applications</span>
            <Layers className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-black text-emerald-400 font-serif">{stats?.totalApplications ?? applications.length}</div>
          <div className="text-[10px] text-[#737373]">Applied Students</div>
        </div>

        <div className="p-4 rounded-2xl neo-surface border border-white/5 space-y-1">
          <div className="flex items-center justify-between text-[#737373]">
            <span className="text-[11px] font-bold uppercase tracking-wider">Spins Used</span>
            <Sparkles className="w-4 h-4 text-[#D4AF37]" />
          </div>
          <div className="text-2xl font-black text-[#F5D77F] font-serif">{stats?.totalSpins ?? 0}</div>
          <div className="text-[10px] text-[#737373]">Discount Rolls</div>
        </div>

        <div className="p-4 rounded-2xl neo-surface border border-white/5 space-y-1">
          <div className="flex items-center justify-between text-[#737373]">
            <span className="text-[11px] font-bold uppercase tracking-wider">100% Winners</span>
            <Trophy className="w-4 h-4 text-[#D4AF37]" />
          </div>
          <div className="text-2xl font-black text-[#F5D77F] font-serif">{stats?.total100PercentWinners ?? 0}</div>
          <div className="text-[10px] text-[#737373]">Full Scholarships</div>
        </div>

        <div className="p-4 rounded-2xl neo-surface border border-white/5 space-y-1">
          <div className="flex items-center justify-between text-[#737373]">
            <span className="text-[11px] font-bold uppercase tracking-wider">Total Value</span>
            <DollarSign className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-lg font-black text-[#F5F5F5] font-serif truncate">
            ৳{stats?.totalProjectedRevenue ?? applications.reduce((s, a) => s + a.final_payable_amount, 0)}
          </div>
          <div className="text-[10px] text-[#737373]">Projected Revenue</div>
        </div>
      </div>

      {/* Main Tabs Navigation */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 rounded-2xl neo-inset border border-white/5">
        <button
          onClick={() => setActiveTab('overview')}
          className={`py-2 px-4 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeTab === 'overview' ? 'neo-btn-primary shadow-sm' : 'text-[#A3A3A3] hover:text-[#D4AF37]'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Dashboard Overview</span>
        </button>

        <button
          onClick={() => setActiveTab('courses')}
          className={`py-2 px-4 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeTab === 'courses' ? 'neo-btn-primary shadow-sm' : 'text-[#A3A3A3] hover:text-[#D4AF37]'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>Course Management ({courses.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('users')}
          className={`py-2 px-4 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeTab === 'users' ? 'neo-btn-primary shadow-sm' : 'text-[#A3A3A3] hover:text-[#D4AF37]'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>User Management ({users.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('applications')}
          className={`py-2 px-4 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeTab === 'applications' ? 'neo-btn-primary shadow-sm' : 'text-[#A3A3A3] hover:text-[#D4AF37]'
          }`}
        >
          <FileSpreadsheet className="w-3.5 h-3.5" />
          <span>Applications & Discount Rolls ({applications.length})</span>
        </button>
      </div>

      {/* ========================================================= */}
      {/* TAB 1: OVERVIEW */}
      {/* ========================================================= */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Recent Course Applications */}
            <div className="p-6 rounded-3xl neo-surface border border-white/10 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-[#F5F5F5] font-serif">Recent Course Applications</h3>
                  <p className="text-xs text-[#737373]">Live synchronized application feed</p>
                </div>
                <button
                  onClick={() => setActiveTab('applications')}
                  className="text-xs font-bold text-[#D4AF37] hover:underline"
                >
                  View All ({applications.length})
                </button>
              </div>

              {applications.length === 0 ? (
                <div className="p-8 text-center neo-inset rounded-2xl text-xs text-[#737373]">
                  No applications received yet.
                </div>
              ) : (
                <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
                  {applications.slice(0, 5).map(app => (
                    <div
                      key={app.id}
                      onClick={() => setSelectedApplication(app)}
                      className="p-3.5 rounded-2xl neo-surface-sm hover:border-[#D4AF37]/40 cursor-pointer transition-all flex items-center justify-between gap-3 border border-white/5"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#F5F5F5] truncate">{app.full_name}</div>
                        <div className="text-[11px] text-[#737373] truncate">{app.course_title}</div>
                        <div className="text-[10px] text-[#D4AF37] font-semibold">{app.university}</div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-xs font-extrabold text-emerald-400 font-serif">৳{app.final_payable_amount} BDT</div>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#D4AF37]/15 text-[#F5D77F] border border-[#D4AF37]/30">
                          {app.discount_label}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Active Courses Quick List */}
            <div className="p-6 rounded-3xl neo-surface border border-white/10 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-[#F5F5F5] font-serif">Active Skill Courses</h3>
                  <p className="text-xs text-[#737373]">Course catalog status</p>
                </div>
                <button
                  onClick={openAddCourseModal}
                  className="py-1.5 px-3 rounded-xl neo-btn-primary text-xs font-bold flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>New Course</span>
                </button>
              </div>

              <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
                {courses.map(course => (
                  <div
                    key={course.id}
                    className="p-3.5 rounded-2xl neo-surface-sm flex items-center justify-between gap-3 border border-white/5"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#F5F5F5] truncate">{course.title}</div>
                      <div className="text-[11px] text-[#737373] truncate">
                        By: {course.publisher_name} • ৳{course.fee} BDT
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        course.status === 'published' ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-800/60' : 'bg-[#1F1F1F] text-[#A3A3A3] border border-white/5'
                      }`}>
                        {course.status}
                      </span>
                      <button
                        onClick={() => openEditCourseModal(course)}
                        className="p-1.5 rounded-lg neo-btn text-[#A3A3A3] hover:text-[#D4AF37]"
                        title="Edit Course"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 2: COURSE MANAGEMENT */}
      {/* ========================================================= */}
      {activeTab === 'courses' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#737373] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={courseSearch}
                onChange={e => setCourseSearch(e.target.value)}
                placeholder="Search courses by title or publisher..."
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl neo-inset text-xs font-semibold text-[#F5F5F5] placeholder-[#525252] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
              />
            </div>

            <button
              id="admin-add-course-btn"
              onClick={openAddCourseModal}
              className="py-2.5 px-5 rounded-2xl neo-btn-primary text-xs font-extrabold flex items-center justify-center gap-2 shadow-sm shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Course</span>
            </button>
          </div>

          {/* Courses List - Responsive Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredCourses.map(course => {
              const applicationsCount = applications.filter(a => a.course_id === course.id).length;
              return (
                <div
                  key={course.id}
                  className="rounded-3xl neo-surface border border-white/10 p-5 flex flex-col justify-between space-y-4 transition-all hover:border-[#D4AF37]/40"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                        course.status === 'published' ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-800/60' : 'bg-[#1F1F1F] text-[#A3A3A3] border border-white/5'
                      }`}>
                        {course.status}
                      </span>
                      <span className="text-xs font-extrabold text-[#D4AF37] font-serif">৳{course.fee} BDT</span>
                    </div>

                    <div>
                      <h4 className="text-base font-bold text-[#F5F5F5] font-serif leading-snug break-word-safe">
                        {course.title}
                      </h4>
                      <p className="text-xs text-[#737373] mt-1">Publisher: <strong className="text-[#E5E5E5]">{course.publisher_name}</strong></p>
                    </div>

                    <p className="text-xs text-[#A3A3A3] line-clamp-2 break-word-safe">
                      {course.short_description || course.description}
                    </p>

                    <div className="flex flex-wrap gap-2 text-[11px] text-[#A3A3A3] pt-1">
                      <span className="px-2.5 py-1 rounded-lg neo-inset-sm border border-white/5">
                        {course.discount_spin_enabled ? 'Spin Enabled' : 'Spin Disabled'}
                      </span>
                      <span className="px-2.5 py-1 rounded-lg neo-inset-sm border border-white/5">
                        {applicationsCount} Applied
                      </span>
                      {applicationsCount > 0 && (
                        <a
                          href={api.exportApplicationsCsvUrl(course.id)}
                          className="px-2.5 py-1 rounded-lg neo-btn border border-white/5 flex items-center gap-1 hover:text-[#D4AF37] hover:border-[#D4AF37]/40 transition-colors"
                          title="Download applications for this course as CSV"
                        >
                          <Download className="w-3 h-3 text-[#D4AF37]" />
                          CSV
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="pt-2 border-t border-white/10 grid grid-cols-3 gap-2">
                    <button
                      onClick={() => onViewCourseDetails(course)}
                      className="py-2 px-2 rounded-xl neo-btn text-[11px] font-bold text-[#E5E5E5] hover:text-[#D4AF37] flex items-center justify-center gap-1"
                    >
                      <Eye className="w-3 h-3 text-[#D4AF37]" />
                      <span>View</span>
                    </button>
                    <button
                      onClick={() => openEditCourseModal(course)}
                      className="py-2 px-2 rounded-xl neo-btn text-[11px] font-bold text-[#F5D77F] flex items-center justify-center gap-1"
                    >
                      <Edit className="w-3 h-3 text-[#D4AF37]" />
                      <span>Edit</span>
                    </button>
                    <button
                      onClick={() => setDeleteConfirm({ type: 'course', id: course.id, name: course.title })}
                      className="py-2 px-2 rounded-xl neo-btn text-[11px] font-bold text-rose-400 flex items-center justify-center gap-1 hover:bg-rose-950/40"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 3: USER MANAGEMENT */}
      {/* ========================================================= */}
      {activeTab === 'users' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#737373] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={userSearch}
                onChange={e => setUserSearch(e.target.value)}
                placeholder="Search by name, email, student ID, university..."
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl neo-inset text-xs font-semibold text-[#F5F5F5] placeholder-[#525252] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
              />
            </div>

            <div className="flex items-center gap-2">
              <a
                href={api.exportUsersCsvUrl()}
                download="reg-x-users.csv"
                className="py-2.5 px-4 rounded-2xl neo-btn text-xs font-bold text-[#E5E5E5] hover:text-[#D4AF37] flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>Export CSV</span>
              </a>
              <button
                id="admin-add-user-btn"
                onClick={() => setIsUserModalOpen(true)}
                className="py-2.5 px-5 rounded-2xl neo-btn-primary text-xs font-extrabold flex items-center gap-1.5 shadow-sm"
              >
                <Plus className="w-4 h-4" />
                <span>Add User</span>
              </button>
            </div>
          </div>

          {/* Users Table / Responsive Cards */}
          <div className="rounded-3xl neo-surface border border-white/10 overflow-hidden">
            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#171717] border-b border-white/10 text-[#737373] font-bold uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="p-4">User</th>
                    <th className="p-4">Academic Details</th>
                    <th className="p-4">Contact</th>
                    <th className="p-4">Role</th>
                    <th className="p-4">Applications</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredUsers.map(u => (
                    <tr key={u.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="p-4">
                        <div className="font-bold text-[#F5F5F5] text-sm">{u.full_name}</div>
                        <div className="text-[#737373] text-[11px]">{u.email}</div>
                      </td>
                      <td className="p-4">
                        <div className="font-semibold text-[#E5E5E5]">{u.university || 'N/A'}</div>
                        <div className="text-[#737373] text-[11px]">
                          {u.department || 'N/A'} • {u.student_id ? `ID: ${u.student_id}` : ''} {u.batch ? `(${u.batch})` : ''}
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="text-[#E5E5E5] font-medium">{u.phone || 'N/A'}</div>
                        <div className="text-[#737373] text-[11px]">WA: {u.whatsapp_number || 'N/A'}</div>
                      </td>
                      <td className="p-4">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          u.role === 'admin' ? 'bg-[#D4AF37]/15 text-[#F5D77F] border border-[#D4AF37]/30' : 'bg-white/10 text-[#E5E5E5]'
                        }`}>
                          {u.role}
                        </span>
                      </td>
                      <td className="p-4 font-bold text-[#E5E5E5]">
                        {u.application_count} courses
                      </td>
                      <td className="p-4 text-right">
                        {u.email !== 'briu@cc.com' ? (
                          <button
                            onClick={() => setDeleteConfirm({ type: 'user', id: u.id, name: u.full_name })}
                            className="p-2 rounded-xl neo-btn text-rose-400 hover:bg-rose-950/40"
                            title="Delete User"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        ) : (
                          <span className="text-[10px] text-[#525252] font-bold uppercase">Primary</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Card View for 320px - 768px */}
            <div className="block md:hidden divide-y divide-white/5 p-3 space-y-3">
              {filteredUsers.map(u => (
                <div key={u.id} className="p-4 rounded-2xl neo-surface-sm space-y-3 border border-white/5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold text-[#F5F5F5] text-sm">{u.full_name}</div>
                      <div className="text-[#737373] text-xs">{u.email}</div>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      u.role === 'admin' ? 'bg-[#D4AF37]/15 text-[#F5D77F] border border-[#D4AF37]/30' : 'bg-white/10 text-[#E5E5E5]'
                    }`}>
                      {u.role}
                    </span>
                  </div>

                  <div className="text-xs text-[#A3A3A3] space-y-1 bg-black/40 p-2.5 rounded-xl border border-white/5">
                    <div><strong className="text-[#E5E5E5]">Institution:</strong> {u.university || 'N/A'} ({u.department || 'N/A'})</div>
                    <div><strong className="text-[#E5E5E5]">Student ID:</strong> {u.student_id || 'N/A'} {u.batch ? `• Batch: ${u.batch}` : ''}</div>
                    <div><strong className="text-[#E5E5E5]">Contact:</strong> {u.phone || 'N/A'} • WA: {u.whatsapp_number || 'N/A'}</div>
                    <div><strong className="text-[#E5E5E5]">Applications:</strong> {u.application_count} courses applied</div>
                  </div>

                  {u.email !== 'briu@cc.com' && (
                    <div className="flex justify-end pt-1">
                      <button
                        onClick={() => setDeleteConfirm({ type: 'user', id: u.id, name: u.full_name })}
                        className="py-1.5 px-3 rounded-xl neo-btn text-xs font-bold text-rose-400 flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete User</span>
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 4: APPLICATIONS & DISCOUNT ROLLS */}
      {/* ========================================================= */}
      {activeTab === 'applications' && (
        <div className="space-y-4">
          {/* Controls Bar */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#737373] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={appSearch}
                onChange={e => setAppSearch(e.target.value)}
                placeholder="Search applications by student, email, ID..."
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl neo-inset text-xs font-semibold text-[#F5F5F5] placeholder-[#525252] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Course Filter */}
              <select
                value={appCourseFilter}
                onChange={e => setAppCourseFilter(e.target.value)}
                className="px-3 py-2 rounded-xl neo-surface text-xs font-bold text-[#E5E5E5] border border-white/10 focus:outline-none"
              >
                <option value="all">All Courses</option>
                {courses.map(c => (
                  <option key={c.id} value={c.id}>{c.title}</option>
                ))}
              </select>

              {/* Discount Filter */}
              <select
                value={appDiscountFilter}
                onChange={e => setAppDiscountFilter(e.target.value)}
                className="px-3 py-2 rounded-xl neo-surface text-xs font-bold text-[#E5E5E5] border border-white/10 focus:outline-none"
              >
                <option value="all">All Discounts</option>
                <option value="100">100% Scholarships Only</option>
                <option value="75+">75% or higher</option>
                <option value="50+">50% or higher</option>
                <option value="0">Standard (0%)</option>
              </select>

              <a
                href={api.exportApplicationsCsvUrl()}
                download="reg-x-course-applications.csv"
                className="py-2 px-4 rounded-xl neo-btn-primary text-xs font-bold flex items-center gap-1.5 shadow-sm"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </a>
            </div>
          </div>

          {/* Applications List */}
          <div className="rounded-3xl neo-surface border border-white/10 overflow-hidden">
            {/* Desktop Table View */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#171717] border-b border-white/10 text-[#737373] font-bold uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="p-4">Applicant</th>
                    <th className="p-4">Course</th>
                    <th className="p-4">Spin Discount</th>
                    <th className="p-4">Final Fee</th>
                    <th className="p-4">Status</th>
                    <th className="p-4">Applied Date</th>
                    <th className="p-4 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredApplications.map(app => (
                    <tr key={app.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="p-4">
                        <div className="font-bold text-[#F5F5F5] text-sm">{app.full_name}</div>
                        <div className="text-[#737373] text-[11px]">
                          {app.email} • {app.student_id} ({app.university})
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="font-semibold text-[#F5F5F5] max-w-xs truncate">{app.course_title}</div>
                        <div className="text-[#737373] text-[11px]">৳{app.course_fee} BDT</div>
                      </td>
                      <td className="p-4">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-extrabold flex items-center gap-1 w-max ${
                          app.discount_percentage === 100
                            ? 'bg-[#D4AF37]/20 text-[#F5D77F] border border-[#D4AF37]/40'
                            : app.discount_percentage > 0
                            ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-800/60'
                            : 'bg-white/5 text-[#A3A3A3]'
                        }`}>
                          <Trophy className="w-3 h-3 text-[#D4AF37]" />
                          <span>{app.discount_label} ({app.discount_percentage}%)</span>
                        </span>
                      </td>
                      <td className="p-4">
                        <div className="font-black text-emerald-400 text-sm font-serif">৳{app.final_payable_amount} BDT</div>
                      </td>
                      <td className="p-4">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          app.status === 'approved' || app.status === 'enrolled'
                            ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-800/60'
                            : 'bg-amber-950/80 text-amber-300 border border-amber-800/60'
                        }`}>
                          {app.status}
                        </span>
                      </td>
                      <td className="p-4 text-[#737373] text-[11px]">
                        {new Date(app.applied_at || app.created_at).toLocaleDateString()}
                      </td>
                      <td className="p-4 text-right">
                        <button
                          onClick={() => setSelectedApplication(app)}
                          className="py-1.5 px-3 rounded-xl neo-btn text-xs font-bold text-[#F5D77F] hover:text-[#D4AF37]"
                        >
                          View Full
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile / Tablet Cards */}
            <div className="block lg:hidden divide-y divide-white/5 p-3 space-y-3">
              {filteredApplications.map(app => (
                <div key={app.id} className="p-4 rounded-2xl neo-surface-sm space-y-3 border border-white/5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold text-[#F5F5F5] text-sm">{app.full_name}</div>
                      <div className="text-[#737373] text-xs">{app.email}</div>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      app.status === 'approved' ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-800/60' : 'bg-amber-950/80 text-amber-300 border border-amber-800/60'
                    }`}>
                      {app.status}
                    </span>
                  </div>

                  <div className="text-xs text-[#A3A3A3] space-y-1 bg-black/40 p-3 rounded-xl border border-white/5">
                    <div><strong className="text-[#E5E5E5]">Course:</strong> {app.course_title}</div>
                    <div><strong className="text-[#E5E5E5]">Institution:</strong> {app.university} ({app.department})</div>
                    <div><strong className="text-[#E5E5E5]">Student ID / Batch:</strong> {app.student_id} {app.batch ? `(${app.batch})` : ''}</div>
                    <div><strong className="text-[#E5E5E5]">Discount Won:</strong> <span className="font-bold text-[#F5D77F]">{app.discount_label} ({app.discount_percentage}%)</span></div>
                    <div><strong className="text-[#E5E5E5]">Payable Amount:</strong> <span className="font-extrabold text-emerald-400 font-serif">৳{app.final_payable_amount} BDT</span></div>
                  </div>

                  <div className="flex justify-end pt-1">
                    <button
                      onClick={() => setSelectedApplication(app)}
                      className="py-1.5 px-4 rounded-xl neo-btn text-xs font-bold text-[#F5D77F]"
                    >
                      View Details & Contact
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL: ADD / EDIT COURSE WITH ADVANCED SPIN PROBABILITIES */}
      {/* ========================================================= */}
      {isCourseModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-3xl neo-surface overflow-hidden border border-[#D4AF37]/30 my-auto shadow-2xl relative animate-in fade-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="p-5 sm:p-6 border-b border-white/10 flex items-center justify-between bg-gradient-to-r from-[#171717] to-[#1F1F1F]">
              <div>
                <span className="text-[11px] uppercase font-bold tracking-wider text-[#D4AF37] font-serif">
                  Course Management
                </span>
                <h3 className="text-lg font-black text-[#F5F5F5] font-serif">
                  {editingCourse ? 'Edit Course & Spin Configuration' : 'Create New Skill Development Course'}
                </h3>
              </div>
              <button
                onClick={() => setIsCourseModalOpen(false)}
                className="p-2 rounded-full neo-btn text-[#A3A3A3] hover:text-[#F5F5F5]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSaveCourse} className="p-5 sm:p-7 max-h-[calc(85vh-140px)] overflow-y-auto space-y-4 text-xs">
              {courseFormError && (
                <div className="p-3.5 rounded-xl bg-rose-950/60 border border-rose-800/80 text-rose-300 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span className="break-word-safe">{courseFormError}</span>
                </div>
              )}

              {/* Title & Publisher */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-[#D4D4D4]">Course Title *</label>
                  <input
                    type="text"
                    required
                    value={courseForm.title}
                    onChange={e => setCourseForm({ ...courseForm, title: e.target.value })}
                    placeholder="e.g. Full Stack Web Mastery"
                    className="w-full px-3 py-2 rounded-xl neo-inset font-semibold text-[#F5F5F5] placeholder-[#525252] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-[#D4D4D4]">Publisher Name *</label>
                  <input
                    type="text"
                    required
                    value={courseForm.publisher_name}
                    onChange={e => setCourseForm({ ...courseForm, publisher_name: e.target.value })}
                    placeholder="e.g. Reg-X Tech Academy"
                    className="w-full px-3 py-2 rounded-xl neo-inset font-semibold text-[#F5F5F5] placeholder-[#525252] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                  />
                </div>
              </div>

              {/* Publisher Contact */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-[#D4D4D4]">Publisher Email *</label>
                  <input
                    type="email"
                    required
                    value={courseForm.publisher_email}
                    onChange={e => setCourseForm({ ...courseForm, publisher_email: e.target.value })}
                    placeholder="trainers@regx.academy"
                    className="w-full px-3 py-2 rounded-xl neo-inset font-semibold text-[#F5F5F5] placeholder-[#525252] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-[#D4D4D4]">Publisher WhatsApp Number</label>
                  <input
                    type="tel"
                    value={courseForm.publisher_whatsapp}
                    onChange={e => setCourseForm({ ...courseForm, publisher_whatsapp: e.target.value })}
                    placeholder="8801700112233"
                    className="w-full px-3 py-2 rounded-xl neo-inset font-semibold text-[#F5F5F5] placeholder-[#525252] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                  />
                </div>
              </div>

              {/* Direct Hero Image URL */}
              <div className="space-y-1">
                <label className="font-bold text-[#D4D4D4]">Hero Image Direct URL *</label>
                <input
                  type="url"
                  required
                  value={courseForm.hero_image_url}
                  onChange={e => setCourseForm({ ...courseForm, hero_image_url: e.target.value })}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full px-3 py-2 rounded-xl neo-inset font-semibold text-[#F5F5F5] placeholder-[#525252] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                />
                <p className="text-[10px] text-[#737373]">Provide direct external image link (Unsplash, ImgBB, PostImg, etc.)</p>
              </div>

              {/* Fee, Duration, Schedule, Status */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-[#D4D4D4]">Fee (BDT) *</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={courseForm.fee}
                    onChange={e => setCourseForm({ ...courseForm, fee: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl neo-inset font-bold text-[#F5F5F5] placeholder-[#525252] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-[#D4D4D4]">Duration</label>
                  <input
                    type="text"
                    value={courseForm.duration}
                    onChange={e => setCourseForm({ ...courseForm, duration: e.target.value })}
                    placeholder="8 Weeks"
                    className="w-full px-3 py-2 rounded-xl neo-inset font-semibold text-[#F5F5F5] placeholder-[#525252] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-[#D4D4D4]">Schedule</label>
                  <input
                    type="text"
                    value={courseForm.schedule}
                    onChange={e => setCourseForm({ ...courseForm, schedule: e.target.value })}
                    placeholder="Mon & Wed 8PM"
                    className="w-full px-3 py-2 rounded-xl neo-inset font-semibold text-[#F5F5F5] placeholder-[#525252] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-[#D4D4D4]">Status</label>
                  <select
                    value={courseForm.status}
                    onChange={e => setCourseForm({ ...courseForm, status: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl neo-surface font-bold text-[#F5F5F5] border border-white/10"
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                    <option value="unpublished">Unpublished</option>
                  </select>
                </div>
              </div>

              {/* Short & Full Description */}
              <div className="space-y-1">
                <label className="font-bold text-[#D4D4D4]">Short Description</label>
                <input
                  type="text"
                  value={courseForm.short_description}
                  onChange={e => setCourseForm({ ...courseForm, short_description: e.target.value })}
                  placeholder="One sentence summary of the course..."
                  className="w-full px-3 py-2 rounded-xl neo-inset font-semibold text-[#F5F5F5] placeholder-[#525252] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-[#D4D4D4]">Full Course Description & Syllabus</label>
                <textarea
                  rows={3}
                  value={courseForm.description}
                  onChange={e => setCourseForm({ ...courseForm, description: e.target.value })}
                  placeholder="Comprehensive course outline and prerequisites..."
                  className="w-full px-3 py-2 rounded-xl neo-inset font-semibold text-[#F5F5F5] placeholder-[#525252] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                />
              </div>

              {/* Benefits list */}
              <div className="space-y-1">
                <label className="font-bold text-[#D4D4D4]">Key Benefits (One per line)</label>
                <textarea
                  rows={2}
                  value={courseForm.benefitsStr}
                  onChange={e => setCourseForm({ ...courseForm, benefitsStr: e.target.value })}
                  placeholder="Lifetime access&#10;Certificate of completion&#10;Job referral"
                  className="w-full px-3 py-2 rounded-xl neo-inset font-semibold text-[#F5F5F5] placeholder-[#525252] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                />
              </div>

              {/* =================================================== */}
              {/* DISCOUNT SPIN CONFIGURATION & ADVANCED PROBABILITIES */}
              {/* =================================================== */}
              <div className="p-4 rounded-2xl neo-surface border border-[#D4AF37]/30 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#D4AF37]" />
                    <span className="font-extrabold text-[#F5F5F5] font-serif text-sm">Discount Spin Settings</span>
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer font-bold text-[#E5E5E5]">
                    <input
                      type="checkbox"
                      checked={courseForm.discount_spin_enabled}
                      onChange={e => setCourseForm({ ...courseForm, discount_spin_enabled: e.target.checked })}
                      className="w-4 h-4 rounded text-[#D4AF37] accent-[#D4AF37]"
                    />
                    <span>Enable Spin Wheel</span>
                  </label>
                </div>

                {courseForm.discount_spin_enabled && (
                  <div className="space-y-3 pt-2 border-t border-white/10">
                    <div className="flex items-center justify-between">
                      <label className="flex items-center gap-2 cursor-pointer font-bold text-[#E5E5E5]">
                        <input
                          type="checkbox"
                          checked={courseForm.advanced_spin_enabled}
                          onChange={e => setCourseForm({ ...courseForm, advanced_spin_enabled: e.target.checked })}
                          className="w-4 h-4 rounded text-[#D4AF37] accent-[#D4AF37]"
                        />
                        <span>Advanced Probability Customization</span>
                      </label>

                      {courseForm.advanced_spin_enabled && (
                        <div className={`px-2.5 py-1 rounded-full font-black text-[11px] flex items-center gap-1 ${
                          Math.round(currentProbabilitySum) === 100
                            ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-800/60'
                            : 'bg-rose-950/80 text-rose-300 border border-rose-800/60'
                        }`}>
                          <span>Total: {currentProbabilitySum}%</span>
                          {Math.round(currentProbabilitySum) === 100 ? (
                            <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <span>(Must equal 100%)</span>
                          )}
                        </div>
                      )}
                    </div>

                    {courseForm.advanced_spin_enabled ? (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
                        {courseForm.spin_options.map((opt, index) => (
                          <div key={opt.id} className="p-2.5 rounded-xl neo-inset space-y-1 border border-white/5">
                            <div className="font-bold text-[#D4D4D4] text-[11px] truncate">{opt.label}</div>
                            <div className="flex items-center gap-1">
                              <input
                                type="number"
                                min="0"
                                max="100"
                                value={opt.probability}
                                onChange={e => {
                                  const val = Number(e.target.value);
                                  const updated = [...courseForm.spin_options];
                                  updated[index] = { ...opt, probability: val };
                                  setCourseForm({ ...courseForm, spin_options: updated });
                                }}
                                className="w-full px-2 py-1 rounded-lg neo-surface font-bold text-[#F5F5F5] text-center border border-white/10"
                              />
                              <span className="font-bold text-[#737373]">%</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[11px] text-[#737373]">
                        Default standard distribution will be used: 100% (5%), 90% (10%), 75% (15%), 50% (25%), 25% (30%), Better Luck (15%). Total = 100%.
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsCourseModalOpen(false)}
                  className="py-2.5 px-5 rounded-2xl neo-btn font-bold text-[#E5E5E5]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingCourse || (courseForm.discount_spin_enabled && courseForm.advanced_spin_enabled && Math.round(currentProbabilitySum) !== 100)}
                  className="py-2.5 px-7 rounded-2xl neo-btn-primary font-bold flex items-center gap-2 disabled:opacity-50"
                >
                  {submittingCourse ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <span>{editingCourse ? 'Save Changes' : 'Publish Course'}</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL: ADD USER MANUALLY */}
      {/* ========================================================= */}
      {isUserModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="w-full max-w-md rounded-3xl neo-surface overflow-hidden border border-[#D4AF37]/30 my-auto shadow-2xl relative animate-in fade-in zoom-in-95 duration-200">
            <div className="p-5 border-b border-white/10 flex items-center justify-between bg-gradient-to-r from-[#171717] to-[#1F1F1F]">
              <h3 className="text-base font-extrabold text-[#F5F5F5] font-serif">Add Registered Student User</h3>
              <button
                onClick={() => setIsUserModalOpen(false)}
                className="p-2 rounded-full neo-btn text-[#A3A3A3] hover:text-[#F5F5F5]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateUser} className="p-5 space-y-3.5 text-xs">
              {userFormError && (
                <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-800/80 text-rose-300">
                  {userFormError}
                </div>
              )}

              <div className="space-y-1">
                <label className="font-bold text-[#D4D4D4]">Full Name *</label>
                <input
                  type="text"
                  required
                  value={newUserForm.full_name}
                  onChange={e => setNewUserForm({ ...newUserForm, full_name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl neo-inset font-semibold text-[#F5F5F5] placeholder-[#525252] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-[#D4D4D4]">Email Address *</label>
                <input
                  type="email"
                  required
                  value={newUserForm.email}
                  onChange={e => setNewUserForm({ ...newUserForm, email: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl neo-inset font-semibold text-[#F5F5F5] placeholder-[#525252] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-[#D4D4D4]">Password *</label>
                <input
                  type="password"
                  required
                  value={newUserForm.password}
                  onChange={e => setNewUserForm({ ...newUserForm, password: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl neo-inset font-semibold text-[#F5F5F5] placeholder-[#525252] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-[#D4D4D4]">University</label>
                  <input
                    type="text"
                    value={newUserForm.university}
                    onChange={e => setNewUserForm({ ...newUserForm, university: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl neo-inset font-semibold text-[#F5F5F5] placeholder-[#525252] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-[#D4D4D4]">Department</label>
                  <input
                    type="text"
                    value={newUserForm.department}
                    onChange={e => setNewUserForm({ ...newUserForm, department: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl neo-inset font-semibold text-[#F5F5F5] placeholder-[#525252] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-[#D4D4D4]">Phone</label>
                  <input
                    type="tel"
                    value={newUserForm.phone}
                    onChange={e => setNewUserForm({ ...newUserForm, phone: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl neo-inset font-semibold text-[#F5F5F5] placeholder-[#525252] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-[#D4D4D4]">Student ID</label>
                  <input
                    type="text"
                    value={newUserForm.student_id}
                    onChange={e => setNewUserForm({ ...newUserForm, student_id: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl neo-inset font-semibold text-[#F5F5F5] placeholder-[#525252] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsUserModalOpen(false)}
                  className="py-2.5 px-4 rounded-xl neo-btn font-bold text-[#E5E5E5]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingUser}
                  className="py-2.5 px-6 rounded-xl neo-btn-primary font-bold"
                >
                  {submittingUser ? 'Adding...' : 'Create User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL: APPLICATION FULL DETAILS & STATUS UPDATE */}
      {/* ========================================================= */}
      {selectedApplication && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-3xl neo-surface overflow-hidden border border-[#D4AF37]/30 my-auto shadow-2xl relative animate-in fade-in zoom-in-95 duration-200">
            <div className="p-5 border-b border-white/10 flex items-center justify-between bg-gradient-to-r from-[#171717] to-[#1F1F1F]">
              <div>
                <span className="text-[10px] uppercase font-bold text-[#D4AF37] font-serif">Application File</span>
                <h3 className="text-base font-extrabold text-[#F5F5F5] font-serif">
                  {selectedApplication.full_name}
                </h3>
              </div>
              <button
                onClick={() => setSelectedApplication(null)}
                className="p-2 rounded-full neo-btn text-[#A3A3A3] hover:text-[#F5F5F5]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs max-h-[calc(80vh-140px)] overflow-y-auto">
              <div className="p-4 rounded-2xl neo-inset space-y-2 text-[#E5E5E5] border border-white/5">
                <div className="flex justify-between border-b border-white/10 pb-1.5">
                  <span className="text-[#737373]">Course Applied:</span>
                  <span className="font-bold text-right text-[#F5F5F5]">{selectedApplication.course_title}</span>
                </div>
                <div className="flex justify-between border-b border-white/10 pb-1.5">
                  <span className="text-[#737373]">Email:</span>
                  <span className="font-semibold text-[#F5F5F5]">{selectedApplication.email}</span>
                </div>
                <div className="flex justify-between border-b border-white/10 pb-1.5">
                  <span className="text-[#737373]">Phone:</span>
                  <span className="font-semibold text-[#F5F5F5]">{selectedApplication.phone}</span>
                </div>
                <div className="flex justify-between border-b border-white/10 pb-1.5">
                  <span className="text-[#737373]">WhatsApp:</span>
                  <span className="font-semibold text-[#F5F5F5]">{selectedApplication.whatsapp_number}</span>
                </div>
                <div className="flex justify-between border-b border-white/10 pb-1.5">
                  <span className="text-[#737373]">Institution & Major:</span>
                  <span className="font-semibold text-[#F5F5F5]">{selectedApplication.university} ({selectedApplication.department})</span>
                </div>
                <div className="flex justify-between border-b border-white/10 pb-1.5">
                  <span className="text-[#737373]">Student ID / Batch:</span>
                  <span className="font-semibold text-[#F5F5F5]">{selectedApplication.student_id} {selectedApplication.batch ? `(${selectedApplication.batch})` : ''}</span>
                </div>
                <div className="flex justify-between border-b border-white/10 pb-1.5">
                  <span className="text-[#737373]">Regular Course Fee:</span>
                  <span className="font-semibold text-[#F5F5F5]">৳{selectedApplication.course_fee} BDT</span>
                </div>
                <div className="flex justify-between border-b border-white/10 pb-1.5">
                  <span className="text-[#737373]">Spin Discount Result:</span>
                  <span className="font-bold text-[#F5D77F]">{selectedApplication.discount_label} ({selectedApplication.discount_percentage}% OFF)</span>
                </div>
                <div className="flex justify-between pt-1 text-emerald-400 font-extrabold text-sm font-serif">
                  <span>Final Payable Fee:</span>
                  <span>৳{selectedApplication.final_payable_amount} BDT</span>
                </div>
              </div>

              {/* Status Selector */}
              <div className="space-y-1.5">
                <label className="font-bold text-[#D4D4D4]">Application Enrollment Status</label>
                <div className="grid grid-cols-4 gap-2">
                  {(['pending', 'approved', 'enrolled', 'rejected'] as const).map(st => (
                    <button
                      key={st}
                      onClick={async () => {
                        try {
                          await api.updateApplicationStatus(selectedApplication.id, st);
                          setSelectedApplication({ ...selectedApplication, status: st });
                          showToast(`Status updated to ${st}`, 'success');
                          onRefreshData();
                        } catch {
                          showToast('Failed to update status', 'error');
                        }
                      }}
                      className={`py-2 rounded-xl font-bold uppercase text-[10px] transition-all ${
                        selectedApplication.status === st
                          ? 'neo-btn-primary'
                          : 'neo-btn text-[#A3A3A3] hover:text-[#F5F5F5]'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL: DELETE CONFIRMATION */}
      {/* ========================================================= */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl neo-surface p-6 text-center space-y-4 border border-rose-800/40 shadow-2xl">
            <div className="w-14 h-14 mx-auto rounded-2xl neo-surface flex items-center justify-center text-rose-400 border border-rose-800/40">
              <AlertTriangle className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h4 className="text-lg font-black text-[#F5F5F5] font-serif">Confirm Deletion</h4>
              <p className="text-xs text-[#A3A3A3]">
                Are you sure you want to delete {deleteConfirm.type === 'course' ? 'the course' : 'the user'}: <strong className="text-[#F5F5F5]">"{deleteConfirm.name}"</strong>?
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="w-full py-2.5 rounded-2xl neo-btn text-xs font-bold text-[#E5E5E5]"
              >
                Cancel
              </button>
              <button
                onClick={handleExecuteDelete}
                className="w-full py-2.5 rounded-2xl neo-btn-danger text-xs font-bold"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
