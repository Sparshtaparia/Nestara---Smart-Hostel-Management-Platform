import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../ThemeContext';
import { motion } from 'framer-motion';

const ThemeToggle = () => {
 const { theme, toggleTheme } = useTheme();

 return (
 <motion.button
 whileTap={{ scale: 0.9 }}
 onClick={toggleTheme}
 className="p-2 rounded-xl bg-slate-200 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-800 transition-colors shadow-sm"
 title="Toggle Theme"
 >
 {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
 </motion.button>
 );
};

export default ThemeToggle;
