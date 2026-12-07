import React from 'react';
import { Activity, Dumbbell, History, BarChart3, Settings, Play, Zap, Sun, Moon } from 'lucide-react';

export default function Navbar({ activePage, setActivePage, wsConnected, isDarkMode, setIsDarkMode }) {
  const navItems = [
    { id: 'landing', label: 'Home' },
    { id: 'dashboard', label: 'Dashboard', icon: Activity },
    { id: 'exercises', label: 'Exercises', icon: Dumbbell },
    { id: 'history', label: 'History', icon: History },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div className="nav-brand" style={{ cursor: 'pointer' }} onClick={() => setActivePage('landing')}>
          <div style={{
            background: isDarkMode
              ? 'linear-gradient(135deg, #00F5A0 0%, #00D9F5 100%)'
              : 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
            color: isDarkMode ? '#030712' : '#fff',
            width: 36,
            height: 36,
            borderRadius: 10,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: isDarkMode ? '0 0 14px rgba(0,245,160,0.45)' : '0 2px 10px rgba(37,99,235,0.3)',
            fontSize: '1.2rem',
            fontWeight: 800
          }}>
            <Zap size={22} />
          </div>
          <span>KINETIQ</span>
          <span className="brand-badge">AI COACH</span>
        </div>

        <nav className="nav-links">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActivePage(item.id)}
                className={`nav-item ${isActive ? 'active' : ''}`}
              >
                {Icon && <Icon size={18} />}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="nav-actions">
          {/* Quick Theme Switcher */}
          <button
            className="theme-switch-btn"
            onClick={() => setIsDarkMode(!isDarkMode)}
            title={isDarkMode ? "Switch to Light Mode" : "Switch to PPT Cyber Dark Mode"}
          >
            {isDarkMode ? <Sun size={15} /> : <Moon size={15} />}
            <span>{isDarkMode ? 'Light' : 'PPT Dark'}</span>
          </button>

          {/* Server / WebSocket status badge */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            fontSize: '0.8rem',
            fontWeight: 600,
            color: wsConnected ? 'var(--success)' : 'var(--text-muted)',
            background: 'var(--bg-subtle)',
            padding: '6px 12px',
            borderRadius: 'var(--radius-full)'
          }}>
            <span style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              backgroundColor: wsConnected ? '#10b981' : '#94a3b8',
              boxShadow: wsConnected ? '0 0 8px #10b981' : 'none'
            }} />
            <span>{wsConnected ? 'AI Ready' : 'Connecting'}</span>
          </div>

          <button
            className="btn-primary"
            onClick={() => setActivePage('workout')}
          >
            <Play size={16} fill="currentColor" />
            <span>Start Workout</span>
          </button>
        </div>
      </div>
    </header>
  );
}
