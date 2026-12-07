import React, { useState } from 'react';
import { Volume2, Sliders, Camera, Moon, Sun, ShieldCheck, Check } from 'lucide-react';
import { voiceCoach } from '../services/voiceCoach';

export default function SettingsPage({ isDarkMode, setIsDarkMode }) {
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [speechRate, setSpeechRate] = useState(1.05);
  const [volume, setVolume] = useState(1.0);
  const [mirrored, setMirrored] = useState(true);
  const [sensitivity, setSensitivity] = useState('Medium');
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleToggleVoice = (enabled) => {
    setVoiceEnabled(enabled);
    voiceCoach.setEnabled(enabled);
  };

  const handleRateChange = (rate) => {
    setSpeechRate(rate);
    voiceCoach.setRate(rate);
  };

  const handleVolumeChange = (vol) => {
    setVolume(vol);
    voiceCoach.setVolume(vol);
  };

  const handleTestSpeech = () => {
    voiceCoach.speak("KINETIQ voice coach active. Keep your back straight and chest up!", "info");
  };

  const handleSave = () => {
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 32, maxWidth: 760 }}>
      <div>
        <h1 style={{ fontSize: '2.2rem' }}>Application Settings</h1>
        <p style={{ color: 'var(--text-secondary)' }}>Configure audio coaching, camera feed options, and visual preferences.</p>
      </div>

      {/* Voice Coach Settings */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Volume2 size={24} color="var(--primary)" />
          <div>
            <h3 style={{ fontSize: '1.2rem' }}>Voice Coach & Audio Feedback</h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              Configure spoken posture corrections and repetition announcements.
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}>
            <span style={{ fontWeight: 600 }}>Enable Voice Coaching</span>
            <input
              type="checkbox"
              checked={voiceEnabled}
              onChange={(e) => handleToggleVoice(e.target.checked)}
              style={{ width: 20, height: 20, accentColor: 'var(--primary)' }}
            />
          </label>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', fontWeight: 600 }}>
              <span>Speech Speed Rate</span>
              <span>{speechRate}x</span>
            </div>
            <input
              type="range"
              min="0.75"
              max="1.5"
              step="0.05"
              value={speechRate}
              onChange={(e) => handleRateChange(parseFloat(e.target.value))}
              style={{ accentColor: 'var(--primary)' }}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', fontWeight: 600 }}>
              <span>Voice Volume</span>
              <span>{Math.round(volume * 100)}%</span>
            </div>
            <input
              type="range"
              min="0.1"
              max="1.0"
              step="0.05"
              value={volume}
              onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
              style={{ accentColor: 'var(--primary)' }}
            />
          </div>

          <button className="btn-secondary" style={{ alignSelf: 'flex-start', marginTop: 4 }} onClick={handleTestSpeech}>
            <Volume2 size={16} /> Test Voice Synthesis
          </button>
        </div>
      </div>

      {/* Camera & Detection Settings */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Camera size={24} color="var(--primary)" />
          <div>
            <h3 style={{ fontSize: '1.2rem' }}>Camera & Pose Detection</h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              Adjust video mirroring and pose landmark detection sensitivity.
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}>
            <span style={{ fontWeight: 600 }}>Mirror Camera Video</span>
            <input
              type="checkbox"
              checked={mirrored}
              onChange={(e) => setMirrored(e.target.checked)}
              style={{ width: 20, height: 20, accentColor: 'var(--primary)' }}
            />
          </label>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontWeight: 600 }}>Pose Sensitivity</span>
            <select
              value={sensitivity}
              onChange={(e) => setSensitivity(e.target.value)}
              style={{
                padding: '6px 12px',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-color)',
                background: 'var(--bg-subtle)',
                color: 'var(--text-primary)',
                fontWeight: 600
              }}
            >
              <option value="Low">Low (Strict Confidence)</option>
              <option value="Medium">Medium (Recommended)</option>
              <option value="High">High (Fast Tracking)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Theme Preferences */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {isDarkMode ? <Moon size={24} color="var(--primary)" /> : <Sun size={24} color="var(--primary)" />}
          <div>
            <h3 style={{ fontSize: '1.2rem' }}>Appearance Theme</h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              Choose between standard clean Light Mode and the PPT Slide Cyber Dark Mode with glowing neon accents.
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 12 }}>
          <button
            className={!isDarkMode ? 'btn-primary' : 'btn-secondary'}
            onClick={() => setIsDarkMode(false)}
            style={{ flex: 1, padding: 12 }}
          >
            <Sun size={18} /> Light Mode
          </button>
          <button
            className={isDarkMode ? 'btn-primary' : 'btn-secondary'}
            onClick={() => setIsDarkMode(true)}
            style={{ flex: 1, padding: 12 }}
          >
            <Moon size={18} /> PPT Cyber Dark
          </button>
        </div>
      </div>

      {/* Save Confirmation */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <button className="btn-primary" style={{ padding: '12px 28px' }} onClick={handleSave}>
          Save Preferences
        </button>
        {savedSuccess && (
          <span style={{ color: 'var(--success)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
            <Check size={18} /> Settings saved!
          </span>
        )}
      </div>
    </div>
  );
}
