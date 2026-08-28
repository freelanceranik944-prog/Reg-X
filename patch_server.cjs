const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

code = code.replace(
`  const { full_name, email, password, confirm_password, phone, whatsapp_number, university, department, batch, student_id } = req.body;
  if (!full_name || !email || !password || !university) return res.status(400).json({ error: 'Required fields missing' });`,
`  const { full_name, email, password, confirm_password } = req.body;
  if (!full_name || !email || !password) return res.status(400).json({ error: 'Required fields missing' });`
);

code = code.replace(
`    university: university.trim(),
    department: department ? department.trim() : null,
    batch: batch ? batch.trim() : null,
    student_id: student_id ? student_id.trim() : null,`,
`    university: '',
    department: null,
    batch: null,
    student_id: null,`
);

fs.writeFileSync('server.ts', code);
console.log('patched server.ts');
