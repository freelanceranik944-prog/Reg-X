import { User, Course, Application, SpinResult, AdminStats } from '../types';
import { supabase } from './supabase';

export function getAuthToken(): string | null {
  return localStorage.getItem('regx_auth_token');
}
export function setAuthToken(token: string) {
  localStorage.setItem('regx_auth_token', token);
}
export function removeAuthToken() {
  localStorage.removeItem('regx_auth_token');
}

export const api = {
  // Auth
  login: async (email: string, password: string) => {
    const cleanEmail = email.trim().toLowerCase();
    
    // Check if it's the admin hardcoded fallback
    if (cleanEmail === 'briu@cc.com' && password === 'briucc2026') {
      let { data: admin } = await supabase.from('users').select('*').eq('email', cleanEmail).single();
      if (!admin) {
        const newAdmin = {
          id: 'admin-' + crypto.randomUUID(),
          email: cleanEmail,
          password_hash: 'briucc2026',
          full_name: 'Reg-X Primary Administrator',
          role: 'admin'
        };
        const { data: created } = await supabase.from('users').insert(newAdmin).select().single();
        if (!created) throw new Error('Could not create admin profile');
        admin = created;
      }
      return { token: 'admin-token-' + Date.now(), user: admin as User, message: 'Logged in successfully' };
    }

    // Attempt Supabase Auth signIn
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
    
    if (authError) {
      // Fallback to legacy custom login
      const { data: user } = await supabase.from('users').select('*').eq('email', cleanEmail).single();
      if (!user || user.password_hash !== password) {
        throw new Error('Invalid email or password');
      }
      return { token: 'legacy-token-' + Date.now(), user: user as User, message: 'Logged in successfully (Legacy)' };
    }
    
    // Supabase Auth success, fetch profile
    let { data: user } = await supabase.from('users').select('*').eq('email', cleanEmail).single();
    if (!user) {
       // If somehow they exist in auth but not public.users, create dummy entry
       const newUser = {
         id: authData.user?.id || 'user-' + crypto.randomUUID(),
         email: cleanEmail,
         full_name: 'User',
         role: 'user'
       };
       const { data: created } = await supabase.from('users').insert(newUser).select().single();
       if (!created) throw new Error('Could not create user profile');
       user = created;
    }
    
    return { token: authData.session?.access_token || 'legacy-token-' + Date.now(), user: user as User, message: 'Logged in successfully' };
  },

  register: async (payload: any) => {
    const cleanEmail = payload.email.trim().toLowerCase();
    
    const { data: existing } = await supabase.from('users').select('id').eq('email', cleanEmail).maybeSingle();
    if (existing) throw new Error('Email already exists');
    
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: cleanEmail,
      password: payload.password || 'temp1234',
    });
    
    if (authError) throw new Error(authError.message);

    const newUser = {
      ...payload,
      id: authData.user?.id || 'user-' + crypto.randomUUID(),
      email: cleanEmail,
      password_hash: payload.password || 'temp1234',
    };
    delete newUser.password;
    
    const { data: inserted, error: insertError } = await supabase.from('users').insert(newUser).select().single();
    if (insertError) throw new Error(insertError.message);
    
    const { password_hash, ...safeUser } = inserted;
    return { token: authData.session?.access_token || 'temp-token-' + Date.now(), user: safeUser as User, message: 'User added successfully' };
  },

  getMe: async () => {
    const token = getAuthToken();
    if (!token) throw new Error('No token');
    
    // We will just fetch session from supabase
    const { data: { session } } = await supabase.auth.getSession();
    
    // if we have a real supabase session
    if (session) {
       const { data: user } = await supabase.from('users').select('*').eq('email', session.user.email).single();
       if (user) return { user: user as User };
    }
    
    throw new Error('Not authenticated');
  },

  updateProfile: async (profile: Partial<User>) => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) throw new Error('Not authenticated');
    
    const { data: userData, error } = await supabase.from('users').update(profile).eq('email', session.user.email).select().single();
    if (error) throw new Error(error.message);
    
    return { user: userData as User, message: 'Profile updated' };
  },

  // Courses
  getCourses: async () => {
    const { data, error } = await supabase.from('courses').select('*').order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return { courses: data as Course[] };
  },

  getCourse: async (id: string) => {
    const { data: course, error } = await supabase.from('courses').select('*').eq('id', id).single();
    if (error) throw new Error(error.message);

    let userSpin = null;
    let userApplication = null;
    
    const { data: { session } } = await supabase.auth.getSession();
    if (session) {
      const { data: user } = await supabase.from('users').select('id').eq('email', session.user.email).single();
      if (user) {
         const { data: spin } = await supabase.from('spins').select('*').eq('user_id', user.id).eq('course_id', id).maybeSingle();
         userSpin = spin;
         const { data: app } = await supabase.from('applications').select('*').eq('user_id', user.id).eq('course_id', id).maybeSingle();
         userApplication = app;
      }
    }

    return { course: course as Course, userSpin: userSpin as SpinResult | null, userApplication: userApplication as Application | null };
  },

  createCourse: async (course: Partial<Course>) => {
    const newCourse = { ...course, id: 'course-' + crypto.randomUUID() };
    const { data, error } = await supabase.from('courses').insert(newCourse).select().single();
    if (error) throw new Error(error.message);
    return { course: data as Course, message: 'Course created' };
  },

  updateCourse: async (id: string, course: Partial<Course>) => {
    const { data, error } = await supabase.from('courses').update(course).eq('id', id).select().single();
    if (error) throw new Error(error.message);
    return { course: data as Course, message: 'Course updated' };
  },

  deleteCourse: async (id: string) => {
    const { error } = await supabase.from('courses').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return { message: 'Course deleted' };
  },

  // Spin
  spinDiscount: async (courseId: string) => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) throw new Error('Not authenticated');
    
    const { data: user } = await supabase.from('users').select('id').eq('email', session.user.email).single();
    if (!user) throw new Error('User not found');

    const { data: course } = await supabase.from('courses').select('*').eq('id', courseId).single();
    if (!course) throw new Error('Course not found');

    const { data: existing } = await supabase.from('spins').select('*').eq('user_id', user.id).eq('course_id', courseId).maybeSingle();
    if (existing) throw new Error('Already spun');

    let selectedOption = course.spin_options[0];
    let selectedOptionIndex = 0;
    const rand = Math.random() * 100;
    let cumulative = 0;
    
    for (let i = 0; i < course.spin_options.length; i++) {
      cumulative += course.spin_options[i].probability;
      if (rand <= cumulative) {
        selectedOption = course.spin_options[i];
        selectedOptionIndex = i;
        break;
      }
    }

    const discountAmount = (course.fee * selectedOption.discount_percentage) / 100;
    const finalAmount = course.fee - discountAmount;

    const newSpin = {
      id: 'spin-' + crypto.randomUUID(),
      user_id: user.id,
      course_id: courseId,
      discount_percentage: selectedOption.discount_percentage,
      discount_label: selectedOption.label,
      final_payable_amount: finalAmount,
      spin_timestamp: new Date().toISOString()
    };

    const { data: inserted, error } = await supabase.from('spins').insert(newSpin).select().single();
    if (error) throw new Error(error.message);

    return { success: true, spin: inserted as SpinResult, selectedOptionIndex, message: 'Spin successful!' };
  },

  // Applications
  submitApplication: async (payload: any) => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) throw new Error('Not authenticated');
    const { data: user } = await supabase.from('users').select('id').eq('email', session.user.email).single();
    
    const { data: course } = await supabase.from('courses').select('*').eq('id', payload.course_id).single();
    const { data: spin } = await supabase.from('spins').select('*').eq('user_id', user.id).eq('course_id', payload.course_id).maybeSingle();
    
    const newApp = {
      ...payload,
      id: 'app-' + crypto.randomUUID(),
      user_id: user.id,
      course_title: course.title,
      course_fee: course.fee,
      discount_percentage: spin ? spin.discount_percentage : 0,
      discount_label: spin ? spin.discount_label : 'No Discount',
      final_payable_amount: spin ? spin.final_payable_amount : course.fee,
      publisher_name: course.publisher_name,
      publisher_email: course.publisher_email,
      publisher_whatsapp: course.publisher_whatsapp,
      spin_timestamp: spin ? spin.spin_timestamp : undefined,
      status: 'pending',
    };

    const { data: inserted, error } = await supabase.from('applications').insert(newApp).select().single();
    if (error) throw new Error(error.message);

    return { application: inserted as Application, message: 'Application submitted successfully' };
  },

  getMyApplications: async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) throw new Error('Not authenticated');
    const { data: user } = await supabase.from('users').select('id').eq('email', session.user.email).single();

    const { data, error } = await supabase.from('applications').select('*').eq('user_id', user.id).order('applied_at', { ascending: false });
    if (error) throw new Error(error.message);
    return { applications: data as Application[] };
  },

  // Admin
  getAdminStats: async () => {
    const [{ count: totalUsers }, { count: totalCourses }, { count: publishedCourses }, { count: totalApplications }, { count: totalSpins }, { count: total100PercentWinners }, { data: appsData }] = await Promise.all([
      supabase.from('users').select('*', { count: 'exact', head: true }),
      supabase.from('courses').select('*', { count: 'exact', head: true }),
      supabase.from('courses').select('*', { count: 'exact', head: true }).eq('status', 'published'),
      supabase.from('applications').select('*', { count: 'exact', head: true }),
      supabase.from('spins').select('*', { count: 'exact', head: true }),
      supabase.from('spins').select('*', { count: 'exact', head: true }).eq('discount_percentage', 100),
      supabase.from('applications').select('final_payable_amount')
    ]);

    const totalProjectedRevenue = (appsData || []).reduce((acc: number, app: any) => acc + (app.final_payable_amount || 0), 0);
    return {
      stats: {
        totalUsers: totalUsers || 0,
        totalCourses: totalCourses || 0,
        publishedCourses: publishedCourses || 0,
        totalApplications: totalApplications || 0,
        totalSpins: totalSpins || 0,
        total100PercentWinners: total100PercentWinners || 0,
        totalProjectedRevenue
      }
    };
  },

  getAdminApplications: async () => {
    const { data, error, count } = await supabase.from('applications').select('*', { count: 'exact' }).order('applied_at', { ascending: false });
    if (error) throw new Error(error.message);
    return { applications: data as Application[], total: count || 0 };
  },

  updateApplicationStatus: async (id: string, status: string) => {
    const { data, error } = await supabase.from('applications').update({ status }).eq('id', id).select().single();
    if (error) throw new Error(error.message);
    return { application: data as Application, message: 'Application status updated' };
  },

  getAdminUsers: async () => {
    const { data: users, error } = await supabase.from('users').select('*').order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    
    const { data: applications } = await supabase.from('applications').select('user_id');
    const { data: spins } = await supabase.from('spins').select('user_id');
    
    const usersWithCounts = users.map((u: any) => ({
      ...u,
      application_count: applications ? applications.filter((a: any) => a.user_id === u.id).length : 0,
      spin_count: spins ? spins.filter((s: any) => s.user_id === u.id).length : 0
    }));

    return { users: usersWithCounts };
  },

  createAdminUser: async (payload: any) => {
    return api.register(payload);
  },

  deleteAdminUser: async (id: string) => {
    const { error } = await supabase.from('users').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return { message: 'User deleted' };
  },

  exportUsersCsvUrl: () => {
    return '#'; 
  },
  
  exportApplicationsCsvUrl: (courseId?: string) => {
    return '#';
  },
};
