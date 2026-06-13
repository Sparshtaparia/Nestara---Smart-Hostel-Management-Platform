const fs = require('fs');
const path = require('path');

const directory = path.join(__dirname, 'src');

const mappings = {
    'bg-slate-950': 'bg-slate-50 dark:bg-slate-950',
    'bg-slate-900': 'bg-white dark:bg-slate-900',
    'bg-slate-800': 'bg-slate-100 dark:bg-slate-800',
    'text-slate-100': 'text-slate-900 dark:text-slate-100',
    'text-slate-200': 'text-slate-800 dark:text-slate-200',
    'text-slate-300': 'text-slate-700 dark:text-slate-300',
    'text-slate-400': 'text-slate-600 dark:text-slate-400',
    'text-slate-500': 'text-slate-500 dark:text-slate-500', // neutral
    'border-slate-800': 'border-slate-200 dark:border-slate-800',
    'border-slate-700': 'border-slate-300 dark:border-slate-700',
    'bg-slate-900/50': 'bg-white/50 dark:bg-slate-900/50',
    'bg-slate-900/60': 'bg-white/60 dark:bg-slate-900/60',
    'bg-slate-900/80': 'bg-white/80 dark:bg-slate-900/80',
};

function processDirectory(dir) {
    const files = fs.readdirSync(dir);
    for (const file of files) {
        const fullPath = path.join(dir, file);
        if (fs.statSync(fullPath).isDirectory()) {
            processDirectory(fullPath);
        } else if (fullPath.endsWith('.jsx')) {
            let content = fs.readFileSync(fullPath, 'utf8');
            let modified = false;
            
            for (const [oldClass, newClass] of Object.entries(mappings)) {
                // regex to match the exact word, avoiding double replacing
                const regex = new RegExp(`\\b${oldClass.replace(/\//g, '\\/')}\\b(?![\\w-])(?! dark:)`, 'g');
                if (regex.test(content)) {
                    content = content.replace(regex, newClass);
                    modified = true;
                }
            }
            
            if (modified) {
                fs.writeFileSync(fullPath, content, 'utf8');
                console.log(`Updated ${file}`);
            }
        }
    }
}

processDirectory(directory);
console.log('Theme conversion complete.');
