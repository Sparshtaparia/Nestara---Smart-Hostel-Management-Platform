import React from 'react';

const StatsCards = ({ stats }) => {
 return (
 <div className="stats-grid">
 {stats.map((stat, index) => (
 <div key={index} className={`stat-card ${stat.colorTheme}`}>
 <div className="stat-header">
 <div className="stat-icon-wrapper">
 <span style={{ fontSize: '24px' }}>{stat.icon}</span>
 </div>
 {stat.badge && <div className="stat-badge">{stat.badge}</div>}
 </div>
 <div className="stat-value">{stat.value}</div>
 <div className="stat-label">{stat.label}</div>
 </div>
 ))}
 </div>
 );
};

export default StatsCards;
