const fs = require('fs');
let code = fs.readFileSync('src/components/AuthModal.tsx', 'utf8');

const target = '              <button\n                type="submit"';
const replacement = '              </div>\n              <button\n                type="submit"';

if (code.includes(target)) {
  code = code.replace(target, replacement);
  fs.writeFileSync('src/components/AuthModal.tsx', code);
  console.log('patched successfully!');
} else {
  console.log('Target not found.');
}
