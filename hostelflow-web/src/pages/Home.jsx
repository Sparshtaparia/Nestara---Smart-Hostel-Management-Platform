import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ShieldAlert, Users, Database, Server, Key, ScanFace } from 'lucide-react';
import ThemeToggle from '../components/ThemeToggle';

const Home = () => {
  const navigate = useNavigate();

  const handleRoleSelect = (role) => {
    navigate(`/login?role=${role}`);
  };

  const staggerContainer = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.1 } }
  };

  const fadeInUp = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 100 } }
  };

  return (
    <div className="h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 selection:bg-cyan-500/30 overflow-hidden relative font-sans flex flex-col">
      
      {/* INFINITE ANIMATED GRID BACKGROUND */}
      <div className="absolute inset-0 z-0 opacity-20 pointer-events-none h-screen">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#4f4f4f2e_1px,transparent_1px),linear-gradient(to_bottom,#4f4f4f2e_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)]"></div>
      </div>

      {/* MATRIX NEON GLOWS */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-lg h-[400px] bg-cyan-100 dark:bg-cyan-500/20 hidden dark:block blur-[120px] rounded-full pointer-events-none z-0"></div>
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-purple-100 dark:bg-purple-600/10 hidden dark:block blur-[120px] rounded-full pointer-events-none z-0"></div>

      {/* NAVBAR */}
      <nav className="relative z-50 flex items-center justify-between px-6 py-4 max-w-7xl mx-auto w-full">
        <div className="flex items-center gap-3 group cursor-pointer" onClick={() => window.scrollTo({top: 0, behavior: 'smooth'})}>
          <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 flex items-center justify-center group-hover:border-cyan-400/50 transition-all shadow-sm">
            <Server className="w-5 h-5 text-cyan-700 dark:text-cyan-400 group-hover:rotate-12 transition-transform duration-500" />
          </div>
          <div className="flex flex-col">
            <span className="font-black text-xl tracking-widest uppercase transition-all duration-500">
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-slate-900 dark:from-slate-100 to-slate-500 dark:to-slate-400 group-hover:from-cyan-400 group-hover:to-purple-500">NEST</span>
              <span className="text-cyan-700 dark:text-cyan-500 group-hover:text-purple-700 dark:text-purple-400">ARA</span>
            </span>
          </div>
        </div>
        <div className="flex items-center gap-4">

          <ThemeToggle />
        </div>
      </nav>  

      {/* MAIN CONTENT - COMPACT AND CENTRALIZED */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 w-full max-w-6xl mx-auto">
        <motion.div initial="hidden" animate="show" variants={staggerContainer} className="w-full space-y-8 flex flex-col items-center">
          
          <div className="text-center space-y-2">
            <motion.h1 variants={fadeInUp} className="text-4xl md:text-6xl font-black uppercase tracking-tighter leading-tight">
              <span className="text-slate-900 dark:text-slate-100">Elevate Your</span>{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-600 to-purple-600 dark:from-cyan-400 dark:to-purple-500">
                Management
              </span>
            </motion.h1>
            <motion.p variants={fadeInUp} className="text-sm md:text-base text-slate-700 dark:text-slate-400 max-w-xl mx-auto">
              Select your designated role to securely authenticate into your workspace.
            </motion.p>
          </div>

          {/* ROLE SELECTION GRID */}
          <motion.div variants={staggerContainer} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 w-full">
            {/* STUDENT */}
            <motion.div variants={fadeInUp} whileHover={{ y: -5, scale: 1.02 }} className="cursor-pointer group h-full" onClick={() => handleRoleSelect('STUDENT')}>
              <div className="bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 group-hover:border-cyan-500/50 rounded-2xl p-6 transition-all h-full flex flex-col items-center justify-center gap-3 shadow-sm hover:shadow-lg dark:shadow-none hover:bg-cyan-50 dark:hover:bg-slate-800">
                <div className="w-14 h-14 rounded-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 flex items-center justify-center transition-all group-hover:border-cyan-400/50 group-hover:shadow-[0_0_15px_rgba(34,211,238,0.2)]">
                  <Users className="w-6 h-6 text-slate-700 dark:text-slate-400 group-hover:text-cyan-700 dark:text-cyan-400" />
                </div>
                <h3 className="text-base font-black tracking-widest uppercase text-slate-800 dark:text-slate-300 group-hover:text-cyan-900 dark:group-hover:text-white">Student</h3>
                <p className="text-[10px] font-mono text-slate-600 dark:text-slate-400 text-center leading-relaxed">Room Details<br/>& Complaints</p>
              </div>
            </motion.div>

            {/* WARDEN */}
            <motion.div variants={fadeInUp} whileHover={{ y: -5, scale: 1.02 }} className="cursor-pointer group h-full" onClick={() => handleRoleSelect('WARDEN')}>
              <div className="bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 group-hover:border-purple-500/50 rounded-2xl p-6 transition-all h-full flex flex-col items-center justify-center gap-3 shadow-sm hover:shadow-lg dark:shadow-none hover:bg-purple-50 dark:hover:bg-slate-800">
                <div className="w-14 h-14 rounded-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 flex items-center justify-center transition-all group-hover:border-purple-400/50 group-hover:shadow-[0_0_15px_rgba(168,85,247,0.2)]">
                  <ShieldAlert className="w-6 h-6 text-slate-700 dark:text-slate-400 group-hover:text-purple-700 dark:text-purple-400" />
                </div>
                <h3 className="text-base font-black tracking-widest uppercase text-slate-800 dark:text-slate-300 group-hover:text-purple-900 dark:group-hover:text-white">Warden</h3>
                <p className="text-[10px] font-mono text-slate-600 dark:text-slate-400 text-center leading-relaxed">Room Matrix<br/>& Reports</p>
              </div>
            </motion.div>

            {/* ADMIN */}
            <motion.div variants={fadeInUp} whileHover={{ y: -5, scale: 1.02 }} className="cursor-pointer group h-full" onClick={() => handleRoleSelect('ADMIN')}>
              <div className="bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 group-hover:border-emerald-500/50 rounded-2xl p-6 transition-all h-full flex flex-col items-center justify-center gap-3 shadow-sm hover:shadow-lg dark:shadow-none hover:bg-emerald-50 dark:hover:bg-slate-800">
                <div className="w-14 h-14 rounded-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 flex items-center justify-center transition-all group-hover:border-emerald-400/50 group-hover:shadow-[0_0_15px_rgba(16,185,129,0.2)]">
                  <Database className="w-6 h-6 text-slate-700 dark:text-slate-400 group-hover:text-emerald-700 dark:text-emerald-400" />
                </div>
                <h3 className="text-base font-black tracking-widest uppercase text-slate-800 dark:text-slate-300 group-hover:text-emerald-900 dark:group-hover:text-white">Admin</h3>
                <p className="text-[10px] font-mono text-slate-600 dark:text-slate-400 text-center leading-relaxed">User Setup<br/>& Oversight</p>
              </div>
            </motion.div>

            {/* MESS CONTRACTOR */}
            <motion.div variants={fadeInUp} whileHover={{ y: -5, scale: 1.02 }} className="cursor-pointer group h-full" onClick={() => handleRoleSelect('MESS_CONTRACTOR')}>
              <div className="bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 group-hover:border-pink-500/50 rounded-2xl p-6 transition-all h-full flex flex-col items-center justify-center gap-3 shadow-sm hover:shadow-lg dark:shadow-none hover:bg-pink-50 dark:hover:bg-slate-800">
                <div className="w-14 h-14 rounded-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 flex items-center justify-center transition-all group-hover:border-pink-400/50 group-hover:shadow-[0_0_15px_rgba(236,72,153,0.2)]">
                  <ScanFace className="w-6 h-6 text-slate-700 dark:text-slate-400 group-hover:text-pink-700 dark:text-pink-400" />
                </div>
                <h3 className="text-base font-black tracking-widest uppercase text-slate-800 dark:text-slate-300 group-hover:text-pink-900 dark:group-hover:text-white">Contractor</h3>
                <p className="text-[10px] font-mono text-slate-600 dark:text-slate-400 text-center leading-relaxed">Mess Menu<br/>& Quality</p>
              </div>
            </motion.div>

            {/* GUEST */}
            <motion.div variants={fadeInUp} whileHover={{ y: -5, scale: 1.02 }} className="cursor-pointer group h-full" onClick={() => handleRoleSelect('GUEST')}>
              <div className="bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 group-hover:border-orange-500/50 rounded-2xl p-6 transition-all h-full flex flex-col items-center justify-center gap-3 shadow-sm hover:shadow-lg dark:shadow-none hover:bg-orange-50 dark:hover:bg-slate-800">
                <div className="w-14 h-14 rounded-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 flex items-center justify-center transition-all group-hover:border-orange-400/50 group-hover:shadow-[0_0_15px_rgba(249,115,22,0.2)]">
                  <Key className="w-6 h-6 text-slate-700 dark:text-slate-400 group-hover:text-orange-700 dark:text-orange-400" />
                </div>
                <h3 className="text-base font-black tracking-widest uppercase text-slate-800 dark:text-slate-300 group-hover:text-orange-900 dark:group-hover:text-white">Guests</h3>
                <p className="text-[10px] font-mono text-slate-600 dark:text-slate-400 text-center leading-relaxed">Visitor Pass<br/>& Approvals</p>
              </div>
            </motion.div>
          </motion.div>

          <motion.div variants={fadeInUp} className="pt-4 flex md:hidden w-full">
             <Link to="/kiosk" className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-cyan-500/30 bg-cyan-50 dark:bg-cyan-500/10 text-cyan-700 dark:text-cyan-400 text-sm font-bold uppercase tracking-widest hover:bg-cyan-100 dark:hover:bg-cyan-500/20 transition-colors">
                 <ScanFace className="w-5 h-5" /> Launch Gate Scanner
             </Link>
          </motion.div>
        </motion.div>
      </main>

      <footer className="relative z-10 py-4 text-center text-xs font-mono text-slate-500 dark:text-slate-500 uppercase tracking-widest">
         © 2026 Nestara Enterprise Solutions
      </footer>
    </div>
  );
};

export default Home;
