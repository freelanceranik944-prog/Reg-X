const { createClient } = require('@supabase/supabase-js');
try {
  const supabase = createClient('', '');
  console.log('Success');
} catch (e) {
  console.log('Error:', e.message);
}
