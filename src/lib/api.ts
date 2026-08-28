import { User, Course, Application, SpinResult, AdminStats } from '../types';

export function getAuthToken(): string | null {
  return localStorage.getItem('regx_auth_token');
}

export function setAuthToken(token: string) {
  localStorage.setItem('regx_auth_token', token);
}

export function removeAuthToken() {
  localStorage.removeItem('regx_auth_token');
}

async function request<T = any>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {}),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(endpoint, {
    ...options,
    headers,
  });

  const contentType = response.headers.get('content-type');
  let data: any = null;
  if (contentType && contentType.includes('application/json')) {
    data = await response.json();
  } else {
    data = await response.text();
  }

  if (!response.ok) {
    const errorMsg = data && typeof data === 'object' && data.error 
      ? data.error 
      : `Request failed with status ${response.status}`;
    throw new Error(errorMsg);
  }

  return data as T;
}

export const api = {
  // Auth
  login: async (email: string, password: string): Promise<{ token: string; user: User; message: string }> => {
    return request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  register: async (payload: any): Promise<{ token: string; user: User; message: string }> => {
    return request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getMe: async (): Promise<{ user: User }> => {
    return request('/api/auth/me');
  },

  updateProfile: async (profile: Partial<User>): Promise<{ user: User; message: string }> => {
    return request('/api/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(profile),
    });
  },

  // Courses
  getCourses: async (): Promise<{ courses: Course[] }> => {
    return request('/api/courses');
  },

  getCourse: async (id: string): Promise<{ course: Course; userSpin?: SpinResult | null; userApplication?: Application | null }> => {
    return request(`/api/courses/${id}`);
  },

  createCourse: async (course: Partial<Course>): Promise<{ course: Course; message: string }> => {
    return request('/api/courses', {
      method: 'POST',
      body: JSON.stringify(course),
    });
  },

  updateCourse: async (id: string, course: Partial<Course>): Promise<{ course: Course; message: string }> => {
    return request(`/api/courses/${id}`, {
      method: 'PUT',
      body: JSON.stringify(course),
    });
  },

  deleteCourse: async (id: string): Promise<{ message: string }> => {
    return request(`/api/courses/${id}`, {
      method: 'DELETE',
    });
  },

  // Spin
  spinDiscount: async (courseId: string): Promise<{ success: boolean; spin: SpinResult; selectedOptionIndex: number; message: string }> => {
    return request(`/api/courses/${courseId}/spin`, {
      method: 'POST',
    });
  },

  // Applications
  submitApplication: async (payload: any): Promise<{ application: Application; message: string }> => {
    return request('/api/applications', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getMyApplications: async (): Promise<{ applications: Application[] }> => {
    return request('/api/applications/my');
  },

  // Admin
  getAdminStats: async (): Promise<AdminStats> => {
    const res = await request<{ stats: AdminStats }>('/api/admin/stats');
    return res.stats;
  },

  getAdminApplications: async (): Promise<{ applications: Application[]; total: number }> => {
    return request('/api/admin/applications');
  },

  updateApplicationStatus: async (id: string, status: string): Promise<{ application: Application; message: string }> => {
    return request(`/api/admin/applications/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    });
  },

  getAdminUsers: async (): Promise<{ users: (User & { application_count: number; spin_count: number })[] }> => {
    return request('/api/admin/users');
  },

  createAdminUser: async (payload: any): Promise<{ user: User; message: string }> => {
    return request('/api/admin/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  deleteAdminUser: async (id: string): Promise<{ message: string }> => {
    return request(`/api/admin/users/${id}`, {
      method: 'DELETE',
    });
  },

  exportUsersCsvUrl: (): string => {
    const token = getAuthToken();
    return `/api/admin/export/users.csv?token=${encodeURIComponent(token || '')}`;
  },

  exportApplicationsCsvUrl: (courseId?: string): string => {
    const token = getAuthToken();
    const query = courseId ? `&courseId=${encodeURIComponent(courseId)}` : '';
    return `/api/admin/export/applications.csv?token=${encodeURIComponent(token || '')}${query}`;
  },
};
