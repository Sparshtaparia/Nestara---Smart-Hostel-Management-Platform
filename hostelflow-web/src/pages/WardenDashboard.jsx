import React, { useState, useEffect, useRef } from 'react';
import { Users, AlertCircle, Home, LayoutDashboard, Settings, Search, CheckCircle, Zap, LogOut, Megaphone, Key, IndianRupee, Camera, FileText, Monitor, XCircle, Printer, Barcode } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import ThemeToggle from '../components/ThemeToggle';
import Chatbot from '../components/Chatbot';

const WardenDashboard = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  const [rooms, setRooms] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [students, setStudents] = useState([]);
  const [gatepasses, setGatepasses] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [guestRequests, setGuestRequests] = useState([]);
  const [payments, setPayments] = useState([]);
  const [attendances, setAttendances] = useState([]);
  const [corrections, setCorrections] = useState([]);
  const [messMenu, setMessMenu] = useState([]);
  const [qualityChecks, setQualityChecks] = useState([]);
  const [user, setUser] = useState(null);
  
  // Kiosk State
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanResult, setScanResult] = useState(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [identifiedStudent, setIdentifiedStudent] = useState(null);
  const [vacationDestination, setVacationDestination] = useState('');
  const [roomSearch, setRoomSearch] = useState('');

  // Modals and Forms
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [newAnnouncement, setNewAnnouncement] = useState({ title: '', message: '', targetRole: 'STUDENT' });
  const [newPenalty, setNewPenalty] = useState({ title: 'Hostel Penalty', amount: '', studentId: '' });
  const [newIssue, setNewIssue] = useState({ title: '', description: '' });
  const [scannerInput, setScannerInput] = useState('');
  const [codeEntryInput, setCodeEntryInput] = useState('');
  const [codeEntryResult, setCodeEntryResult] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      const token = localStorage.getItem('token');
      if (!token) return navigate('/login');

      try {
        const res = await fetch('http://localhost:4000/api/dashboard/warden', { headers: { 'Authorization': `Bearer ${token}` } });
        if (res.ok) {
           const data = await res.json();
           setUser(data.user);
           setRooms(data.rooms);
           setComplaints(data.complaints);
           setStudents(data.students);
           setGatepasses(data.gatepasses);
           setAnnouncements(data.announcements);
           setGuestRequests(data.guestRequests);
           setPayments(data.payments);
           setAttendances(data.attendance);
           setCorrections(data.corrections);
           setMessMenu(data.messMenu || []);
           setQualityChecks(data.qualityChecks || []);
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchData();
  }, [navigate]);

  const startKioskCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) videoRef.current.srcObject = stream;
      setIsCameraActive(true);
    } catch (err) {
      toast.error("Camera access required for Kiosk");
    }
  };

  const stopKioskCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      videoRef.current.srcObject.getTracks().forEach(track => track.stop());
    }
    setIsCameraActive(false);
  };

  useEffect(() => {
    if (activeTab !== 'kiosk') stopKioskCamera();
    return () => stopKioskCamera();
  }, [activeTab]);

  const captureAndScan = async () => {
    if (!videoRef.current || !canvasRef.current) return;
    setIsScanning(true);
    setScanResult(null);
    try {
      const context = canvasRef.current.getContext('2d');
      context.drawImage(videoRef.current, 0, 0, 320, 240);
      const dataUrl = canvasRef.current.toDataURL('image/jpeg');
      
      const token = localStorage.getItem('token');
      const res = await fetch('http://localhost:4000/api/attendance/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ imageBase64: dataUrl })
      });
      const data = await res.json();
      if (res.ok) {
        if (data.action === 'VACATION_ENDED') {
            setScanResult({ success: true, message: data.message });
            stopKioskCamera();
        } else if (data.action === 'IDENTIFIED') {
            setScanResult({ success: true, message: data.message });
            setIdentifiedStudent(data.student);
            stopKioskCamera();
        }
      } else {
        setScanResult({ success: false, message: data.error || 'Scan failed' });
      }
    } catch (err) {
      setScanResult({ success: false, message: 'Server connection error' });
    } finally {
      setIsScanning(false);
    }
  };

  const markRegularAttendance = async () => {
    if (!identifiedStudent) return;
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('http://localhost:4000/api/attendance/mark-regular', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ studentId: identifiedStudent.id })
      });
      if (res.ok) {
         setScanResult({ success: true, message: 'Regular attendance marked!' });
         setIdentifiedStudent(null);
      }
    } catch(err) { toast.error("Network Error"); }
  };

  const startVacation = async (e) => {
    e.preventDefault();
    if (!identifiedStudent || !vacationDestination) return;
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('http://localhost:4000/api/attendance/vacation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ studentId: identifiedStudent.id, destination: vacationDestination })
      });
      if (res.ok) {
         setScanResult({ success: true, message: 'Vacation started!' });
         setIdentifiedStudent(null);
         setVacationDestination('');
      }
    } catch(err) { toast.error("Network Error"); }
  };

  const submitCorrection = async (e) => {
    e.preventDefault();
    const studentId = e.target.studentId.value;
    const newTimestamp = e.target.timestamp.value;
    const reason = e.target.reason.value;
    
    const token = localStorage.getItem('token');
    try {
       const res = await fetch('http://localhost:4000/api/attendance/correct', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify({ studentId, newTimestamp, reason })
       });
       if(res.ok) {
          toast.success("Correction requested. Pending Admin approval.");
          e.target.reset();
          const corrRes = await fetch('http://localhost:4000/api/attendance/corrections', { headers: { 'Authorization': `Bearer ${token}` } });
          if(corrRes.ok) setCorrections(await corrRes.json());
       } else {
          toast.error("Failed to submit request.");
       }
    } catch(err) { toast.error("Error submitting request"); }
  };

  const updateComplaintStatus = async (id, status) => {
    const token = localStorage.getItem('token');
    try {
      await fetch(`http://localhost:4000/api/complaints/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ status })
      });
      setComplaints(complaints.map(c => c.id === id ? { ...c, status } : c));
      toast.success(`Complaint marked as ${status}`);
    } catch (err) { toast.error('Failed to update status'); }
  };

  const updateGatepassStatus = async (id, status) => {
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`http://localhost:4000/api/gatepasses/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ status })
      });
      const updated = await res.json();
      if (res.ok) {
        setGatepasses(gatepasses.map(g => g.id === id ? { ...g, status, gateCode: updated.gateCode || g.gateCode } : g));
        toast.success(status === 'APPROVED' ? `Gate pass approved — Code: ${updated.gateCode}` : `Gate pass ${status}`);
      } else {
        toast.error(updated.error || 'Failed to update gate pass');
      }
    } catch (err) { toast.error('Failed to update gate pass'); }
  };

  const notifyParent = async (id) => {
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`http://localhost:4000/api/gatepasses/${id}/notify-parent`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        toast.success('Email sent to parent successfully');
        setGatepasses(gatepasses.map(g => g.id === id ? { ...g, parentNotified: true } : g));
      } else {
        toast.error(data.error || 'Failed to send email');
      }
    } catch (err) { toast.error('Network error'); }
  };

  const submitCodeEntry = async (e) => {
    e.preventDefault();
    if (!codeEntryInput.trim()) return;
    const token = localStorage.getItem('token');
    try {
      const res = await fetch('http://localhost:4000/api/gatepasses/code-entry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ gateCode: codeEntryInput.trim().toUpperCase() })
      });
      const data = await res.json();
      if (res.ok) {
        setCodeEntryResult({ success: true, action: data.action, message: data.message, penalty: data.penalty });
        setCodeEntryInput('');
        // Refresh gate passes list
        const gpRes = await fetch('http://localhost:4000/api/gatepasses', { headers: { 'Authorization': `Bearer ${token}` } });
        if (gpRes.ok) setGatepasses(await gpRes.json());
      } else {
        setCodeEntryResult({ success: false, message: data.error });
      }
    } catch (err) { setCodeEntryResult({ success: false, message: 'Network error' }); }
  };

  const updateGuestRequestStatus = async (id, status) => {
    const token = localStorage.getItem('token');
    try {
      await fetch(`http://localhost:4000/api/guest-requests/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ status })
      });
      setGuestRequests(guestRequests.map(g => g.id === id ? { ...g, status } : g));
      toast.success(`Guest Request ${status}`);
    } catch (err) { toast.error('Failed to update guest request'); }
  };

  const updateRoomStatus = async (roomId, newStatus) => {
    if (newStatus === 'VACANT') {
        if (!window.confirm("Are you sure you want to unassign all occupants and make this room vacant?")) return;
        unassignRoom(roomId);
        return;
    }

    const token = localStorage.getItem('token');
    try {
      await fetch(`http://localhost:4000/api/admin/rooms/${roomId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ status: newStatus })
      });
      setRooms(rooms.map(r => r.id === roomId ? { ...r, status: newStatus } : r));
      if (selectedRoom && selectedRoom.id === roomId) {
        setSelectedRoom({ ...selectedRoom, status: newStatus });
      }
      toast.success(`Room ${roomId} set to ${newStatus}`);
    } catch (err) { toast.error('Failed to update room'); }
  };

  const unassignRoom = async (roomId) => {
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`http://localhost:4000/api/admin/rooms/${roomId}/unassign`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setRooms(rooms.map(r => r.id === roomId ? { ...r, status: 'VACANT', occupants: [] } : r));
        if (selectedRoom && selectedRoom.id === roomId) {
          setSelectedRoom({ ...selectedRoom, status: 'VACANT', occupants: [] });
        }
        toast.success(`Room vacant and occupants unassigned`);
        const sRes = await fetch('http://localhost:4000/api/dashboard/warden', { headers: { 'Authorization': `Bearer ${token}` } });
        if (sRes.ok) {
            const data = await sRes.json();
            setStudents(data.students);
        }
      }
    } catch (err) { toast.error('Failed to unassign room'); }
  };

  const assignStudentToRoom = async (roomId, studentId) => {
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`http://localhost:4000/api/admin/rooms/${roomId}/assign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ studentId })
      });
      if (res.ok) {
        toast.success(`Student assigned to room ${roomId}`);
        const dRes = await fetch('http://localhost:4000/api/dashboard/warden', { headers: { 'Authorization': `Bearer ${token}` } });
        if (dRes.ok) {
            const data = await dRes.json();
            setRooms(data.rooms);
            setStudents(data.students);
            if (selectedRoom) {
               setSelectedRoom(data.rooms.find(r => r.id === selectedRoom.id));
            }
        }
      }
    } catch (err) { toast.error('Failed to assign student'); }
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
        toast.success('Announcement broadcasted to Students');
        setNewAnnouncement({ title: '', message: '', targetRole: 'STUDENT' });
        const annRes = await fetch('http://localhost:4000/api/announcements', { headers: { 'Authorization': `Bearer ${token}` } });
        setAnnouncements(await annRes.json());
      }
    } catch (err) { toast.error('Failed to post announcement'); }
  };

  const issuePenalty = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    try {
      const res = await fetch('http://localhost:4000/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ ...newPenalty, type: 'PENALTY' })
      });
      if(res.ok) {
        toast.success('Penalty issued successfully');
        setNewPenalty({ title: 'Hostel Penalty', amount: '', studentId: '' });
        const payRes = await fetch('http://localhost:4000/api/payments', { headers: { 'Authorization': `Bearer ${token}` } });
        setPayments(await payRes.json());
      } else {
        toast.error('Failed to issue penalty. Check Student ID.');
      }
    } catch(err) { toast.error('Network Error'); }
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

  const updateQualityCheckStatus = async (id, status) => {
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`http://localhost:4000/api/mess/quality/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ status })
      });
      if (res.ok) {
        toast.success(`Quality check marked ${status}`);
        setQualityChecks(qualityChecks.map(q => q.id === id ? { ...q, status } : q));
      } else {
        toast.error('Failed to update quality check status');
      }
    } catch (err) { toast.error('Failed to update quality status'); }
  };

  const handleHardwareScan = async (e) => {
    e.preventDefault();
    if (!scannerInput) return;
    const token = localStorage.getItem('token');
    try {
      const res = await fetch('http://localhost:4000/api/gatepasses/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ qrNonce: scannerInput })
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(`Gate logged for ${data.student.name} (${data.student.uniqueId})`);
        setScannerInput('');
      } else {
        toast.error(data.error || 'Scan failed');
        setScannerInput('');
      }
    } catch (err) { toast.error('Scanner error'); setScannerInput(''); }
  };

  if (!user) return <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center text-cyan-500 font-mono">Connecting to Mainframe...</div>;

  return (
    <div className="flex h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 overflow-hidden font-sans">
      {/* SIDEBAR */}
      <div className="w-64 bg-white dark:bg-slate-800 border-r border-slate-300 dark:border-slate-700 flex flex-col z-10 relative print:hidden">
        <div className="p-6 border-b border-slate-300 dark:border-slate-700">
          <h2 className="text-xl font-black uppercase tracking-widest text-purple-700 dark:text-purple-400 flex items-center gap-2">
            <Zap className="w-5 h-5 text-cyan-700 dark:text-cyan-400" /> Nestara
          </h2>
          <span className="text-xs font-mono text-slate-700 dark:text-slate-400 uppercase">Warden Access</span>
        </div>
        
        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          {[
            { id: 'overview', icon: LayoutDashboard, label: 'Analytics' },
            { id: 'rooms', icon: Home, label: 'Room Matrix' },
            { id: 'complaints', icon: AlertCircle, label: 'Live Logs' },
            { id: 'students', icon: Users, label: 'Student Roster' },
            { id: 'gatepasses', icon: CheckCircle, label: 'Leaves & Passes' },
            { id: 'guests', icon: Key, label: 'Guest Approvals' },
            { id: 'announcements', icon: Megaphone, label: 'Announcements' },
            { id: 'messQuality', icon: CheckCircle, label: 'Mess Quality' },
            { id: 'penalties', icon: IndianRupee, label: 'Penalties' },
            { id: 'kiosk', icon: Camera, label: 'Face Kiosk' },
            { id: 'attendance', icon: FileText, label: 'Attendance' },
            { id: 'reports', icon: Printer, label: 'Monthly Report' },
            { id: 'itSupport', icon: Monitor, label: 'IT Support' }
          ].map(tab => (
            <button 
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-bold uppercase tracking-wider text-sm ${
                activeTab === tab.id 
                ? 'bg-purple-50 dark:bg-purple-500/10 text-purple-700 dark:text-purple-400 border border-purple-500/30' 
                : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-800 dark:hover:text-slate-200 border-transparent'
              }`}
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
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-purple-600/5 blur-[120px] rounded-full pointer-events-none z-0"></div>

        <header className="mb-12 border-b border-slate-300 dark:border-slate-700 pb-6 relative z-10 flex justify-between items-end">
          <div>
            <h1 className="text-4xl font-black text-slate-900 dark:text-slate-100 uppercase tracking-tight">Warden access</h1>
            <p className="text-slate-700 dark:text-slate-400 font-mono text-sm mt-2">Oversight: {user.name} | Active Monitor: {user.assignedHostel ? user.assignedHostel.name : 'Unassigned Hostel'}</p>
          </div>
          <div className="flex gap-4">
            <ThemeToggle />
          </div>
        </header>

        <motion.div key={activeTab} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="relative z-10">
          
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white/50 dark:bg-slate-800/50 backdrop-blur-xl border border-slate-300 dark:border-slate-700 rounded-3xl p-6 shadow-sm flex items-center gap-6">
                  <div className="w-16 h-16 rounded-2xl bg-cyan-50 dark:bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center">
                    <Home className="w-8 h-8 text-cyan-700 dark:text-cyan-400" />
                  </div>
                  <div>
                    <h4 className="text-slate-700 dark:text-slate-400 text-xs font-bold uppercase tracking-widest">Total Capacity</h4>
                    <span className="text-3xl font-black text-slate-800 dark:text-slate-200">{rooms.length}</span>
                  </div>
                </div>
                <div className="bg-white/50 dark:bg-slate-800/50 backdrop-blur-xl border border-slate-300 dark:border-slate-700 rounded-3xl p-6 shadow-sm flex items-center gap-6">
                  <div className="w-16 h-16 rounded-2xl bg-red-50 dark:bg-red-500/10 border border-red-500/30 flex items-center justify-center">
                    <AlertCircle className="w-8 h-8 text-red-600 dark:text-red-400" />
                  </div>
                  <div>
                    <h4 className="text-slate-700 dark:text-slate-400 text-xs font-bold uppercase tracking-widest">Active Alerts</h4>
                    <span className="text-3xl font-black text-slate-800 dark:text-slate-200">{complaints.filter(c => c.status !== 'RESOLVED').length}</span>
                  </div>
                </div>
                <div className="bg-white/50 dark:bg-slate-800/50 backdrop-blur-xl border border-slate-300 dark:border-slate-700 rounded-3xl p-6 shadow-sm flex items-center gap-6">
                  <div className="w-16 h-16 rounded-2xl bg-purple-50 dark:bg-purple-500/10 border border-purple-500/30 flex items-center justify-center">
                    <Users className="w-8 h-8 text-purple-700 dark:text-purple-400" />
                  </div>
                  <div>
                    <h4 className="text-slate-700 dark:text-slate-400 text-xs font-bold uppercase tracking-widest">Students</h4>
                    <span className="text-3xl font-black text-slate-800 dark:text-slate-200">{students.length}</span>
                  </div>
                </div>
              </div>

              {/* Complaints Expansion in Analytics */}
              <div className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-3xl p-6 shadow-sm mt-8">
                 <h3 className="text-lg font-bold text-slate-700 dark:text-slate-300 uppercase tracking-widest mb-6 border-b border-slate-300 dark:border-slate-700 pb-4">Student Complaints Breakdown</h3>
                 <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-center">
                       <div className="text-2xl font-black text-slate-800 dark:text-slate-200">{complaints.length}</div>
                       <div className="text-xs font-bold text-slate-500 uppercase">Total Logged</div>
                    </div>
                    <div className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-center">
                       <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400">{complaints.filter(c => c.status === 'RESOLVED').length}</div>
                       <div className="text-xs font-bold text-slate-500 uppercase">Resolved</div>
                    </div>
                    <div className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-center">
                       <div className="text-2xl font-black text-orange-600 dark:text-orange-400">{complaints.filter(c => c.category === 'MAINTENANCE').length}</div>
                       <div className="text-xs font-bold text-slate-500 uppercase">Maintenance</div>
                    </div>
                    <div className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-center">
                       <div className="text-2xl font-black text-purple-600 dark:text-purple-400">{complaints.filter(c => c.category === 'IT').length}</div>
                       <div className="text-xs font-bold text-slate-500 uppercase">IT / Network</div>
                    </div>
                 </div>
              </div>

            </div>
          )}

          {activeTab === 'rooms' && (
            <div className="bg-white/50 dark:bg-slate-800/50 border border-slate-300 dark:border-slate-700 rounded-3xl p-8 relative">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-bold text-slate-700 dark:text-slate-300 uppercase tracking-widest">Live Room Matrix</h3>
                <div className="flex gap-4 text-xs font-mono">
                  <span className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-slate-700 dark:bg-slate-300"></div> Occupied</span>
                  <span className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-cyan-500"></div> Vacant</span>
                  <span className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-red-500"></div> Maintenance</span>
                </div>
              </div>
              
              <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-8 gap-4">
                {[...rooms].sort((a, b) => parseInt(a.id) - parseInt(b.id)).map(room => (
                  <div 
                    key={room.id} 
                    onClick={() => setSelectedRoom(room)}
                    className={`aspect-square rounded-xl flex items-center justify-center font-mono font-bold text-sm border shadow-sm hover:shadow-lg transition-transform hover:scale-105 cursor-pointer
                    ${room.status === 'VACANT' ? 'bg-cyan-50 dark:bg-cyan-500/10 border-cyan-500/30 text-cyan-700 dark:text-cyan-400' : 
                    room.status === 'MAINTENANCE' ? 'bg-red-50 dark:bg-red-500/10 border-red-500/30 text-red-600 dark:text-red-400' : 
                    'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'}
                    `}
                  >
                    {room.id}
                  </div>
                ))}
              </div>

              {/* Room Management Modal */}
              <AnimatePresence>
                {selectedRoom && (
                  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
                    <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-3xl p-8 max-w-md w-full shadow-2xl">
                       <div className="flex justify-between items-center mb-6">
                         <h2 className="text-2xl font-black text-slate-900 dark:text-slate-100">Room {selectedRoom.id}</h2>
                         <button onClick={() => setSelectedRoom(null)} className="text-slate-500 hover:text-slate-900 dark:hover:text-white">✕</button>
                       </div>
                       
                       <div className="space-y-6">
                         <div>
                            <label className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 block">Room Status</label>
                            <select 
                              value={selectedRoom.status} 
                              onChange={(e) => updateRoomStatus(selectedRoom.id, e.target.value)}
                              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-3 text-slate-800 dark:text-slate-200 outline-none"
                            >
                              <option value="VACANT">Vacant</option>
                              <option value="OCCUPIED">Occupied</option>
                              <option value="MAINTENANCE">Maintenance</option>
                            </select>
                         </div>

                         {selectedRoom.status === 'OCCUPIED' && (
                            <div>
                               <div className="flex justify-between items-center mb-2">
                                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Current Occupants</label>
                                  <span className="text-xs font-mono bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400 px-2 py-1 rounded">{selectedRoom.occupants?.length || 0} / 2</span>
                               </div>
                               {selectedRoom.occupants && selectedRoom.occupants.length > 0 ? (
                                  <ul className="space-y-2 mb-4">
                                     {selectedRoom.occupants.map(occ => (
                                        <li key={occ.id} className="bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl p-3 flex justify-between items-center">
                                           <div className="text-sm font-bold text-slate-800 dark:text-slate-200">{occ.name} <span className="text-xs font-mono font-normal text-slate-500 ml-2">{occ.uniqueId}</span></div>
                                        </li>
                                     ))}
                                  </ul>
                               ) : (
                                  <div className="text-sm text-slate-500 italic mb-4">No occupants currently assigned.</div>
                               )}
                               
                               <div className="pt-4 border-t border-slate-200 dark:border-slate-700">
                                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 block">Assign Student</label>
                                  <input type="text" placeholder="Search by name or ID..." value={roomSearch} onChange={e => setRoomSearch(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2 outline-none text-slate-800 dark:text-slate-200 font-mono text-xs mb-3" />
                                  <div className="max-h-40 overflow-y-auto space-y-2 pr-2">
                                      {students.filter(s => s.name.toLowerCase().includes(roomSearch.toLowerCase()) || (s.uniqueId && s.uniqueId.toLowerCase().includes(roomSearch.toLowerCase()))).map(s => (
                                         <div key={s.id} className="flex justify-between items-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-xs font-mono">
                                            <div>
                                               <div className="font-bold text-slate-800 dark:text-slate-200">{s.name}</div>
                                               <div className="text-[10px] text-slate-500">{s.uniqueId} | Room: {s.room ? s.room.id : '-'}</div>
                                            </div>
                                            <button onClick={() => assignStudentToRoom(selectedRoom.id, s.id)} className="text-blue-500 hover:text-blue-600 p-2 bg-blue-50 dark:bg-blue-500/10 rounded hover:bg-blue-100 dark:hover:bg-blue-500/20 transition-colors">
                                               <Edit className="w-4 h-4"/>
                                            </button>
                                         </div>
                                      ))}
                                  </div>
                               </div>
                            </div>
                         )}
                       </div>
                    </motion.div>
                  </div>
                )}
              </AnimatePresence>

            </div>
          )}

          {activeTab === 'complaints' && (
            <div className="space-y-4">
              {/* Summary Stat */}
              <div className="grid grid-cols-4 gap-4 mb-2">
                {[
                  { label: 'Open', count: complaints.filter(c => c.status === 'OPEN').length, color: 'text-red-500 bg-red-50 dark:bg-red-500/10 border-red-200 dark:border-red-500/20' },
                  { label: 'Assigned', count: complaints.filter(c => c.status === 'ASSIGNED').length, color: 'text-orange-500 bg-orange-50 dark:bg-orange-500/10 border-orange-200 dark:border-orange-500/20' },
                  { label: 'In Progress', count: complaints.filter(c => c.status === 'IN_PROGRESS').length, color: 'text-blue-500 bg-blue-50 dark:bg-blue-500/10 border-blue-200 dark:border-blue-500/20' },
                  { label: 'Resolved', count: complaints.filter(c => c.status === 'RESOLVED' || c.status === 'CLOSED').length, color: 'text-emerald-500 bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/20' },
                ].map(s => (
                  <div key={s.label} className={`border rounded-2xl p-4 ${s.color} flex items-center gap-3`}>
                    <div>
                      <p className={`text-2xl font-black`}>{s.count}</p>
                      <p className="text-xs font-bold uppercase tracking-widest opacity-80">{s.label}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-3xl overflow-hidden shadow-sm">
                <table className="w-full text-left font-mono text-sm">
                  <thead className="bg-slate-50 dark:bg-slate-950 text-slate-500 text-xs uppercase tracking-widest">
                    <tr>
                      <th className="p-4">Complaint</th>
                      <th className="p-4">Student</th>
                      <th className="p-4">Category</th>
                      <th className="p-4">Date</th>
                      <th className="p-4 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {complaints.length === 0 && <tr><td colSpan={5} className="p-8 text-center text-slate-500">No complaints found.</td></tr>}
                    {complaints.map(c => (
                      <tr key={c.id} className="border-t border-slate-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
                        <td className="p-4">
                          <p className="font-bold text-slate-900 dark:text-slate-100">{c.title}</p>
                          <p className="text-slate-500 text-xs mt-0.5 line-clamp-1">{c.description}</p>
                        </td>
                        <td className="p-4 text-slate-600 dark:text-slate-400">{c.student?.name || 'Unknown'}</td>
                        <td className="p-4">
                          <span className="bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 px-2 py-0.5 rounded text-[10px] font-bold uppercase">{c.category}</span>
                        </td>
                        <td className="p-4 text-slate-500 text-xs">{new Date(c.createdAt).toLocaleDateString('en-IN')}</td>
                        <td className="p-4 text-center">
                          <select
                            value={c.status}
                            onChange={e => updateComplaintStatus(c.id, e.target.value)}
                            className="bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg px-2 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 focus:outline-none focus:border-purple-500 cursor-pointer"
                          >
                            <option value="OPEN">Open</option>
                            <option value="ASSIGNED">Assigned</option>
                            <option value="IN_PROGRESS">In Progress</option>
                            <option value="RESOLVED">Resolved</option>
                            <option value="CLOSED">Closed</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'students' && (
            <div className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-3xl overflow-hidden shadow-sm">
              <table className="w-full text-left font-mono text-sm">
                <thead className="bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300">
                  <tr>
                    <th className="p-4">Unique ID</th>
                    <th className="p-4">Name</th>
                    <th className="p-4">Room</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-300 dark:divide-slate-800">
                  {students.map(s => (
                    <tr key={s.id} className="hover:bg-slate-100 dark:hover:bg-slate-700/30 transition-colors">
                      <td className="p-4 text-cyan-700 dark:text-cyan-400">{s.uniqueId || s.id.split('-')[0]}</td>
                      <td className="p-4 text-slate-800 dark:text-slate-200 font-bold">{s.name}</td>
                      <td className="p-4 text-purple-700 dark:text-purple-400">{s.room?.id || 'Unassigned'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'gatepasses' && (
            <div className="space-y-6">

              {/* Code Entry Panel */}
              <div className="bg-white dark:bg-slate-800 border border-purple-300 dark:border-purple-500/40 rounded-3xl p-6 shadow-sm">
                <h3 className="text-sm font-black uppercase tracking-widest text-purple-700 dark:text-purple-400 flex items-center gap-2 mb-4">
                  <Barcode className="w-5 h-5" /> Gate Code Entry
                </h3>
                <p className="text-xs text-slate-500 font-mono mb-4">Enter the student's gate code to record departure (1st entry) or return (2nd entry). Auto-penalty applies for returns &gt;12 hrs late.</p>
                <form onSubmit={submitCodeEntry} className="flex gap-3">
                  <input
                    type="text"
                    placeholder="Enter gate code (e.g. LV-3F9A2K)..."
                    value={codeEntryInput}
                    onChange={e => { setCodeEntryInput(e.target.value.toUpperCase()); setCodeEntryResult(null); }}
                    className="flex-1 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-3 text-slate-800 dark:text-slate-200 outline-none focus:border-purple-500 font-mono tracking-widest uppercase text-sm"
                  />
                  <button type="submit" className="bg-purple-600 hover:bg-purple-700 text-white font-bold px-6 rounded-xl uppercase tracking-widest text-sm transition-colors">Submit</button>
                </form>
                {codeEntryResult && (
                  <div className={`mt-4 px-5 py-4 rounded-xl font-mono font-bold text-sm ${codeEntryResult.success ? (codeEntryResult.action === 'DEPARTED' ? 'bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-400/30 text-emerald-700 dark:text-emerald-400' : 'bg-purple-50 dark:bg-purple-500/10 border border-purple-400/30 text-purple-700 dark:text-purple-400') : 'bg-red-50 dark:bg-red-500/10 border border-red-400/30 text-red-700 dark:text-red-400'}`}>
                    {codeEntryResult.message}
                    {codeEntryResult.penalty && <div className="mt-1 text-orange-600 dark:text-orange-400 text-xs">⚠️ ₹500 late penalty has been added to student's account</div>}
                  </div>
                )}
              </div>

              {/* Leaves Table */}
              <div className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-3xl overflow-hidden shadow-sm">
                <div className="p-5 border-b border-slate-100 dark:border-slate-700">
                  <h3 className="text-sm font-black uppercase tracking-widest text-slate-800 dark:text-slate-200">All Leave Applications</h3>
                </div>
                <table className="w-full text-left font-mono text-sm">
                  <thead className="bg-slate-50 dark:bg-slate-950 text-slate-500 text-xs uppercase tracking-widest">
                    <tr>
                      <th className="p-4">Student</th>
                      <th className="p-4">Reason</th>
                      <th className="p-4">From</th>
                      <th className="p-4">To (Expected)</th>
                      <th className="p-4 text-center">Status</th>
                      <th className="p-4 text-center">Code</th>
                      <th className="p-4 text-center">Departed</th>
                      <th className="p-4 text-center">Returned</th>
                      <th className="p-4 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {gatepasses.length === 0 && <tr><td colSpan={9} className="p-8 text-center text-slate-500">No gate passes found.</td></tr>}
                    {gatepasses.map(g => (
                      <tr key={g.id} className="border-t border-slate-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
                        <td className="p-4">
                          <p className="font-bold text-slate-900 dark:text-slate-100">{g.student?.name}</p>
                          <p className="text-[10px] text-slate-400">{g.student?.uniqueId} · Room {g.student?.room?.id || '?'}</p>
                        </td>
                        <td className="p-4 text-slate-600 dark:text-slate-400 max-w-[140px]">
                          <p className="line-clamp-2 text-xs">{g.purpose}</p>
                        </td>
                        <td className="p-4 text-xs text-slate-500">{g.exitTime ? new Date(g.exitTime).toLocaleString('en-IN',{dateStyle:'short',timeStyle:'short'}) : '—'}</td>
                        <td className="p-4 text-xs text-slate-500">{g.toDate ? new Date(g.toDate).toLocaleString('en-IN',{dateStyle:'short',timeStyle:'short'}) : '—'}</td>
                        <td className="p-4 text-center">
                          <span className={`text-[10px] font-bold uppercase px-2 py-1 rounded-full ${
                            g.status === 'APPROVED' ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400' :
                            g.status === 'REJECTED' ? 'bg-red-100 dark:bg-red-500/20 text-red-600 dark:text-red-400' :
                            g.status === 'USED' ? 'bg-slate-100 dark:bg-slate-700 text-slate-500' :
                            'bg-orange-100 dark:bg-orange-500/20 text-orange-600 dark:text-orange-400'
                          }`}>{g.status}</span>
                        </td>
                        <td className="p-4 text-center">
                          {g.gateCode
                            ? <span className="font-mono font-black tracking-widest text-cyan-600 dark:text-cyan-400 text-sm">{g.gateCode}</span>
                            : <span className="text-slate-400 text-[10px]">Pending</span>
                          }
                        </td>
                        <td className="p-4 text-center text-xs text-emerald-600 dark:text-emerald-400">{g.departedAt ? new Date(g.departedAt).toLocaleString('en-IN',{dateStyle:'short',timeStyle:'short'}) : '—'}</td>
                        <td className="p-4 text-center text-xs text-purple-600 dark:text-purple-400">{g.returnedAt ? new Date(g.returnedAt).toLocaleString('en-IN',{dateStyle:'short',timeStyle:'short'}) : '—'}</td>
                        <td className="p-4">
                          <div className="flex flex-col gap-1.5 items-center">
                            {g.status === 'PENDING' && (
                              <>
                                <button onClick={() => updateGatepassStatus(g.id, 'APPROVED')} className="px-3 py-1 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 rounded-lg text-[10px] font-bold uppercase tracking-widest hover:bg-emerald-100 w-full text-center">Approve</button>
                                <button onClick={() => updateGatepassStatus(g.id, 'REJECTED')} className="px-3 py-1 bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400 rounded-lg text-[10px] font-bold uppercase tracking-widest hover:bg-red-100 w-full text-center">Reject</button>
                                <button onClick={() => notifyParent(g.id)} className={`px-3 py-1 rounded-lg text-[10px] font-bold uppercase tracking-widest w-full text-center ${g.parentNotified ? 'bg-slate-100 dark:bg-slate-700 text-slate-500' : 'bg-purple-50 dark:bg-purple-500/10 text-purple-700 dark:text-purple-400 hover:bg-purple-100'}`}>{g.parentNotified ? '✓ Parent Notified' : 'Notify Parent'}</button>
                              </>
                            )}
                            {g.status !== 'PENDING' && <span className="text-[10px] text-slate-400">—</span>}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'guests' && (
            <div className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-3xl overflow-hidden shadow-sm">
              <table className="w-full text-left font-mono text-sm">
                <thead className="bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300">
                  <tr>
                    <th className="p-4">Guest Details</th>
                    <th className="p-4">Target Student</th>
                    <th className="p-4">Type & Purpose</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-300 dark:divide-slate-800">
                  {guestRequests.map(req => (
                    <tr key={req.id} className="hover:bg-slate-100 dark:hover:bg-slate-700/30 transition-colors">
                      <td className="p-4">
                        <div className="font-bold text-slate-900 dark:text-slate-100">{req.guestName}</div>
                      </td>
                      <td className="p-4">
                        <div className="text-slate-800 dark:text-slate-200">{req.student.name}</div>
                        <div className="text-xs text-slate-500">Room {req.student.room?.id || 'Unassigned'}</div>
                      </td>
                      <td className="p-4">
                        <span className="px-2 py-1 bg-cyan-50 dark:bg-cyan-500/10 text-cyan-700 dark:text-cyan-400 rounded text-xs font-bold uppercase mb-1 inline-block">{req.type}</span>
                        <div className="text-slate-700 dark:text-slate-300 text-xs mt-1">{req.purpose}</div>
                      </td>
                      <td className="p-4 text-right">
                        {req.status === 'PENDING' ? (
                           <div className="flex justify-end gap-2">
                             <button onClick={() => updateGuestRequestStatus(req.id, 'APPROVED')} className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:text-emerald-300 underline font-mono">Approve</button>
                             <button onClick={() => updateGuestRequestStatus(req.id, 'REJECTED')} className="text-xs font-bold text-red-600 dark:text-red-400 hover:text-red-300 underline font-mono">Reject</button>
                           </div>
                        ) : (
                           <span className={`text-xs font-bold uppercase tracking-widest ${req.status === 'APPROVED' ? 'text-emerald-500' : 'text-red-500'}`}>
                              {req.status}
                           </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {guestRequests.length === 0 && <p className="text-slate-500 p-6 text-center">No guest requests found.</p>}
            </div>
          )}

          {activeTab === 'announcements' && (
            <div className="grid lg:grid-cols-3 gap-8">
              <div className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-3xl p-6 h-fit shadow-sm">
                <h3 className="text-lg font-bold text-purple-600 dark:text-purple-400 uppercase tracking-widest mb-6 border-b border-slate-300 dark:border-slate-700 pb-4">Broadcast to Students</h3>
                <form onSubmit={postAnnouncement} className="space-y-4 font-mono text-sm">
                  <div>
                    <label className="block text-slate-700 dark:text-slate-400 mb-2">Title</label>
                    <input required type="text" value={newAnnouncement.title} onChange={e => setNewAnnouncement({...newAnnouncement, title: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-3 text-slate-800 dark:text-slate-200 outline-none" />
                  </div>
                  <div>
                    <label className="block text-slate-700 dark:text-slate-400 mb-2">Message</label>
                    <textarea required rows={4} value={newAnnouncement.message} onChange={e => setNewAnnouncement({...newAnnouncement, message: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-3 text-slate-800 dark:text-slate-200 outline-none" />
                  </div>
                  <button type="submit" className="w-full bg-purple-600 hover:bg-purple-500 text-white font-bold uppercase tracking-widest px-6 py-3 rounded-xl transition-colors">Broadcast</button>
                </form>
              </div>
              <div className="lg:col-span-2 space-y-4">
                {announcements.map(ann => (
                  <div key={ann.id} className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-2xl p-6 shadow-sm">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h4 className="font-bold text-lg text-slate-900 dark:text-slate-100">{ann.title}</h4>
                        <p className="text-xs font-mono text-slate-500 mt-1">From: {ann.author.name} ({ann.author.role})</p>
                      </div>
                      <span className="text-xs font-bold uppercase tracking-widest px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700">
                        Target: {ann.targetRole}
                      </span>
                    </div>
                    <p className="text-slate-700 dark:text-slate-400">{ann.message}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'penalties' && (
            <div className="grid lg:grid-cols-3 gap-8">
              <div className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-3xl p-6 h-fit shadow-sm">
                <h3 className="text-lg font-bold text-red-600 dark:text-red-400 uppercase tracking-widest mb-6 border-b border-slate-300 dark:border-slate-700 pb-4">Issue Disciplinary Penalty</h3>
                <form onSubmit={issuePenalty} className="space-y-4 font-mono text-sm">
                  <div>
                    <label className="block text-slate-700 dark:text-slate-400 mb-2">Student (select from roster)</label>
                    <select required value={newPenalty.studentId} onChange={e => setNewPenalty({...newPenalty, studentId: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-3 text-slate-800 dark:text-slate-200 outline-none">
                      <option value="">— Select Student —</option>
                      {students.map(s => <option key={s.id} value={s.id}>{s.name} ({s.uniqueId || s.id.slice(0,6)})</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-700 dark:text-slate-400 mb-2">Penalty Reason</label>
                    <input required type="text" value={newPenalty.title} onChange={e => setNewPenalty({...newPenalty, title: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-3 text-slate-800 dark:text-slate-200 outline-none" />
                  </div>
                  <div>
                    <label className="block text-slate-700 dark:text-slate-400 mb-2">Amount (₹)</label>
                    <input required type="number" value={newPenalty.amount} onChange={e => setNewPenalty({...newPenalty, amount: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-3 text-slate-800 dark:text-slate-200 outline-none" />
                  </div>
                  <button type="submit" className="w-full bg-red-600 hover:bg-red-500 text-white font-bold uppercase tracking-widest px-6 py-3 rounded-xl transition-colors">Issue Penalty</button>
                </form>
              </div>
              <div className="lg:col-span-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-3xl overflow-hidden shadow-sm flex flex-col h-[80vh]">
                <div className="p-6 border-b border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
                  <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200 uppercase tracking-widest flex items-center gap-2">
                    <IndianRupee className="w-5 h-5 text-red-500" /> Penalties Log
                  </h3>
                </div>
                <div className="flex-1 overflow-y-auto p-6 space-y-4 font-mono text-sm">
                  {payments.filter(p => p.type === 'PENALTY').length === 0 && <p className="text-slate-500">No penalties issued.</p>}
                  {payments.filter(p => p.type === 'PENALTY').map(p => (
                    <div key={p.id} className="bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl p-4 flex justify-between items-center">
                      <div>
                        <div className="font-bold text-slate-900 dark:text-slate-100 text-lg mb-1">{p.title}</div>
                        <div className="text-slate-600 dark:text-slate-400 text-xs">Student: {p.student.name} ({p.student.uniqueId})</div>
                        <div className="text-slate-500 dark:text-slate-500 text-[10px] mt-1 uppercase tracking-widest">Issued by: {p.issuedBy?.name}</div>
                      </div>
                      <div className="text-right">
                        <div className="font-black text-xl text-slate-900 dark:text-slate-100 mb-1">₹{p.amount.toLocaleString()}</div>
                        <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-widest ${p.status === 'PAID' ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400' : 'bg-red-500/20 text-red-600 dark:text-red-400'}`}>
                          {p.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'kiosk' && (
             <div className="flex flex-col items-center justify-center space-y-8 max-w-2xl mx-auto w-full">

               {/* Camera Feed */}
               <div className="bg-slate-900 border-4 border-cyan-500/30 rounded-3xl p-4 shadow-2xl relative w-full">
                 <div className="absolute top-4 left-4 flex gap-2 z-10">
                    <div className={`w-3 h-3 rounded-full ${isCameraActive ? 'bg-red-500 animate-pulse' : 'bg-slate-500'}`}></div>
                    <span className={`text-xs font-mono uppercase tracking-widest font-bold ${isCameraActive ? 'text-red-500' : 'text-slate-500'}`}>Live Feed</span>
                 </div>
                 <div className={`w-full aspect-video bg-black/50 rounded-xl flex items-center justify-center border border-slate-800 ${isCameraActive ? 'hidden' : ''}`}>
                    {!identifiedStudent && (
                      <button onClick={startKioskCamera} className="bg-cyan-600 hover:bg-cyan-500 text-white font-bold uppercase tracking-widest px-8 py-3 rounded-xl flex items-center gap-2 transition-colors">
                        <Camera className="w-5 h-5" /> Start Camera
                      </button>
                    )}
                    {identifiedStudent && (
                      <div className="text-center p-8">
                        <div className="w-20 h-20 rounded-full bg-emerald-500/20 border-2 border-emerald-500 flex items-center justify-center mx-auto mb-3">
                          <span className="text-3xl font-black text-emerald-400">{identifiedStudent.name?.[0]}</span>
                        </div>
                        <p className="text-emerald-400 font-black text-lg uppercase tracking-widest">{identifiedStudent.name}</p>
                        <p className="text-slate-400 font-mono text-xs mt-1">{identifiedStudent.uniqueId} · Room {identifiedStudent.room?.id || '?'}</p>
                      </div>
                    )}
                 </div>
                 <video ref={videoRef} autoPlay playsInline className={`w-full aspect-video rounded-xl object-cover transform scale-x-[-1] ${!isCameraActive ? 'hidden' : ''}`}></video>
                 <canvas ref={canvasRef} width="320" height="240" className="hidden"></canvas>
               </div>

               {/* Scan Button */}
               {isCameraActive && !identifiedStudent && (
                 <button
                    onClick={captureAndScan}
                    disabled={isScanning}
                    className="bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white font-black uppercase tracking-widest px-12 py-4 rounded-full flex items-center gap-3 transition-transform hover:scale-105 active:scale-95 shadow-[0_0_20px_rgba(8,145,178,0.5)]"
                 >
                    <Camera className="w-6 h-6" /> {isScanning ? 'Scanning...' : 'Scan Face ID'}
                 </button>
               )}

               {/* Scan Failed */}
               {scanResult && !scanResult.success && !identifiedStudent && (
                  <div className="px-8 py-4 rounded-xl border border-red-500/30 bg-red-500/10 font-mono font-bold uppercase tracking-widest text-center text-red-400">
                     {scanResult.message}
                  </div>
               )}

               {/* ✅ IDENTIFIED — Attendance or Vacation Choice */}
               {identifiedStudent && (
                 <div className="w-full bg-white dark:bg-slate-800 border border-emerald-500/30 rounded-3xl p-6 shadow-xl">
                   <p className="text-center text-xs font-bold uppercase tracking-widest text-slate-500 mb-5">
                     What is <span className="text-emerald-500">{identifiedStudent.name}</span> doing?
                   </p>
                   <div className="grid grid-cols-2 gap-4">
                     {/* Regular Attendance */}
                     <button
                       onClick={async () => {
                         await markRegularAttendance();
                         setTimeout(() => {
                           setIdentifiedStudent(null);
                           setScanResult(null);
                         }, 2000);
                       }}
                       className="flex flex-col items-center gap-3 bg-emerald-50 dark:bg-emerald-500/10 hover:bg-emerald-100 dark:hover:bg-emerald-500/20 border-2 border-emerald-400/40 rounded-2xl p-6 transition-all hover:scale-105 active:scale-95 group"
                     >
                       <div className="w-14 h-14 rounded-full bg-emerald-500/20 flex items-center justify-center group-hover:bg-emerald-500/30 transition-colors">
                         <CheckCircle className="w-8 h-8 text-emerald-500" />
                       </div>
                       <div className="text-center">
                         <p className="font-black text-emerald-700 dark:text-emerald-400 uppercase tracking-widest text-sm">Regular Attendance</p>
                         <p className="text-[10px] font-mono text-slate-500 mt-1">Mark campus entry/exit</p>
                       </div>
                     </button>

                     {/* Vacation / Leave */}
                     <button
                       onClick={() => {
                         setIdentifiedStudent(null);
                         setScanResult(null);
                         setActiveTab('gatepasses');
                         toast.success(`Go to Leaves & Passes → enter ${identifiedStudent.name}'s gate code`);
                       }}
                       className="flex flex-col items-center gap-3 bg-purple-50 dark:bg-purple-500/10 hover:bg-purple-100 dark:hover:bg-purple-500/20 border-2 border-purple-400/40 rounded-2xl p-6 transition-all hover:scale-105 active:scale-95 group"
                     >
                       <div className="w-14 h-14 rounded-full bg-purple-500/20 flex items-center justify-center group-hover:bg-purple-500/30 transition-colors">
                         <Zap className="w-8 h-8 text-purple-500" />
                       </div>
                       <div className="text-center">
                         <p className="font-black text-purple-700 dark:text-purple-400 uppercase tracking-widest text-sm">Vacation / Leave</p>
                         <p className="text-[10px] font-mono text-slate-500 mt-1">Use gate code in Leaves & Passes</p>
                       </div>
                     </button>
                   </div>

                   <button
                     onClick={() => { setIdentifiedStudent(null); setScanResult(null); }}
                     className="w-full mt-4 text-xs font-bold text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 uppercase tracking-widest transition-colors"
                   >
                     ✕ Cancel / Re-scan
                   </button>
                 </div>
               )}

               {/* Attendance marked success */}
               {scanResult?.success && scanResult?.message?.includes('attendance') && !identifiedStudent && (
                  <div className="px-8 py-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 font-mono font-bold uppercase tracking-widest text-center text-emerald-400">
                     ✅ {scanResult.message}
                  </div>
               )}
             </div>
          )}


          {activeTab === 'attendance' && (
             <div className="grid lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-8">
                   <div className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-3xl overflow-hidden shadow-sm h-[400px] flex flex-col">
                      <div className="p-6 border-b border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
                         <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200 uppercase tracking-widest">Attendance Logs</h3>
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
                                   <tr key={a.id} className="hover:bg-slate-100 dark:hover:bg-slate-700/30">
                                     <td className="p-4">{new Date(a.timestamp).toLocaleString()}</td>
                                     <td className="p-4 font-bold text-slate-900 dark:text-slate-100">{a.student.name}</td>
                                     <td className="p-4 text-cyan-600 dark:text-cyan-400">{a.student.uniqueId}</td>
                                  </tr>
                               ))}
                            </tbody>
                         </table>
                      </div>
                   </div>

                   <div className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-3xl overflow-hidden shadow-sm h-[300px] flex flex-col">
                      <div className="p-6 border-b border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
                         <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200 uppercase tracking-widest">Pending Corrections</h3>
                      </div>
                      <div className="flex-1 overflow-y-auto">
                         <table className="w-full text-left font-mono text-sm">
                            <thead className="bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 sticky top-0">
                               <tr>
                                  <th className="p-4">Student</th>
                                  <th className="p-4">Target Time</th>
                                  <th className="p-4">Status</th>
                               </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-300 dark:divide-slate-800">
                               {corrections.map(c => (
                                   <tr key={c.id} className="hover:bg-slate-100 dark:hover:bg-slate-700/30">
                                     <td className="p-4 font-bold">{c.student.name}</td>
                                     <td className="p-4">{new Date(c.newTimestamp).toLocaleString()}</td>
                                     <td className="p-4">
                                        <span className={`px-2 py-1 rounded text-xs font-bold uppercase ${c.status === 'PENDING' ? 'bg-orange-500/20 text-orange-500' : c.status === 'APPROVED' ? 'bg-emerald-500/20 text-emerald-500' : 'bg-red-500/20 text-red-500'}`}>
                                           {c.status}
                                        </span>
                                     </td>
                                  </tr>
                               ))}
                            </tbody>
                         </table>
                      </div>
                   </div>
                </div>

                <div className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-3xl p-6 h-fit shadow-sm">
                   <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200 uppercase tracking-widest mb-6 border-b border-slate-300 dark:border-slate-700 pb-4">Request Correction</h3>
                   <form onSubmit={submitCorrection} className="space-y-4 font-mono text-sm">
                      <div>
                         <label className="block text-slate-700 dark:text-slate-400 mb-2">Student ID (UUID)</label>
                         <input required name="studentId" type="text" className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-3 outline-none" />
                      </div>
                      <div>
                         <label className="block text-slate-700 dark:text-slate-400 mb-2">Correction Timestamp</label>
                         <input required name="timestamp" type="datetime-local" className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-3 outline-none" />
                      </div>
                      <div>
                         <label className="block text-slate-700 dark:text-slate-400 mb-2">Reason</label>
                         <textarea required name="reason" rows={3} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-3 outline-none" />
                      </div>
                      <button type="submit" className="w-full bg-cyan-600 hover:bg-cyan-500 text-white font-bold uppercase tracking-widest px-6 py-3 rounded-xl transition-colors">Submit Request</button>
                   </form>
                </div>
             </div>
          )}

          {activeTab === 'itSupport' && (
            <div className="bg-white/50 dark:bg-slate-800/50 border border-slate-300 dark:border-slate-700 rounded-3xl p-6 max-w-2xl shadow-sm">
              <h3 className="text-lg font-bold text-slate-700 dark:text-slate-300 uppercase tracking-widest mb-6 border-b border-slate-300 dark:border-slate-700 pb-4">Report IT Issue</h3>
              <p className="text-slate-500 dark:text-slate-400 text-sm mb-6 font-mono">Report bugs or request dashboard features directly to IT.</p>
              <form onSubmit={submitITIssue} className="space-y-4 font-mono text-sm">
                <div>
                  <label className="block text-slate-700 dark:text-slate-400 mb-2">Issue Title</label>
                  <input required type="text" value={newIssue.title} onChange={e => setNewIssue({...newIssue, title: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-3 text-slate-800 dark:text-slate-200 outline-none" />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-400 mb-2">Description</label>
                  <textarea required rows={4} value={newIssue.description} onChange={e => setNewIssue({...newIssue, description: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-3 text-slate-800 dark:text-slate-200 outline-none" />
                </div>
                <button type="submit" className="bg-slate-800 dark:bg-slate-200 hover:bg-slate-700 dark:hover:bg-white text-white dark:text-slate-900 font-bold uppercase tracking-widest px-6 py-3 rounded-xl transition-colors">Submit to IT</button>
              </form>
            </div>
          )}

          {activeTab === 'messQuality' && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-3xl overflow-hidden shadow-sm">
                <div className="p-5 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between">
                  <h3 className="text-sm font-black uppercase tracking-widest text-slate-800 dark:text-slate-200">Daily Mess Quality Checks</h3>
                  <span className="text-xs text-slate-500 font-mono">{qualityChecks.filter(q => q.status === 'PENDING').length} pending review</span>
                </div>
                <table className="w-full text-left font-mono text-sm">
                  <thead className="bg-slate-50 dark:bg-slate-950 text-slate-500 text-xs uppercase tracking-widest">
                    <tr>
                      <th className="p-4">Image</th>
                      <th className="p-4">Contractor</th>
                      <th className="p-4">Date</th>
                      <th className="p-4">Checklist</th>
                      <th className="p-4 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {qualityChecks.length === 0 && <tr><td colSpan={5} className="p-8 text-center text-slate-500">No quality checks submitted yet.</td></tr>}
                    {qualityChecks.map(q => {
                      const checklist = JSON.parse(q.checklistItems || '{}');
                      const passCount = Object.values(checklist).filter(Boolean).length;
                      const totalCount = Object.keys(checklist).length;
                      return (
                        <tr key={q.id} className="border-t border-slate-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
                          <td className="p-4">
                            <img src={q.kitchenImageUrl} alt="Kitchen" className="w-20 h-14 object-cover rounded-lg bg-slate-200" />
                          </td>
                          <td className="p-4 font-bold text-slate-900 dark:text-slate-100">{q.contractor?.name || 'Contractor'}</td>
                          <td className="p-4 text-xs text-slate-500">{new Date(q.date).toLocaleString('en-IN', {dateStyle:'short',timeStyle:'short'})}</td>
                          <td className="p-4">
                            <div className="flex items-center gap-2">
                              <div className="flex gap-1">
                                {Object.entries(checklist).map(([k, v]) => (
                                  <span key={k} title={k} className={`w-2 h-2 rounded-full ${v ? 'bg-emerald-500' : 'bg-red-400'}`}></span>
                                ))}
                              </div>
                              <span className="text-xs text-slate-500">{passCount}/{totalCount} passed</span>
                            </div>
                          </td>
                          <td className="p-4 text-center">
                            <select
                              value={q.status || 'PENDING'}
                              onChange={e => updateQualityCheckStatus(q.id, e.target.value)}
                              className="bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg px-2 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 focus:outline-none focus:border-purple-500 cursor-pointer"
                            >
                              <option value="PENDING">Pending</option>
                              <option value="VERIFIED">Verified ✅</option>
                              <option value="REJECTED">Rejected ❌</option>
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

          {activeTab === 'reports' && (
            <div className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-3xl p-8 font-sans max-w-4xl mx-auto shadow-sm" id="printable-report">
              <div className="flex justify-between items-center mb-8 border-b border-slate-300 dark:border-slate-700 pb-6">
                <div>
                  <h2 className="text-3xl font-black text-slate-900 dark:text-slate-100 uppercase tracking-tight flex items-center gap-2"><Zap className="text-purple-600 w-8 h-8" /> Nestara Monthly Report</h2>
                  <p className="text-slate-500 mt-2 font-mono text-sm">Generated on: {new Date().toLocaleDateString()}</p>
                </div>
                <button onClick={() => window.print()} className="print:hidden bg-purple-600 hover:bg-purple-700 text-white font-bold uppercase tracking-widest px-6 py-3 rounded-xl flex items-center gap-2 shadow-lg shadow-purple-500/30 transition-transform hover:scale-105 active:scale-95">
                  <Printer className="w-5 h-5" /> Print
                </button>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                <div className="p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-widest block mb-1">Total Occupancy</span>
                  <span className="text-2xl font-black text-slate-800 dark:text-slate-200">{rooms.filter(r => r.status === 'OCCUPIED').length} / {rooms.length}</span>
                </div>
                <div className="p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-widest block mb-1">Students Logged</span>
                  <span className="text-2xl font-black text-slate-800 dark:text-slate-200">{students.length}</span>
                </div>
                <div className="p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-widest block mb-1">Open Complaints</span>
                  <span className="text-2xl font-black text-red-600">{complaints.filter(c => c.status === 'OPEN').length}</span>
                </div>
                <div className="p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-widest block mb-1">Active Leaves</span>
                  <span className="text-2xl font-black text-orange-600">{gatepasses.filter(g => g.status === 'APPROVED' && new Date(g.endDate) >= new Date()).length}</span>
                </div>
              </div>

              <div className="mb-8">
                <h4 className="text-lg font-bold text-slate-800 dark:text-slate-200 uppercase tracking-widest mb-4">Pending Payments</h4>
                <div className="bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 font-mono text-sm">
                  {payments.filter(p => p.status !== 'PAID').slice(0, 5).map(p => (
                    <div key={p.id} className="flex justify-between py-2 border-b border-slate-200 dark:border-slate-800 last:border-0">
                      <span className="text-slate-700 dark:text-slate-300">{p.student?.name} - {p.title}</span>
                      <span className="font-bold text-red-500">₹{p.amount}</span>
                    </div>
                  ))}
                  {payments.filter(p => p.status !== 'PAID').length === 0 && <span className="text-slate-500">All payments cleared.</span>}
                </div>
              </div>

              <div className="mb-8">
                <h4 className="text-lg font-bold text-slate-800 dark:text-slate-200 uppercase tracking-widest mb-4">Recent Mess Checks</h4>
                <div className="bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 font-mono text-sm">
                  {qualityChecks.slice(0, 5).map(q => (
                    <div key={q.id} className="flex justify-between py-2 border-b border-slate-200 dark:border-slate-800 last:border-0">
                      <span className="text-slate-700 dark:text-slate-300">{new Date(q.date).toLocaleDateString()}</span>
                      <span className={`font-bold ${q.status === 'VERIFIED' ? 'text-emerald-500' : 'text-red-500'}`}>{q.status}</span>
                    </div>
                  ))}
                  {qualityChecks.length === 0 && <span className="text-slate-500">No mess quality data.</span>}
                </div>
              </div>
              
              <div className="text-center pt-8 border-t border-slate-300 dark:border-slate-700 mt-8">
                <p className="text-slate-400 font-mono text-xs uppercase tracking-widest">End of Report - Nestara System Generated</p>
              </div>
            </div>
          )}

        </motion.div>
      </div>
      <Chatbot />
    </div>
  );
};

export default WardenDashboard;
