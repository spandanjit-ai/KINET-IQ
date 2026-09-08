import React from 'react';
import { CheckCircle2, AlertTriangle, AlertOctagon, Info } from 'lucide-react';

export default function FeedbackBanner({ feedbackList = [] }) {
  if (!feedbackList || feedbackList.length === 0) {
    return (
      <div className="feedback-banner perfect">
        <CheckCircle2 size={20} color="#10b981" />
        <span>Flawless form! Keep this rhythm.</span>
      </div>
    );
  }

  // Pick top priority message
  const topFeedback = feedbackList[0];
  const severity = topFeedback.severity || 'warning';

  let Icon = AlertTriangle;
  if (severity === 'critical') Icon = AlertOctagon;
  if (severity === 'info') Icon = Info;
  if (severity === 'perfect') Icon = CheckCircle2;

  return (
    <div className={`feedback-banner ${severity}`}>
      <Icon size={20} />
      <span>{topFeedback.message}</span>
    </div>
  );
}
