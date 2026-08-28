import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import crypto from 'crypto';
import { createServer as createViteServer } from 'vite';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import cors from 'cors';

dotenv.config();

const app = express();
const PORT = 3000;

app.use(cors({ origin: '*' }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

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

const INITIAL_COURSES: CourseRecord[] = [
  {
    id: 'course-1',
    title: 'Full-Stack Web Development & Modern DevOps',
    publisher_name: 'Reg-X Engineering Academy',
    publisher_email: 'support@regx.academy',
    publisher_whatsapp: '+8801712345678',
    hero_image_url: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=800&q=80',
    short_description: 'Master React, TypeScript, Next.js, Node.js, Docker, CI/CD, and Cloud Deployment with hands-on production capstone projects.',
    description: 'A comprehensive 12-week intensive masterclass taking you from core JavaScript fundamentals to architecting distributed cloud applications. Includes real-world microservice design, automated testing, containerization with Docker, and CI/CD pipelines.',
    fee: 8000,
    duration: '12 Weeks (36 Sessions)',
    schedule: 'Mon & Wed 8:00 PM - 10:00 PM (GMT+6)',
    eligibility: 'Basic programming knowledge in JavaScript or Python',
    benefits: [
      'Live Mentorship from Senior Engineers',
      'Full Stack Capstone Portfolio',
      'Verified Certificate of Completion',
      'Job Placement & Interview Assistance',
      'Lifetime Access to Community Discord'
    ],
    status: 'published',
    discount_spin_enabled: true,
    advanced_spin_enabled: true,
    spin_options: DEFAULT_SPIN_OPTIONS,
    created_at: new Date(Date.now() - 10 * 86400000).toISOString(),
  },
  {
    id: 'course-2',
    title: 'AI Engineering: Generative AI, LLMs & Agents',
    publisher_name: 'AI Innovation Lab',
    publisher_email: 'ai-lab@regx.academy',
    publisher_whatsapp: '+8801812345678',
    hero_image_url: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=800&q=80',
    short_description: 'Build production ready AI applications with Gemini 2.0, Claude, OpenAI APIs, LangChain, RAG architectures, and AI Agents.',
    description: 'Learn modern AI engineering principles. Construct Retrieval-Augmented Generation (RAG) pipelines with vector databases, build autonomous multi-agent systems, fine-tune models, and deploy high-throughput AI API services.',
    fee: 12000,
    duration: '10 Weeks (30 Sessions)',
    schedule: 'Tue & Thu 8:00 PM - 10:00 PM (GMT+6)',
    eligibility: 'Python or JavaScript experience',
    benefits: [
      'Hands-on Agentic AI Workflows',
      'Vector DB & RAG Pipeline Implementation',
      'Multi-Modal Gemini Projects',
      'Official Reg-X AI Certification',
      'Industry Expert Guest Lectures'
    ],
    status: 'published',
    discount_spin_enabled: true,
    advanced_spin_enabled: true,
    spin_options: DEFAULT_SPIN_OPTIONS,
    created_at: new Date(Date.now() - 7 * 86400000).toISOString(),
  },
  {
    id: 'course-3',
    title: 'Cloud Architecture & Kubernetes Mastery',
    publisher_name: 'Cloud Native Group',
    publisher_email: 'cloud@regx.academy',
    publisher_whatsapp: '+8801912345678',
    hero_image_url: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=800&q=80',
    short_description: 'Deep dive into AWS, GCP Cloud Run, Kubernetes container orchestration, Terraform IaC, and zero-downtime microservices.',
    description: 'Gain practical experience designing scalable cloud-native architectures on GCP and AWS. Master Kubernetes cluster provisioning, Helm charts, service meshes, observability with Prometheus/Grafana, and Infrastructure as Code with Terraform.',
    fee: 10000,
    duration: '8 Weeks (24 Sessions)',
    schedule: 'Fri & Sat 7:00 PM - 9:30 PM (GMT+6)',
    eligibility: 'Familiarity with Linux terminal and basic networking',
    benefits: [
      'GCP & AWS Cloud Sandbox Access',
      'Kubernetes Cluster Deployment',
      'Terraform & GitHub Actions CI/CD',
      'Resume Review & Mock Interviews'
    ],
    status: 'published',
    discount_spin_enabled: true,
    advanced_spin_enabled: true,
    spin_options: DEFAULT_SPIN_OPTIONS,
    created_at: new Date(Date.now() - 4 * 86400000).toISOString(),
  },
  {
    id: 'course-4',
    title: 'UI/UX Design & Product Strategy Masterclass',
    publisher_name: 'Design Craft Studio',
    publisher_email: 'design@regx.academy',
    publisher_whatsapp: '+8801612345678',
    hero_image_url: 'https://images.unsplash.com/photo-1581291518857-4e27b48ff24e?auto=format&fit=crop&w=800&q=80',
    short_description: 'Transform into an industry-ready Product Designer. Master Figma design systems, wireframing, UX research, and usability testing.',
    description: 'From user psychology and heuristic evaluation to creating scalable component libraries in Figma. Build an end-to-end portfolio case study tested with real users.',
    fee: 7500,
    duration: '8 Weeks (24 Sessions)',
    schedule: 'Sat & Sun 4:00 PM - 6:00 PM (GMT+6)',
    eligibility: 'Open to beginners and transitioning designers',
    benefits: [
      'Figma Advanced Component Systems',
      'Real Client Case Studies',
      'Design Portfolio Review',
      'Certification of UI/UX Excellence'
    ],
    status: 'published',
    discount_spin_enabled: true,
    advanced_spin_enabled: true,
    spin_options: DEFAULT_SPIN_OPTIONS,
    created_at: new Date(Date.now() - 2 * 86400000).toISOString(),
  }
];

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
  const user = memoryStore.users.find(u => u.email === cleanEmail);
  if (!user || user.password_hash !== password) {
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

  const existing = memoryStore.users.find(u => u.email === cleanEmail);
  if (existing) return res.status(409).json({ error: 'An account with this email already exists' });

  const newUser: UserRecord = {
    id: 'user-' + crypto.randomUUID(),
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

  memoryStore.users.unshift(newUser);

  const token = generateToken(newUser);
  const { password_hash, ...safeUser } = newUser;

  broadcastUpdate('user_created', safeUser);
  res.status(201).json({ token, user: safeUser, message: 'Registration successful' });
});

app.get('/api/auth/me', authenticateToken, async (req: Request, res: Response) => {
  const sessionUser = (req as any).user;
  const user = memoryStore.users.find(u => u.id === sessionUser.userId);
  if (!user) return res.status(404).json({ error: 'User not found' });
  const { password_hash, ...safeUser } = user;
  res.json({ user: safeUser });
});

app.put('/api/auth/profile', authenticateToken, async (req: Request, res: Response) => {
  const sessionUser = (req as any).user;
  const userIndex = memoryStore.users.findIndex(u => u.id === sessionUser.userId);
  if (userIndex === -1) return res.status(404).json({ error: 'User not found' });

  const updates = req.body;
  if (updates.password_hash) delete updates.password_hash;
  if (updates.role) delete updates.role;

  if (updates.email && updates.email !== sessionUser.email && sessionUser.email !== 'briu@cc.com') {
    const existing = memoryStore.users.find(u => u.email === updates.email && u.id !== sessionUser.userId);
    if (existing) return res.status(409).json({ error: 'Email already in use' });
  }

  const updatedUser: UserRecord = {
    ...memoryStore.users[userIndex],
    ...updates,
    updated_at: new Date().toISOString(),
  };

  memoryStore.users[userIndex] = updatedUser;
  const { password_hash, ...safeUser } = updatedUser;
  res.json({ user: safeUser, message: 'Profile updated successfully' });
});

// ==========================================
// Course Routes
// ==========================================
app.get('/api/courses', async (req: Request, res: Response) => {
  res.json({ courses: memoryStore.courses });
});

app.get('/api/courses/:id', async (req: Request, res: Response) => {
  const course = memoryStore.courses.find(c => c.id === req.params.id);
  if (!course) return res.status(404).json({ error: 'Course not found' });

  let userSpin: SpinResultRecord | null = null;
  let userApplication: ApplicationRecord | null = null;

  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];
  if (token) {
    const session = activeTokens.get(token);
    if (session) {
      userSpin = memoryStore.spins.find(s => s.user_id === session.userId && s.course_id === course.id) || null;
      userApplication = memoryStore.applications.find(a => a.user_id === session.userId && a.course_id === course.id) || null;
    }
  }

  res.json({ course, userSpin, userApplication });
});

app.post('/api/courses', authenticateToken, requireAdmin, async (req: Request, res: Response) => {
  const newCourse: CourseRecord = {
    id: 'course-' + crypto.randomUUID(),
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

  memoryStore.courses.unshift(newCourse);
  broadcastUpdate('course_created', newCourse);
  res.status(201).json({ course: newCourse, message: 'Course created successfully' });
});

app.put('/api/courses/:id', authenticateToken, requireAdmin, async (req: Request, res: Response) => {
  const idx = memoryStore.courses.findIndex(c => c.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Course not found' });

  const updatedCourse: CourseRecord = {
    ...memoryStore.courses[idx],
    ...req.body,
    updated_at: new Date().toISOString(),
  };

  memoryStore.courses[idx] = updatedCourse;
  broadcastUpdate('course_updated', updatedCourse);
  res.json({ course: updatedCourse, message: 'Course updated successfully' });
});

app.delete('/api/courses/:id', authenticateToken, requireAdmin, async (req: Request, res: Response) => {
  const idx = memoryStore.courses.findIndex(c => c.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Course not found' });

  const deletedId = req.params.id;
  memoryStore.courses.splice(idx, 1);
  broadcastUpdate('course_deleted', { id: deletedId });
  res.json({ message: 'Course deleted successfully' });
});

// Lucky Wheel Spin API
app.post('/api/courses/:id/spin', authenticateToken, async (req: Request, res: Response) => {
  const sessionUser = (req as any).user;
  const courseId = req.params.id;

  const existingApp = memoryStore.applications.find(a => a.user_id === sessionUser.userId && a.course_id === courseId);
  if (existingApp) return res.status(400).json({ error: 'You have already applied for this course.' });

  const existingSpin = memoryStore.spins.find(s => s.user_id === sessionUser.userId && s.course_id === courseId);
  if (existingSpin) return res.status(400).json({ error: 'You have already used your spin for this course.' });

  const course = memoryStore.courses.find(c => c.id === courseId);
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
    id: 'spin-' + crypto.randomUUID(),
    user_id: sessionUser.userId,
    course_id: course.id,
    discount_percentage: selectedOption.discount_percentage,
    discount_label: selectedOption.label,
    final_payable_amount,
    spin_timestamp: new Date().toISOString(),
  };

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

  const existingApp = memoryStore.applications.find(a => a.user_id === sessionUser.userId && a.course_id === course_id);
  if (existingApp) return res.status(400).json({ error: 'You have already applied for this course.' });

  const course = memoryStore.courses.find(c => c.id === course_id);
  if (!course) return res.status(404).json({ error: 'Course not found.' });

  const user = memoryStore.users.find(u => u.id === sessionUser.userId);
  if (!user) return res.status(404).json({ error: 'User not found.' });

  const spin = memoryStore.spins.find(s => s.user_id === sessionUser.userId && s.course_id === course_id);

  const discount_percentage = spin ? spin.discount_percentage : 0;
  const discount_label = spin ? spin.discount_label : 'No Discount';
  const final_payable_amount = spin ? spin.final_payable_amount : course.fee;
  const spin_timestamp = spin ? spin.spin_timestamp : undefined;

  const now = new Date().toISOString();
  const newApp: ApplicationRecord = {
    id: 'app-' + crypto.randomUUID(),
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

  memoryStore.applications.unshift(newApp);
  broadcastUpdate('application_created', newApp);

  res.status(201).json({ application: newApp, message: 'Application submitted successfully' });
});

app.get('/api/applications/my', authenticateToken, async (req: Request, res: Response) => {
  const sessionUser = (req as any).user;
  const userApps = memoryStore.applications.filter(a => a.user_id === sessionUser.userId);
  res.json({ applications: userApps });
});

app.get('/api/admin/applications', authenticateToken, requireAdmin, async (req: Request, res: Response) => {
  res.json({ applications: memoryStore.applications, total: memoryStore.applications.length });
});

app.put('/api/admin/applications/:id/status', authenticateToken, requireAdmin, async (req: Request, res: Response) => {
  const { status } = req.body;
  if (!['pending', 'approved', 'enrolled', 'rejected'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }

  const appIndex = memoryStore.applications.findIndex(a => a.id === req.params.id);
  if (appIndex === -1) return res.status(404).json({ error: 'Application not found' });

  memoryStore.applications[appIndex].status = status;
  const updated = memoryStore.applications[appIndex];

  broadcastUpdate('application_status_changed', updated);
  res.json({ application: updated, message: 'Application status updated' });
});

// ==========================================
// Admin User Management & Stats
// ==========================================
app.get('/api/admin/users', authenticateToken, requireAdmin, async (req: Request, res: Response) => {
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

  const newUser: UserRecord = {
    id: 'user-' + crypto.randomUUID(),
    email: cleanEmail,
    password_hash: req.body.password || 'temp1234',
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

  memoryStore.users.unshift(newUser);

  const { password_hash, ...safeUser } = newUser;
  broadcastUpdate('user_created', safeUser);
  res.status(201).json({ user: safeUser, message: 'User added successfully' });
});

app.delete('/api/admin/users/:id', authenticateToken, requireAdmin, async (req: Request, res: Response) => {
  const user = memoryStore.users.find(u => u.id === req.params.id);
  if (user && user.email === 'briu@cc.com') {
    return res.status(403).json({ error: 'Cannot delete the primary admin account' });
  }

  const idx = memoryStore.users.findIndex(u => u.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'User not found' });

  const deletedId = req.params.id;
  memoryStore.users.splice(idx, 1);
  broadcastUpdate('user_deleted', { id: deletedId });
  res.json({ message: 'User deleted successfully' });
});

app.get('/api/admin/stats', authenticateToken, requireAdmin, async (req: Request, res: Response) => {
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
  const users = memoryStore.users;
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
  if (req.query.courseId) {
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
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
