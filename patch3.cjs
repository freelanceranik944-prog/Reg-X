const fs = require('fs');
let code = fs.readFileSync('src/components/AuthModal.tsx', 'utf8');

const target = '/>\n                </div>\n              <button';
const replacement = '/>\n                </div>\n              </div>\n              <button';

if (code.includes(target)) {
  code = code.replace(target, replacement);
  fs.writeFileSync('src/components/AuthModal.tsx', code);
  console.log('patched');
} else {
  console.log('Target not found.');
  // Let's print the actual text around it
  const idx = code.indexOf('<button\n                type="submit"');
  if (idx !== -1) {
    console.log('Found button at', idx);
    console.log(code.substring(idx - 100, idx + 50));
  }
}
