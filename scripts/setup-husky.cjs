const fs = require('fs');
const { execFileSync } = require('child_process');
const path = require('path');

const gitDirectory = path.join(process.cwd(), '.git');

if (!fs.existsSync(gitDirectory)) {
  process.exit(0);
}

execFileSync('pnpm', ['exec', 'husky'], {
  stdio: 'inherit',
});
