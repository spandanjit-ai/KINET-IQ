const API_BASE_URL = 'http://localhost:8000/api';

export const api = {
  // Save completed workout session
  async saveWorkoutSession(sessionData) {
    const response = await fetch(`${API_BASE_URL}/workouts/sessions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sessionData),
    });
    if (!response.ok) {
      throw new Error(`Failed to save workout session: ${response.statusText}`);
    }
    return response.json();
  },

  // List past workout sessions
  async listWorkoutSessions(exercise = null, limit = 50, offset = 0) {
    const url = new URL(`${API_BASE_URL}/workouts/sessions`);
    if (exercise && exercise !== 'all') url.searchParams.append('exercise', exercise);
    url.searchParams.append('limit', limit);
    url.searchParams.append('offset', offset);

    const response = await fetch(url.toString());
    if (!response.ok) {
      throw new Error(`Failed to fetch workout sessions: ${response.statusText}`);
    }
    return response.json();
  },

  // Get session details with reps
  async getWorkoutSessionDetail(sessionId) {
    const response = await fetch(`${API_BASE_URL}/workouts/sessions/${sessionId}`);
    if (!response.ok) {
      throw new Error(`Failed to fetch session detail: ${response.statusText}`);
    }
    return response.json();
  },

  // Delete workout session
  async deleteWorkoutSession(sessionId) {
    const response = await fetch(`${API_BASE_URL}/workouts/sessions/${sessionId}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      throw new Error(`Failed to delete session: ${response.statusText}`);
    }
    return true;
  },

  // Get analytics summary
  async getAnalyticsSummary() {
    const response = await fetch(`${API_BASE_URL}/analytics/summary`);
    if (!response.ok) {
      throw new Error(`Failed to fetch analytics summary: ${response.statusText}`);
    }
    return response.json();
  },
};
