import React, { useState, useEffect } from 'react';
import { Home, AlertCircle, QrCode, LogOut, FileText, Zap, Megaphone, Monitor, Calendar, Bell, CheckCircle, Utensils } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import ThemeToggle from '../components/ThemeToggle';
import Chatbot from '../components/Chatbot';

const StudentDashboard = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  const [user, setUser] = useState(null);
  const [complaints, setComplaints] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [payments, setPayments] = useState([]);
  const [attendances, setAttendances] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [messMenu, setMessMenu] = useState([]);
  const [gatepasses, setGatepasses] = useState([]);
  const [newComplaint, setNewComplaint] = useState({ title: '', description: '', category: 'Plumbing' });
  const [newIssue, setNewIssue] = useState({ title: '', description: '' });
  const [checkoutPayment, setCheckoutPayment] = useState(null);
  const [showGatePassModal, setShowGatePassModal] = useState(false);
  const [gatePassForm, setGatePassForm] = useState({ purpose: '', exitTime: '', toDate: '' });

  useEffect(() => {
    const fetchData = async () => {
      const token = localStorage.getItem('token');
      if (!token) return navigate('/login');

      try {
        const res = await fetch('http://localhost:4000/api/dashboard/student', { headers: { 'Authorization': `Bearer ${token}` } });
        if (res.ok) {
           const data = await res.json();
           setUser(data.user);
           setComplaints(data.complaints);
           setAnnouncements(data.announcements);
           setPayments(data.payments);
           setAttendances(data.attendance);
           setNotifications(data.notifications);
           setMessMenu(data.messMenu || []);
           setGatepasses(data.gatepasses || []);
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchData();
  }, [navigate]);

  const processPayment = async (id) => {
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`http://localhost:4000/api/payments/${id}/pay`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const updatedPayment = await res.json();
        setPayments(payments.map(p => p.id === id ? updatedPayment : p));
        toast.success("Payment successful!");
        setCheckoutPayment(null);
      } else {
        toast.error("Payment failed.");
      }
    } catch(err) { toast.error("Network error."); }
  };

  const submitGatepassRequest = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    try {
      const res = await fetch('http://localhost:4000/api/gatepasses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({
          purpose: gatePassForm.purpose,
          exitTime: gatePassForm.exitTime || undefined,
          toDate: gatePassForm.toDate || undefined
        })
      });
      const data = await res.json();
      if (res.ok) {
        setGatepasses([data, ...gatepasses]);
        toast.success('Gate pass requested successfully!');
        setShowGatePassModal(false);
        setGatePassForm({ purpose: '', exitTime: '', toDate: '' });
      } else {
        toast.error(data.error || 'Failed to request gate pass.');
      }
    } catch(err) { toast.error('Network error.'); }
  };

  const markNotificationRead = async (id) => {
    const token = localStorage.getItem('token');
    try {
      await fetch(`http://localhost:4000/api/notifications/${id}/read`, {
        method: 'PATCH',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      setNotifications(notifications.map(n => n.id === id ? { ...n, isRead: true } : n));
    } catch(err) { console.log(err); }
  };

  const submitComplaint = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    try {
      const res = await fetch('http://localhost:4000/api/complaints', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(newComplaint)
      });
      if (res.ok) {
        const added = await res.json();
        setComplaints([added, ...complaints]);
        setNewComplaint({ title: '', description: '', category: 'Plumbing' });
        toast.success('Complaint submitted securely.');
      }
    } catch (err) { toast.error('Failed to submit complaint'); }
  };

  const submitITIssue = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    try {
      const res = await fetch('http://localhost:4000/api/issues', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(newIssue)
      });
      if (res.ok) {
        setNewIssue({ title: '', description: '' });
        toast.success('Website issue reported to IT Support.');
      }
    } catch (err) { toast.error('Failed to submit IT issue'); }
  };

  const handleLogout = () => {
    localStorage.clear();
    navigate('/');
  };

  if (!user) return <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center text-cyan-500 font-mono">Syncing Database...</div>;

  return (
    <div className="flex h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 overflow-hidden font-sans">
      {/* SIDEBAR */}
      <div className="w-64 bg-white dark:bg-slate-800 border-r border-slate-300 dark:border-slate-700 flex flex-col z-10 relative">
        <div className="p-6 border-b border-slate-300 dark:border-slate-700">
          <h2 className="text-xl font-black uppercase tracking-widest text-cyan-700 dark:text-cyan-400 flex items-center gap-2">
            <Zap className="w-5 h-5" /> Nestara
          </h2>
          <span className="text-xs font-mono text-slate-700 dark:text-slate-400 uppercase">Student Access</span>
        </div>
        
        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          {[
            { id: 'overview', icon: Home, label: 'My Room' },
            { id: 'announcements', icon: Megaphone, label: 'Announcements' },
            { id: 'attendance', icon: Calendar, label: 'Attendance' },
            { id: 'complaints', icon: AlertCircle, label: 'Hostel Issues' },
            { id: 'gatepass', icon: QrCode, label: 'Gate Pass' },
            { id: 'fees', icon: FileText, label: 'Fee Receipts' },
            { id: 'mess', icon: Utensils, label: 'Mess Menu' },
            { id: 'notifications', icon: Bell, label: 'Alerts' },
            { id: 'itSupport', icon: Monitor, label: 'App Support' }
          ].map(tab => (
            <button 
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-bold uppercase tracking-wider text-sm ${
                activeTab === tab.id 
                ? 'bg-cyan-50 dark:bg-cyan-500/10 text-cyan-700 dark:text-cyan-400 border border-cyan-500/30' 
                : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-800 dark:hover:text-slate-200 border-transparent'
              }`}
            >
              <tab.icon className="w-5 h-5" /> {tab.label}
            </button>
          ))}
        </nav>
        
        <div className="p-4 border-t border-slate-300 dark:border-slate-700">
          <button onClick={handleLogout} className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-red-600 dark:text-red-400 hover:bg-red-50 dark:bg-red-500/10 transition-colors font-bold uppercase tracking-wider text-sm">
            <LogOut className="w-5 h-5" /> Disconnect
          </button>
        </div>
      </div>

      {/* MAIN CONTENT */}
      <div className="flex-1 overflow-y-auto relative p-10">
        <div className="absolute top-0 right-0 w-96 h-96 bg-cyan-600/5 blur-[120px] rounded-full pointer-events-none z-0"></div>

        <header className="mb-12 border-b border-slate-300 dark:border-slate-700 pb-6 relative z-10 flex justify-between items-end">
          <div>
            <h1 className="text-4xl font-black text-slate-900 dark:text-slate-100 uppercase tracking-tight">Student access</h1>
            <p className="text-slate-700 dark:text-slate-400 font-mono text-sm mt-2">Welcome, {user.name} | Unique ID: <span className="text-cyan-600 dark:text-cyan-400">{user.uniqueId}</span></p>
          </div>
          <div>
            <ThemeToggle />
          </div>
        </header>

        {/* Unread Notifications Banner */}
        {notifications.some(n => !n.isRead) && activeTab !== 'notifications' && (
           <div onClick={() => setActiveTab('notifications')} className="mb-8 cursor-pointer bg-cyan-600 hover:bg-cyan-500 transition-colors text-white rounded-2xl p-4 flex justify-between items-center shadow-lg relative z-10">
              <div className="flex items-center gap-3">
                 <Bell className="w-5 h-5 animate-bounce" />
                 <span className="font-bold uppercase tracking-widest text-sm">You have unread system alerts</span>
              </div>
              <span className="bg-white text-cyan-600 font-black rounded-full w-8 h-8 flex items-center justify-center">
                 {notifications.filter(n => !n.isRead).length}
              </span>
           </div>
        )}

        <motion.div key={activeTab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="relative z-10">
          
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* Room Card */}
              <div className="bg-white/50 dark:bg-slate-800/50 backdrop-blur-xl border border-slate-300 dark:border-slate-700 rounded-3xl p-6 shadow-sm">
                <h3 className="text-lg font-bold text-slate-700 dark:text-slate-300 uppercase tracking-widest mb-4 flex items-center gap-2">
                  <Home className="w-5 h-5 text-cyan-700 dark:text-cyan-400" /> Room Data
                </h3>
                {user.room ? (
                  <div className="space-y-3 font-mono text-sm">
                    <div className="flex justify-between border-b border-slate-300 dark:border-slate-700 pb-2">
                      <span className="text-slate-700 dark:text-slate-400">Hostel</span>
                      <span className="text-cyan-700 dark:text-cyan-400 font-bold">{user.room.hostel?.name || 'N/A'}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-300 dark:border-slate-700 pb-2">
                      <span className="text-slate-700 dark:text-slate-400">Room ID</span>
                      <span className="text-slate-800 dark:text-slate-200">{user.room.id}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-700 dark:text-slate-400">Type</span>
                      <span className="text-slate-800 dark:text-slate-200">{user.room.hostelType || 'Standard'} • {user.room.roomType || ''}</span>
                    </div>
                  </div>
                ) : (
                  <p className="text-slate-700 dark:text-slate-400 font-mono text-sm">No room assigned yet.</p>
                )}
              </div>

              {/* Gamification Stats */}
              <div className="bg-white/50 dark:bg-slate-800/50 backdrop-blur-xl border border-slate-300 dark:border-slate-700 rounded-3xl p-6 shadow-sm flex flex-col items-center justify-center">
                <div className="w-16 h-16 rounded-full border-4 border-cyan-500/50 flex items-center justify-center mb-2">
                  <span className="text-2xl font-black text-cyan-700 dark:text-cyan-400">A+</span>
                </div>
                <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300 uppercase tracking-widest">Attendance Record</h3>
              </div>
              <div className="bg-white/50 dark:bg-slate-800/50 backdrop-blur-xl border border-slate-300 dark:border-slate-700 rounded-3xl p-6 shadow-sm flex flex-col items-center justify-center">
                <div className="w-16 h-16 rounded-full border-4 border-purple-500/50 flex items-center justify-center mb-2">
                  <span className="text-2xl font-black text-purple-700 dark:text-purple-400">100%</span>
                </div>
                <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300 uppercase tracking-widest">Fee Status</h3>
              </div>
            </div>
          )}

          {activeTab === 'announcements' && (
            <div className="space-y-4 max-w-3xl">
              {announcements.length === 0 ? <p className="text-slate-500 font-mono">No announcements at this time.</p> : null}
              {announcements.map(ann => (
                <div key={ann.id} className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-3xl p-6 shadow-sm">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h4 className="font-bold text-lg text-slate-900 dark:text-slate-100">{ann.title}</h4>
                      <p className="text-xs font-mono text-slate-500 mt-1">From: {ann.author.name} ({ann.author.role})</p>
                    </div>
                  </div>
                  <p className="text-slate-700 dark:text-slate-400 whitespace-pre-wrap">{ann.message}</p>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'complaints' && (
            <div className="grid lg:grid-cols-2 gap-8">
              <div className="bg-white/50 dark:bg-slate-800/50 border border-slate-300 dark:border-slate-700 rounded-3xl p-6">
                <h3 className="text-lg font-bold text-slate-700 dark:text-slate-300 uppercase tracking-widest mb-6 border-b border-slate-300 dark:border-slate-700 pb-4">File Hostel Issue</h3>
                <form onSubmit={submitComplaint} className="space-y-4 font-mono text-sm">
                  <div>
                    <label className="block text-slate-700 dark:text-slate-400 mb-2">Issue Title</label>
                    <input required type="text" value={newComplaint.title} onChange={e => setNewComplaint({...newComplaint, title: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-3 text-slate-800 dark:text-slate-200 focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50 outline-none" />
                  </div>
                  <div>
                    <label className="block text-slate-700 dark:text-slate-400 mb-2">Category</label>
                    <select value={newComplaint.category} onChange={e => setNewComplaint({...newComplaint, category: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-3 text-slate-800 dark:text-slate-200 outline-none">
                      <option>Plumbing</option><option>Electrical</option><option>Carpentry</option><option>Internet</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-700 dark:text-slate-400 mb-2">Details</label>
                    <textarea required rows={4} value={newComplaint.description} onChange={e => setNewComplaint({...newComplaint, description: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-3 text-slate-800 dark:text-slate-200 outline-none" />
                  </div>
                  <button type="submit" className="bg-cyan-600 hover:bg-cyan-500 text-white font-bold uppercase tracking-widest px-6 py-3 rounded-xl transition-colors">Submit Report</button>
                </form>
              </div>

              <div className="space-y-4">
                <h3 className="text-lg font-bold text-slate-700 dark:text-slate-300 uppercase tracking-widest mb-6">My Reports Log</h3>
                {complaints.length === 0 ? <p className="text-slate-700 dark:text-slate-400 font-mono text-sm">No logs found.</p> : null}
                {complaints.map(c => (
                  <div key={c.id} className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl p-4 flex justify-between items-start">
                    <div>
                      <h4 className="font-bold text-slate-800 dark:text-slate-200">{c.title}</h4>
                      <p className="text-xs font-mono text-slate-700 dark:text-slate-400 mt-1">{c.category}</p>
                    </div>
                    <span className={`text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full ${c.status === 'OPEN' ? 'bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/30' : 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'}`}>
                      {c.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'gatepass' && (
            <div className="max-w-4xl mx-auto space-y-8">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-black text-slate-800 dark:text-slate-200 uppercase tracking-widest flex items-center gap-2"><QrCode className="text-cyan-500 w-6 h-6" /> Gate Passes</h2>
                <button onClick={() => setShowGatePassModal(true)} className="bg-cyan-600 hover:bg-cyan-500 text-white font-bold uppercase tracking-widest px-5 py-2.5 rounded-xl text-xs transition-all hover:scale-105 active:scale-95 shadow-lg shadow-cyan-500/20">
                  + Request Pass
                </button>
              </div>

              {/* Pass Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {gatepasses.map(pass => (
                  <div key={pass.id} className="bg-white/80 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 rounded-3xl p-6 shadow-sm relative overflow-hidden">
                    <div className={`absolute top-0 left-0 w-full h-1 ${pass.status === 'APPROVED' ? 'bg-gradient-to-r from-cyan-400 to-emerald-500' : pass.status === 'REJECTED' ? 'bg-red-500' : 'bg-gradient-to-r from-orange-400 to-amber-400'}`}></div>
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 mb-1">{pass.purpose}</h3>
                        <p className="text-[10px] font-mono text-slate-500">Applied: {new Date(pass.createdAt).toLocaleDateString('en-IN')}</p>
                      </div>
                      <span className={`text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full ${
                        pass.status === 'APPROVED' ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400' :
                        pass.status === 'REJECTED' ? 'bg-red-100 dark:bg-red-500/20 text-red-700 dark:text-red-400' :
                        pass.status === 'USED' ? 'bg-slate-100 dark:bg-slate-700 text-slate-500' :
                        'bg-orange-100 dark:bg-orange-500/20 text-orange-700 dark:text-orange-400'
                      }`}>{pass.status}</span>
                    </div>
                    <div className="flex gap-4 text-xs font-mono text-slate-500 mb-3">
                      {pass.exitTime && <span>From: {new Date(pass.exitTime).toLocaleString('en-IN', {dateStyle:'short',timeStyle:'short'})}</span>}
                      {pass.toDate && <span>To: {new Date(pass.toDate).toLocaleString('en-IN', {dateStyle:'short',timeStyle:'short'})}</span>}
                    </div>
                    {pass.status === 'APPROVED' && pass.gateCode && (
                      <div className="mt-3">
                        <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold mb-1">Your Exit Code</p>
                        <div className="bg-slate-900 dark:bg-slate-950 border border-cyan-500/30 rounded-xl p-3 font-mono text-xl tracking-[0.3em] text-cyan-400 text-center font-black shadow-[0_0_15px_rgba(6,182,212,0.2)]">
                          {pass.gateCode}
                        </div>
                        <p className="text-[10px] text-slate-400 font-mono mt-1.5 text-center">Present this code to the warden at the gate</p>
                      </div>
                    )}
                    {pass.departedAt && (
                      <div className="mt-2 text-[10px] font-mono text-emerald-600 dark:text-emerald-400">✈ Departed: {new Date(pass.departedAt).toLocaleString('en-IN')}</div>
                    )}
                    {pass.returnedAt && (
                      <div className="mt-1 text-[10px] font-mono text-purple-600 dark:text-purple-400">🏠 Returned: {new Date(pass.returnedAt).toLocaleString('en-IN')}</div>
                    )}
                  </div>
                ))}
                {gatepasses.length === 0 && (
                  <div className="col-span-2 text-center p-12 text-slate-500 font-mono text-sm uppercase tracking-widest">No gate passes requested yet.</div>
                )}
              </div>

              {/* Gate Pass Request Modal */}
              <AnimatePresence>
                {showGatePassModal && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
                    onClick={() => setShowGatePassModal(false)}
                  >
                    <motion.div
                      initial={{ scale: 0.92, y: 20, opacity: 0 }}
                      animate={{ scale: 1, y: 0, opacity: 1 }}
                      exit={{ scale: 0.92, y: 20, opacity: 0 }}
                      transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                      className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-8 w-full max-w-md shadow-2xl"
                      onClick={e => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-between mb-6">
                        <div>
                          <h3 className="text-lg font-black text-slate-900 dark:text-slate-100 uppercase tracking-widest">Gate Pass Request</h3>
                          <p className="text-xs text-slate-500 font-mono mt-0.5">Submit your leave application to the warden</p>
                        </div>
                        <button onClick={() => setShowGatePassModal(false)} className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 text-2xl leading-none">&times;</button>
                      </div>
                      <form onSubmit={submitGatepassRequest} className="space-y-4 font-mono text-sm">
                        <div>
                          <label className="block text-slate-600 dark:text-slate-400 mb-1.5 text-xs font-bold uppercase tracking-widest">Reason / Purpose *</label>
                          <textarea
                            required
                            rows={3}
                            placeholder="e.g. Family function, Medical appointment..."
                            value={gatePassForm.purpose}
                            onChange={e => setGatePassForm({...gatePassForm, purpose: e.target.value})}
                            className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-slate-800 dark:text-slate-200 outline-none focus:border-cyan-500 resize-none"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-slate-600 dark:text-slate-400 mb-1.5 text-xs font-bold uppercase tracking-widest">From *</label>
                            <input
                              required
                              type="datetime-local"
                              value={gatePassForm.exitTime}
                              onChange={e => setGatePassForm({...gatePassForm, exitTime: e.target.value})}
                              className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 text-slate-800 dark:text-slate-200 outline-none focus:border-cyan-500 text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-slate-600 dark:text-slate-400 mb-1.5 text-xs font-bold uppercase tracking-widest">Expected Return *</label>
                            <input
                              required
                              type="datetime-local"
                              value={gatePassForm.toDate}
                              onChange={e => setGatePassForm({...gatePassForm, toDate: e.target.value})}
                              className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 text-slate-800 dark:text-slate-200 outline-none focus:border-cyan-500 text-xs"
                            />
                          </div>
                        </div>
                        <div className="flex gap-3 pt-2">
                          <button type="button" onClick={() => setShowGatePassModal(false)} className="flex-1 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold uppercase tracking-widest px-4 py-3 rounded-xl transition-colors hover:bg-slate-200 dark:hover:bg-slate-600 text-xs">
                            Cancel
                          </button>
                          <button type="submit" className="flex-1 bg-cyan-600 hover:bg-cyan-500 text-white font-bold uppercase tracking-widest px-4 py-3 rounded-xl transition-all hover:scale-105 active:scale-95 text-xs shadow-lg shadow-cyan-500/20">
                            Submit Request
                          </button>
                        </div>
                      </form>
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          {activeTab === 'fees' && (
            <div className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-3xl p-6 font-mono text-sm max-w-2xl shadow-sm">
              <div className="flex justify-between border-b border-slate-300 dark:border-slate-700 pb-4 mb-4 text-slate-700 dark:text-slate-300 uppercase tracking-widest text-xs font-bold">
                <span>Description</span>
                <span>Type</span>
                <span>Amount</span>
                <span>Status</span>
              </div>
              {payments.length === 0 && <p className="text-slate-500 py-4 text-center">No fee receipts found.</p>}
              {payments.map(p => (
                <div key={p.id} className="flex justify-between items-center py-3 border-b border-slate-100 dark:border-slate-800/50 last:border-0">
                  <div className="text-slate-800 dark:text-slate-200">
                    <div className="font-bold">{p.title}</div>
                    <div className="text-[10px] text-slate-500">{new Date(p.createdAt).toLocaleDateString()}</div>
                  </div>
                  <span className="text-xs text-slate-500">{p.type}</span>
                  <span className="text-slate-800 dark:text-slate-200 font-bold">₹{p.amount.toLocaleString()}</span>
                  <div className="flex items-center gap-3">
                    <span className={`text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full border ${p.status === 'PAID' ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 border-emerald-500/20' : p.status === 'OVERDUE' ? 'text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10 border-red-500/20' : 'text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-500/10 border-orange-500/20'}`}>
                      {p.status}
                    </span>
                    {p.status !== 'PAID' && (
                       <button onClick={() => setCheckoutPayment(p)} className="bg-cyan-600 hover:bg-cyan-500 text-white text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full shadow-sm transition-transform hover:scale-105 active:scale-95">
                          Pay Now
                       </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'attendance' && (
            <div className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-3xl p-6 font-mono text-sm max-w-2xl shadow-sm">
               <h3 className="text-lg font-bold text-slate-700 dark:text-slate-300 uppercase tracking-widest mb-6 border-b border-slate-300 dark:border-slate-700 pb-4">My Gate Scans</h3>
               {attendances.length === 0 && <p className="text-slate-500 py-4">No attendance records found.</p>}
               <div className="space-y-3">
                  {attendances.map(a => (
                     <div key={a.id} className="flex justify-between items-center py-3 border-b border-slate-100 dark:border-slate-800/50 last:border-0">
                        <span className="text-slate-800 dark:text-slate-200 font-bold">{new Date(a.timestamp).toLocaleString()}</span>
                        <span className="px-3 py-1 rounded-full border text-[10px] font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 border-emerald-500/20">
                           Present
                        </span>
                     </div>
                  ))}
               </div>
            </div>
          )}

          {activeTab === 'itSupport' && (
            <div className="bg-white/50 dark:bg-slate-800/50 border border-slate-300 dark:border-slate-700 rounded-3xl p-6 max-w-2xl shadow-sm">
              <h3 className="text-lg font-bold text-slate-700 dark:text-slate-300 uppercase tracking-widest mb-6 border-b border-slate-300 dark:border-slate-700 pb-4">Report Website Issue</h3>
              <p className="text-slate-500 dark:text-slate-400 text-sm mb-6 font-mono">Encountered a bug on the Nestara platform? Report it directly to IT Support.</p>
              <form onSubmit={submitITIssue} className="space-y-4 font-mono text-sm">
                <div>
                  <label className="block text-slate-700 dark:text-slate-400 mb-2">Issue Title</label>
                  <input required type="text" value={newIssue.title} onChange={e => setNewIssue({...newIssue, title: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-3 text-slate-800 dark:text-slate-200 focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50 outline-none" />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-400 mb-2">Details & Steps to Reproduce</label>
                  <textarea required rows={4} value={newIssue.description} onChange={e => setNewIssue({...newIssue, description: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-3 text-slate-800 dark:text-slate-200 outline-none" />
                </div>
                <button type="submit" className="bg-slate-800 dark:bg-slate-200 hover:bg-slate-700 dark:hover:bg-white text-white dark:text-slate-900 font-bold uppercase tracking-widest px-6 py-3 rounded-xl transition-colors">Submit to IT</button>
              </form>
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-3xl p-6 font-mono text-sm max-w-2xl shadow-sm">
               <h3 className="text-lg font-bold text-slate-700 dark:text-slate-300 uppercase tracking-widest mb-6 border-b border-slate-300 dark:border-slate-700 pb-4">System Alerts</h3>
               {notifications.length === 0 && <p className="text-slate-500 py-4">No notifications.</p>}
               <div className="space-y-4">
                  {notifications.map(n => (
                     <div key={n.id} onClick={() => !n.isRead && markNotificationRead(n.id)} className={`p-4 rounded-xl border ${n.isRead ? 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900' : 'border-cyan-300 dark:border-cyan-700 bg-cyan-50 dark:bg-cyan-900/20 cursor-pointer shadow-sm'}`}>
                        <div className="flex justify-between mb-2">
                           <span className="font-bold text-slate-800 dark:text-slate-200">{n.title}</span>
                           <span className="text-[10px] text-slate-500">{new Date(n.createdAt).toLocaleString()}</span>
                        </div>
                        <p className="text-slate-600 dark:text-slate-400">{n.message}</p>
                     </div>
                  ))}
               </div>
            </div>
          )}

          {activeTab === 'mess' && (
            <div className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-3xl p-6 font-mono text-sm max-w-4xl shadow-sm">
               <h3 className="text-lg font-bold text-slate-700 dark:text-slate-300 uppercase tracking-widest mb-6 border-b border-slate-300 dark:border-slate-700 pb-4">Weekly Mess Menu</h3>
               <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                 {messMenu.map(m => (
                   <div key={m.id} className="p-4 border border-slate-200 dark:border-slate-700 rounded-2xl flex flex-col gap-2">
                     <div className="flex justify-between items-start">
                       <span className="text-xs font-bold bg-slate-100 dark:bg-slate-700 px-2 py-1 rounded">{m.dayOfWeek}</span>
                       <span className="text-xs font-bold bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-400 px-2 py-1 rounded">{m.mealType}</span>
                     </div>
                     <p className="font-medium mt-2 text-slate-800 dark:text-slate-200">{m.items}</p>
                   </div>
                 ))}
                 {messMenu.length === 0 && <p className="text-slate-500 col-span-3 text-center py-8">Menu not published yet.</p>}
               </div>
            </div>
          )}

        </motion.div>
      </div>
      <Chatbot />

      {/* Mock Razorpay Overlay */}
      {checkoutPayment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="bg-white dark:bg-slate-900 w-full max-w-md rounded-2xl shadow-2xl overflow-hidden font-sans border border-slate-200 dark:border-slate-800">
            <div className="bg-indigo-600 p-6 text-center relative">
              <button onClick={() => setCheckoutPayment(null)} className="absolute top-4 right-4 text-white/70 hover:text-white">✕</button>
              <div className="w-12 h-12 bg-white rounded-full mx-auto mb-3 flex items-center justify-center shadow-lg">
                 <span className="text-indigo-600 font-black text-xl">₹</span>
              </div>
              <h2 className="text-white font-bold text-lg">Razorpay Mock</h2>
              <p className="text-indigo-100 text-sm opacity-80">{checkoutPayment.title}</p>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex justify-between items-center py-3 border-b border-slate-200 dark:border-slate-700">
                <span className="text-slate-500 dark:text-slate-400 text-sm font-bold uppercase tracking-widest">Amount Due</span>
                <span className="text-2xl font-black text-slate-800 dark:text-slate-100">₹{checkoutPayment.amount.toLocaleString()}</span>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Card Number</label>
                <input type="text" disabled value="**** **** **** 4242" className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-400 font-mono text-sm" />
              </div>
              <button onClick={() => processPayment(checkoutPayment.id)} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl py-3 mt-4 shadow-lg shadow-indigo-600/30 transition-all uppercase tracking-widest text-sm">
                Pay ₹{checkoutPayment.amount}
              </button>
              <p className="text-center text-[10px] text-slate-400 pt-2 font-mono">Secured by Mock Gateway</p>
            </div>
          </motion.div>
        </div>
      )}

    </div>
  );
};

export default StudentDashboard;
