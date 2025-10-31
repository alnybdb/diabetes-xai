import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import './App.css';

function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch('http://localhost:5000/auth/forgot-password', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ email }),
      });
      const data = await response.json();
      if(response.ok){
         setMessage(data.message);
      } else {
         setMessage(data.error);
      }
    } catch(error){
      console.error(error);
      setMessage('An error occurred.');
    }
  };

  return (
    <div className="forgot-container">
      <h2>Forgot Password</h2>
      <form onSubmit={handleSubmit} className="forgot-form">
         <div>
             <label>Email: </label>
             <input
               type="email"
               value={email}
               onChange={(e)=> setEmail(e.target.value)}
               required
             />
         </div>
         <button type="submit" className="submit-btn">Reset Password</button>
      </form>
      {message && <p className="message">{message}</p>}
      <p>
         Remembered your password? <Link to="/login">Log In</Link>
      </p>
    </div>
  );
}

export default ForgotPasswordPage;
