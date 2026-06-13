import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ScanFace, Fingerprint, Lock, Unlock, ShieldAlert, Cpu } from 'lucide-react';

const Kiosk = () => {
 const [time, setTime] = useState(new Date());
 const [scanState, setScanState] = useState('IDLE'); // IDLE, SCANNING, GRANTED, DENIED

 useEffect(() => {
 const timer = setInterval(() => setTime(new Date()), 1000);
 return () => clearInterval(timer);
 }, []);

 const simulateScan = () => {
 setScanState('SCANNING');
 setTimeout(() => {
 // 80% chance of granted, 20% denied for demo
 const isGranted = Math.random() > 0.2;
 setScanState(isGranted ? 'GRANTED' : 'DENIED');
 
 setTimeout(() => {
 setScanState('IDLE');
 }, 4000);
 }, 2000);
 };

 return (
 <div className="min-h-screen bg-black text-slate-800 dark:text-slate-200 flex items-center justify-center font-mono overflow-hidden relative">
 
 {/* Kiosk Hardware Bezel */}
 <div className="w-[800px] h-[600px] bg-white dark:bg-slate-800 rounded-[3rem] border-[12px] border-slate-300 dark:border-slate-700 p-8 shadow-[0_0_50px_rgba(0,0,0,0.8)] relative flex flex-col">
 
 {/* Camera/Sensors Notch */}
 <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-8 bg-slate-100 dark:bg-slate-800 rounded-b-3xl flex justify-center items-center gap-4">
 <div className="w-3 h-3 rounded-full bg-slate-50 dark:bg-slate-950 flex items-center justify-center">
 <div className="w-1 h-1 rounded-full bg-blue-500/50"></div>
 </div>
 <div className="w-4 h-4 rounded-full bg-slate-50 dark:bg-slate-950"></div>
 </div>

 {/* Header: Hardware Info */}
 <div className="flex justify-between items-center border-b border-slate-300 dark:border-slate-700 pb-4 mb-8 mt-4">
 <div className="flex items-center gap-3">
 <Cpu className="w-6 h-6 text-slate-700 dark:text-slate-400 dark:text-slate-400" />
 <div>
 <div className="text-xs text-slate-700 dark:text-slate-400 dark:text-slate-400 uppercase tracking-widest">Terminal ID</div>
 <div className="font-bold text-cyan-700 dark:text-cyan-400">GT-MAIN-01</div>
 </div>
 </div>
 <div className="text-right">
 <div className="text-2xl font-black tracking-widest">{time.toLocaleTimeString()}</div>
 <div className="text-xs text-slate-700 dark:text-slate-400 dark:text-slate-400 uppercase tracking-widest">{time.toLocaleDateString()}</div>
 </div>
 </div>

 {/* Main Interface */}
 <div className="flex-1 flex flex-col items-center justify-center relative">
 
 {scanState === 'IDLE' && (
 <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center flex flex-col items-center cursor-pointer" onClick={simulateScan}>
 <div className="relative mb-8">
 <ScanFace className="w-32 h-32 text-slate-700" />
 <motion.div 
 animate={{ y: [0, 128, 0] }} 
 transition={{ repeat: Infinity, duration: 3, ease: "linear" }}
 className="absolute top-0 left-0 w-full h-1 bg-cyan-500 shadow-[0_0_15px_#06b6d4]"
 />
 </div>
 <h2 className="text-3xl font-black uppercase tracking-widest text-slate-700 dark:text-slate-300">Awaiting Scan</h2>
 <p className="text-slate-700 dark:text-slate-400 dark:text-slate-400 mt-2">Present QR Code or Face to Scanner</p>
 <button className="mt-8 px-6 py-2 border border-slate-300 dark:border-slate-700 rounded-full text-xs text-slate-700 dark:text-slate-400 dark:text-slate-400 hover:text-cyan-700 dark:text-cyan-400 hover:border-cyan-400/50 transition-colors">
 [ Click here to simulate scan ]
 </button>
 </motion.div>
 )}

 {scanState === 'SCANNING' && (
 <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center flex flex-col items-center">
 <Fingerprint className="w-32 h-32 text-cyan-700 dark:text-cyan-400 animate-pulse mb-8" />
 <h2 className="text-2xl font-black uppercase tracking-widest text-cyan-700 dark:text-cyan-400">Processing Verification...</h2>
 <p className="text-cyan-500/50 mt-2 text-sm">Querying Hostel Management System</p>
 </motion.div>
 )}

 {scanState === 'GRANTED' && (
 <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-center flex flex-col items-center w-full">
 <div className="w-full absolute inset-0 bg-emerald-50 dark:bg-emerald-500/10 blur-[100px] z-0 pointer-events-none"></div>
 <Unlock className="w-32 h-32 text-emerald-600 dark:text-emerald-400 mb-6 relative z-10" />
 <h2 className="text-4xl font-black uppercase tracking-widest text-emerald-600 dark:text-emerald-400 relative z-10">Access Granted</h2>
 
 <div className="mt-8 bg-slate-50 dark:bg-slate-950 border border-emerald-500/30 rounded-2xl p-6 w-full max-w-md text-left relative z-10 shadow-[0_0_30px_rgba(16,185,129,0.1)]">
 <div className="flex justify-between border-b border-slate-300 dark:border-slate-700 pb-2 mb-2">
 <span className="text-slate-700 dark:text-slate-400 dark:text-slate-400">Identity Match</span>
 <span className="text-emerald-600 dark:text-emerald-400 font-bold">99.8%</span>
 </div>
 <div className="flex justify-between border-b border-slate-300 dark:border-slate-700 pb-2 mb-2">
 <span className="text-slate-700 dark:text-slate-400 dark:text-slate-400">Student</span>
 <span className="text-slate-800 dark:text-slate-200">Sparsh</span>
 </div>
 <div className="flex justify-between">
 <span className="text-slate-700 dark:text-slate-400 dark:text-slate-400">Destination</span>
 <span className="text-slate-800 dark:text-slate-200">Block C</span>
 </div>
 </div>
 </motion.div>
 )}

 {scanState === 'DENIED' && (
 <motion.div initial={{ x: [-10, 10, -10, 10, 0], opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }} className="text-center flex flex-col items-center w-full">
 <div className="w-full absolute inset-0 bg-red-50 dark:bg-red-500/10 blur-[100px] z-0 pointer-events-none"></div>
 <Lock className="w-32 h-32 text-red-500 mb-6 relative z-10" />
 <h2 className="text-4xl font-black uppercase tracking-widest text-red-500 relative z-10">Access Denied</h2>
 
 <div className="mt-8 bg-slate-50 dark:bg-slate-950 border border-red-500/30 rounded-2xl p-6 w-full max-w-md text-left relative z-10 shadow-[0_0_30px_rgba(239,68,68,0.1)]">
 <div className="flex items-center gap-3 text-red-600 dark:text-red-400 mb-4 border-b border-red-500/20 pb-4">
 <ShieldAlert className="w-6 h-6" />
 <span className="font-bold">System Alert</span>
 </div>
 <p className="text-slate-700 dark:text-slate-300 text-sm">Gate pass expired or unrecognized QR code. Security personnel have been notified.</p>
 </div>
 </motion.div>
 )}

 </div>

 </div>
 </div>
 );
};

export default Kiosk;
