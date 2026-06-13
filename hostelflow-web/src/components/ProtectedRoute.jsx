import React, { useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';

const ProtectedRoute = ({ allowedRoles }) => {
 const [isAuthenticated, setIsAuthenticated] = useState(null);
 const [userRole, setUserRole] = useState(null);
 const location = useLocation();

 useEffect(() => {
 const token = localStorage.getItem('token');
 const role = localStorage.getItem('role');
 
 if (token && role) {
 setIsAuthenticated(true);
 setUserRole(role);
 } else {
 setIsAuthenticated(false);
 }
 }, []);

 // Loading state
 if (isAuthenticated === null) {
 return <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center text-cyan-500 font-mono">Authenticating System...</div>;
 }

 // Not logged in
 if (!isAuthenticated) {
 return <Navigate to="/login" state={{ from: location }} replace />;
 }

 // Role check
 if (allowedRoles && !allowedRoles.includes(userRole)) {
 // Determine fallback
 return <Navigate to={userRole === 'STUDENT' ? '/student/dashboard' : '/warden/dashboard'} replace />;
 }

 return <Outlet />;
};

export default ProtectedRoute;
