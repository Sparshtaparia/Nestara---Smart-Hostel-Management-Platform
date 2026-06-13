const fs = require('fs');
const path = require('path');

const dirs = [
  path.join(__dirname, 'hostelflow-web/src'),
  path.join(__dirname, 'hostelflow-api'),
  path.join(__dirname, 'hostelflow-ai')
];

function processDirectory(dir) {
    if (!fs.existsSync(dir)) return;
    const files = fs.readdirSync(dir);
    for (const file of files) {
        if (file === 'node_modules' || file === 'venv' || file === '.git' || file === 'dist' || file.startsWith('.')) continue;
        const fullPath = path.join(dir, file);
        if (fs.statSync(fullPath).isDirectory()) {
            processDirectory(fullPath);
        } else if (fullPath.endsWith('.jsx') || fullPath.endsWith('.js') || fullPath.endsWith('.py')) {
            let content = fs.readFileSync(fullPath, 'utf8');
            let modified = false;
            
            if (content.includes('HostelFlow')) {
                content = content.replace(/HostelFlow/g, 'Nestara');
                modified = true;
            }
            if (content.includes('HOSTELFLOW')) {
                content = content.replace(/HOSTELFLOW/g, 'NESTARA');
                modified = true;
            }
            if (content.includes('$')) {
                // Replacing currency $ with ₹
                // Specifically look for $ followed by digits
                const currencyRegex = /\$(\d+)/g;
                if (currencyRegex.test(content)) {
                    content = content.replace(currencyRegex, '₹$1');
                    modified = true;
                }
            }
            // For the logo text: HOSTEL FLOW -> NEST ARA
            if (content.includes('HOSTEL')) {
               content = content.replace(/HOSTEL<\/span>/g, 'NEST</span>');
               modified = true;
            }
            if (content.includes('FLOW</span>')) {
               content = content.replace(/FLOW<\/span>/g, 'ARA</span>');
               modified = true;
            }

            if (modified) {
                fs.writeFileSync(fullPath, content, 'utf8');
                console.log(`Updated ${fullPath}`);
            }
        }
    }
}

dirs.forEach(processDirectory);
console.log('Update complete.');
