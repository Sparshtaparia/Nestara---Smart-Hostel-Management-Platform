const fs = require('fs');
const path = require('path');

const directory = path.join(__dirname, 'hostelflow-web/src');

const mappings = {
    'bg-cyan-500/10': 'bg-cyan-50 dark:bg-cyan-500/10',
    'bg-emerald-500/10': 'bg-emerald-50 dark:bg-emerald-500/10',
    'bg-purple-500/10': 'bg-purple-50 dark:bg-purple-500/10',
    'bg-red-500/10': 'bg-red-50 dark:bg-red-500/10',
    'bg-orange-500/10': 'bg-orange-50 dark:bg-orange-500/10',
    'bg-blue-500/10': 'bg-blue-50 dark:bg-blue-500/10',
    'text-cyan-400': 'text-cyan-700 dark:text-cyan-400',
    'text-emerald-400': 'text-emerald-600 dark:text-emerald-400',
    'text-purple-400': 'text-purple-700 dark:text-purple-400',
    'text-red-400': 'text-red-600 dark:text-red-400',
    'text-orange-400': 'text-orange-600 dark:text-orange-400',
    'text-blue-400': 'text-blue-600 dark:text-blue-400',
    'blur-\\[120px\\]': 'hidden dark:block blur-[120px]',
    'text-slate-500': 'text-slate-600 dark:text-slate-500'
};

function processDirectory(dir) {
    if (!fs.existsSync(dir)) return;
    const files = fs.readdirSync(dir);
    for (const file of files) {
        const fullPath = path.join(dir, file);
        if (fs.statSync(fullPath).isDirectory()) {
            processDirectory(fullPath);
        } else if (fullPath.endsWith('.jsx')) {
            let content = fs.readFileSync(fullPath, 'utf8');
            let modified = false;
            
            for (const [oldClass, newClass] of Object.entries(mappings)) {
                const regex = new RegExp(`(?<!dark:)\\b${oldClass}\\b`, 'g');
                if (regex.test(content)) {
                    content = content.replace(regex, newClass);
                    modified = true;
                }
            }
            
            if (modified) {
                fs.writeFileSync(fullPath, content, 'utf8');
                console.log(`Polished Light Theme in ${file}`);
            }
        }
    }
}

processDirectory(directory);
console.log('Light theme polish complete.');
