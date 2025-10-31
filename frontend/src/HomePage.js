import React from 'react';
import { Link } from 'react-router-dom';
import './HomePage.css';

function HomePage() {
  return (
    <div className="home-page">
      <div className="hero-section">
        <h1>Welcome to Diabetes Risk Predictor</h1>
        <p>Empowering you with personalized health insights.</p>
        <div className="cta-buttons">
          <Link to="/login" className="cta-btn login-btn">Log In</Link>
          <Link to="/signup" className="cta-btn signup-btn">Sign Up</Link>
        </div>
      </div>
      <div className="features-section">
        <h2>Why Choose Our App?</h2>
        <div className="features">
          <div className="feature">
            {/* Make sure to include Font Awesome or similar icon library in your index.html */}
            <i className="fas fa-heartbeat"></i>
            <h3>Accurate Predictions</h3>
            <p>Our AI uses advanced algorithms to assess your risk reliably.</p>
          </div>
          <div className="feature">
            <i className="fas fa-chart-line"></i>
            <h3>Explainable AI</h3>
            <p>Understand the key factors behind your predictions with clear visual insights.</p>
          </div>
          <div className="feature">
            <i className="fas fa-user-check"></i>
            <h3>User Friendly</h3>
            <p>A clean, intuitive interface that makes health insights accessible to everyone.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default HomePage;
