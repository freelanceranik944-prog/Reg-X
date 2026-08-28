const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);

async function test() {
  const { data: course } = await supabase.from('courses').select('spin_options').limit(1).single();
  console.log(typeof course.spin_options, Array.isArray(course.spin_options));
}

test();
