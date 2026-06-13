import React, { useState, useEffect } from 'react';
import { Database, Users, Plus, Trash2, Home, Settings, LogOut, BarChart3, Edit, Megaphone, AlertTriangle, Key, IndianRupee, FileText, Grid, User, CheckCircle, XCircle, ShieldOff, TrendingUp, Building2, CreditCard } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import ThemeToggle from '../components/ThemeToggle';
import Chatbot from '../components/Chatbot';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [issues, setIssues] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [guestRequests, setGuestRequests] = useState([]);
  const [payments, setPayments] = useState([]);
  const [attendances, setAttendances] = useState([]);
  const [corrections, setCorrections] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [activeTab, setActiveTab] = useState('analytics');

  // Room Form
  const [newRoom, setNewRoom] = useState({ id: '', block: 'A', hostelType: 'BOYS', roomType: 'AC_2', status: 'VACANT' });
  const [editingRoomId, setEditingRoomId] = useState(null);

  // Payment form
  const [newGuestHouseBill, setNewGuestHouseBill] = useState({ title: 'Guest House Charge', amount: '', studentId: '' });

  // User form
  const [newUser, setNewUser] = useState({ name: '', email: '', role: 'STUDENT', roomId: '', uniqueId: '', parentEmail: '' });
  const [editingUserId, setEditingUserId] = useState(null);
  const [userSearch, setUserSearch] = useState('');
  const [feeDeadline, setFeeDeadline] = useState('');

  // Announcement form
  const [newAnnouncement, setNewAnnouncement] = useState({ title: '', message: '', targetRole: 'ALL' });

  const fetchDashboardData = async () => {
    const token = localStorage.getItem('token');
    if (!token) return navigate('/login');
    try {
      const res = await fetch('http://localhost:4000/api/dashboard/admin', { headers: { 'Authorization': `Bearer ${token}` } });
      if (res.ok) {
        const data = await res.json();
        setUsers(data.users);
        setRooms(data.rooms);
        setPayments(data.payments);
        setAnnouncements(data.announcements);
        setIssues(data.issues);
        setGuestRequests(data.guestRequests);
        setAttendances(data.attendance);
        setCorrections(data.corrections);
        setAnalytics(data.analytics);
      }
    } catch(err) { console.log(err); }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [navigate]);

  const fetchAttendanceData = async () => {
    const token = localStorage.getItem('token');
    try {
      const [attRes, corrRes] = await Promise.all([
        fetch('http://localhost:4000/api/attendance', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('http://localhost:4000/api/attendance/corrections', { headers: { 'Authorization': `Bearer ${token}` } })
      ]);
      if(attRes.ok) setAttendances(await attRes.json());
      if(corrRes.ok) setCorrections(await corrRes.json());
    } catch(err) { console.log(err); }
  };

  const fetchRooms = async () => {
    const token = localStorage.getItem('token');
    try {
      const res = await fetch('http://localhost:4000/api/rooms', { headers: { 'Authorization': `Bearer ${token}` } });
      if(res.ok) setRooms(await res.json());
    } catch(err) { console.log(err); }
  };

  const fetchAnalytics = async () => {
    const token = localStorage.getItem('token');
    try {
      const res = await fetch('http://localhost:4000/api/admin/analytics', { headers: { 'Authorization': `Bearer ${token}` } });
      if(res.ok) setAnalytics(await res.json());
    } catch(err) { console.log(err); }
  };

  const fetchUsers = async () => {
    const token = localStorage.getItem('token');
    try {
      const res = await fetch('http://localhost:4000/api/users', { headers: { 'Authorization': `Bearer ${token}` } });
      const data = await res.json();
      if (Array.isArray(data)) {
        setUsers(data);
      } else {
        console.error('API Error:', data);
        setUsers([]);
        toast.error(data.error || 'Failed to load users');
      }
    } catch (err) { toast.error('Failed to load users'); }
  };

  const fetchIssues = async () => {
    const token = localStorage.getItem('token');
    try {
      const res = await fetch('http://localhost:4000/api/issues', { headers: { 'Authorization': `Bearer ${token}` } });
      if(res.ok) setIssues(await res.json());
    } catch(err) { console.log(err); }
  };

  const fetchAnnouncements = async () => {
    const token = localStorage.getItem('token');
    try {
      const res = await fetch('http://localhost:4000/api/announcements', { headers: { 'Authorization': `Bearer ${token}` } });
      if(res.ok) setAnnouncements(await res.json());
    } catch(err) { console.log(err); }
  };

  const fetchGuestRequests = async () => {
    const token = localStorage.getItem('token');
    try {
      const res = await fetch('http://localhost:4000/api/guest-requests', { headers: { 'Authorization': `Bearer ${token}` } });
      if(res.ok) setGuestRequests(await res.json());
    } catch(err) { console.log(err); }
  };

  const fetchPayments = async () => {
    const token = localStorage.getItem('token');
    try {
      const res = await fetch('http://localhost:4000/api/payments', { headers: { 'Authorization': `Bearer ${token}` } });
      if(res.ok) setPayments(await res.json());
    } catch(err) { console.log(err); }
  };

  const generateSemesterFees = async () => {
    if(!feeDeadline) return toast.error("Please select a deadline first.");
    if(!window.confirm("Are you sure you want to generate fees for all active students?")) return;
    const token = localStorage.getItem('token');
    try {
      const res = await fetch('http://localhost:4000/api/admin/payments/generate-fees', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ deadline: feeDeadline })
      });
      if(res.ok) {
        toast.success('Semester fees successfully generated!');
        setFeeDeadline('');
        fetchPayments();
      }
    } catch(err) { toast.error('Failed to generate fees'); }
  };

  const issueGuestHouseBill = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    try {
      const res = await fetch('http://localhost:4000/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ ...newGuestHouseBill, type: 'GUEST_HOUSE' })
      });
      if(res.ok) {
        toast.success('Guest House bill issued successfully');
        setNewGuestHouseBill({ title: 'Guest House Charge', amount: '', studentId: '' });
        fetchPayments();
      } else {
        toast.error('Failed to issue bill. Check Student ID.');
      }
    } catch(err) { toast.error('Network Error'); }
  };

  const saveUser = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    try {
      const url = editingUserId ? `http://localhost:4000/api/admin/users/${editingUserId}` : 'http://localhost:4000/api/admin/users';
      const method = editingUserId ? 'PUT' : 'POST';
      
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(newUser)
      });
      if (res.ok) {
        toast.success(editingUserId ? 'User updated successfully' : 'User provisioned successfully');
        setNewUser({ name: '', email: '', role: 'STUDENT', roomId: '', uniqueId: '', parentEmail: '' });
        setEditingUserId(null);
        fetchUsers();
      } else {
        const errorData = await res.json();
        toast.error(errorData.error || 'Failed to save user');
      }
    } catch (err) { toast.error('Network Error'); }
  };

  const saveRoom = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    try {
      const url = editingRoomId ? `http://localhost:4000/api/rooms/${editingRoomId}` : 'http://localhost:4000/api/rooms';
      const method = editingRoomId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(newRoom)
      });
      if(res.ok) {
        toast.success(editingRoomId ? 'Room updated' : 'Room created');
        setNewRoom({ id: '', block: 'A', hostelType: 'BOYS', roomType: 'AC_2', status: 'VACANT' });
        setEditingRoomId(null);
        fetchRooms();
      } else {
        toast.error('Failed to save room');
      }
    } catch(err) { toast.error('Network Error'); }
  };

  const deleteRoom = async (id) => {
    if(!window.confirm("Delete this room?")) return;
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`http://localhost:4000/api/rooms/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if(res.ok) {
        toast.success('Room deleted');
        fetchRooms();
      }
    } catch(err) { toast.error('Failed to delete room'); }
  };

  const deleteUser = async (id) => {
    if(!window.confirm("Are you sure you want to permanently delete this user?")) return;
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`http://localhost:4000/api/admin/users/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        toast.success('User permanently removed');
        fetchUsers();
      }
    } catch (err) { toast.error('Failed to delete user'); }
  };

  const editUser = (u) => {
    setEditingUserId(u.id);
    setNewUser({
      name: u.name, email: u.email, role: u.role, roomId: u.roomId || '', uniqueId: u.uniqueId || '', parentEmail: u.parentEmail || ''
    });
  };

  const postAnnouncement = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    try {
      const res = await fetch('http://localhost:4000/api/announcements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(newAnnouncement)
      });
      if (res.ok) {
        toast.success('Announcement broadcasted!');
        setNewAnnouncement({ title: '', message: '', targetRole: 'ALL' });
        fetchDashboardData();
      }
    } catch(err) { toast.error('Failed to post announcement.'); }
  };

  const deleteAnnouncement = async (id) => {
    if (!window.confirm("Delete this announcement?")) return;
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`http://localhost:4000/api/announcements/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        toast.success('Announcement deleted!');
        setAnnouncements(announcements.filter(a => a.id !== id));
      }
    } catch(err) { toast.error('Failed to delete announcement.'); }
  };

  const updateIssueStatus = async (id, status) => {
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`http://localhost:4000/api/issues/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ status })
      });
      if (res.ok) {
        toast.success(`Issue marked as ${status}`);
        fetchIssues();
      }
    } catch (err) { toast.error('Update failed'); }
  };

  const handleLogout = () => {
    localStorage.clear();
    navigate('/');
  };

  const updateCorrectionStatus = async (id, status) => {
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`http://localhost:4000/api/admin/attendance-corrections/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ status })
      });
      if (res.ok) {
        toast.success(`Correction ${status}`);
        fetchAttendanceData();
      }
    } catch (err) { toast.error('Failed to update status'); }
  };

  return (
    <div className="flex h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 overflow-hidden font-sans">
      
      {/* SIDEBAR */}
      <div className="w-64 bg-white dark:bg-slate-800 border-r border-slate-300 dark:border-slate-700 flex flex-col z-10 relative">
        <div className="p-6 border-b border-slate-300 dark:border-slate-700">
          <h2 className="text-xl font-black uppercase tracking-widest text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
            <Database className="w-5 h-5" /> Nestara
          </h2>
          <span className="text-xs font-mono text-slate-700 dark:text-slate-400 uppercase">Admin Access</span>
        </div>
        
        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          {[
            { id: 'analytics', icon: BarChart3, label: 'Analytics' },
            { id: 'users', icon: Users, label: 'User Setup' },
            { id: 'announcements', icon: Megaphone, label: 'Announcements' },
            { id: 'issues', icon: AlertTriangle, label: 'IT Issues' },
            { id: 'financials', icon: IndianRupee, label: 'Financials' },
            { id: 'rooms', icon: Grid, label: 'Room Config' },
            { id: 'guestRequests', icon: Key, label: 'Guest Logs' },
            { id: 'attendance', icon: FileText, label: 'Attendance' },
          ].map(tab => (
            <button 
              key={tab.id}
              onClick={() => setActiveTab(tab.id)} 
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-bold uppercase tracking-wider text-sm ${activeTab === tab.id ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30' : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-800 dark:hover:text-slate-200'}`}
            >
              <tab.icon className="w-5 h-5" /> {tab.label}
            </button>
          ))}
        </nav>
        
        <div className="p-4 border-t border-slate-300 dark:border-slate-700">
          <button onClick={handleLogout} className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-red-600 dark:text-red-400 hover:bg-red-50 dark:bg-red-500/10 transition-colors font-bold uppercase tracking-wider text-sm">
            <LogOut className="w-5 h-5" /> Logout
          </button>
        </div>
      </div>

      {/* MAIN CONTENT */}
      <div className="flex-1 overflow-y-auto relative p-10">
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-emerald-600/5 blur-[120px] rounded-full pointer-events-none z-0"></div>

        <header className="mb-12 border-b border-slate-300 dark:border-slate-700 pb-6 relative z-10 flex justify-between items-end">
          <div>
            <h1 className="text-4xl font-black text-slate-900 dark:text-slate-100 uppercase tracking-tight">Admin access</h1>
            <p className="text-slate-700 dark:text-slate-400 font-mono text-sm mt-2">Manage Users, Support, and Infrastructure</p>
          </div>
          <ThemeToggle />
        </header>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="relative z-10">
          
          {/* ANALYTICS TAB */}
          {activeTab === 'analytics' && analytics && (
            <div className="space-y-8">

              {/* KPI Top Row */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: 'Total Collected Fees', value: `₹${(analytics.totalFees||0).toLocaleString('en-IN')}`, icon: IndianRupee, color: 'text-emerald-500' },
                  { label: 'Pending Fees', value: `₹${(analytics.pendingFees||0).toLocaleString('en-IN')}`, icon: CreditCard, color: 'text-orange-500' },
                  { label: 'Open Complaints', value: analytics.complaintStats?.open ?? 0, icon: AlertTriangle, color: 'text-red-500' },
                  { label: 'Gate Passes Issued', value: analytics.gatepassStats?.total ?? 0, icon: Key, color: 'text-indigo-500' },
                ].map(kpi => (
                  <div key={kpi.label} className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-2xl p-5 shadow-sm flex items-center gap-4">
                    <div className={`p-3 rounded-xl bg-slate-100 dark:bg-slate-700 ${kpi.color}`}>
                      <kpi.icon className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-2xl font-black text-slate-900 dark:text-slate-100">{kpi.value}</p>
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-0.5">{kpi.label}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Row 2: Setup Table + Room Chart */}
              <div className="grid md:grid-cols-2 gap-6">

                {/* User Setup Tracking Table */}
                <div className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-3xl shadow-sm overflow-hidden">
                  <div className="p-6 border-b border-slate-200 dark:border-slate-700 flex items-center gap-3">
                    <Users className="w-5 h-5 text-emerald-500" />
                    <h3 className="text-sm font-black uppercase tracking-widest text-slate-800 dark:text-slate-200">Account Setup Status</h3>
                  </div>
                  <table className="w-full text-sm font-mono">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-950 text-slate-500 text-xs uppercase tracking-widest">
                        <th className="p-4 text-left">Role</th>
                        <th className="p-4 text-center">Total</th>
                        <th className="p-4 text-center">✅ Completed</th>
                        <th className="p-4 text-center">⏳ Pending</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        { role: 'Students', data: analytics.setupStats?.students, color: 'text-cyan-600 dark:text-cyan-400' },
                        { role: 'Wardens', data: analytics.setupStats?.wardens, color: 'text-purple-600 dark:text-purple-400' },
                        { role: 'Contractors', data: analytics.setupStats?.contractors, color: 'text-orange-600 dark:text-orange-400' },
                      ].map(row => (
                        <tr key={row.role} className="border-t border-slate-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
                          <td className={`p-4 font-bold ${row.color}`}>{row.role}</td>
                          <td className="p-4 text-center font-black text-slate-900 dark:text-slate-100">{row.data?.total ?? 0}</td>
                          <td className="p-4 text-center">
                            <span className="bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 px-2 py-1 rounded font-bold">{row.data?.completed ?? 0}</span>
                          </td>
                          <td className="p-4 text-center">
                            <span className={`px-2 py-1 rounded font-bold ${ (row.data?.pending ?? 0) > 0 ? 'bg-orange-100 dark:bg-orange-500/20 text-orange-700 dark:text-orange-400' : 'bg-slate-100 dark:bg-slate-700 text-slate-500'}`}>{row.data?.pending ?? 0}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Room Occupancy Donut Chart */}
                <div className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-3xl shadow-sm p-6">
                  <div className="flex items-center gap-3 mb-4">
                    <Building2 className="w-5 h-5 text-indigo-500" />
                    <h3 className="text-sm font-black uppercase tracking-widest text-slate-800 dark:text-slate-200">Room Occupancy</h3>
                  </div>
                  <ResponsiveContainer width="100%" height={220}>
                    <PieChart>
                      <Pie
                        data={analytics.roomStats || []}
                        cx="50%"
                        cy="50%"
                        innerRadius={65}
                        outerRadius={95}
                        paddingAngle={4}
                        dataKey="value"
                      >
                        {(analytics.roomStats || []).map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} strokeWidth={0} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '12px', color: '#f1f5f9', fontSize: '12px', fontFamily: 'monospace' }}
                        formatter={(value, name) => [value + ' rooms', name]}
                      />
                      <Legend iconType="circle" iconSize={8} formatter={(value) => <span style={{fontSize:'11px', fontWeight:'bold', textTransform:'uppercase', letterSpacing:'0.1em'}}>{value}</span>} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Row 3: Complaint Stats + Issue Stats + Payment Stats */}
              <div className="grid md:grid-cols-3 gap-6">

                {/* Complaints Breakdown */}
                <div className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-3xl shadow-sm p-6">
                  <h3 className="text-sm font-black uppercase tracking-widest text-slate-800 dark:text-slate-200 mb-4 flex items-center gap-2"><AlertTriangle className="w-4 h-4 text-red-500" /> Complaints</h3>
                  <div className="space-y-3">
                    {[
                      { label: 'Open', value: analytics.complaintStats?.open ?? 0, color: 'bg-red-500' },
                      { label: 'In Progress', value: analytics.complaintStats?.inProgress ?? 0, color: 'bg-orange-400' },
                      { label: 'Resolved', value: analytics.complaintStats?.resolved ?? 0, color: 'bg-emerald-500' },
                    ].map(stat => (
                      <div key={stat.label}>
                        <div className="flex justify-between text-xs font-mono text-slate-600 dark:text-slate-400 mb-1">
                          <span>{stat.label}</span><span className="font-bold">{stat.value}</span>
                        </div>
                        <div className="w-full bg-slate-100 dark:bg-slate-700 rounded-full h-2">
                          <div className={`${stat.color} h-2 rounded-full transition-all`} style={{width: `${analytics.complaintStats?.total ? (stat.value / analytics.complaintStats.total * 100) : 0}%`}}></div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* IT Issues Breakdown */}
                <div className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-3xl shadow-sm p-6">
                  <h3 className="text-sm font-black uppercase tracking-widest text-slate-800 dark:text-slate-200 mb-4 flex items-center gap-2"><Settings className="w-4 h-4 text-purple-500" /> IT Issues</h3>
                  <div className="space-y-3">
                    {[
                      { label: 'Not Solved', value: analytics.issueStats?.notSolved ?? 0, color: 'bg-orange-500' },
                      { label: 'Solved', value: analytics.issueStats?.solved ?? 0, color: 'bg-emerald-500' },
                      { label: 'Spam', value: analytics.issueStats?.spam ?? 0, color: 'bg-slate-400' },
                    ].map(stat => (
                      <div key={stat.label}>
                        <div className="flex justify-between text-xs font-mono text-slate-600 dark:text-slate-400 mb-1">
                          <span>{stat.label}</span><span className="font-bold">{stat.value}</span>
                        </div>
                        <div className="w-full bg-slate-100 dark:bg-slate-700 rounded-full h-2">
                          <div className={`${stat.color} h-2 rounded-full transition-all`} style={{width: `${analytics.issueStats?.total ? (stat.value / analytics.issueStats.total * 100) : 0}%`}}></div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Payment Stats */}
                <div className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-3xl shadow-sm p-6">
                  <h3 className="text-sm font-black uppercase tracking-widest text-slate-800 dark:text-slate-200 mb-4 flex items-center gap-2"><TrendingUp className="w-4 h-4 text-emerald-500" /> Fee Collection</h3>
                  <div className="space-y-3">
                    {[
                      { label: 'Paid', value: analytics.paidPayments ?? 0, color: 'bg-emerald-500' },
                      { label: 'Pending', value: (analytics.totalPayments ?? 0) - (analytics.paidPayments ?? 0), color: 'bg-orange-500' },
                    ].map(stat => (
                      <div key={stat.label}>
                        <div className="flex justify-between text-xs font-mono text-slate-600 dark:text-slate-400 mb-1">
                          <span>{stat.label}</span><span className="font-bold">{stat.value}</span>
                        </div>
                        <div className="w-full bg-slate-100 dark:bg-slate-700 rounded-full h-2">
                          <div className={`${stat.color} h-2 rounded-full transition-all`} style={{width: `${analytics.totalPayments ? (stat.value / analytics.totalPayments * 100) : 0}%`}}></div>
                        </div>
                      </div>
                    ))}
                    <div className="pt-3 border-t border-slate-100 dark:border-slate-700">
                      <p className="text-xs text-slate-500 font-mono">Gate Passes: <span className="font-bold text-slate-700 dark:text-slate-300">{analytics.gatepassStats?.pending ?? 0} pending · {analytics.gatepassStats?.approved ?? 0} approved · {analytics.gatepassStats?.used ?? 0} used</span></p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* USERS CRUD TAB */}
          {activeTab === 'users' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-3xl p-4 shadow-sm">
                 <h2 className="text-xl font-bold text-slate-800 dark:text-slate-200 ml-2 uppercase tracking-widest">User Directory</h2>
                 <input 
                    type="text" 
                    placeholder="Search by name or ID..." 
                    value={userSearch} 
                    onChange={e => setUserSearch(e.target.value)} 
                    className="bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2 text-slate-800 dark:text-slate-200 outline-none w-64 font-mono text-sm"
                 />
              </div>
              <div className="grid lg:grid-cols-3 gap-8">
              
              <div className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-3xl p-6 h-fit shadow-sm">
                <div className="flex justify-between items-center mb-6 border-b border-slate-300 dark:border-slate-700 pb-4">
                  <h3 className="text-lg font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-widest flex items-center gap-2">
                    <Plus className="w-5 h-5" /> {editingUserId ? 'Edit User' : 'Add User'}
                  </h3>
                  {editingUserId && (
                    <button onClick={() => { setEditingUserId(null); setNewUser({ name: '', email: '', role: 'STUDENT', roomId: '', uniqueId: '', parentEmail: '' }); }} className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 uppercase font-bold tracking-widest">Cancel</button>
                  )}
                </div>
                
                <form onSubmit={saveUser} className="space-y-4 font-mono text-sm">
                  <div>
                    <label className="block text-slate-700 dark:text-slate-400 mb-2">Full Name</label>
                    <input required type="text" value={newUser.name} onChange={e => setNewUser({...newUser, name: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-3 text-slate-800 dark:text-slate-200 outline-none" />
                  </div>
                  <div>
                    <label className="block text-slate-700 dark:text-slate-400 mb-2">Unique ID (e.g. 23BCE0843)</label>
                    <input required type="text" value={newUser.uniqueId} onChange={e => setNewUser({...newUser, uniqueId: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-3 text-slate-800 dark:text-slate-200 outline-none" />
                  </div>
                  <div>
                    <label className="block text-slate-700 dark:text-slate-400 mb-2">Email Address</label>
                    <input required type="email" value={newUser.email} onChange={e => setNewUser({...newUser, email: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-3 text-slate-800 dark:text-slate-200 outline-none" />
                  </div>
                  <div>
                    <label className="block text-slate-700 dark:text-slate-400 mb-2">Role</label>
                    <select value={newUser.role} onChange={e => setNewUser({...newUser, role: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-3 text-slate-800 dark:text-slate-200 outline-none">
                      <option value="STUDENT">Student</option>
                      <option value="WARDEN">Warden</option>
                    </select>
                  </div>
                  {newUser.role === 'STUDENT' && (
                    <>
                      <div>
                        <label className="block text-slate-700 dark:text-slate-400 mb-2">Parent Email (For Guest OTP)</label>
                        <input type="email" value={newUser.parentEmail} onChange={e => setNewUser({...newUser, parentEmail: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-3 text-slate-800 dark:text-slate-200 outline-none" />
                      </div>
                      <div>
                        <label className="block text-slate-700 dark:text-slate-400 mb-2">Room ID (e.g. 101)</label>
                        <input type="text" value={newUser.roomId} onChange={e => setNewUser({...newUser, roomId: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-3 text-slate-800 dark:text-slate-200 outline-none" />
                      </div>
                    </>
                  )}
                  <button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold uppercase tracking-widest px-6 py-3 rounded-xl transition-colors mt-4">
                    {editingUserId ? 'Save Changes' : 'Provision Account'}
                  </button>
                </form>
              </div>

              <div className="lg:col-span-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-3xl overflow-hidden shadow-sm">
                <table className="w-full text-left font-mono text-sm">
                  <thead className="bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300">
                    <tr>
                      <th className="p-4">User</th>
                      <th className="p-4">Role / Activation</th>
                      <th className="p-4">Additional Info</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-300 dark:divide-slate-800">
                    {[...users]
                      .filter(u => u.name.toLowerCase().includes(userSearch.toLowerCase()) || (u.uniqueId && u.uniqueId.toLowerCase().includes(userSearch.toLowerCase())))
                      .sort((a,b) => a.name.localeCompare(b.name))
                      .map(u => (
                      <tr key={u.id} className="hover:bg-emerald-50 dark:hover:bg-emerald-500/10 transition-colors">
                        <td className="p-4 flex items-center gap-3">
                          {(u.profilePicture && (u.profilePicture.startsWith('data:image') || u.profilePicture.startsWith('http'))) ? (
                             <img src={u.profilePicture} className="w-10 h-10 rounded-full object-cover border border-slate-300 dark:border-slate-700" alt="profile"/>
                          ) : (
                             <div className="w-10 h-10 rounded-full bg-slate-200 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 flex items-center justify-center text-slate-400">
                                <User className="w-5 h-5"/>
                             </div>
                          )}
                          <div>
                            <div className="font-bold text-slate-900 dark:text-slate-100">{u.name}</div>
                            <div className="text-xs text-slate-500 dark:text-slate-400">
                               {u.uniqueId} | {u.email}
                               {u.parentEmail && <><br/>Parent: {u.parentEmail}</>}
                            </div>
                          </div>
                        </td>
                        <td className="p-4">
                          <div className="flex flex-col gap-1 items-start">
                            <span className={`px-2 py-1 rounded text-xs font-bold uppercase ${u.role === 'ADMIN' ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400' : u.role === 'WARDEN' ? 'bg-purple-500/20 text-purple-700 dark:text-purple-400' : 'bg-cyan-500/20 text-cyan-700 dark:text-cyan-400'}`}>
                              {u.role}
                            </span>
                            <span className={`text-xs ${u.password ? 'text-emerald-600 dark:text-emerald-400' : 'text-orange-500'}`}>
                              {u.password ? 'Active' : 'Pending Setup'}
                            </span>
                          </div>
                        </td>
                        <td className="p-4">
                          <div className="flex flex-col gap-1 items-start text-xs font-mono text-slate-500 dark:text-slate-400">
                            {u.role === 'STUDENT' && u.room && (
                              <>
                                <span>Room: <span className="font-bold text-slate-700 dark:text-slate-300">{u.room.id}</span></span>
                                <span>Hostel: <span className="font-bold text-cyan-700 dark:text-cyan-400">{u.room.hostel?.name || u.room.block}</span></span>
                              </>
                            )}
                            {u.role === 'WARDEN' && u.assignedHostel && (
                              <span>Hostel: <span className="font-bold text-purple-700 dark:text-purple-400">{u.assignedHostel.name}</span></span>
                            )}
                            {u.role !== 'STUDENT' && u.role !== 'WARDEN' && <span>N/A</span>}
                          </div>
                        </td>
                        <td className="p-4 text-right flex justify-end gap-2">
                          {u.role !== 'ADMIN' && (
                            <>
                              <button onClick={() => editUser(u)} className="p-2 text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-500/10 rounded-lg transition-colors">
                                <Edit className="w-4 h-4" />
                              </button>
                              <button onClick={() => deleteUser(u.id)} className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-lg transition-colors">
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            </div>
          )}

          {/* ANNOUNCEMENTS TAB */}
          {activeTab === 'announcements' && (
            <div className="grid lg:grid-cols-3 gap-8">
              <div className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-3xl p-6 h-fit shadow-sm">
                <h3 className="text-lg font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-widest mb-6 border-b border-slate-300 dark:border-slate-700 pb-4">Global Broadcast</h3>
                <form onSubmit={postAnnouncement} className="space-y-4 font-mono text-sm">
                  <div>
                    <label className="block text-slate-700 dark:text-slate-400 mb-2">Target Audience</label>
                    <select value={newAnnouncement.targetRole} onChange={e => setNewAnnouncement({...newAnnouncement, targetRole: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-3 text-slate-800 dark:text-slate-200 outline-none">
                      <option value="ALL">All Users (Wardens & Students)</option>
                      <option value="STUDENT">Students Only</option>
                      <option value="WARDEN">Wardens Only</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-700 dark:text-slate-400 mb-2">Title</label>
                    <input required type="text" value={newAnnouncement.title} onChange={e => setNewAnnouncement({...newAnnouncement, title: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-3 text-slate-800 dark:text-slate-200 outline-none" />
                  </div>
                  <div>
                    <label className="block text-slate-700 dark:text-slate-400 mb-2">Message</label>
                    <textarea required rows={4} value={newAnnouncement.message} onChange={e => setNewAnnouncement({...newAnnouncement, message: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-3 text-slate-800 dark:text-slate-200 outline-none" />
                  </div>
                  <button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold uppercase tracking-widest px-6 py-3 rounded-xl transition-colors">Broadcast</button>
                </form>
              </div>
              <div className="lg:col-span-2 space-y-4">
                {announcements.map(ann => (
                  <div key={ann.id} className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-2xl p-6">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h4 className="font-bold text-lg text-slate-900 dark:text-slate-100">{ann.title}</h4>
                        <p className="text-xs font-mono text-slate-500 mt-1">From: {ann.author.name} ({ann.author.role})</p>
                      </div>
                      <div className="flex gap-2">
                        <span className="text-xs font-bold uppercase tracking-widest px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700">
                          Target: {ann.targetRole}
                        </span>
                        <button onClick={() => deleteAnnouncement(ann.id)} className="p-1 text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-full transition-colors" title="Delete Announcement">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <p className="text-slate-700 dark:text-slate-400">{ann.message}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* IT ISSUES TAB */}
          {activeTab === 'issues' && (
            <div className="space-y-6">
              {/* Summary Stats */}
              <div className="grid grid-cols-3 gap-4">
                {[
                  { label: 'Not Solved', count: issues.filter(i => i.status === 'PENDING').length, color: 'text-orange-500', bg: 'bg-orange-50 dark:bg-orange-500/10 border-orange-200 dark:border-orange-500/20', icon: XCircle },
                  { label: 'Solved', count: issues.filter(i => i.status === 'RESOLVED').length, color: 'text-emerald-500', bg: 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/20', icon: CheckCircle },
                  { label: 'Spam', count: issues.filter(i => i.status === 'SPAM').length, color: 'text-slate-500', bg: 'bg-slate-50 dark:bg-slate-700/30 border-slate-200 dark:border-slate-600', icon: ShieldOff },
                ].map(s => (
                  <div key={s.label} className={`border rounded-2xl p-5 ${s.bg} flex items-center gap-4`}>
                    <s.icon className={`w-8 h-8 ${s.color}`} />
                    <div>
                      <p className={`text-3xl font-black ${s.color}`}>{s.count}</p>
                      <p className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-widest">{s.label}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Issues Table */}
              <div className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-3xl overflow-hidden shadow-sm">
                <table className="w-full text-left font-mono text-sm">
                  <thead className="bg-slate-50 dark:bg-slate-950 text-slate-500 text-xs uppercase tracking-widest">
                    <tr>
                      <th className="p-4">Issue</th>
                      <th className="p-4">Reported By</th>
                      <th className="p-4">Date</th>
                      <th className="p-4 text-center">Status</th>
                      <th className="p-4 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {issues.length === 0 && (
                      <tr><td colSpan={5} className="p-8 text-center text-slate-500">No IT issues reported.</td></tr>
                    )}
                    {issues.map(issue => {
                      const statusLabel = issue.status === 'RESOLVED' ? 'Solved' : issue.status === 'SPAM' ? 'Spam' : 'Not Solved';
                      const statusCls = issue.status === 'RESOLVED'
                        ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400'
                        : issue.status === 'SPAM'
                          ? 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400'
                          : 'bg-orange-100 dark:bg-orange-500/20 text-orange-700 dark:text-orange-400';
                      return (
                        <tr key={issue.id} className="border-t border-slate-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
                          <td className="p-4">
                            <p className="font-bold text-slate-900 dark:text-slate-100">{issue.title}</p>
                            <p className="text-slate-500 text-xs mt-1 line-clamp-1">{issue.description}</p>
                          </td>
                          <td className="p-4 text-slate-600 dark:text-slate-400">
                            {issue.author?.name}<br/>
                            <span className="text-[10px] text-slate-400 uppercase">{issue.author?.role}</span>
                          </td>
                          <td className="p-4 text-slate-500 text-xs">{new Date(issue.createdAt).toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' })}</td>
                          <td className="p-4 text-center">
                            <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${statusCls}`}>{statusLabel}</span>
                          </td>
                          <td className="p-4 text-center">
                            <select
                              value={issue.status}
                              onChange={e => updateIssueStatus(issue.id, e.target.value)}
                              className="bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg px-2 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 focus:outline-none focus:border-emerald-500 cursor-pointer"
                            >
                              <option value="PENDING">Not Solved</option>
                              <option value="RESOLVED">Solved</option>
                              <option value="SPAM">Spam</option>
                            </select>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* GUEST LOGS TAB */}
          {activeTab === 'guestRequests' && (
            <div className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-3xl overflow-hidden shadow-sm">
              <table className="w-full text-left font-mono text-sm">
                <thead className="bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300">
                  <tr>
                    <th className="p-4">Guest Details</th>
                    <th className="p-4">Target Student</th>
                    <th className="p-4">Type & Purpose</th>
                    <th className="p-4 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-300 dark:divide-slate-800">
                  {guestRequests.map(req => (
                    <tr key={req.id} className="hover:bg-slate-100 dark:bg-slate-800/50 transition-colors">
                      <td className="p-4">
                        <div className="font-bold text-slate-900 dark:text-slate-100">{req.guestName}</div>
                        <div className="text-xs text-slate-500">{req.guestEmail || 'No email provided'}</div>
                      </td>
                      <td className="p-4">
                        <div className="text-slate-800 dark:text-slate-200">{req.student.name}</div>
                        <div className="text-xs text-slate-500">Block {req.student.room?.block || 'N/A'} - {req.student.room?.id || 'No Room'}</div>
                      </td>
                      <td className="p-4">
                        <span className="px-2 py-1 bg-cyan-50 dark:bg-cyan-500/10 text-cyan-700 dark:text-cyan-400 rounded text-xs font-bold uppercase mb-1 inline-block">{req.type}</span>
                        <div className="text-slate-700 dark:text-slate-300 text-xs mt-1">{req.purpose}</div>
                      </td>
                      <td className="p-4 text-right font-bold uppercase tracking-widest text-xs">
                        <span className={req.status === 'APPROVED' ? 'text-emerald-500' : req.status === 'REJECTED' ? 'text-red-500' : 'text-orange-500'}>
                          {req.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {guestRequests.length === 0 && <p className="text-slate-500 p-6 text-center">No guest requests found.</p>}
            </div>
          )}

          {/* FINANCIALS TAB */}
          {activeTab === 'financials' && (
            <div className="grid lg:grid-cols-3 gap-8">
              <div className="space-y-8">
                <div className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-3xl p-6 shadow-sm">
                  <h3 className="text-lg font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-widest mb-4">Automated Billing</h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 font-mono mb-6">Instantly issue semester fees to all assigned students based on their Room Type (AC/NAC).</p>
                  <div className="mb-4">
                     <label className="block text-slate-700 dark:text-slate-400 mb-2 font-mono text-sm">Select Deadline Date</label>
                     <input type="date" value={feeDeadline} onChange={e => setFeeDeadline(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-3 text-slate-800 dark:text-slate-200 outline-none font-mono text-sm" />
                  </div>
                  <button onClick={generateSemesterFees} className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold uppercase tracking-widest px-6 py-4 rounded-xl transition-colors shadow-lg">
                    Generate Semester Fees
                  </button>
                </div>

                <div className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-3xl p-6 shadow-sm">
                  <h3 className="text-lg font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-widest mb-4 border-b border-slate-300 dark:border-slate-700 pb-4">Issue Guest House Bill</h3>
                  <form onSubmit={issueGuestHouseBill} className="space-y-4 font-mono text-sm">
                    <div>
                      <label className="block text-slate-700 dark:text-slate-400 mb-2">Student ID (UUID)</label>
                      <input required type="text" value={newGuestHouseBill.studentId} onChange={e => setNewGuestHouseBill({...newGuestHouseBill, studentId: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-3 text-slate-800 dark:text-slate-200 outline-none" />
                    </div>
                    <div>
                      <label className="block text-slate-700 dark:text-slate-400 mb-2">Amount (₹)</label>
                      <input required type="number" value={newGuestHouseBill.amount} onChange={e => setNewGuestHouseBill({...newGuestHouseBill, amount: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-3 text-slate-800 dark:text-slate-200 outline-none" />
                    </div>
                    <button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold uppercase tracking-widest px-6 py-3 rounded-xl transition-colors">Issue Bill</button>
                  </form>
                </div>
              </div>

              <div className="lg:col-span-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-3xl overflow-hidden shadow-sm flex flex-col h-[80vh]">
                <div className="p-6 border-b border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
                  <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200 uppercase tracking-widest flex items-center gap-2">
                    <IndianRupee className="w-5 h-5 text-emerald-500" /> Payment Directory
                  </h3>
                </div>
                <div className="flex-1 overflow-y-auto p-6 space-y-4 font-mono text-sm">
                  {payments.length === 0 && <p className="text-slate-500">No payments recorded.</p>}
                  {payments.map(p => (
                    <div key={p.id} className="bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl p-4 flex justify-between items-center">
                      <div>
                        <div className="font-bold text-slate-900 dark:text-slate-100 text-lg mb-1">{p.title}</div>
                        <div className="text-slate-600 dark:text-slate-400 text-xs">Student: {p.student.name} ({p.student.uniqueId})</div>
                        <div className="text-slate-500 dark:text-slate-500 text-[10px] mt-1 uppercase tracking-widest">
                           Issued by: {p.issuedBy?.name}
                           {p.deadline && ` | Deadline: ${new Date(p.deadline).toLocaleDateString()}`}
                           {p.paidAt && ` | Paid: ${new Date(p.paidAt).toLocaleDateString()}`}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-black text-xl text-slate-900 dark:text-slate-100 mb-1">₹{p.amount.toLocaleString()}</div>
                        <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-widest ${p.status === 'PAID' ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400' : p.status === 'OVERDUE' ? 'bg-red-500/20 text-red-600 dark:text-red-400' : 'bg-orange-500/20 text-orange-600 dark:text-orange-400'}`}>
                          {p.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ATTENDANCE TAB */}
          {activeTab === 'attendance' && (
             <div className="grid lg:grid-cols-2 gap-8">
                <div className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-3xl overflow-hidden shadow-sm h-[600px] flex flex-col">
                   <div className="p-6 border-b border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
                      <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200 uppercase tracking-widest">Global Attendance Logs</h3>
                   </div>
                   <div className="flex-1 overflow-y-auto">
                      <table className="w-full text-left font-mono text-sm">
                         <thead className="bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 sticky top-0">
                            <tr>
                               <th className="p-4">Time</th>
                               <th className="p-4">Student</th>
                               <th className="p-4">ID</th>
                            </tr>
                         </thead>
                         <tbody className="divide-y divide-slate-300 dark:divide-slate-800">
                            {attendances.map(a => (
                               <tr key={a.id} className="hover:bg-slate-100 dark:bg-slate-800/50">
                                  <td className="p-4">{new Date(a.timestamp).toLocaleString()}</td>
                                  <td className="p-4 font-bold text-slate-900 dark:text-slate-100">{a.student.name}</td>
                                  <td className="p-4 text-cyan-600 dark:text-cyan-400">{a.student.uniqueId}</td>
                               </tr>
                            ))}
                         </tbody>
                      </table>
                   </div>
                </div>

                <div className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-3xl overflow-hidden shadow-sm h-[600px] flex flex-col">
                   <div className="p-6 border-b border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
                      <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200 uppercase tracking-widest">Correction Requests</h3>
                   </div>
                   <div className="flex-1 overflow-y-auto">
                      <table className="w-full text-left font-mono text-sm">
                         <thead className="bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 sticky top-0">
                            <tr>
                               <th className="p-4">Request</th>
                               <th className="p-4">Warden</th>
                               <th className="p-4 text-right">Actions</th>
                            </tr>
                         </thead>
                         <tbody className="divide-y divide-slate-300 dark:divide-slate-800">
                            {corrections.map(c => (
                               <tr key={c.id} className="hover:bg-slate-100 dark:bg-slate-800/50">
                                  <td className="p-4">
                                     <div className="font-bold text-slate-900 dark:text-slate-100">{c.student.name}</div>
                                     <div className="text-xs text-slate-500 mt-1">{new Date(c.newTimestamp).toLocaleString()}</div>
                                     <div className="text-xs text-slate-600 mt-1 italic">Reason: {c.reason}</div>
                                  </td>
                                  <td className="p-4">{c.warden.name}</td>
                                  <td className="p-4 text-right">
                                     {c.status === 'PENDING' ? (
                                        <div className="flex justify-end gap-2">
                                           <button onClick={() => updateCorrectionStatus(c.id, 'APPROVED')} className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:text-emerald-300 underline font-mono">Approve</button>
                                           <button onClick={() => updateCorrectionStatus(c.id, 'DENIED')} className="text-xs font-bold text-red-600 dark:text-red-400 hover:text-red-300 underline font-mono">Deny</button>
                                        </div>
                                     ) : (
                                        <span className={`px-2 py-1 rounded text-xs font-bold uppercase ${c.status === 'APPROVED' ? 'bg-emerald-500/20 text-emerald-500' : 'bg-red-500/20 text-red-500'}`}>
                                           {c.status}
                                        </span>
                                     )}
                                  </td>
                               </tr>
                            ))}
                         </tbody>
                      </table>
                   </div>
                </div>
             </div>
          )}

           {/* ROOM CONFIG TAB */}
           {activeTab === 'rooms' && (
              <div className="grid lg:grid-cols-3 gap-8">
                <div className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-3xl p-6 h-fit shadow-sm">
                  <div className="flex justify-between items-center mb-6 border-b border-slate-300 dark:border-slate-700 pb-4">
                    <h3 className="text-lg font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-widest flex items-center gap-2">
                      <Plus className="w-5 h-5" /> {editingRoomId ? 'Edit Room' : 'Add Room'}
                    </h3>
                    {editingRoomId && (
                      <button onClick={() => { setEditingRoomId(null); setNewRoom({ id: '', block: 'A', hostelType: 'BOYS', roomType: 'AC_2', status: 'VACANT' }); }} className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 uppercase font-bold tracking-widest">Cancel</button>
                    )}
                  </div>
                  
                  <form onSubmit={saveRoom} className="space-y-4 font-mono text-sm">
                    <div>
                      <label className="block text-slate-700 dark:text-slate-400 mb-2">Room ID (e.g. 101)</label>
                      <input required disabled={editingRoomId} type="text" value={newRoom.id} onChange={e => setNewRoom({...newRoom, id: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-3 text-slate-800 dark:text-slate-200 outline-none disabled:opacity-50" />
                    </div>
                    <div>
                      <label className="block text-slate-700 dark:text-slate-400 mb-2">Block</label>
                      <input required type="text" value={newRoom.block} onChange={e => setNewRoom({...newRoom, block: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-3 text-slate-800 dark:text-slate-200 outline-none" />
                    </div>
                    <div>
                      <label className="block text-slate-700 dark:text-slate-400 mb-2">Hostel Type</label>
                      <select value={newRoom.hostelType} onChange={e => setNewRoom({...newRoom, hostelType: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-3 text-slate-800 dark:text-slate-200 outline-none">
                        <option value="BOYS">Boys</option>
                        <option value="GIRLS">Girls</option>
                        <option value="COED">Coed</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-slate-700 dark:text-slate-400 mb-2">Room Type</label>
                      <select value={newRoom.roomType} onChange={e => setNewRoom({...newRoom, roomType: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-3 text-slate-800 dark:text-slate-200 outline-none">
                        <option value="AC_2">2 AC</option>
                        <option value="NAC_2">2 NAC</option>
                        <option value="AC_4">4 AC</option>
                        <option value="NAC_4">4 NAC</option>
                        <option value="AC_6">6 AC</option>
                        <option value="NAC_6">6 NAC</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-slate-700 dark:text-slate-400 mb-2">Status</label>
                      <select value={newRoom.status} onChange={e => setNewRoom({...newRoom, status: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-3 text-slate-800 dark:text-slate-200 outline-none">
                        <option value="VACANT">Vacant</option>
                        <option value="OCCUPIED">Occupied</option>
                        <option value="MAINTENANCE">Maintenance</option>
                      </select>
                    </div>
                    <button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold uppercase tracking-widest px-6 py-3 rounded-xl transition-colors mt-4">
                      {editingRoomId ? 'Save Changes' : 'Create Room'}
                    </button>
                  </form>
                </div>

                <div className="lg:col-span-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-3xl overflow-hidden shadow-sm">
                  <table className="w-full text-left font-mono text-sm">
                    <thead className="bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300">
                      <tr>
                        <th className="p-4">Room / Block</th>
                        <th className="p-4">Type / Status</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-300 dark:divide-slate-800">
                      {rooms.map(r => (
                        <tr key={r.id} className="hover:bg-emerald-50 dark:hover:bg-emerald-500/10 transition-colors">
                          <td className="p-4">
                            <div className="font-bold text-slate-900 dark:text-slate-100 text-lg">Room {r.id}</div>
                            <div className="text-xs text-slate-500">Block {r.block} - {r.hostelType}</div>
                          </td>
                          <td className="p-4">
                            <div className="flex flex-col gap-1 items-start">
                               <span className="px-2 py-1 rounded text-xs font-bold uppercase bg-purple-500/20 text-purple-700 dark:text-purple-400">
                                 {r.roomType.replace('_', ' ')}
                               </span>
                               <span className={`text-xs font-bold ${r.status === 'VACANT' ? 'text-emerald-500' : r.status === 'OCCUPIED' ? 'text-blue-500' : 'text-orange-500'}`}>
                                 {r.status}
                               </span>
                            </div>
                          </td>
                          <td className="p-4 text-right flex justify-end gap-2">
                            <button onClick={() => { setEditingRoomId(r.id); setNewRoom({ id: r.id, block: r.block, hostelType: r.hostelType, roomType: r.roomType, status: r.status }); }} className="p-2 text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-500/10 rounded-lg transition-colors">
                              <Edit className="w-4 h-4" />
                            </button>
                            <button onClick={() => deleteRoom(r.id)} className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-lg transition-colors">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
           )}

        </motion.div>
      </div>
      <Chatbot />
    </div>
  );
};

export default AdminDashboard;
