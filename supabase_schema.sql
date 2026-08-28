-- Enable UUID extension for generating IDs
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ==========================================
-- 1. USERS TABLE
-- ==========================================
CREATE TABLE IF NOT EXISTS public.users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    full_name TEXT NOT NULL,
    phone TEXT,
    whatsapp_number TEXT,
    university TEXT,
    department TEXT,
    batch TEXT,
    student_id TEXT,
    role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- ==========================================
-- 2. COURSES TABLE
-- ==========================================
CREATE TABLE IF NOT EXISTS public.courses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    publisher_name TEXT NOT NULL,
    publisher_email TEXT NOT NULL,
    publisher_whatsapp TEXT,
    hero_image_url TEXT,
    short_description TEXT,
    description TEXT,
    fee NUMERIC NOT NULL DEFAULT 0,
    duration TEXT,
    schedule TEXT,
    eligibility TEXT,
    benefits JSONB DEFAULT '[]'::jsonb,
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'unpublished')),
    discount_spin_enabled BOOLEAN NOT NULL DEFAULT true,
    advanced_spin_enabled BOOLEAN NOT NULL DEFAULT true,
    spin_options JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- ==========================================
-- 3. SPINS TABLE (Lucky Wheel Results)
-- ==========================================
CREATE TABLE IF NOT EXISTS public.spins (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
    discount_percentage NUMERIC NOT NULL,
    discount_label TEXT NOT NULL,
    final_payable_amount NUMERIC NOT NULL,
    spin_timestamp TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    UNIQUE(user_id, course_id) -- Ensures a user can only spin once per course
);

-- ==========================================
-- 4. APPLICATIONS TABLE
-- ==========================================
CREATE TABLE IF NOT EXISTS public.applications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    university TEXT,
    department TEXT,
    batch TEXT,
    student_id TEXT,
    email TEXT NOT NULL,
    phone TEXT,
    whatsapp_number TEXT,
    course_title TEXT NOT NULL,
    course_fee NUMERIC NOT NULL,
    discount_percentage NUMERIC DEFAULT 0,
    discount_label TEXT,
    final_payable_amount NUMERIC NOT NULL,
    publisher_name TEXT NOT NULL,
    publisher_email TEXT NOT NULL,
    publisher_whatsapp TEXT,
    spin_timestamp TIMESTAMP WITH TIME ZONE,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'enrolled', 'rejected')),
    applied_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    UNIQUE(user_id, course_id) -- Ensures a user can only apply once per course
);

-- ==========================================
-- 5. SEED PRIMARY ADMIN ACCOUNT
-- ==========================================
INSERT INTO public.users (
    id, 
    email, 
    password_hash, 
    full_name, 
    phone, 
    whatsapp_number, 
    university, 
    department, 
    batch, 
    student_id, 
    role
) VALUES (
    uuid_generate_v4(),
    'briu@cc.com', 
    'briucc2026', 
    'Reg-X Primary Administrator', 
    '+8801700000000', 
    '+8801700000000', 
    'BRAC University', 
    'Computer Science and Engineering', 
    '2022', 
    '22100001', 
    'admin'
) ON CONFLICT (email) DO NOTHING;
