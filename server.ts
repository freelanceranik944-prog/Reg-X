import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import crypto from 'crypto';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import cors from 'cors';

dotenv.config();

const app = express();
const PORT = 3000;

app.use(cors({ origin: '*' }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Netlify serverless routing fix: normalize paths back to what Express expects
app.use((req: Request, res: Response, next: NextFunction) => {
  if (req.url.startsWith('/.netlify/functions/api')) {
    req.url = req.url.replace('/.netlify/functions/api', '/api');
  } else if (!req.url.startsWith('/api') && req.url.startsWith('/auth')) {
    // Some serverless wrappers strip the base path entirely
    req.url = `/api${req.url}`;
  } else if (!req.url.startsWith('/api') && req.url.startsWith('/courses')) {
    req.url = `/api${req.url}`;
  } else if (!req.url.startsWith('/api') && req.url.startsWith('/applications')) {
    req.url = `/api${req.url}`;
  } else if (!req.url.startsWith('/api') && req.url.startsWith('/admin')) {
    req.url = `/api${req.url}`;
  } else if (!req.url.startsWith('/api') && req.url.startsWith('/realtime')) {
    req.url = `/api${req.url}`;
  }
  next();
});

// ==========================================
// Types
// ==========================================
interface UserRecord {
  id: string;
  email: string;
  password_hash: string;
  full_name: string;
  phone?: string | null;
  whatsapp_number?: string | null;
  university?: string | null;
  department?: string | null;
  batch?: string | null;
  student_id?: string | null;
  role: 'user' | 'admin';
  created_at: string;
  updated_at?: string;
}

interface SpinOption {
  id: string;
  label: string;
  discount_percentage: number;
  probability: number;
  color?: string;
  text_color?: string;
}

interface CourseRecord {
  id: string;
  title: string;
  publisher_name: string;
  publisher_email: string;
  publisher_whatsapp: string;
  hero_image_url: string;
  short_description: string;
  description: string;
  fee: number;
  duration: string;
  schedule?: string;
  eligibility?: string;
  benefits?: string[];
  status: 'draft' | 'published' | 'unpublished';
  discount_spin_enabled: boolean;
  advanced_spin_enabled: boolean;
  spin_options: SpinOption[];
  created_at: string;
  updated_at?: string;
}

interface SpinResultRecord {
  id: string;
  user_id: string;
  course_id: string;
  discount_percentage: number;
  discount_label: string;
  final_payable_amount: number;
  spin_timestamp: string;
}

interface ApplicationRecord {
  id: string;
  user_id: string;
  course_id: string;
  full_name: string;
  university: string;
  department: string;
  batch: string;
  student_id: string;
  email: string;
  phone: string;
  whatsapp_number: string;
  course_title: string;
  course_fee: number;
  discount_percentage: number;
  discount_label: string;
  final_payable_amount: number;
  publisher_name: string;
  publisher_email: string;
  publisher_whatsapp: string;
  spin_timestamp?: string;
  applied_at: string;
  created_at: string;
  status: 'pending' | 'approved' | 'enrolled' | 'rejected';
}

// ==========================================
// In-Memory Database Store (Fallback & Local)
// ==========================================
const DEFAULT_SPIN_OPTIONS: SpinOption[] = [
  { id: 'opt-1', label: '100% Scholarship', discount_percentage: 100, probability: 5, color: '#D4AF37', text_color: '#000000' },
  { id: 'opt-2', label: '50% Flat Off', discount_percentage: 50, probability: 15, color: '#F59E0B', text_color: '#000000' },
  { id: 'opt-3', label: '30% Flat Off', discount_percentage: 30, probability: 25, color: '#10B981', text_color: '#FFFFFF' },
  { id: 'opt-4', label: '20% Flat Off', discount_percentage: 20, probability: 30, color: '#3B82F6', text_color: '#FFFFFF' },
  { id: 'opt-5', label: '10% Flat Off', discount_percentage: 10, probability: 20, color: '#8B5CF6', text_color: '#FFFFFF' },
  { id: 'opt-6', label: '5% Welcome Perk', discount_percentage: 5, probability: 5, color: '#64748B', text_color: '#FFFFFF' },
];

const INITIAL_COURSES: CourseRecord[] = [];

const INITIAL_ADMIN: UserRecord = {
  id: 'admin-primary-001',
  email: 'briu@cc.com',
  password_hash: 'briucc2026',
  full_name: 'Reg-X Primary Administrator',
  role: 'admin',
  phone: '+8801700000000',
  whatsapp_number: '+8801700000000',
  university: 'BRAC University',
  department: 'Computer Science and Engineering',
  batch: '2022',
  student_id: '22100001',
  created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
};

// In-Memory Collections
const memoryStore = {
  users: [INITIAL_ADMIN] as UserRecord[],
  courses: [...INITIAL_COURSES] as CourseRecord[],
  spins: [] as SpinResultRecord[],
  applications: [] as ApplicationRecord[],
};

// Supabase Client (Optional)
let supabase: SupabaseClient | null = null;
const supabaseUrl = process.env.VITE_SUPABASE_URL || '';
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || '';

if (supabaseUrl && supabaseKey && supabaseUrl.startsWith('http')) {
  try {
    supabase = createClient(supabaseUrl, supabaseKey);
  } catch (err) {
    console.warn('[AI Studio] Supabase client init skipped, using in-memory store.');
  }
}

// ==========================================
// Authentication & Sessions
// ==========================================
const activeTokens = new Map<string, { userId: string; role: 'user' | 'admin'; email: string; full_name: string }>();

// Pre-authorize admin token
const defaultAdminToken = 'regx_admin_session_token_briu';
activeTokens.set(defaultAdminToken, {
  userId: INITIAL_ADMIN.id,
  role: 'admin',
  email: INITIAL_ADMIN.email,
  full_name: INITIAL_ADMIN.full_name,
});

function generateToken(user: UserRecord): string {
  const token = 'regx_' + crypto.randomBytes(24).toString('hex');
  activeTokens.set(token, {
    userId: user.id,
    role: user.role,
    email: user.email,
    full_name: user.full_name,
  });
  return token;
}

function authenticateToken(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  let token = authHeader && authHeader.split(' ')[1];
  if (!token && req.query.token) {
    token = req.query.token as string;
  }
  if (!token) return res.status(401).json({ error: 'Authentication required' });

  const session = activeTokens.get(token);
  if (!session) return res.status(401).json({ error: 'Invalid or expired session token' });

  (req as any).user = session;
  next();
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const user = (req as any).user;
  if (!user || user.role !== 'admin' || user.email !== 'briu@cc.com') {
    return res.status(403).json({ error: 'Admin privileges required' });
  }
  next();
}

// ==========================================
// Real-Time Server-Sent Events (SSE)
// ==========================================
const sseClients: Response[] = [];

function broadcastUpdate(event: string, data: any) {
  const payload = typeof data === 'string' ? data : JSON.stringify(data);
  sseClients.forEach(client => {
    try {
      client.write(`event: ${event}\ndata: ${payload}\n\n`);
    } catch {}
  });
}

app.get('/api/realtime/stream', (req: Request, res: Response) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  res.write('event: connected\ndata: {}\n\n');
  sseClients.push(res);

  req.on('close', () => {
    const idx = sseClients.indexOf(res);
    if (idx !== -1) sseClients.splice(idx, 1);
  });
});

// ==========================================
// Auth Routes
// ==========================================
app.post('/api/auth/login', async (req: Request, res: Response) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email and password are required' });

  const cleanEmail = email.trim().toLowerCase();

  // 1. Primary Admin Login
  if (cleanEmail === 'briu@cc.com' && password === 'briucc2026') {
    let adminUser = memoryStore.users.find(u => u.email === cleanEmail);
    if (!adminUser) {
      adminUser = { ...INITIAL_ADMIN };
      memoryStore.users.push(adminUser);
    }
    const token = generateToken(adminUser);
    const { password_hash, ...safeUser } = adminUser;
    return res.json({ token, user: safeUser, message: 'Primary Admin login successful' });
  }

  // 2. Regular User Login
  let user: UserRecord | undefined = memoryStore.users.find(u => u.email === cleanEmail);

  if (supabase) {
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password: password,
    });

    if (authError) {
      return res.status(401).json({ error: authError.message });
    }

    const { data: userData } = await supabase.from('users').select('*').eq('email', cleanEmail).single();
    if (userData) {
      user = userData as UserRecord;
      
      const localIdx = memoryStore.users.findIndex(u => u.email === cleanEmail);
      if (localIdx === -1) {
         memoryStore.users.push(user);
      } else {
         memoryStore.users[localIdx] = user;
      }
    }
  }

  if (!user || (!supabase && user.password_hash !== password)) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  const token = generateToken(user);
  const { password_hash, ...safeUser } = user;
  res.json({ token, user: safeUser, message: 'User login successful' });
});

app.post('/api/auth/register', async (req: Request, res: Response) => {
  const { full_name, email, password, confirm_password, phone, whatsapp_number, university, department, batch, student_id } = req.body;
  if (!full_name || !email || !password) return res.status(400).json({ error: 'Required fields missing' });
  if (confirm_password && password !== confirm_password) return res.status(400).json({ error: 'Passwords do not match' });

  const cleanEmail = email.trim().toLowerCase();
  if (cleanEmail === 'briu@cc.com') return res.status(400).json({ error: 'Reserved admin email cannot be registered normally.' });

  let userId: string = crypto.randomUUID();

  if (supabase) {
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: cleanEmail,
      password: password,
      options: {
        data: {
          full_name: full_name.trim(),
        }
      }
    });

    if (authError) {
      return res.status(400).json({ error: authError.message });
    }

    if (authData.user) {
      userId = authData.user.id;
    }
  }

  const existing = memoryStore.users.find(u => u.email === cleanEmail);
  if (existing && !supabase) return res.status(409).json({ error: 'An account with this email already exists' });

  const newUser: UserRecord = {
    id: userId,
    email: cleanEmail,
    password_hash: password,
    full_name: full_name.trim(),
    phone: phone ? phone.trim() : '',
    whatsapp_number: whatsapp_number ? whatsapp_number.trim() : '',
    university: university || '',
    department: department || '',
    batch: batch || '',
    student_id: student_id || '',
    role: 'user',
    created_at: new Date().toISOString(),
  };

  if (supabase) {
    const { error: dbError } = await supabase.from('users').insert([
      {
        id: newUser.id,
        email: newUser.email,
        password_hash: newUser.password_hash,
        full_name: newUser.full_name,
        phone: newUser.phone,
        whatsapp_number: newUser.whatsapp_number,
        university: newUser.university,
        department: newUser.department,
        batch: newUser.batch,
        student_id: newUser.student_id,
        role: newUser.role,
      }
    ]);
    if (dbError) {
       console.error("Supabase insert error:", dbError);
    }
  }

  if (!existing) {
    memoryStore.users.unshift(newUser);
  }

  const token = generateToken(newUser);
  const { password_hash, ...safeUser } = newUser;

  broadcastUpdate('user_created', safeUser);
  res.status(201).json({ token, user: safeUser, message: 'Registration successful' });
});

app.get('/api/auth/me', authenticateToken, async (req: Request, res: Response) => {
  const sessionUser = (req as any).user;
  let user = memoryStore.users.find(u => u.id === sessionUser.userId);
  
  if (supabase && !user) {
    const { data } = await supabase.from('users').select('*').eq('id', sessionUser.userId).maybeSingle();
    if (data) {
      user = data as UserRecord;
      memoryStore.users.push(user);
    }
  }

  if (!user) return res.status(404).json({ error: 'User not found' });
  const { password_hash, ...safeUser } = user;
  res.json({ user: safeUser });
});

app.put('/api/auth/profile', authenticateToken, async (req: Request, res: Response) => {
  const sessionUser = (req as any).user;
  
  let currentUser = memoryStore.users.find(u => u.id === sessionUser.userId);
  if (supabase && !currentUser) {
    const { data } = await supabase.from('users').select('*').eq('id', sessionUser.userId).maybeSingle();
    if (data) currentUser = data as UserRecord;
  }
  
  if (!currentUser) return res.status(404).json({ error: 'User not found' });

  const updates = req.body;
  if (updates.password_hash) delete updates.password_hash;
  if (updates.role) delete updates.role;

  if (updates.email && updates.email !== sessionUser.email && sessionUser.email !== 'briu@cc.com') {
    let emailExists = false;
    if (supabase) {
      const { data } = await supabase.from('users').select('id').eq('email', updates.email).neq('id', sessionUser.userId).maybeSingle();
      emailExists = !!data;
    } else {
      emailExists = !!memoryStore.users.find(u => u.email === updates.email && u.id !== sessionUser.userId);
    }
    if (emailExists) return res.status(409).json({ error: 'Email already in use' });
  }

  const updatedUser: UserRecord = {
    ...currentUser,
    ...updates,
    updated_at: new Date().toISOString(),
  };

  if (supabase) {
    const { error } = await supabase.from('users').update({
      full_name: updatedUser.full_name,
      phone: updatedUser.phone,
      whatsapp_number: updatedUser.whatsapp_number,
      university: updatedUser.university,
      department: updatedUser.department,
      batch: updatedUser.batch,
      student_id: updatedUser.student_id,
      updated_at: updatedUser.updated_at
    }).eq('id', sessionUser.userId);
    if (error) console.error("Supabase profile update error:", error);
  }

  const userIndex = memoryStore.users.findIndex(u => u.id === sessionUser.userId);
  if (userIndex !== -1) {
    memoryStore.users[userIndex] = updatedUser;
  } else {
    memoryStore.users.push(updatedUser);
  }

  const { password_hash, ...safeUser } = updatedUser;
  res.json({ user: safeUser, message: 'Profile updated successfully' });
});

// ==========================================
// Course Routes
// ==========================================
app.get('/api/courses', async (req: Request, res: Response) => {
  if (supabase) {
    const { data } = await supabase.from('courses').select('*').order('created_at', { ascending: false });
    if (data) memoryStore.courses = data as CourseRecord[];
    return res.json({ courses: data || [] });
  }
  res.json({ courses: memoryStore.courses });
});

app.get('/api/courses/:id', async (req: Request, res: Response) => {
  let course = memoryStore.courses.find(c => c.id === req.params.id);
  if (supabase) {
    const { data } = await supabase.from('courses').select('*').eq('id', req.params.id).maybeSingle();
    if (data) course = data as CourseRecord;
  }
  if (!course) return res.status(404).json({ error: 'Course not found' });

  let userSpin: SpinResultRecord | null = null;
  let userApplication: ApplicationRecord | null = null;

  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];
  if (token) {
    const session = activeTokens.get(token);
    if (session) {
      if (supabase) {
         const { data: s } = await supabase.from('spins').select('*').eq('user_id', session.userId).eq('course_id', course.id).maybeSingle();
         if (s) userSpin = s as SpinResultRecord;
         const { data: a } = await supabase.from('applications').select('*').eq('user_id', session.userId).eq('course_id', course.id).maybeSingle();
         if (a) userApplication = a as ApplicationRecord;
      } else {
         userSpin = memoryStore.spins.find(s => s.user_id === session.userId && s.course_id === course.id) || null;
         userApplication = memoryStore.applications.find(a => a.user_id === session.userId && a.course_id === course.id) || null;
      }
    }
  }

  res.json({ course, userSpin, userApplication });
});

app.post('/api/courses', authenticateToken, requireAdmin, async (req: Request, res: Response) => {
  const newCourse: CourseRecord = {
    id: crypto.randomUUID(),
    title: req.body.title || 'Untitled Course',
    publisher_name: req.body.publisher_name || 'Reg-X Academy',
    publisher_email: req.body.publisher_email || 'support@regx.academy',
    publisher_whatsapp: req.body.publisher_whatsapp || '',
    hero_image_url: req.body.hero_image_url || 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=800&q=80',
    short_description: req.body.short_description || '',
    description: req.body.description || '',
    fee: Number(req.body.fee) || 0,
    duration: req.body.duration || '8 Weeks',
    schedule: req.body.schedule || '',
    eligibility: req.body.eligibility || '',
    benefits: req.body.benefits || [],
    status: req.body.status || 'published',
    discount_spin_enabled: req.body.discount_spin_enabled ?? true,
    advanced_spin_enabled: req.body.advanced_spin_enabled ?? true,
    spin_options: req.body.spin_options && req.body.spin_options.length > 0 ? req.body.spin_options : DEFAULT_SPIN_OPTIONS,
    created_at: new Date().toISOString(),
  };

  if (supabase) {
    const { error } = await supabase.from('courses').insert([{
      ...newCourse,
      benefits: newCourse.benefits,
      spin_options: newCourse.spin_options
    }]);
    if (error) console.error("Supabase insert error:", error);
  }

  memoryStore.courses.unshift(newCourse);
  broadcastUpdate('course_created', newCourse);
  res.status(201).json({ course: newCourse, message: 'Course created successfully' });
});

app.put('/api/courses/:id', authenticateToken, requireAdmin, async (req: Request, res: Response) => {
  let course = memoryStore.courses.find(c => c.id === req.params.id);
  if (supabase && !course) {
    const { data } = await supabase.from('courses').select('*').eq('id', req.params.id).maybeSingle();
    if (data) course = data as CourseRecord;
  }
  if (!course) return res.status(404).json({ error: 'Course not found' });

  const updatedCourse: CourseRecord = {
    ...course,
    ...req.body,
    updated_at: new Date().toISOString(),
  };

  if (supabase) {
    const { error } = await supabase.from('courses').update(updatedCourse).eq('id', req.params.id);
    if (error) console.error("Supabase update error:", error);
  }

  const idx = memoryStore.courses.findIndex(c => c.id === req.params.id);
  if (idx !== -1) {
    memoryStore.courses[idx] = updatedCourse;
  } else {
    memoryStore.courses.push(updatedCourse);
  }

  broadcastUpdate('course_updated', updatedCourse);
  res.json({ course: updatedCourse, message: 'Course updated successfully' });
});

app.delete('/api/courses/:id', authenticateToken, requireAdmin, async (req: Request, res: Response) => {
  let course = memoryStore.courses.find(c => c.id === req.params.id);
  if (supabase && !course) {
    const { data } = await supabase.from('courses').select('id').eq('id', req.params.id).maybeSingle();
    if (data) course = data as any;
  }
  if (!course) return res.status(404).json({ error: 'Course not found' });

  const deletedId = req.params.id;
  if (supabase) {
    await supabase.from('courses').delete().eq('id', deletedId);
  }
  
  const idx = memoryStore.courses.findIndex(c => c.id === deletedId);
  if (idx !== -1) memoryStore.courses.splice(idx, 1);
  
  broadcastUpdate('course_deleted', { id: deletedId });
  res.json({ message: 'Course deleted successfully' });
});

// Lucky Wheel Spin API
app.post('/api/courses/:id/spin', authenticateToken, async (req: Request, res: Response) => {
  const sessionUser = (req as any).user;
  const courseId = req.params.id;

  let existingApp = memoryStore.applications.find(a => a.user_id === sessionUser.userId && a.course_id === courseId);
  if (supabase && !existingApp) {
    const { data } = await supabase.from('applications').select('id').eq('user_id', sessionUser.userId).eq('course_id', courseId).maybeSingle();
    if (data) existingApp = data as any;
  }
  if (existingApp) return res.status(400).json({ error: 'You have already applied for this course.' });

  let existingSpin = memoryStore.spins.find(s => s.user_id === sessionUser.userId && s.course_id === courseId);
  if (supabase && !existingSpin) {
    const { data } = await supabase.from('spins').select('*').eq('user_id', sessionUser.userId).eq('course_id', courseId).maybeSingle();
    if (data) existingSpin = data as any;
  }
  if (existingSpin) return res.status(400).json({ error: 'You have already used your spin for this course.' });

  let course = memoryStore.courses.find(c => c.id === courseId);
  if (supabase && !course) {
    const { data } = await supabase.from('courses').select('*').eq('id', courseId).maybeSingle();
    if (data) course = data as CourseRecord;
  }
  if (!course || course.status !== 'published' || !course.discount_spin_enabled) {
    return res.status(400).json({ error: 'Discount spin is not available for this course.' });
  }

  const options = course.spin_options && course.spin_options.length > 0 ? course.spin_options : DEFAULT_SPIN_OPTIONS;

  // Weighted probability calculation
  const totalProbability = options.reduce((sum, opt) => sum + (Number(opt.probability) || 0), 0) || 100;
  const randomValue = Math.random() * totalProbability;

  let cumulativeProbability = 0;
  let selectedOptionIndex = options.length - 1;
  let selectedOption = options[selectedOptionIndex];

  for (let i = 0; i < options.length; i++) {
    cumulativeProbability += (Number(options[i].probability) || 0);
    if (randomValue <= cumulativeProbability) {
      selectedOption = options[i];
      selectedOptionIndex = i;
      break;
    }
  }

  const discountFraction = (selectedOption.discount_percentage || 0) / 100;
  const final_payable_amount = Math.max(0, Math.round(course.fee - (course.fee * discountFraction)));

  const spinRecord: SpinResultRecord = {
    id: crypto.randomUUID(),
    user_id: sessionUser.userId,
    course_id: course.id,
    discount_percentage: selectedOption.discount_percentage,
    discount_label: selectedOption.label,
    final_payable_amount,
    spin_timestamp: new Date().toISOString(),
  };

  if (supabase) {
    const { error } = await supabase.from('spins').insert([spinRecord]);
    if (error) console.error("Supabase insert spin error:", error);
  }

  memoryStore.spins.unshift(spinRecord);

  res.json({
    success: true,
    spin: spinRecord,
    selectedOptionIndex,
    message: `Congratulations! You won ${selectedOption.label}`,
  });
});

// ==========================================
// Application Routes
// ==========================================
app.post('/api/applications', authenticateToken, async (req: Request, res: Response) => {
  const sessionUser = (req as any).user;
  const { course_id, full_name, university, department, batch, student_id, email, phone, whatsapp_number } = req.body;
  if (!course_id) return res.status(400).json({ error: 'course_id is required' });

  let existingApp = memoryStore.applications.find(a => a.user_id === sessionUser.userId && a.course_id === course_id);
  if (supabase && !existingApp) {
    const { data } = await supabase.from('applications').select('id').eq('user_id', sessionUser.userId).eq('course_id', course_id).maybeSingle();
    if (data) existingApp = data as any;
  }
  if (existingApp) return res.status(400).json({ error: 'You have already applied for this course.' });

  let course = memoryStore.courses.find(c => c.id === course_id);
  if (supabase && !course) {
    const { data } = await supabase.from('courses').select('*').eq('id', course_id).maybeSingle();
    if (data) course = data as CourseRecord;
  }
  if (!course) return res.status(404).json({ error: 'Course not found.' });

  let user = memoryStore.users.find(u => u.id === sessionUser.userId);
  if (supabase && !user) {
    const { data } = await supabase.from('users').select('*').eq('id', sessionUser.userId).maybeSingle();
    if (data) user = data as UserRecord;
  }
  if (!user) return res.status(404).json({ error: 'User not found.' });

  let spin = memoryStore.spins.find(s => s.user_id === sessionUser.userId && s.course_id === course_id);
  if (supabase && !spin) {
    const { data } = await supabase.from('spins').select('*').eq('user_id', sessionUser.userId).eq('course_id', course_id).maybeSingle();
    if (data) spin = data as SpinResultRecord;
  }

  const discount_percentage = spin ? spin.discount_percentage : 0;
  const discount_label = spin ? spin.discount_label : 'No Discount';
  const final_payable_amount = spin ? spin.final_payable_amount : course.fee;
  const spin_timestamp = spin ? spin.spin_timestamp : undefined;

  const now = new Date().toISOString();
  const newApp: ApplicationRecord = {
    id: crypto.randomUUID(),
    user_id: user.id,
    course_id: course.id,
    full_name: full_name || user.full_name,
    university: university || user.university || '',
    department: department || user.department || '',
    batch: batch || user.batch || '',
    student_id: student_id || user.student_id || '',
    email: email || user.email,
    phone: phone || user.phone || '',
    whatsapp_number: whatsapp_number || user.whatsapp_number || '',
    course_title: course.title,
    course_fee: course.fee,
    discount_percentage,
    discount_label,
    final_payable_amount,
    publisher_name: course.publisher_name,
    publisher_email: course.publisher_email,
    publisher_whatsapp: course.publisher_whatsapp || '',
    spin_timestamp,
    applied_at: now,
    created_at: now,
    status: 'pending',
  };

  if (supabase) {
    const { error } = await supabase.from('applications').insert([newApp]);
    if (error) console.error("Supabase insert app error:", error);
  }

  memoryStore.applications.unshift(newApp);
  broadcastUpdate('application_created', newApp);

  res.status(201).json({ application: newApp, message: 'Application submitted successfully' });
});

app.get('/api/applications/my', authenticateToken, async (req: Request, res: Response) => {
  const sessionUser = (req as any).user;
  if (supabase) {
    const { data } = await supabase.from('applications').select('*').eq('user_id', sessionUser.userId).order('created_at', { ascending: false });
    return res.json({ applications: data || [] });
  }
  const userApps = memoryStore.applications.filter(a => a.user_id === sessionUser.userId);
  res.json({ applications: userApps });
});

app.get('/api/admin/applications', authenticateToken, requireAdmin, async (req: Request, res: Response) => {
  if (supabase) {
    const { data } = await supabase.from('applications').select('*').order('created_at', { ascending: false });
    if (data) memoryStore.applications = data as ApplicationRecord[];
    return res.json({ applications: data || [], total: data?.length || 0 });
  }
  res.json({ applications: memoryStore.applications, total: memoryStore.applications.length });
});

app.put('/api/admin/applications/:id/status', authenticateToken, requireAdmin, async (req: Request, res: Response) => {
  const { status } = req.body;
  if (!['pending', 'approved', 'enrolled', 'rejected'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }

  let application = memoryStore.applications.find(a => a.id === req.params.id);
  if (supabase && !application) {
    const { data } = await supabase.from('applications').select('*').eq('id', req.params.id).maybeSingle();
    if (data) application = data as ApplicationRecord;
  }
  if (!application) return res.status(404).json({ error: 'Application not found' });

  if (supabase) {
    const { error } = await supabase.from('applications').update({ status }).eq('id', req.params.id);
    if (error) console.error("Supabase update app error:", error);
  }

  const appIndex = memoryStore.applications.findIndex(a => a.id === req.params.id);
  if (appIndex !== -1) {
    memoryStore.applications[appIndex].status = status;
    application = memoryStore.applications[appIndex];
  } else {
    application.status = status;
    memoryStore.applications.push(application);
  }

  broadcastUpdate('application_status_changed', application);
  res.json({ application, message: 'Application status updated' });
});

// ==========================================
// Admin User Management & Stats
// ==========================================
app.get('/api/admin/users', authenticateToken, requireAdmin, async (req: Request, res: Response) => {
  if (supabase) {
    const { data: users } = await supabase.from('users').select('*').order('created_at', { ascending: false });
    const { data: applications } = await supabase.from('applications').select('user_id');
    const { data: spins } = await supabase.from('spins').select('user_id');
    
    if (users) memoryStore.users = users as UserRecord[];
    
    const usersWithCounts = (users || []).map(u => {
      const { password_hash, ...safe } = u;
      return {
        ...safe,
        application_count: (applications || []).filter(a => a.user_id === u.id).length,
        spin_count: (spins || []).filter(s => s.user_id === u.id).length,
      };
    });
    return res.json({ users: usersWithCounts });
  }

  const usersWithCounts = memoryStore.users.map(u => {
    const { password_hash, ...safe } = u;
    return {
      ...safe,
      application_count: memoryStore.applications.filter(a => a.user_id === u.id).length,
      spin_count: memoryStore.spins.filter(s => s.user_id === u.id).length,
    };
  });

  res.json({ users: usersWithCounts });
});

app.post('/api/admin/users', authenticateToken, requireAdmin, async (req: Request, res: Response) => {
  const cleanEmail = (req.body.email || '').trim().toLowerCase();
  if (cleanEmail === 'briu@cc.com') return res.status(400).json({ error: 'Reserved email.' });

  const existing = memoryStore.users.find(u => u.email === cleanEmail);
  if (existing) return res.status(409).json({ error: 'Email already exists' });

  let userId: string = crypto.randomUUID();
  const password = req.body.password || 'temp1234';

  if (supabase) {
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: cleanEmail,
      password: password,
      options: { data: { full_name: (req.body.full_name || '').trim() || 'New User' } }
    });
    if (!authError && authData.user) {
      userId = authData.user.id;
    }
  }

  const newUser: UserRecord = {
    id: userId,
    email: cleanEmail,
    password_hash: password,
    full_name: (req.body.full_name || '').trim() || 'New User',
    phone: req.body.phone || '',
    whatsapp_number: req.body.whatsapp_number || '',
    university: req.body.university || '',
    department: req.body.department || '',
    batch: req.body.batch || '',
    student_id: req.body.student_id || '',
    role: req.body.role === 'admin' ? 'admin' : 'user',
    created_at: new Date().toISOString(),
  };

  if (supabase) {
    const { error } = await supabase.from('users').insert([newUser]);
    if (error) console.error("Supabase insert user error:", error);
  }

  memoryStore.users.unshift(newUser);

  const { password_hash, ...safeUser } = newUser;
  broadcastUpdate('user_created', safeUser);
  res.status(201).json({ user: safeUser, message: 'User added successfully' });
});

app.delete('/api/admin/users/:id', authenticateToken, requireAdmin, async (req: Request, res: Response) => {
  let user = memoryStore.users.find(u => u.id === req.params.id);
  if (supabase && !user) {
    const { data } = await supabase.from('users').select('*').eq('id', req.params.id).maybeSingle();
    if (data) user = data as UserRecord;
  }
  
  if (!user) return res.status(404).json({ error: 'User not found' });
  if (user.email === 'briu@cc.com') {
    return res.status(403).json({ error: 'Cannot delete the primary admin account' });
  }

  const deletedId = req.params.id;

  if (supabase) {
    await supabase.from('users').delete().eq('id', deletedId);
  }

  const idx = memoryStore.users.findIndex(u => u.id === deletedId);
  if (idx !== -1) {
    memoryStore.users.splice(idx, 1);
  }
  
  broadcastUpdate('user_deleted', { id: deletedId });
  res.json({ message: 'User deleted successfully' });
});

app.get('/api/admin/stats', authenticateToken, requireAdmin, async (req: Request, res: Response) => {
  if (supabase) {
    const { data: users } = await supabase.from('users').select('id');
    const { data: courses } = await supabase.from('courses').select('id, status');
    const { data: applications } = await supabase.from('applications').select('course_fee, final_payable_amount');
    const { data: spins } = await supabase.from('spins').select('discount_percentage');

    const totalUsers = users?.length || 0;
    const totalCourses = courses?.length || 0;
    const publishedCourses = (courses || []).filter(c => c.status === 'published').length;
    const totalApplications = applications?.length || 0;
    const totalSpins = spins?.length || 0;
    const total100PercentWinners = (spins || []).filter(s => s.discount_percentage === 100).length;
    
    const totalProjectedRevenue = (applications || []).reduce((sum, app) => sum + (app.final_payable_amount || 0), 0);
    const totalDiscountAmount = (applications || []).reduce((sum, app) => sum + Math.max(0, (app.course_fee - app.final_payable_amount) || 0), 0);

    return res.json({
      stats: {
        totalUsers,
        totalCourses,
        publishedCourses,
        totalApplications,
        totalSpins,
        total100PercentWinners,
        totalDiscountAmount,
        totalProjectedRevenue,
      }
    });
  }

  const totalUsers = memoryStore.users.length;
  const totalCourses = memoryStore.courses.length;
  const publishedCourses = memoryStore.courses.filter(c => c.status === 'published').length;
  const totalApplications = memoryStore.applications.length;
  const totalSpins = memoryStore.spins.length;
  const total100PercentWinners = memoryStore.spins.filter(s => s.discount_percentage === 100).length;
  
  const totalProjectedRevenue = memoryStore.applications.reduce((sum, app) => sum + (app.final_payable_amount || 0), 0);
  const totalDiscountAmount = memoryStore.applications.reduce((sum, app) => sum + Math.max(0, (app.course_fee - app.final_payable_amount) || 0), 0);

  res.json({
    stats: {
      totalUsers,
      totalCourses,
      publishedCourses,
      totalApplications,
      totalSpins,
      total100PercentWinners,
      totalDiscountAmount,
      totalProjectedRevenue,
    }
  });
});

// ==========================================
// CSV Export Routes
// ==========================================
app.get('/api/admin/export/users.csv', authenticateToken, requireAdmin, async (req: Request, res: Response) => {
  let users = memoryStore.users;
  if (supabase) {
    const { data } = await supabase.from('users').select('*').order('created_at', { ascending: false });
    if (data) users = data as UserRecord[];
  }

  const headers = ['ID', 'Full Name', 'Email', 'Phone', 'WhatsApp', 'Role', 'University', 'Department', 'Batch', 'Student ID', 'Registered At'];
  const rows = users.map(u => [
    u.id,
    `"${(u.full_name || '').replace(/"/g, '""')}"`,
    u.email,
    u.phone || '',
    u.whatsapp_number || '',
    u.role,
    `"${(u.university || '').replace(/"/g, '""')}"`,
    `"${(u.department || '').replace(/"/g, '""')}"`,
    u.batch || '',
    u.student_id || '',
    u.created_at
  ]);

  const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="regx_users.csv"');
  res.send(csvContent);
});

app.get('/api/admin/export/applications.csv', authenticateToken, requireAdmin, async (req: Request, res: Response) => {
  let apps = memoryStore.applications;
  
  if (supabase) {
    let query = supabase.from('applications').select('*').order('created_at', { ascending: false });
    if (req.query.courseId) {
      query = query.eq('course_id', req.query.courseId);
    }
    const { data } = await query;
    if (data) apps = data as ApplicationRecord[];
  } else if (req.query.courseId) {
    apps = apps.filter(a => a.course_id === req.query.courseId);
  }

  const headers = ['App ID', 'Student Name', 'Email', 'Phone', 'WhatsApp', 'University', 'Course Title', 'Course Fee', 'Discount', 'Final Amount', 'Status', 'Applied At'];
  const rows = apps.map(a => [
    a.id,
    `"${(a.full_name || '').replace(/"/g, '""')}"`,
    a.email,
    a.phone || '',
    a.whatsapp_number || '',
    `"${(a.university || '').replace(/"/g, '""')}"`,
    `"${(a.course_title || '').replace(/"/g, '""')}"`,
    a.course_fee,
    `"${a.discount_label || ''}"`,
    a.final_payable_amount,
    a.status,
    a.applied_at || a.created_at
  ]);

  const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="regx_applications.csv"');
  res.send(csvContent);
});

// ==========================================
// Vite Middleware & Production SPA Static
// ==========================================
// Catch-all debug route for unhandled API requests
app.use('/api/*', (req, res) => {
  res.status(404).json({
    error: 'API route not found',
    requestedUrl: req.url,
    originalUrl: req.originalUrl,
    path: req.path
  });
});

async function syncMemoryStoreWithSupabase() {
  if (!supabase) return;
  try {
    console.log('[AI Studio] Syncing memory store from Supabase...');
    const { data: users } = await supabase.from('users').select('*').order('created_at', { ascending: false });
    if (users) memoryStore.users = users as UserRecord[];

    const { data: courses } = await supabase.from('courses').select('*').order('created_at', { ascending: false });
    if (courses) memoryStore.courses = courses as CourseRecord[];

    const { data: spins } = await supabase.from('spins').select('*').order('spin_timestamp', { ascending: false });
    if (spins) memoryStore.spins = spins as SpinResultRecord[];

    const { data: apps } = await supabase.from('applications').select('*').order('created_at', { ascending: false });
    if (apps) memoryStore.applications = apps as ApplicationRecord[];

    console.log(`[AI Studio] Synced: ${memoryStore.users.length} users, ${memoryStore.courses.length} courses, ${memoryStore.applications.length} applications.`);
  } catch (e) {
    console.error('[AI Studio] Failed to sync memory store:', e);
  }
}

async function startServer() {
  await syncMemoryStoreWithSupabase();

  if (process.env.NODE_ENV !== 'production') {
    const vitePkg = 'vite';
    const { createServer: createViteServer } = await import(vitePkg);
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // Only serve static files if not in a serverless environment
    if (!process.env.NETLIFY && !process.env.AWS_EXECUTION_ENV && !process.env.VERCEL) {
      const distPath = path.join(process.cwd(), 'dist');
      app.use(express.static(distPath));
      app.get('*', (req: Request, res: Response) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  if (!process.env.NETLIFY && !process.env.AWS_EXECUTION_ENV && !process.env.VERCEL) {
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Server running on port ${PORT}`);
    });
  }
}

// Ensure Supabase is synced if we are in serverless mode too
if (process.env.NETLIFY || process.env.AWS_EXECUTION_ENV || process.env.VERCEL) {
  syncMemoryStoreWithSupabase().catch(console.error);
} else {
  startServer();
}

export default app;
