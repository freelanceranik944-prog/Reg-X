const fs = require('fs');

let code = fs.readFileSync('server.ts', 'utf8');

code = code.replace(
`  const { course_id } = req.body;
  if (!course_id) return res.status(400).json({ error: 'course_id is required' });

  const { data: existingApp } = await supabase.from('applications').select('id').eq('user_id', sessionUser.userId).eq('course_id', course_id).single();`,
`  const { course_id, full_name, university, department, batch, student_id, email, phone, whatsapp_number } = req.body;
  if (!course_id) return res.status(400).json({ error: 'course_id is required' });

  const { data: existingApp } = await supabase.from('applications').select('id').eq('user_id', sessionUser.userId).eq('course_id', course_id).single();`
);

code = code.replace(
`  const newApp = {
    id: 'app-' + crypto.randomUUID(),
    user_id: user.id,
    course_id: course.id,
    full_name: user.full_name,
    university: user.university,
    department: user.department || '',
    batch: user.batch || '',
    student_id: user.student_id || '',
    email: user.email,
    phone: user.phone || '',
    whatsapp_number: user.whatsapp_number || '',
    course_title: course.title,
    course_fee: course.fee,
    discount_percentage,
    discount_label,
    final_payable_amount,
    publisher_name: course.publisher_name,
    publisher_email: course.publisher_email,
    publisher_whatsapp: course.publisher_whatsapp,
    spin_timestamp,
    status: 'pending'
  };`,
`  const newApp = {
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
  };`
);

fs.writeFileSync('server.ts', code);
console.log('Fixed applications in server.ts');
