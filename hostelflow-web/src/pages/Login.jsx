import React, { useState, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Server, ArrowRight, ShieldAlert, CheckCircle, Key, Camera } from 'lucide-react';
import toast from 'react-hot-toast';
import ThemeToggle from '../components/ThemeToggle';

const Login = () => {
  const [searchParams] = useSearchParams();
  const role = searchParams.get('role') || 'STUDENT';
  
  const [mode, setMode] = useState('login'); // 'login' or 'setup'
  
  // Normal Login State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  // Setup State
  const [setupStep, setSetupStep] = useState(1);
  const [parentEmail, setParentEmail] = useState('');
  const [setupOtp, setSetupOtp] = useState('');
  const [imageBase64, setImageBase64] = useState(null);
  
  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  // Guest OTP State
  const [guestStep, setGuestStep] = useState(1); // 1: Request, 2: Verify
  const [studentName, setStudentName] = useState('');
  const [uniqueId, setUniqueId] = useState('');
  const [otp, setOtp] = useState('');

  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleAuth = async (e, directSetup = false) => {
    if (e) e.preventDefault();
    setIsLoading(true);
    
    try {
      if (mode === 'login' && !directSetup) {
        const res = await fetch(`http://localhost:4000/api/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Authentication failed');
        localStorage.setItem('token', data.token);
        localStorage.setItem('role', data.role);
        toast.success('Authentication successful', { icon: <CheckCircle className="text-emerald-500 w-5 h-5" /> });
        if (data.role === 'ADMIN') navigate('/admin/dashboard');
        else if (data.role === 'WARDEN') navigate('/warden/dashboard');
        else if (data.role === 'MESS_CONTRACTOR') navigate('/contractor/dashboard');
        else navigate('/student/dashboard');
      } else {
        // Final Setup Step
        if (role === 'STUDENT' && !imageBase64) throw new Error("Facial capture is required.");
        const payload = { email, password };
        if (role === 'STUDENT') {
           payload.parentEmail = parentEmail;
           payload.otp = setupOtp;
        }
        if (imageBase64) {
           payload.imageBase64 = imageBase64;
        }
        const res = await fetch(`http://localhost:4000/api/auth/setup`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Setup failed');
        localStorage.setItem('token', data.token);
        localStorage.setItem('role', data.role);
        toast.success('Account successfully activated', { icon: <CheckCircle className="text-emerald-500 w-5 h-5" /> });
        if (data.role === 'ADMIN') navigate('/admin/dashboard');
        else if (data.role === 'WARDEN') navigate('/warden/dashboard');
        else if (data.role === 'MESS_CONTRACTOR') navigate('/contractor/dashboard');
        else navigate('/student/dashboard');
      }
    } catch (err) { toast.error(err.message); } 
    finally { setIsLoading(false); }
  };

  const handleSetupOtpRequest = async (e) => {
    e.preventDefault();
    if (role !== 'STUDENT') {
       setSetupStep(2);
       startCamera();
       return;
    }
    setIsLoading(true);
    try {
      const res = await fetch('http://localhost:4000/api/auth/setup/otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, parentEmail })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to request OTP');
      toast.success('OTP sent to parent email');
      setSetupStep(2);
      startCamera();
    } catch (err) { toast.error(err.message); }
    finally { setIsLoading(false); }
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) videoRef.current.srcObject = stream;
    } catch (err) {
      toast.error("Camera access required for Face ID setup");
    }
  };

  const captureFace = () => {
    if (videoRef.current && canvasRef.current) {
      const context = canvasRef.current.getContext('2d');
      context.drawImage(videoRef.current, 0, 0, 320, 240);
      const dataUrl = canvasRef.current.toDataURL('image/jpeg');
      setImageBase64(dataUrl);
      
      // Stop camera stream
      const stream = videoRef.current.srcObject;
      if (stream) stream.getTracks().forEach(track => track.stop());
    }
  };

  const retakeFace = () => {
    setImageBase64(null);
    startCamera();
  };

  const handleGuestRequestOtp = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const res = await fetch(`http://localhost:4000/api/auth/guest/otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentName, uniqueId })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to send OTP');
      toast.success('OTP sent to registered parent email.');
      setGuestStep(2);
    } catch (err) { toast.error(err.message); } 
    finally { setIsLoading(false); }
  };

  const handleGuestVerifyOtp = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const res = await fetch(`http://localhost:4000/api/auth/guest/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentName, uniqueId, otp })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Invalid OTP');
      
      localStorage.setItem('token', data.token);
      localStorage.setItem('role', data.role);
      toast.success('Guest Verification successful');
      navigate('/guest/dashboard');
    } catch (err) { toast.error(err.message); } 
    finally { setIsLoading(false); }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 flex items-center justify-center relative overflow-hidden font-sans">
      
      <div className="absolute top-6 right-6 z-50">
        <ThemeToggle />
      </div>

      <div className="absolute inset-0 z-0 opacity-20 pointer-events-none">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#4f4f4f2e_1px,transparent_1px),linear-gradient(to_bottom,#4f4f4f2e_1px,transparent_1px)] bg-[size:4rem_4rem]"></div>
      </div>
      <div className={`absolute top-1/4 left-1/4 w-96 h-96 blur-[100px] rounded-full pointer-events-none z-0 ${role === 'GUEST' ? 'bg-orange-600/10' : 'bg-cyan-600/10'}`}></div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md relative z-10">
        <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl border border-slate-300 dark:border-slate-700 rounded-3xl p-8 shadow-2xl">
          
          <div className="flex justify-center mb-6">
            <div className="w-12 h-12 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 flex items-center justify-center">
              {role === 'GUEST' ? <Key className="w-6 h-6 text-orange-600 dark:text-orange-400" /> : <Server className="w-6 h-6 text-cyan-700 dark:text-cyan-400" />}
            </div>
          </div>
          
          <h2 className="text-2xl font-black tracking-widest text-center mb-2">
            {role === 'GUEST' ? 'Guest Verification' : (mode === 'login' ? 'System Login' : 'Account Setup')}
          </h2>
          
          <div className="flex justify-center mb-8">
            <span className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-mono uppercase tracking-widest ${role === 'GUEST' ? 'border-orange-500/30 bg-orange-50 dark:bg-orange-500/10 text-orange-700 dark:text-orange-400' : 'border-purple-500/30 bg-purple-50 dark:bg-purple-500/10 text-purple-700 dark:text-purple-400'}`}>
              <ShieldAlert className="w-3 h-3" /> Portal: {role === 'GUEST' ? 'GUEST / PARENT' : role}
            </span>
          </div>
          
          {role === 'GUEST' ? (
            guestStep === 1 ? (
              <form onSubmit={handleGuestRequestOtp} className="space-y-5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">Student Name</label>
                  <input type="text" value={studentName} onChange={(e) => setStudentName(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-3 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-orange-500/50 focus:ring-1 focus:ring-orange-500/50 transition-all font-mono text-sm" required placeholder="John Doe" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">Student Unique ID</label>
                  <input type="text" value={uniqueId} onChange={(e) => setUniqueId(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-3 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-orange-500/50 focus:ring-1 focus:ring-orange-500/50 transition-all font-mono text-sm tracking-widest uppercase" required placeholder="23BCE0843" />
                </div>
                <button type="submit" disabled={isLoading} className="w-full bg-orange-600 hover:bg-orange-500 disabled:opacity-50 text-white font-black uppercase tracking-widest py-4 rounded-xl flex items-center justify-center gap-2 transition-colors mt-8">
                  {isLoading ? 'Processing...' : 'Request OTP'} <ArrowRight className="w-5 h-5" />
                </button>
              </form>
            ) : (
              <form onSubmit={handleGuestVerifyOtp} className="space-y-5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">Enter 6-Digit OTP</label>
                  <input type="text" value={otp} onChange={(e) => setOtp(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-3 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-orange-500/50 focus:ring-1 focus:ring-orange-500/50 transition-all font-mono text-xl tracking-[1em] text-center" required placeholder="000000" maxLength={6} />
                </div>
                <button type="submit" disabled={isLoading} className="w-full bg-orange-600 hover:bg-orange-500 disabled:opacity-50 text-white font-black uppercase tracking-widest py-4 rounded-xl flex items-center justify-center gap-2 transition-colors mt-8">
                  {isLoading ? 'Verifying...' : 'Verify & Enter'} <ArrowRight className="w-5 h-5" />
                </button>
                <div className="text-center mt-4">
                  <button type="button" onClick={() => setGuestStep(1)} className="text-xs font-mono text-slate-500 hover:text-orange-500 underline">Wrong Details? Go Back.</button>
                </div>
              </form>
            )
          ) : (
            mode === 'login' ? (
              <form onSubmit={handleAuth} className="space-y-5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">Email Address</label>
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-3 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50 transition-all font-mono text-sm" required placeholder="student@university.edu" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">Password</label>
                  <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-3 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50 transition-all font-mono text-sm tracking-widest" required placeholder="••••••••" />
                </div>
                <button type="submit" disabled={isLoading} className="w-full bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white font-black uppercase tracking-widest py-4 rounded-xl flex items-center justify-center gap-2 transition-colors mt-8">
                  {isLoading ? 'Processing...' : 'Login'} <ArrowRight className="w-5 h-5" />
                </button>
              </form>
            ) : (
              setupStep === 1 ? (
                <form onSubmit={handleSetupOtpRequest} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">{role === 'STUDENT' ? 'Student' : (role === 'WARDEN' ? 'Warden' : (role === 'MESS_CONTRACTOR' ? 'Contractor' : 'Admin'))} Email</label>
                    <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2 text-slate-800 dark:text-slate-200 text-sm" required />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">Set Password</label>
                    <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2 text-slate-800 dark:text-slate-200 text-sm" required />
                  </div>
                  {role === 'STUDENT' && (
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">Parent Email (Mandatory)</label>
                      <input type="email" value={parentEmail} onChange={(e) => setParentEmail(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2 text-slate-800 dark:text-slate-200 text-sm" required />
                      <p className="text-[10px] text-slate-500 mt-1 uppercase font-mono tracking-widest">OTP will be sent for verification.</p>
                    </div>
                  )}
                  <button type="submit" disabled={isLoading} className="w-full bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white font-bold uppercase tracking-widest py-3 rounded-xl flex items-center justify-center gap-2 transition-colors mt-6">
                    {isLoading ? 'Processing...' : (role !== 'STUDENT' ? 'Proceed to Face ID' : 'Proceed to Verification')} <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              ) : (
                <form onSubmit={(e) => handleAuth(e, true)} className="space-y-4">
                  {role === 'STUDENT' && (
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">Enter Parent OTP</label>
                      <input type="text" value={setupOtp} onChange={(e) => setSetupOtp(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2 text-slate-800 dark:text-slate-200 font-mono text-center tracking-[1em]" required maxLength={6} placeholder="000000" />
                    </div>
                  )}
                  
                  <div className="border border-slate-300 dark:border-slate-700 rounded-xl p-4 bg-slate-50 dark:bg-slate-950">
                    <div className="flex justify-between items-center mb-4">
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider text-center">Face ID Setup</label>
                      {role !== 'STUDENT' && (
                         <span className="text-[10px] bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 px-2 py-1 rounded uppercase tracking-widest">Optional</span>
                      )}
                    </div>
                    <div className="relative w-full aspect-video bg-black rounded-lg overflow-hidden flex items-center justify-center">
                      {!imageBase64 ? (
                        <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover transform scale-x-[-1]"></video>
                      ) : (
                        <img src={imageBase64} alt="Captured face" className="w-full h-full object-cover transform scale-x-[-1]" />
                      )}
                      <canvas ref={canvasRef} width="320" height="240" className="hidden"></canvas>
                      
                      {role !== 'STUDENT' && !imageBase64 && (
                        <button type="button" onClick={() => {
                          const stream = videoRef.current?.srcObject;
                          if (stream) stream.getTracks().forEach(track => track.stop());
                          handleAuth(null, true);
                        }} className="absolute top-2 right-2 bg-black/50 text-white p-1.5 rounded-full hover:bg-black/80 transition-colors z-20" title="Skip Face ID">
                          <span className="text-xs font-black px-1">✕</span>
                        </button>
                      )}
                    </div>
                    <div className="flex justify-center mt-4">
                      {!imageBase64 ? (
                        <button type="button" onClick={captureFace} className="bg-cyan-600 text-white p-3 rounded-full hover:bg-cyan-500 transition-colors shadow-lg">
                          <Camera className="w-5 h-5" />
                        </button>
                      ) : (
                        <button type="button" onClick={retakeFace} className="text-xs font-mono text-slate-500 hover:text-red-500 underline uppercase tracking-widest">Retake Photo</button>
                      )}
                    </div>
                  </div>

                  <button type="submit" disabled={isLoading || (role === 'STUDENT' && !imageBase64)} className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold uppercase tracking-widest py-3 rounded-xl flex items-center justify-center gap-2 transition-colors mt-6">
                    {isLoading ? 'Activating...' : 'Complete Activation'} <CheckCircle className="w-4 h-4" />
                  </button>
                </form>
              )
            )
          )}

          {role !== 'GUEST' && role !== 'ADMIN' && (
            <div className="mt-6 text-center">
              <button onClick={() => { setMode(mode === 'login' ? 'setup' : 'login'); setEmail(''); setPassword(''); setSetupStep(1); }} className="text-sm font-mono text-slate-700 dark:text-slate-400 hover:text-cyan-700 dark:text-cyan-400 transition-colors">
                {mode === 'login' ? '[ First time logging in? Setup Account ]' : '[ Already activated? Return to Login ]'}
              </button>
            </div>
          )}
        </div>
      </motion.div>

    </div>
  );
};

export default Login;
