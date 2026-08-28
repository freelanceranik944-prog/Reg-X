export type UserRole = 'user' | 'admin';

export interface User {
  id: string;
  email: string;
  full_name: string;
  phone?: string;
  whatsapp_number?: string;
  university?: string;
  department?: string;
  batch?: string;
  student_id?: string;
  role: UserRole;
  created_at: string;
  updated_at?: string;
}

export type CourseStatus = 'draft' | 'published' | 'unpublished';

export interface SpinOption {
  id: string;
  label: string;
  discount_percentage: number;
  probability: number; // in percentage, e.g. 5 for 5%
  color?: string;
  text_color?: string;
}

export interface Course {
  id: string;
  title: string;
  publisher_name: string;
  publisher_email: string;
  publisher_whatsapp: string;
  hero_image_url: string;
  short_description: string;
  description: string;
  fee: number; // in BDT or currency
  duration: string;
  schedule?: string;
  eligibility?: string;
  benefits?: string[];
  status: CourseStatus;
  discount_spin_enabled: boolean;
  advanced_spin_enabled: boolean;
  spin_options: SpinOption[];
  created_at: string;
  updated_at?: string;
}

export interface SpinResult {
  id: string;
  user_id: string;
  course_id: string;
  discount_percentage: number;
  discount_label: string;
  final_payable_amount: number;
  spin_timestamp: string;
}

export interface Application {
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

export interface AdminStats {
  totalUsers: number;
  totalCourses: number;
  publishedCourses: number;
  totalApplications: number;
  totalSpins: number;
  total100PercentWinners: number;
  totalDiscountAmount: number;
  totalProjectedRevenue: number;
}
