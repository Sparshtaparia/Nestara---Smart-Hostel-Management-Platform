const fs = require('fs');
const path = require('path');

const dirs = [
    path.join(__dirname, 'hostelflow-web/src/pages'),
    path.join(__dirname, 'hostelflow-web/src/components')
];

const exactReplacements = {
    'border-slate-200': 'border-slate-300',
    'dark:border-slate-800': 'dark:border-slate-700',
    'dark:bg-slate-900': 'dark:bg-slate-800',
    'dark:bg-slate-900/60': 'dark:bg-slate-800/90',
    'dark:bg-white/60': '', // Remove conflicting class
    'text-slate-600': 'text-slate-700',
    'text-slate-500': 'text-slate-600',
    'dark:text-slate-400': 'dark:text-slate-300',
    'dark:text-slate-500': 'dark:text-slate-400',
    'bg-white dark:bg-white': 'bg-white', // cleanup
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
            
            // Apply replacements
            for (const [oldClass, newClass] of Object.entries(exactReplacements)) {
                // we split content by oldClass to replace it exactly, preventing regex issues
                // but need to be careful with words boundaries so we don't match text-slate-500 inside dark:text-slate-500
                const regex = new RegExp(`(?<!dark:)\\b${oldClass.replace(/\//g, '\\/').replace(/:/g, '\\:')}\\b`, 'g');
                
                // For dark: classes we don't need the negative lookbehind
                const actualRegex = oldClass.includes('dark:') ? 
                    new RegExp(`\\b${oldClass.replace(/\//g, '\\/').replace(/:/g, '\\:')}\\b`, 'g') :
                    new RegExp(`(?<!dark:)\\b${oldClass.replace(/\//g, '\\/').replace(/:/g, '\\:')}\\b`, 'g');

                if (actualRegex.test(content)) {
                    content = content.replace(actualRegex, newClass);
                    modified = true;
                }
            }

            // Cleanup any double spaces created by empty replacements
            if (content.includes('  ')) {
                content = content.replace(/  +/g, ' ');
                modified = true;
            }
            
            if (modified) {
                fs.writeFileSync(fullPath, content, 'utf8');
                console.log(`Polished UI UX in ${file}`);
            }
        }
    }
}

dirs.forEach(processDirectory);
console.log('UI UX polish complete.');
