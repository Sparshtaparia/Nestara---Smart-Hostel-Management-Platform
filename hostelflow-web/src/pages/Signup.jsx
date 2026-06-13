import React, { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Server, ArrowRight, ShieldAlert, Key } from 'lucide-react';

const Signup = () => {
 const [searchParams] = useSearchParams();
 const role = searchParams.get('role') || 'STUDENT';
 
 const [email, setEmail] = useState('');
 const [password, setPassword] = useState('');
 const [name, setName] = useState('');
 const [error, setError] = useState('');
 const navigate = useNavigate();

 const handleSignup = async (e) => {
 e.preventDefault();
 try {
 const res = await fetch('http://localhost:4000/api/auth/signup', {
 method: 'POST',
 headers: { 'Content-Type': 'application/json' },
 body: JSON.stringify({ email, password, name, role })
 });
 const data = await res.json();
 
 if (!res.ok) throw new Error(data.error || 'Registration failed');
 
 navigate(`/login?role=${role}`);
 } catch (err) {
 setError(err.message);
 }
 };

 return (
 <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 flex items-center justify-center relative overflow-hidden font-sans">
 
 {/* Background Grids */}
 <div className="absolute inset-0 z-0 opacity-20 pointer-events-none">
 <div className="absolute inset-0 bg-[linear-gradient(to_right,#4f4f4f2e_1px,transparent_1px),linear-gradient(to_bottom,#4f4f4f2e_1px,transparent_1px)] bg-[size:4rem_4rem]"></div>
 </div>
 <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-cyan-600/10 blur-[100px] rounded-full pointer-events-none z-0"></div>

 <motion.div 
 initial={{ opacity: 0, y: 20 }}
 animate={{ opacity: 1, y: 0 }}
 className="w-full max-w-md relative z-10"
 >
 <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl border border-slate-300 dark:border-slate-700 rounded-3xl p-8 shadow-2xl mt-8 mb-8">
 
 <div className="flex justify-center mb-6">
 <div className="w-12 h-12 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 flex items-center justify-center shadow-[0_0_15px_rgba(34,211,238,0.2)]">
 <Key className="w-6 h-6 text-cyan-700 dark:text-cyan-400" />
 </div>
 </div>
 
 <h2 className="text-2xl font-black uppercase tracking-widest text-center mb-2">Initialize Identity</h2>
 
 <div className="flex justify-center mb-8">
 <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-purple-500/30 bg-purple-50 dark:bg-purple-500/10 text-xs font-mono text-purple-700 dark:text-purple-400 uppercase tracking-widest">
 <ShieldAlert className="w-3 h-3" /> Clearance: {role}
 </span>
 </div>

 {error && (
 <div className="mb-4 p-3 bg-red-50 dark:bg-red-500/10 border border-red-500/50 rounded-lg text-red-600 dark:text-red-400 text-sm font-mono text-center">
 {error}
 </div>
 )}
 
 <form onSubmit={handleSignup} className="space-y-5">
 <div>
 <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">Full Designation</label>
 <input 
 type="text" 
 value={name}
 onChange={(e) => setName(e.target.value)}
 className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-3 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50 transition-all font-mono text-sm"
 required
 placeholder="John Doe"
 />
 </div>
 <div>
 <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">Email Identity</label>
 <input 
 type="email" 
 value={email}
 onChange={(e) => setEmail(e.target.value)}
 className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-3 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50 transition-all font-mono text-sm"
 required
 placeholder="user@system.local"
 />
 </div>
 <div>
 <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">Security Passphrase</label>
 <input 
 type="password" 
 value={password}
 onChange={(e) => setPassword(e.target.value)}
 className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-3 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50 transition-all font-mono text-sm tracking-widest"
 required
 placeholder="••••••••"
 />
 </div>
 
 <button 
 type="submit" 
 className="w-full bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-black uppercase tracking-widest py-4 rounded-xl flex items-center justify-center gap-2 transition-colors mt-8"
 >
 Register Identity <ArrowRight className="w-5 h-5" />
 </button>
 </form>

 <div className="mt-6 text-center">
 <Link to={`/login?role=${role}`} className="text-sm font-mono text-slate-700 dark:text-slate-400 dark:text-slate-400 hover:text-cyan-700 dark:text-cyan-400 transition-colors">
 [ Return to Login Matrix ]
 </Link>
 </div>
 </div>
 </motion.div>

 </div>
 );
};

export default Signup;
