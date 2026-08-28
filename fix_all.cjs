const fs = require('fs');
let code = fs.readFileSync('src/components/AuthModal.tsx', 'utf8');

// Undo the bad patch on the login button
code = code.replace(
`              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-2xl neo-btn-primary font-bold text-xs flex items-center justify-center gap-2 mt-2 disabled:opacity-60"`,
`              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-2xl neo-btn-primary font-bold text-xs flex items-center justify-center gap-2 mt-2 disabled:opacity-60"`
);

// Apply the correct patch on the register button
code = code.replace(
`                </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-2xl neo-btn-primary font-bold text-xs flex items-center justify-center gap-2 mt-3 disabled:opacity-60"`,
`                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-2xl neo-btn-primary font-bold text-xs flex items-center justify-center gap-2 mt-3 disabled:opacity-60"`
);

fs.writeFileSync('src/components/AuthModal.tsx', code);
console.log('fixed');
