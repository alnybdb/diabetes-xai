import React, { useState, useRef } from 'react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import './App.css';
import { BarChart } from './Charts/BarChart';
import { HeatMap } from './Charts/HeatMap';
import { ShapDisplay } from './ShapDisplay';
import { LimeVisualizer } from './LimeVisualizer';

function DiabetesRiskPrediction({ userName, userEmail }) {
  const [formData, setFormData] = useState({
    age: '',
    bmi: '',
    bloodPressure: '',
    glucose: ''
  });
  const [result, setResult] = useState(null);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const reportRef = useRef(null);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };
  // Friendly labels for features
  const friendlyFeatureNames = {
    'Glucose': 'Blood sugar level',
    'Age': 'Age',
    'BMI': 'Body mass index (BMI)',
    'BloodPressure': 'Blood Pressure'
  };

  // Order in which features are displayed
  const featureOrder = ['Blood sugar level', 'Age', 'Body mass index (BMI)', 'Blood Pressure'];

  // Convert numeric probability to risk category
  const getRiskCategory = (probability) => {
    if (probability < 20) {
      return { category: "Low Risk", description: "under 20%" };
    } else if (probability < 40) {
      return { category: "Moderate Risk", description: "20-40%" };
    } else if (probability < 60) {
      return { category: "Elevated Risk", description: "40-60%" };
    } else if (probability < 80) {
      return { category: "High Risk", description: "60-80%" };
    } else {
      return { category: "Very High Risk", description: "over 80%" };
    }
  };

  

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch('http://localhost:5000/predict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      
      const resultData = await response.json();
      
      if (!response.ok) {
        throw new Error(resultData.error || 'Server error occurred');
      }
      
      console.log('Prediction result:', resultData);
      setResult(resultData);
    } catch (error) {
      console.error('Failed to fetch prediction:', error);
      setError(`Error: ${error.message || 'Failed to get prediction'}`);
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setFormData({ age: '', bmi: '', bloodPressure: '', glucose: '' });
    setResult(null);
    setShowAdvanced(false);
    setError(null);
  };

  // Format percentage values
  const toPercentage = (value) => {
    // Handle NaN, undefined or null
    if (value === undefined || value === null || isNaN(value)) {
      return '0.0%';
    }
    return (value * 100).toFixed(1) + '%';
  };

  // Create user-friendly LIME explanations
  const friendlyLimeExplanation = (item) => {
    try {
      const [condition, weight] = item;
      
      // Handle the fallback case first
      if (condition === "No significant factor") {
        return "No significant factors were identified for this prediction.";
      }
      
      // Parse the condition to extract feature name and threshold
      const parts = condition.split(" ");
      const feature = parts[0];
      const threshold = parts.slice(2).join(" ");
      
      // Get friendly feature name
      const friendlyFeature = friendlyFeatureNames[feature] || feature;
      
      // Create explanation based on weight direction
      if (weight > 0) {
        return `A higher ${friendlyFeature} (above ${threshold}) increases your risk by ${toPercentage(weight)}.`;
      } else {
        return `A lower ${friendlyFeature} (below ${threshold}) helps reduce your risk by ${toPercentage(Math.abs(weight))}.`;
      }
    } catch (error) {
      console.error('Error formatting LIME explanation:', error);
      return "Unable to interpret this factor.";
    }
  };

  // Function to generate and email PDF report
  const handleEmailPDF = async () => {
    if (!result || !userEmail) return;
    
    try {
      // Capture the report content
      const reportElement = reportRef.current;
      const canvas = await html2canvas(reportElement);
      const imgData = canvas.toDataURL('image/png');
      
      // Create PDF
      const pdf = new jsPDF();
      pdf.setFontSize(18);
      pdf.text("Diabetes Risk Assessment Report", 20, 20);
      
      // Add user info
      pdf.setFontSize(12);
      pdf.text(`Report for: ${userName || 'User'}`, 20, 30);
      pdf.text(`Date: ${new Date().toLocaleDateString()}`, 20, 40);
      
      // Add prediction result
      const riskInfo = getRiskCategory(result.probability);
      const riskLevel = result.prediction === 1 ? 'HIGH' : 'LOW';
      pdf.setFontSize(14);
      pdf.text(`Risk Assessment: ${riskLevel} RISK - ${riskInfo.category} (${result.probability}%)`, 20, 55);
      
      // Add image of the report
      const imgWidth = 170;
      const imgHeight = canvas.height * imgWidth / canvas.width;
      pdf.addImage(imgData, 'PNG', 20, 65, imgWidth, imgHeight);
      
      // Convert to base64
      const pdfData = pdf.output('datauristring');
      const base64Data = pdfData.split(',')[1];
      
      // Send to backend for emailing
      const response = await fetch('http://localhost:5000/send-email-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: userEmail,
          pdfData: base64Data
        })
      });
      
      const emailResult = await response.json();
      
      if (!response.ok) {
        throw new Error(emailResult.error || 'Failed to send email');
      }
      
      alert('Report sent to your email successfully!');
    } catch (error) {
      console.error('Error generating or sending PDF:', error);
      alert(`Failed to send report: ${error.message}`);
    }
  };

  // Function to download PDF report locally
  const handleDownloadPDF = async () => {
    if (!result) return;
    
    try {
      // Capture the report content
      const reportElement = reportRef.current;
      const canvas = await html2canvas(reportElement);
      const imgData = canvas.toDataURL('image/png');
      
      // Create PDF
      const pdf = new jsPDF();
      pdf.setFontSize(18);
      pdf.text("Diabetes Risk Assessment Report", 20, 20);
      
      // Add user info
      pdf.setFontSize(12);
      pdf.text(`Report for: ${userName || 'User'}`, 20, 30);
      pdf.text(`Date: ${new Date().toLocaleDateString()}`, 20, 40);
      
      // Add prediction result
      const riskInfo = getRiskCategory(result.probability);
      const riskLevel = result.prediction === 1 ? 'HIGH' : 'LOW';
      pdf.setFontSize(14);
      pdf.text(`Risk Assessment: ${riskLevel} RISK - ${riskInfo.category} (${result.probability}%)`, 20, 55);
      
      // Add image of the report
      const imgWidth = 170;
      const imgHeight = canvas.height * imgWidth / canvas.width;
      pdf.addImage(imgData, 'PNG', 20, 65, imgWidth, imgHeight);
      
      // Download the PDF
      pdf.save("diabetes_risk_report.pdf");
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert(`Failed to generate report: ${error.message}`);
    }
  };

  // Format prediction result for display
  const formatResult = (result) => {
    if (!result) return null;
    
    try {
      // Determine risk level
      const riskText = result.prediction === 1 ? 'HIGH RISK' : 'LOW RISK';
      const riskInfo = getRiskCategory(result.probability);
      
      // Format LIME explanations (kept for backward compatibility)
      let limeExplanations = [];
      if (result.lime_explanation && Array.isArray(result.lime_explanation)) {
        limeExplanations = result.lime_explanation.map((item, index) => (
          <li key={index}>{friendlyLimeExplanation(item)}</li>
        ));
      } else {
        limeExplanations = [<li key="no-lime">No explanation available.</li>];
      }
      
      // Prepare data for BarChart (kept for backward compatibility)
      let limeData = [];
      if (result.lime_explanation && Array.isArray(result.lime_explanation)) {
        limeData = result.lime_explanation
          .filter(item => item[1] !== 0)
          .map(item => {
            let feature = "Unknown";
            if (typeof item[0] === 'string') {
              const parts = item[0].split(" ");
              feature = parts[0];
            }
            return { 
              feature: friendlyFeatureNames[feature] || feature, 
              weight: item[1] 
            };
          });
      }
      
      if (limeData.length === 0) {
        limeData.push({ feature: "No significant factor", weight: 0.01 });
      }
      
      // Prepare SHAP values data
      let shapData = null;
      if (result.shap_values && typeof result.shap_values === 'object') {
        // Check if there's an error
        if (result.shap_values.error) {
          shapData = { error: result.shap_values.error };
        } else {
          // Format SHAP values for visualization
          shapData = {};
          Object.entries(result.shap_values).forEach(([key, value]) => {
            // Skip the error key if it exists
            if (key !== 'error') {
              const friendlyName = friendlyFeatureNames[key] || key;
              // Make sure value is a number
              let numValue = 0;
              try {
                numValue = parseFloat(value);
                if (isNaN(numValue)) numValue = 0;
              } catch (e) {
                numValue = 0;
                console.warn(`Could not parse SHAP value for ${key}: ${value}`);
              }
              shapData[friendlyName] = numValue;
            }
          });
        }
      }
      
      return (
        <div ref={reportRef}>
          <h3>Your Diabetes Risk Assessment</h3>
          <p>
            Based on your input, the AI model predicts a <strong>{riskText}</strong> of developing diabetes.
            <br />
            <span className="risk-category" style={{ 
              color: result.probability >= 60 ? '#dc3545' : 
                    result.probability >= 40 ? '#fd7e14' : 
                    result.probability >= 20 ? '#ffc107' : '#28a745'
            }}>
              <strong>{riskInfo.category}</strong> ({riskInfo.description})
            </span>
            <div className="probability-bar-container">
              <div className="probability-bar" style={{ width: `${result.probability}%` }}></div>
              <div className="probability-label">{result.probability}%</div>
            </div>
          </p>
          
          {/* Use the enhanced LIME Visualizer instead of the basic list */}
          <LimeVisualizer 
            limeData={result.lime_explanation} 
            friendlyFeatureNames={friendlyFeatureNames} 
          />
          
          <button 
            onClick={() => setShowAdvanced(!showAdvanced)} 
            className="toggle-btn"
          >
            {showAdvanced ? 'Hide Advanced Details' : 'Show Advanced Details'}
          </button>
          
          {showAdvanced && (
            <div className="advanced-details">
              <h4>Advanced Feature Impact Analysis:</h4>
              <ShapDisplay 
                shapValues={result.shap_values} 
                friendlyFeatureNames={friendlyFeatureNames} 
              />
              <p className="note">
                <strong>About this analysis:</strong> SHAP (SHapley Additive exPlanations) values 
                indicate how much each factor contributed to the prediction. Positive values 
                increase risk, while negative values decrease risk.
              </p>
            </div>
          )}
        </div>
      );
    } catch (error) {
      console.error('Error formatting result:', error);
      return (
        <div className="error-container">
          <h3>Error Processing Results</h3>
          <p>There was a problem processing the prediction results. Please try again.</p>
          <p className="error-details">{error.message}</p>
        </div>
      );
    }
  };

  return (
    <div className="prediction-container">
      <h1>Diabetes Risk AI Prediction</h1>
      
      <section className="input-section">
        <h2>Enter Your Health Information</h2>
        <form onSubmit={handleSubmit} className="input-form">
          <div className="input-group">
            <label>Age:</label>
            <input 
              type="number" 
              name="age" 
              value={formData.age} 
              onChange={handleChange} 
              required 
              min="0"
              step="1"
              placeholder="e.g., 45"
            />
          </div>
          
          <div className="input-group">
            <label>BMI:</label>
            <input 
              type="number" 
              name="bmi" 
              value={formData.bmi} 
              onChange={handleChange} 
              required 
              min="0"
              step="0.1"
              placeholder="e.g., 24.5"
            />
            <small>Body Mass Index (weight kg / height m²)</small>
          </div>
          
          <div className="input-group">
            <label>Blood Pressure:</label>
            <input 
              type="number" 
              name="bloodPressure" 
              value={formData.bloodPressure} 
              onChange={handleChange} 
              required 
              min="0"
              step="1"
              placeholder="e.g., 120"
            />
            <small>Diastolic blood pressure (mm Hg)</small>
          </div>
          
          <div className="input-group">
            <label>Glucose Level:</label>
            <input 
              type="number" 
              name="glucose" 
              value={formData.glucose} 
              onChange={handleChange} 
              required 
              min="0"
              step="1"
              placeholder="e.g., 85"
            />
            <small>Blood glucose concentration (mg/dL)</small>
          </div>
          
          <div className="button-group">
            <button type="submit" className="submit-btn" disabled={loading}>
              {loading ? 'Processing...' : 'Get Prediction'}
            </button>
            <button type="button" onClick={handleClear} className="clear-btn">
              Clear
            </button>
          </div>
        </form>
        
        {error && (
          <div className="error-alert">
            <p>{error}</p>
            <p>Please try again or contact support if the issue persists.</p>
          </div>
        )}
      </section>
      
      {result && (
        <section className="result-section">
          <h2>Prediction Result</h2>
          {formatResult(result)}
          
          <div className="result-actions">
            <button onClick={handleDownloadPDF} className="download-btn">
              Download Report as PDF
            </button>
            {userEmail && (
              <button onClick={handleEmailPDF} className="email-btn">
                Email Report to Me
              </button>
            )}
            <button onClick={handleClear} className="clear-btn">
              Start New Prediction
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

export default DiabetesRiskPrediction;