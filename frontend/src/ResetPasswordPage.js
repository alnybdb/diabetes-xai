import React, { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import './App.css';

function ResetPasswordPage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();

    if(newPassword !== confirmPassword) {
      setMessage("Passwords do not match");
      return;
    }

    try {
      const response = await fetch(`http://localhost:5000/auth/reset-password/${token}`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ new_password: newPassword }),
      });
      const data = await response.json();
      if(response.ok){
         setMessage(data.message);
         // After a short delay, navigate to login page.
         setTimeout(() => {
           navigate('/login');
         }, 2000);
      } else {
         setMessage(data.error);
      }
    } catch(error){
      console.error(error);
      setMessage('An error occurred.');
    }
  };

  return (
    <div className="reset-container">
      <h2>Reset Password</h2>
      <form onSubmit={handleSubmit} className="reset-form">
         <div>
             <label>New Password: </label>
             <input
               type="password"
               value={newPassword}
               onChange={(e)=> setNewPassword(e.target.value)}
               required
             />
         </div>
         <div>
             <label>Confirm: </label>
             <input
               type="password"
               value={confirmPassword}
               onChange={(e)=> setConfirmPassword(e.target.value)}
               required
             />
         </div>
         <button type="submit" className="submit-btn">Reset Password</button>
      </form>
      {message && <p className="message">{message}</p>}
      <p>
         Back to <Link to="/login">Log In</Link>
      </p>
    </div>
  );
}

export default ResetPasswordPage;
