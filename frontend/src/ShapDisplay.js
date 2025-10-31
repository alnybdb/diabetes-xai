import React from 'react';

// Component for displaying SHAP values
export function ShapDisplay({ shapValues, friendlyFeatureNames }) {
  if (!shapValues || typeof shapValues !== 'object') {
    return (
      <div className="error-message">
        No feature impact data available
      </div>
    );
  }

  // Check if we have an error
  if (shapValues.error) {
    return (
      <div className="error-message">
        {shapValues.error}
      </div>
    );
  }

  // Extract feature names and values
  const features = Object.keys(shapValues).filter(key => key !== 'error');
  
  // Sort features by absolute impact (most significant first)
  features.sort((a, b) => Math.abs(shapValues[b]) - Math.abs(shapValues[a]));

  // Find the maximum absolute value to normalize bars
  const maxAbsValue = Math.max(
    ...features.map(feature => Math.abs(shapValues[feature]))
  );

  return (
    <div className="shap-display">
      <p>
        These values show how each factor contributes to your diabetes risk prediction:
      </p>
      
      <ul className="shap-list">
        {features.map((feature, index) => {
          const value = shapValues[feature];
          const absValue = Math.abs(value);
          const friendlyName = friendlyFeatureNames[feature] || feature;
          const impact = value > 0 ? 'increases' : 'decreases';
          const color = value > 0 ? '#dc3545' : '#28a745';

          // Calculate normalized bar width (max 50%)
          // This ensures all bars fit proportionally and stay within the container
          const barWidth = Math.min((absValue / maxAbsValue) * 50, 50);

          return (
            <li key={index} className="shap-item">
              <div className="shap-feature">
                <span className="feature-name">{friendlyName}</span>
                <span 
                  className={`impact-value ${value > 0 ? 'positive' : 'negative'}`}
                >
                  {value > 0 ? '+' : ''}{value.toFixed(4)}
                </span>
              </div>
              
              <div className="shap-bar-container">
                {value >= 0 ? (
                  // For positive values, start from middle and go right
                  <div 
                    className="shap-bar"
                    style={{
                      width: `${barWidth}%`,
                      backgroundColor: color,
                      left: '50%',
                      right: 'auto',
                    }}
                  ></div>
                ) : (
                  // For negative values, start from middle and go left
                  <div 
                    className="shap-bar"
                    style={{
                      width: `${barWidth}%`,
                      backgroundColor: color,
                      right: '50%',
                      left: 'auto',
                    }}
                  ></div>
                )}
                <div className="zero-line"></div>
              </div>
              
              <div className="shap-explanation">
                Your {friendlyName.toLowerCase()} {impact} your risk
                {absValue > 0.2 ? ' significantly' : absValue > 0.1 ? ' moderately' : ' slightly'}.
              </div>
            </li>
          );
        })}
      </ul>
      
      <div className="legend">
        <div className="legend-item">
          <span className="legend-color" style={{ backgroundColor: '#28a745' }}></span>
          <span>Decreases risk</span>
        </div>
        <div className="legend-item">
          <span className="legend-color" style={{ backgroundColor: '#dc3545' }}></span>
          <span>Increases risk</span>
        </div>
      </div>
    </div>
  );
}