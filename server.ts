import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import crypto from 'crypto';
import { createServer as createViteServer } from 'vite';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import cors from 'cors';
dotenv.config();

const app = express();
const PORT = 3000;
app.use(cors({ origin: '*' }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

const supabaseUrl = process.env.VITE_SUPABASE_URL || '';
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || '';
const supabase = createClient(supabaseUrl, supabaseKey);

// ==========================================
// Types
// ==========================================
interface UserRecord { id: string; email: string; password_hash: string; full_name: string; phone: string; whatsapp_number: string; university: string; department: string; batch: string; student_id: string; role: 'user' | 'admin'; created_at: string; updated_at: string; }
interface SpinOption { id: string; label: string; discount_percentage: number; probability: number; color?: string; }
interface CourseRecord { id: string; title: string; publisher_name: string; publisher_email: string; publisher_whatsapp: string; hero_image_url: string; short_description: string; description: string; fee: number; duration: string; schedule: string; eligibility: string; benefits: string[]; status: 'draft' | 'published' | 'unpublished'; discount_spin_enabled: boolean; advanced_spin_enabled: boolean; spin_options: SpinOption[]; created_at: string; updated_at: string; }
interface SpinResultRecord { id: string; user_id: string; course_id: string; discount_percentage: number; discount_label: string; final_payable_amount: number; spin_timestamp: string; }
interface ApplicationRecord { id: string; user_id: string; course_id: string; full_name: string; university: string; department: string; batch: string; student_id: string; email: string; phone: string; whatsapp_number: string; course_title: string; course_fee: number; discount_percentage: number; discount_label: string; final_payable_amount: number; publisher_name: string; publisher_email: string; publisher_whatsapp: string; spin_timestamp?: string; applied_at: string; created_at: string; status: 'pending' | 'approved' | 'enrolled' | 'rejected'; }

// ==========================================
// Authentication & Sessions
// ==========================================
const activeTokens = new Map<string, { userId: string, role: string, email: string }>();

function generateToken(user: any): string {
  const token = 'regx_' + crypto.randomBytes(32).toString('hex');
  activeTokens.set(token, { userId: user.id, role: user.role, email: user.email });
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
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin privileges required' });
  }
  next();
}

// ==========================================
// SSE Realtime
// ==========================================
const sseClients: Response[] = [];
function broadcastUpdate(type: string, data?: any) {
  sseClients.forEach(client => {
    client.write(`data: ${JSON.stringify({ type, data })}\n\n`);
  });
}

app.get('/api/realtime/stream', (req: Request, res: Response) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();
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
  
  if (cleanEmail === 'briu@cc.com' && password === 'briucc2026') {
    const { data: admin, error } = await supabase.from('users').select('*').eq('email', cleanEmail).single();
    let adminUser = admin;
    if (error && error.code === 'PGRST116') {
      const newAdmin = {
        id: 'admin-' + crypto.randomUUID(),
        email: cleanEmail,
        password_hash: 'briucc2026',
        full_name: 'Reg-X Primary Administrator',
        role: 'admin'
      };
      const { data: created, error: insertError } = await supabase.from('users').insert(newAdmin).select().single();
      if (insertError) return res.status(500).json({ error: insertError.message });
      adminUser = created;
    } else if (admin) {
      if (admin.role !== 'admin') {
         const { data: updated } = await supabase.from('users').update({ role: 'admin' }).eq('id', admin.id).select().single();
         adminUser = updated;
      }
    }
    const token = generateToken(adminUser);
    const { password_hash, ...safeUser } = adminUser;
    return res.json({ token, user: safeUser, message: 'Primary Admin login successful' });
  }

  const { data: user, error } = await supabase.from('users').select('*').eq('email', cleanEmail).single();
  if (error || !user || user.password_hash !== password) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }
  
  if (user.role === 'admin' && user.email !== 'briu@cc.com') {
    const { data: updated } = await supabase.from('users').update({ role: 'user' }).eq('id', user.id).select().single();
    user.role = 'user';
  }

  const token = generateToken(user);
  const { password_hash, ...safeUser } = user;
  res.json({ token, user: safeUser, message: 'User login successful' });
});

app.post('/api/auth/register', async (req: Request, res: Response) => {
  const { full_name, email, password, confirm_password } = req.body;
  if (!full_name || !email || !password) return res.status(400).json({ error: 'Required fields missing' });
  if (password !== confirm_password) return res.status(400).json({ error: 'Passwords do not match' });

  const cleanEmail = email.trim().toLowerCase();
  if (cleanEmail === 'briu@cc.com') return res.status(400).json({ error: 'Reserved admin email cannot be registered normally.' });

  const { data: existing } = await supabase.from('users').select('id').eq('email', cleanEmail).single();
  if (existing) return res.status(409).json({ error: 'An account with this email already exists' });

  const newUser = {
    id: 'user-' + crypto.randomUUID(),
    email: cleanEmail,
    password_hash: password,
    full_name: full_name.trim(),
    phone: req.body.phone ? req.body.phone.trim() : null,
    whatsapp_number: req.body.whatsapp_number ? req.body.whatsapp_number.trim() : null,
    university: '',
    department: null,
    batch: null,
    student_id: null,
    role: 'user'
  };

  const { data: inserted, error } = await supabase.from('users').insert(newUser).select().single();
  if (error) return res.status(500).json({ error: error.message });

  const token = generateToken(inserted);
  const { password_hash, ...safeUser } = inserted;
  broadcastUpdate('new_user', safeUser);
  res.status(201).json({ token, user: safeUser, message: 'Registration successful' });
});

app.get('/api/auth/me', authenticateToken, async (req: Request, res: Response) => {
  const sessionUser = (req as any).user;
  const { data: user, error } = await supabase.from('users').select('*').eq('id', sessionUser.userId).single();
  if (error || !user) return res.status(404).json({ error: 'User not found' });
  const { password_hash, ...safeUser } = user;
  res.json({ user: safeUser });
});

app.put('/api/auth/profile', authenticateToken, async (req: Request, res: Response) => {
  const sessionUser = (req as any).user;
  const updates = req.body;
  
  if (updates.password_hash) delete updates.password_hash;
  if (updates.role) delete updates.role;
  if (updates.email && updates.email !== sessionUser.email && sessionUser.email !== 'briu@cc.com') {
    const { data: existing } = await supabase.from('users').select('id').eq('email', updates.email).single();
    if (existing) return res.status(409).json({ error: 'Email already in use' });
  }

  const { data: updated, error } = await supabase.from('users').update({ ...updates, updated_at: new Date().toISOString() }).eq('id', sessionUser.userId).select().single();
  if (error) return res.status(500).json({ error: error.message });
  
  const { password_hash, ...safeUser } = updated;
  res.json({ user: safeUser, message: 'Profile updated successfully' });
});

// ==========================================
// Course Routes
// ==========================================
app.get('/api/courses', async (req: Request, res: Response) => {
  const { data: courses, error } = await supabase.from('courses').select('*').order('created_at', { ascending: false });
  if (error) return res.status(500).json({ error: error.message });
  res.json({ courses });
});

app.get('/api/courses/:id', async (req: Request, res: Response) => {
  const { data: course, error } = await supabase.from('courses').select('*').eq('id', req.params.id).single();
  if (error) return res.status(404).json({ error: 'Course not found' });
  res.json({ course });
});

app.post('/api/courses', authenticateToken, requireAdmin, async (req: Request, res: Response) => {
  const newCourse = {
    ...req.body,
    id: 'course-' + crypto.randomUUID(),
  };
  const { data: inserted, error } = await supabase.from('courses').insert(newCourse).select().single();
  if (error) return res.status(500).json({ error: error.message });
  broadcastUpdate('course_added', inserted);
  res.status(201).json({ course: inserted, message: 'Course created successfully' });
});

app.put('/api/courses/:id', authenticateToken, requireAdmin, async (req: Request, res: Response) => {
  const { data: updated, error } = await supabase.from('courses').update({ ...req.body, updated_at: new Date().toISOString() }).eq('id', req.params.id).select().single();
  if (error) return res.status(500).json({ error: error.message });
  broadcastUpdate('course_updated', updated);
  res.json({ course: updated, message: 'Course updated successfully' });
});

app.delete('/api/courses/:id', authenticateToken, requireAdmin, async (req: Request, res: Response) => {
  const { error } = await supabase.from('courses').delete().eq('id', req.params.id);
  if (error) return res.status(500).json({ error: error.message });
  broadcastUpdate('course_deleted', req.params.id);
  res.json({ message: 'Course deleted successfully' });
});

app.post('/api/courses/:id/spin', authenticateToken, async (req: Request, res: Response) => {
  const sessionUser = (req as any).user;
  const courseId = req.params.id;

  const { data: existingApp } = await supabase.from('applications').select('id').eq('user_id', sessionUser.userId).eq('course_id', courseId).single();
  if (existingApp) return res.status(400).json({ error: 'You have already applied for this course.' });

  const { data: existingSpin } = await supabase.from('spins').select('id').eq('user_id', sessionUser.userId).eq('course_id', courseId).single();
  if (existingSpin) return res.status(400).json({ error: 'You have already used your spin for this course.' });

  const { data: course } = await supabase.from('courses').select('*').eq('id', courseId).single();
  if (!course || course.status !== 'published' || !course.discount_spin_enabled) {
    return res.status(400).json({ error: 'Discount spin is not available for this course.' });
  }

  const randomValue = Math.random() * 100;
  let cumulativeProbability = 0;
  let selectedOptionIndex = course.spin_options.length - 1;
  let selectedOption = course.spin_options[selectedOptionIndex];

  for (let i = 0; i < course.spin_options.length; i++) {
    const option = course.spin_options[i];
    cumulativeProbability += option.probability;
    if (randomValue <= cumulativeProbability) {
      selectedOption = option;
      selectedOptionIndex = i;
      break;
    }
  }

  const final_payable_amount = Math.max(0, course.fee - (course.fee * (selectedOption.discount_percentage / 100)));
  
  const spinRecord = {
    id: 'spin-' + crypto.randomUUID(),
    user_id: sessionUser.userId,
    course_id: course.id,
    discount_percentage: selectedOption.discount_percentage,
    discount_label: selectedOption.label,
    final_payable_amount
  };

  const { data: inserted, error } = await supabase.from('spins').insert(spinRecord).select().single();
  if (error) return res.status(500).json({ error: error.message });

  res.json({
    spin: inserted,
    selectedOptionIndex,
    message: `Congratulations! You won ${selectedOption.label}`
  });
});

// ==========================================
// Application Routes
// ==========================================
app.post('/api/applications', authenticateToken, async (req: Request, res: Response) => {
  const sessionUser = (req as any).user;
  const { course_id, full_name, university, department, batch, student_id, email, phone, whatsapp_number } = req.body;
  if (!course_id) return res.status(400).json({ error: 'course_id is required' });

  const { data: existingApp } = await supabase.from('applications').select('id').eq('user_id', sessionUser.userId).eq('course_id', course_id).single();
  if (existingApp) return res.status(400).json({ error: 'You have already applied for this course.' });

  const { data: course } = await supabase.from('courses').select('*').eq('id', course_id).single();
  if (!course) return res.status(404).json({ error: 'Course not found.' });

  const { data: user } = await supabase.from('users').select('*').eq('id', sessionUser.userId).single();
  if (!user) return res.status(404).json({ error: 'User not found.' });

  const { data: spin } = await supabase.from('spins').select('*').eq('user_id', sessionUser.userId).eq('course_id', course_id).single();

  const discount_percentage = spin ? spin.discount_percentage : 0;
  const discount_label = spin ? spin.discount_label : 'No Discount';
  const final_payable_amount = spin ? spin.final_payable_amount : course.fee;
  const spin_timestamp = spin ? spin.spin_timestamp : undefined;

  const newApp = {
    id: 'app-' + crypto.randomUUID(),
    user_id: user.id,
    course_id: course.id,
    full_name: full_name || user.full_name,
    university: university || user.university,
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
    status: 'pending'
  };

  const { data: inserted, error } = await supabase.from('applications').insert(newApp).select().single();
  if (error) return res.status(500).json({ error: error.message });

  broadcastUpdate('new_application', inserted);
  res.status(201).json({ application: inserted, message: 'Application submitted successfully' });
});

app.get('/api/applications/my', authenticateToken, async (req: Request, res: Response) => {
  const sessionUser = (req as any).user;
  const { data: applications, error } = await supabase.from('applications').select('*').eq('user_id', sessionUser.userId).order('applied_at', { ascending: false });
  if (error) return res.status(500).json({ error: error.message });
  res.json({ applications });
});

app.get('/api/admin/applications', authenticateToken, requireAdmin, async (req: Request, res: Response) => {
  const { data: applications, error } = await supabase.from('applications').select('*').order('applied_at', { ascending: false });
  if (error) return res.status(500).json({ error: error.message });
  res.json({ applications });
});

app.put('/api/admin/applications/:id/status', authenticateToken, requireAdmin, async (req: Request, res: Response) => {
  const { status } = req.body;
  if (!['pending', 'approved', 'enrolled', 'rejected'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }

  const { data: updated, error } = await supabase.from('applications').update({ status }).eq('id', req.params.id).select().single();
  if (error) return res.status(500).json({ error: error.message });
  
  broadcastUpdate('application_status_changed', updated);
  res.json({ application: updated, message: 'Application status updated' });
});

// ==========================================
// Admin User Management
// ==========================================
app.get('/api/admin/users', authenticateToken, requireAdmin, async (req: Request, res: Response) => {
  const { data: users, error } = await supabase.from('users').select('*').order('created_at', { ascending: false });
  if (error) return res.status(500).json({ error: error.message });
  
  // Also get applications count per user
  const { data: applications } = await supabase.from('applications').select('user_id');
  
  const usersWithCounts = users.map(u => {
    const { password_hash, ...safe } = u;
    return {
      ...safe,
      application_count: applications ? applications.filter(a => a.user_id === u.id).length : 0
    };
  });
  
  res.json({ users: usersWithCounts });
});

app.post('/api/admin/users', authenticateToken, requireAdmin, async (req: Request, res: Response) => {
  const cleanEmail = req.body.email.trim().toLowerCase();
  if (cleanEmail === 'briu@cc.com') return res.status(400).json({ error: 'Reserved email.' });

  const { data: existing } = await supabase.from('users').select('id').eq('email', cleanEmail).single();
  if (existing) return res.status(409).json({ error: 'Email already exists' });

  const newUser = {
    ...req.body,
    id: 'user-' + crypto.randomUUID(),
    email: cleanEmail,
    password_hash: req.body.password || 'temp1234',
  };
  delete newUser.password; // remove plain text from body if present

  const { data: inserted, error } = await supabase.from('users').insert(newUser).select().single();
  if (error) return res.status(500).json({ error: error.message });
  
  const { password_hash, ...safeUser } = inserted;
  broadcastUpdate('new_user', safeUser);
  res.status(201).json({ user: safeUser, message: 'User added successfully' });
});

app.delete('/api/admin/users/:id', authenticateToken, requireAdmin, async (req: Request, res: Response) => {
  const { data: user } = await supabase.from('users').select('email').eq('id', req.params.id).single();
  if (user && user.email === 'briu@cc.com') {
    return res.status(403).json({ error: 'Cannot delete the primary admin account' });
  }

  const { error } = await supabase.from('users').delete().eq('id', req.params.id);
  if (error) return res.status(500).json({ error: error.message });
  
  broadcastUpdate('user_deleted', req.params.id);
  res.json({ message: 'User deleted successfully' });
});

app.get('/api/admin/stats', authenticateToken, requireAdmin, async (req: Request, res: Response) => {
  const { count: totalUsers } = await supabase.from('users').select('*', { count: 'exact', head: true });
  const { count: totalCourses } = await supabase.from('courses').select('*', { count: 'exact', head: true });
  const { count: publishedCourses } = await supabase.from('courses').select('*', { count: 'exact', head: true }).eq('status', 'published');
  const { count: totalApplications } = await supabase.from('applications').select('*', { count: 'exact', head: true });
  const { count: totalSpins } = await supabase.from('spins').select('*', { count: 'exact', head: true });
  const { count: total100PercentWinners } = await supabase.from('spins').select('*', { count: 'exact', head: true }).eq('discount_percentage', 100);
  
  const { data: appsData } = await supabase.from('applications').select('final_payable_amount');
  const totalProjectedRevenue = (appsData || []).reduce((acc, app) => acc + (app.final_payable_amount || 0), 0);

  res.json({
    stats: {
      totalUsers: totalUsers || 0,
      totalCourses: totalCourses || 0,
      publishedCourses: publishedCourses || 0,
      totalApplications: totalApplications || 0,
      totalSpins: totalSpins || 0,
      total100PercentWinners: total100PercentWinners || 0,
      totalProjectedRevenue
    }
  });
});

// ==========================================
// Exports
// ==========================================
app.get('/api/admin/export/users.csv', authenticateToken, requireAdmin, async (req: Request, res: Response) => {
  const { data: users } = await supabase.from('users').select('*').order('created_at', { ascending: false });
  if (!users) return res.status(500).json({ error: 'Failed to fetch users' });

  const headers = ['ID', 'Full Name', 'Email', 'Phone', 'WhatsApp', 'Role', 'University', 'Department', 'Batch', 'Student ID', 'Registered At'];
  const rows = users.map(u => [
    u.id,
    `"${u.full_name}"`,
    u.email,
    u.phone || '',
    u.whatsapp_number || '',
    u.role,
    `"${u.university || ''}"`,
    `"${u.department || ''}"`,
    u.batch || '',
    u.student_id || '',
    new Date(u.created_at).toISOString()
  ]);

  const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="regx_users.csv"');
  res.send(csvContent);
});

app.get('/api/admin/export/applications.csv', authenticateToken, requireAdmin, async (req: Request, res: Response) => {
  let query = supabase.from('applications').select('*').order('applied_at', { ascending: false });
  if (req.query.courseId) {
    query = query.eq('course_id', req.query.courseId as string);
  }
  const { data: apps } = await query;
  if (!apps) return res.status(500).json({ error: 'Failed to fetch applications' });

  const headers = ['App ID', 'Student Name', 'Email', 'Phone', 'WhatsApp', 'University', 'Course Title', 'Course Fee', 'Discount', 'Final Amount', 'Status', 'Applied At'];
  const rows = apps.map(a => [
    a.id,
    `"${a.full_name}"`,
    a.email,
    a.phone || '',
    a.whatsapp_number || '',
    `"${a.university || ''}"`,
    `"${a.course_title}"`,
    a.course_fee,
    `"${a.discount_label}"`,
    a.final_payable_amount,
    a.status,
    new Date(a.applied_at || a.created_at).toISOString()
  ]);

  const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="regx_applications.csv"');
  res.send(csvContent);
});

// Vite Middleware for SPA development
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
