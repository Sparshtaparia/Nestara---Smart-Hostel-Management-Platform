import React, { useState, useEffect } from 'react';
import { Utensils, CheckSquare, Image as ImageIcon, LogOut, CheckCircle, XCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

export default function ContractorDashboard() {
  const [activeTab, setActiveTab] = useState('menu');
  const [menuItems, setMenuItems] = useState([]);
  const [qualityChecks, setQualityChecks] = useState([]);
  const navigate = useNavigate();

  // Menu Form State
  const [editingMenu, setEditingMenu] = useState(null);
  const [menuForm, setMenuForm] = useState({ dayOfWeek: 'MONDAY', mealType: 'BREAKFAST', items: '' });

  // Quality Check State
  const [qualityForm, setQualityForm] = useState({
    kitchenImageUrl: '',
    checklist: {
      floorsCleaned: false,
      utensilsWashed: false,
      vegetablesFresh: false,
      staffWearingHairnets: false
    }
  });

  const fetchDashboardData = async () => {
    const token = localStorage.getItem('token');
    if (!token) return navigate('/');
    try {
      const res = await fetch('http://localhost:4000/api/dashboard/contractor', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setMenuItems(data.menu || []);
        setQualityChecks(data.qualityChecks || []);
      }
    } catch (err) { toast.error('Failed to load dashboard data'); }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleLogout = () => {
    localStorage.clear();
    navigate('/');
  };

  const handleMenuSubmit = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    try {
      const url = editingMenu ? `http://localhost:4000/api/mess/menu/${editingMenu}` : 'http://localhost:4000/api/mess/menu';
      const method = editingMenu ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(menuForm)
      });
      if (res.ok) {
        toast.success(editingMenu ? 'Menu updated' : 'Menu added');
        setMenuForm({ dayOfWeek: 'MONDAY', mealType: 'BREAKFAST', items: '' });
        setEditingMenu(null);
        fetchDashboardData();
      } else {
        toast.error('Failed to save menu');
      }
    } catch (err) { toast.error('Network error'); }
  };

  const handleQualitySubmit = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    try {
      const payload = {
        kitchenImageUrl: qualityForm.kitchenImageUrl || 'https://via.placeholder.com/400x300?text=Kitchen+Image',
        checklistItems: JSON.stringify(qualityForm.checklist)
      };
      const res = await fetch('http://localhost:4000/api/mess/quality', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        toast.success('Quality check submitted to Warden');
        setQualityForm({
          kitchenImageUrl: '',
          checklist: { floorsCleaned: false, utensilsWashed: false, vegetablesFresh: false, staffWearingHairnets: false }
        });
        fetchDashboardData();
      } else {
        toast.error('Failed to submit quality check');
      }
    } catch (err) { toast.error('Network error'); }
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const fileDate = new Date(file.lastModified);
      const today = new Date();
      if (
        fileDate.getDate() !== today.getDate() ||
        fileDate.getMonth() !== today.getMonth() ||
        fileDate.getFullYear() !== today.getFullYear()
      ) {
        toast.error("You can only upload a photo taken today.");
        e.target.value = '';
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setQualityForm({...qualityForm, kitchenImageUrl: reader.result});
      };
      reader.readAsDataURL(file);
    }
  };
  return (
    <div className="flex h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 overflow-hidden font-sans">
      
      {/* SIDEBAR */}
      <div className="w-64 bg-white dark:bg-slate-800 border-r border-slate-300 dark:border-slate-700 flex flex-col z-10 relative">
        <div className="p-6 border-b border-slate-300 dark:border-slate-700">
          <h2 className="text-xl font-black uppercase tracking-widest text-orange-600 dark:text-orange-400 flex items-center gap-2">
            <Utensils className="w-5 h-5 text-orange-500" /> Nestara
          </h2>
          <span className="text-xs font-mono text-slate-700 dark:text-slate-400 uppercase">Contractor Access</span>
        </div>
        
        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          {[
            { id: 'menu', icon: Utensils, label: 'Weekly Menu' },
            { id: 'quality', icon: CheckSquare, label: 'Quality Checks' },
          ].map(tab => (
            <button 
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-bold uppercase tracking-wider text-sm ${
                activeTab === tab.id 
                ? 'bg-orange-50 dark:bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/30' 
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:bg-slate-700 hover:text-slate-800 dark:text-slate-200 border border-transparent'
              }`}
            >
              <tab.icon className="w-5 h-5" /> {tab.label}
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-300 dark:border-slate-700">
          <button onClick={handleLogout} className="w-full flex items-center gap-3 px-4 py-3 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-xl transition-colors font-bold uppercase tracking-wider text-sm">
            <LogOut className="w-5 h-5" /> Logout
          </button>
        </div>
      </div>

      {/* MAIN CONTENT */}
      <div className="flex-1 overflow-y-auto bg-slate-50 dark:bg-slate-950 p-8">
        <div className="max-w-6xl mx-auto">
          
          {activeTab === 'menu' && (
            <div className="space-y-8">
              <div className="bg-white dark:bg-slate-800 rounded-3xl p-8 border border-slate-200 dark:border-slate-700 shadow-sm">
                <h3 className="text-xl font-black mb-6 flex items-center gap-2"><Utensils className="w-6 h-6 text-orange-500"/> {editingMenu ? 'Edit Menu Item' : 'Add Menu Item'}</h3>
                <form onSubmit={handleMenuSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Day</label>
                    <select value={menuForm.dayOfWeek} onChange={e => setMenuForm({...menuForm, dayOfWeek: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-orange-500">
                      {['MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY','SUNDAY'].map(d => <option key={d} value={d}>{d}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Meal</label>
                    <select value={menuForm.mealType} onChange={e => setMenuForm({...menuForm, mealType: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-orange-500">
                      {['BREAKFAST','LUNCH','SNACK','DINNER'].map(m => <option key={m} value={m}>{m}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Items (comma separated)</label>
                    <input type="text" required value={menuForm.items} onChange={e => setMenuForm({...menuForm, items: e.target.value})} placeholder="e.g. Rice, Dal, Roti" className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-orange-500" />
                  </div>
                  <div className="md:col-span-3 flex justify-end gap-3">
                    {editingMenu && <button type="button" onClick={() => { setEditingMenu(null); setMenuForm({dayOfWeek:'MONDAY', mealType:'BREAKFAST', items:''}); }} className="px-6 py-3 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-bold hover:bg-slate-100 dark:hover:bg-slate-700">Cancel</button>}
                    <button type="submit" className="px-6 py-3 bg-orange-500 hover:bg-orange-600 text-white rounded-xl text-sm font-bold uppercase tracking-widest shadow-lg shadow-orange-500/20">{editingMenu ? 'Update' : 'Add'} Item</button>
                  </div>
                </form>
              </div>

              <div className="bg-white dark:bg-slate-800 rounded-3xl p-8 border border-slate-200 dark:border-slate-700 shadow-sm">
                <h3 className="text-xl font-black mb-6">Current Weekly Menu</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {menuItems.map(m => (
                    <div key={m.id} className="p-4 border border-slate-200 dark:border-slate-700 rounded-2xl flex flex-col gap-2">
                      <div className="flex justify-between items-start">
                        <span className="text-xs font-bold bg-slate-100 dark:bg-slate-700 px-2 py-1 rounded">{m.dayOfWeek}</span>
                        <span className="text-xs font-bold bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-400 px-2 py-1 rounded">{m.mealType}</span>
                      </div>
                      <p className="font-medium mt-2">{m.items}</p>
                      <button onClick={() => { setEditingMenu(m.id); setMenuForm({dayOfWeek: m.dayOfWeek, mealType: m.mealType, items: m.items}); }} className="text-xs text-orange-600 hover:underline mt-2 text-left font-bold">Edit</button>
                    </div>
                  ))}
                  {menuItems.length === 0 && <p className="text-slate-500 col-span-3 text-center py-8">No menu items found.</p>}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'quality' && (
            <div className="space-y-8">
              <div className="bg-white dark:bg-slate-800 rounded-3xl p-8 border border-slate-200 dark:border-slate-700 shadow-sm">
                <h3 className="text-xl font-black mb-6 flex items-center gap-2"><CheckSquare className="w-6 h-6 text-orange-500"/> Submit Daily Quality Check</h3>
                <form onSubmit={handleQualitySubmit} className="space-y-6">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-3">Kitchen Photo (Optional - Today's photo only)</label>
                    <input type="file" accept="image/*" capture="environment" onChange={handleImageUpload} className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-orange-500" />
                    {qualityForm.kitchenImageUrl && (
                      <div className="mt-4">
                        <img src={qualityForm.kitchenImageUrl} alt="Preview" className="w-48 h-32 object-cover rounded-xl border border-slate-300 dark:border-slate-700" />
                      </div>
                    )}
                  </div>
                  
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-3">Daily Checklist</label>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {Object.keys(qualityForm.checklist).map(key => (
                        <label key={key} className="flex items-center gap-3 p-4 border border-slate-200 dark:border-slate-700 rounded-xl cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700/50">
                          <input type="checkbox" checked={qualityForm.checklist[key]} onChange={e => setQualityForm({...qualityForm, checklist: {...qualityForm.checklist, [key]: e.target.checked}})} className="w-5 h-5 accent-orange-500" />
                          <span className="text-sm font-medium">{key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <button type="submit" className="w-full py-4 bg-orange-500 hover:bg-orange-600 text-white rounded-xl text-sm font-bold uppercase tracking-widest shadow-lg shadow-orange-500/20">Submit to Warden</button>
                </form>
              </div>

              <div className="bg-white dark:bg-slate-800 rounded-3xl p-8 border border-slate-200 dark:border-slate-700 shadow-sm">
                <h3 className="text-xl font-black mb-6">Recent Quality Checks</h3>
                <div className="space-y-4">
                  {qualityChecks.map(q => {
                     const checklist = JSON.parse(q.checklistItems || '{}');
                     return (
                      <div key={q.id} className="border border-slate-200 dark:border-slate-700 rounded-2xl p-6 flex flex-col md:flex-row gap-6">
                        <img src={q.kitchenImageUrl} alt="Kitchen" className="w-full md:w-48 h-32 object-cover rounded-xl bg-slate-100" />
                        <div className="flex-1">
                          <div className="flex justify-between mb-4">
                            <span className="font-mono text-sm text-slate-500">{new Date(q.date).toLocaleString()}</span>
                            <span className={`text-xs font-bold uppercase px-3 py-1 rounded-full ${q.status === 'VERIFIED' ? 'bg-emerald-100 text-emerald-700' : q.status === 'REJECTED' ? 'bg-red-100 text-red-700' : 'bg-orange-100 text-orange-700'}`}>
                              {q.status}
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-2 text-sm">
                             {Object.keys(checklist).map(k => (
                                <div key={k} className="flex items-center gap-2">
                                   {checklist[k] ? <CheckCircle className="w-4 h-4 text-emerald-500" /> : <XCircle className="w-4 h-4 text-red-500" />}
                                   <span className="text-slate-600 dark:text-slate-300">{k.replace(/([A-Z])/g, ' $1').toLowerCase()}</span>
                                </div>
                             ))}
                          </div>
                        </div>
                      </div>
                     );
                  })}
                  {qualityChecks.length === 0 && <p className="text-slate-500 text-center py-4">No quality checks submitted yet.</p>}
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
