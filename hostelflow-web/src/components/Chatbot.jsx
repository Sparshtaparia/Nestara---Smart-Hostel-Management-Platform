import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageSquare, X, Send, Bot, User } from 'lucide-react';

const Chatbot = () => {
 const [isOpen, setIsOpen] = useState(false);
 const [messages, setMessages] = useState([{ sender: 'bot', text: 'Hello. I am the Nestara AI assistant. I have securely loaded your profile and relevant data. How can I assist you today?' }]);
 const [input, setInput] = useState('');
 const [isLoading, setIsLoading] = useState(false);
 const messagesEndRef = useRef(null);

 const scrollToBottom = () => {
 messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
 };

 useEffect(() => {
 scrollToBottom();
 }, [messages]);

 const handleSend = async () => {
 if (!input.trim()) return;
 const query = input.trim();
 setInput('');
 setMessages(prev => [...prev, { sender: 'user', text: query }]);
 setIsLoading(true);

 const token = localStorage.getItem('token');
 try {
 const res = await fetch('http://localhost:4000/api/chat', {
 method: 'POST',
 headers: {
 'Content-Type': 'application/json',
 'Authorization': `Bearer ${token}`
 },
 body: JSON.stringify({ query })
 });
 const data = await res.json();
 setMessages(prev => [...prev, { sender: 'bot', text: data.answer || 'Error connecting to AI service.' }]);
 } catch (err) {
 setMessages(prev => [...prev, { sender: 'bot', text: 'Network error communicating with AI.' }]);
 } finally {
 setIsLoading(false);
 }
 };

 return (
 <>
 {/* Floating Button */}
 <motion.button 
 onClick={() => setIsOpen(true)}
 className="fixed bottom-6 right-6 w-14 h-14 bg-cyan-600 hover:bg-cyan-500 rounded-full shadow-[0_0_20px_rgba(8,145,178,0.5)] flex items-center justify-center text-white z-50 transition-colors"
 whileHover={{ scale: 1.1 }}
 whileTap={{ scale: 0.9 }}
 >
 <MessageSquare className="w-6 h-6" />
 </motion.button>

 {/* Chat Window */}
 <AnimatePresence>
 {isOpen && (
 <motion.div 
 initial={{ opacity: 0, y: 50, scale: 0.9 }}
 animate={{ opacity: 1, y: 0, scale: 1 }}
 exit={{ opacity: 0, y: 50, scale: 0.9 }}
 className="fixed bottom-24 right-6 w-80 sm:w-96 h-[500px] bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-2xl shadow-2xl flex flex-col z-50 overflow-hidden"
 >
 {/* Header */}
 <div className="p-4 bg-slate-50 dark:bg-slate-950 border-b border-slate-300 dark:border-slate-700 flex justify-between items-center">
 <div className="flex items-center gap-2">
 <Bot className="w-6 h-6 text-cyan-500" />
 <span className="font-bold text-slate-800 dark:text-slate-200 uppercase tracking-widest text-sm">Flow AI</span>
 </div>
 <button onClick={() => setIsOpen(false)} className="text-slate-700 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors">
 <X className="w-5 h-5" />
 </button>
 </div>

 {/* Messages */}
 <div className="flex-1 overflow-y-auto p-4 space-y-4">
 {messages.map((m, i) => (
 <div key={i} className={`flex gap-3 ${m.sender === 'user' ? 'flex-row-reverse' : ''}`}>
 <div className={`w-8 h-8 flex items-center justify-center rounded-full shrink-0 ${m.sender === 'user' ? 'bg-purple-500/20 text-purple-500' : 'bg-cyan-500/20 text-cyan-500'}`}>
 {m.sender === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
 </div>
 <div className={`px-4 py-2 rounded-2xl text-sm leading-relaxed max-w-[80%] ${m.sender === 'user' ? 'bg-purple-500 text-white rounded-tr-none' : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 rounded-tl-none'}`}>
 {m.text}
 </div>
 </div>
 ))}
 {isLoading && (
 <div className="flex gap-3">
 <div className="w-8 h-8 flex items-center justify-center rounded-full bg-cyan-500/20 text-cyan-500 shrink-0">
 <Bot className="w-4 h-4" />
 </div>
 <div className="px-4 py-2 rounded-2xl text-sm bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-400 dark:text-slate-300 rounded-tl-none flex gap-1 items-center">
 <span className="w-1.5 h-1.5 bg-slate-500 rounded-full animate-bounce"></span>
 <span className="w-1.5 h-1.5 bg-slate-500 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></span>
 <span className="w-1.5 h-1.5 bg-slate-500 rounded-full animate-bounce" style={{animationDelay: '0.4s'}}></span>
 </div>
 </div>
 )}
 <div ref={messagesEndRef} />
 </div>

 {/* Input */}
 <div className="p-4 bg-slate-50 dark:bg-slate-950 border-t border-slate-300 dark:border-slate-700">
 <form onSubmit={(e) => { e.preventDefault(); handleSend(); }} className="flex gap-2">
 <input 
 type="text" 
 value={input}
 onChange={(e) => setInput(e.target.value)}
 placeholder="Ask me anything..." 
 className="flex-1 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2 text-sm text-slate-800 dark:text-slate-200 focus:outline-none focus:border-cyan-500"
 />
 <button type="submit" disabled={!input.trim() || isLoading} className="p-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl disabled:opacity-50 transition-colors">
 <Send className="w-5 h-5" />
 </button>
 </form>
 </div>
 </motion.div>
 )}
 </AnimatePresence>
 </>
 );
};

export default Chatbot;
