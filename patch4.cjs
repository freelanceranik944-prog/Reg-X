const fs = require('fs');
let code = fs.readFileSync('src/components/AuthModal.tsx', 'utf8');

const target = '                </div>\n              <button';
const replacement = '                </div>\n              </div>\n              <button';

if (code.includes(target)) {
  code = code.replace(target, replacement);
  fs.writeFileSync('src/components/AuthModal.tsx', code);
  console.log('patched successfully!');
} else {
  console.log('Target not found.');
}
