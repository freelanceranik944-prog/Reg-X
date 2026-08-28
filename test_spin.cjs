const { createClient } = require('@supabase/supabase-js');
const crypto = require('crypto');
require('dotenv').config();

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);

async function test() {
  const email = `test${Date.now()}@test.com`;
  
  // Register via API
  const regRes = await fetch('http://127.0.0.1:3000/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      full_name: 'Test',
      email: email,
      password: 'password123',
      confirm_password: 'password123',
      university: 'MIT'
    })
  });
  
  const regData = await regRes.json();
  const token = regData.token;
  if (!token) {
    console.error('Registration failed:', regData);
    return;
  }
  
  // create course via Supabase
  const { data: course, error: cErr } = await supabase.from('courses').insert({
    id: 'course-' + crypto.randomUUID(),
    title: 'Test Course',
    publisher_name: 'Test Publisher',
    publisher_email: 'pub@test.com',
    fee: 1000,
    duration: '1 week',
    status: 'published',
    discount_spin_enabled: true,
    spin_options: [
      { id: 'opt-100', label: '100% Discount', discount_percentage: 100, probability: 100, color: '#3b82f6' }
    ]
  }).select().single();
  
  if (cErr) {
    console.error('Course creation failed:', cErr);
    return;
  }
  
  // spin via API
  const spinRes = await fetch(`http://127.0.0.1:3000/api/courses/${course.id}/spin`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    }
  });
  
  const spinData = await spinRes.json();
  console.log('Spin Response:', spinData);
}

test();
