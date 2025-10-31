import React from 'react';
import DiabetesRiskPrediction from './DiabetesRiskPrediction';
import './App.css';

function Dashboard({ onLogout }) {
  const userName = localStorage.getItem('username') || "User";
  const userEmail = localStorage.getItem('email') || "";
  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <h1>Welcome, {userName}!</h1>
        <button
          onClick={() => {
            localStorage.removeItem('username');
            localStorage.removeItem('email');
            onLogout();
          }}
          className="clear-btn"
        >
          Logout
        </button>
      </header>
      <main>
        <DiabetesRiskPrediction userName={userName} userEmail={userEmail} />
      </main>
    </div>
  );
}

export default Dashboard;
