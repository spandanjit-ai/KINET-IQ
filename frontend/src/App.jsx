import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import LandingPage from './pages/LandingPage';
import Dashboard from './pages/Dashboard';
import ExerciseSelect from './pages/ExerciseSelect';
import LiveWorkout from './pages/LiveWorkout';
import HistoryPage from './pages/HistoryPage';
import AnalyticsPage from './pages/AnalyticsPage';
import SettingsPage from './pages/SettingsPage';

export default function App() {
  const [activePage, setActivePage] = useState('landing');
  const [selectedExercise, setSelectedExercise] = useState('squat');
  const [isDarkMode, setIsDarkMode] = useState(() => {
    try {
      const saved = localStorage.getItem('kinetiq_theme');
      return saved !== null ? saved === 'dark' : true; // Default to PPT Cyber Dark
    } catch (e) {
      return true;
    }
  });
  const [wsConnected, setWsConnected] = useState(false);

  // Sync theme & localStorage
  useEffect(() => {
    try {
      localStorage.setItem('kinetiq_theme', isDarkMode ? 'dark' : 'light');
    } catch (e) {}
    if (isDarkMode) {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
  }, [isDarkMode]);

  // Ping backend health
  useEffect(() => {
    let interval = null;
    const checkBackend = async () => {
      try {
        const res = await fetch('http://localhost:8000/health');
        if (res.ok) setWsConnected(true);
        else setWsConnected(false);
      } catch (e) {
        setWsConnected(false);
      }
    };
    checkBackend();
    interval = setInterval(checkBackend, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleStartWorkout = (exerciseName = 'squat') => {
    setSelectedExercise(exerciseName);
    setActivePage('workout');
  };

  return (
    <div className="app-container">
      <Navbar
        activePage={activePage}
        setActivePage={setActivePage}
        wsConnected={wsConnected}
        isDarkMode={isDarkMode}
        setIsDarkMode={setIsDarkMode}
      />

      <main className="main-content">
        {activePage === 'landing' && (
          <LandingPage
            onStartWorkout={handleStartWorkout}
            onSelectExercise={() => setActivePage('exercises')}
            isDarkMode={isDarkMode}
          />
        )}

        {activePage === 'dashboard' && (
          <Dashboard
            onStartWorkout={handleStartWorkout}
            onNavigateHistory={() => setActivePage('history')}
          />
        )}

        {activePage === 'exercises' && (
          <ExerciseSelect
            onSelectExercise={handleStartWorkout}
          />
        )}

        {activePage === 'workout' && (
          <LiveWorkout
            selectedExercise={selectedExercise}
            onFinishAndNavigate={(page) => setActivePage(page)}
          />
        )}

        {activePage === 'history' && (
          <HistoryPage />
        )}

        {activePage === 'analytics' && (
          <AnalyticsPage />
        )}

        {activePage === 'settings' && (
          <SettingsPage
            isDarkMode={isDarkMode}
            setIsDarkMode={setIsDarkMode}
          />
        )}
      </main>
    </div>
  );
}
