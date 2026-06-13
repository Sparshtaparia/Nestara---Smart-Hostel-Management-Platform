import React, { useState, useEffect } from 'react';
import { LogOut, CheckSquare, ClipboardList, ShieldAlert, Key } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import ThemeToggle from '../components/ThemeToggle';
import Chatbot from '../components/Chatbot';

const GuestDashboard = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [requests, setRequests] = useState([]);
  const [newRequest, setNewRequest] = useState({ type: 'VISIT', purpose: '', guestName: '', guestEmail: '' });

  useEffect(() => {
    const fetchGuestData = async () => {
      const token = localStorage.getItem('token');
      if (!token) return navigate('/login?role=GUEST');

      try {
        const [meRes, reqRes] = await Promise.all([
          fetch('http://localhost:4000/api/me', { headers: { 'Authorization': `Bearer ${token}` } }),
          fetch('http://localhost:4000/api/guest-requests', { headers: { 'Authorization': `Bearer ${token}` } })
        ]);

        const meData = await meRes.json();
        setUser(meData);
        
        // Auto-fill guest name from JWT
        if (meData.name) {
           setNewRequest(prev => ({ ...prev, guestName: meData.name }));
        }

        if (reqRes.ok) {
           setRequests(await reqRes.json());
        }
      } catch (err) {
        toast.error('Failed to connect to system');
      }
    };
    fetchGuestData();
  }, [navigate]);

  const submitRequest = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    try {
      const res = await fetch('http://localhost:4000/api/guest-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(newRequest)
      });
      if (res.ok) {
        const added = await res.json();
        setRequests([added, ...requests]);
        setNewRequest({ type: 'VISIT', purpose: '', guestName: user?.name || '', guestEmail: '' });
        toast.success('Request sent to Warden for Approval.');
      } else {
         const errorData = await res.json();
         toast.error(errorData.error || 'Failed to submit request');
      }
    } catch (err) { toast.error('Network error'); }
  };

  const handleLogout = () => {
    localStorage.clear();
    navigate('/');
  };

  if (!user) return <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center text-orange-500 font-mono">Authenticating...</div>;

  return (
    <div className="flex h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 overflow-hidden font-sans">
      
      {/* SIDEBAR */}
      <div className="w-64 bg-white dark:bg-slate-800 border-r border-slate-300 dark:border-slate-700 flex flex-col z-10 relative">
        <div className="p-6 border-b border-slate-300 dark:border-slate-700">
          <h2 className="text-xl font-black uppercase tracking-widest text-orange-600 dark:text-orange-400 flex items-center gap-2">
            <Key className="w-5 h-5" /> Nestara
          </h2>
          <span className="text-xs font-mono text-slate-700 dark:text-slate-400 uppercase">Guest Access</span>
        </div>
        
        <nav className="flex-1 p-4 space-y-2">
          <button className="w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-bold uppercase tracking-wider text-sm bg-orange-50 dark:bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/30">
            <ClipboardList className="w-5 h-5" /> Active Visit
          </button>
        </nav>
        
        <div className="p-4 border-t border-slate-300 dark:border-slate-700">
          <button onClick={handleLogout} className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-red-600 dark:text-red-400 hover:bg-red-50 dark:bg-red-500/10 transition-colors font-bold uppercase tracking-wider text-sm">
            <LogOut className="w-5 h-5" /> Logout
          </button>
        </div>
      </div>

      {/* MAIN CONTENT */}
      <div className="flex-1 overflow-y-auto relative p-10">
        <div className="absolute top-0 right-0 w-96 h-96 bg-orange-600/5 blur-[120px] rounded-full pointer-events-none z-0"></div>

        <header className="mb-12 border-b border-slate-300 dark:border-slate-700 pb-6 relative z-10 flex justify-between items-end">
          <div>
            <h1 className="text-4xl font-black text-slate-900 dark:text-slate-100 uppercase tracking-tight">Parent Portal</h1>
            <p className="text-slate-700 dark:text-slate-400 font-mono text-sm mt-2">Verified Guest Access</p>
          </div>
          <div>
            <ThemeToggle />
          </div>
        </header>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="relative z-10 space-y-8 max-w-5xl">
          
          <div className="grid md:grid-cols-2 gap-8">
            <div className="bg-white/80 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 rounded-3xl p-8 shadow-sm">
              <h3 className="text-lg font-bold text-slate-700 dark:text-slate-300 uppercase tracking-widest mb-6 border-b border-slate-300 dark:border-slate-700 pb-4">Submit Access Request</h3>
              <form onSubmit={submitRequest} className="space-y-4 font-mono text-sm">
                <div>
                  <label className="block text-slate-700 dark:text-slate-400 mb-2">Request Type</label>
                  <select value={newRequest.type} onChange={e => setNewRequest({...newRequest, type: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-3 text-slate-800 dark:text-slate-200 outline-none">
                    <option value="VISIT">Campus Visit</option>
                    <option value="LEAVE">Student Leave Request</option>
                    <option value="COMPLAINT">Parent Complaint</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-400 mb-2">Visitor / Parent Name</label>
                  <input required type="text" value={newRequest.guestName} onChange={e => setNewRequest({...newRequest, guestName: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-3 text-slate-800 dark:text-slate-200 outline-none" />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-400 mb-2">Contact Email (Optional)</label>
                  <input type="email" value={newRequest.guestEmail} onChange={e => setNewRequest({...newRequest, guestEmail: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-3 text-slate-800 dark:text-slate-200 outline-none" placeholder="For notifications" />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-400 mb-2">Purpose / Details</label>
                  <textarea required rows={3} value={newRequest.purpose} onChange={e => setNewRequest({...newRequest, purpose: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-3 text-slate-800 dark:text-slate-200 outline-none" placeholder="Provide details..." />
                </div>
                <button type="submit" className="w-full bg-orange-600 hover:bg-orange-500 text-white font-bold uppercase tracking-widest px-6 py-3 rounded-xl transition-colors mt-2">
                  Submit to Warden
                </button>
              </form>
            </div>

            <div className="bg-white/80 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 rounded-3xl p-8 shadow-sm flex flex-col">
              <h3 className="text-lg font-bold text-slate-700 dark:text-slate-300 uppercase tracking-widest mb-6 border-b border-slate-300 dark:border-slate-700 pb-4 flex items-center gap-2">
                <CheckSquare className="w-5 h-5 text-orange-600 dark:text-orange-400" /> My Requests History
              </h3>
              <div className="font-mono text-sm space-y-4 overflow-y-auto flex-1">
                 {requests.length === 0 && <p className="text-slate-500 italic">No previous requests found.</p>}
                 {requests.map(req => (
                    <div key={req.id} className="bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl p-4 flex flex-col">
                       <div className="flex justify-between items-start mb-2">
                          <span className="font-bold text-slate-800 dark:text-slate-200">{req.type}</span>
                          <span className={`text-xs font-bold uppercase tracking-widest ${req.status === 'APPROVED' ? 'text-emerald-500' : req.status === 'REJECTED' ? 'text-red-500' : 'text-orange-500'}`}>
                            {req.status}
                          </span>
                       </div>
                       <p className="text-xs text-slate-600 dark:text-slate-400 mb-2">{req.purpose}</p>
                       <span className="text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-widest">{new Date(req.createdAt).toLocaleDateString()}</span>
                    </div>
                 ))}
              </div>
            </div>
          </div>

        </motion.div>
      </div>
      <Chatbot />
    </div>
  );
};

export default GuestDashboard;
