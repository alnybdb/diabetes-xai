import React from 'react';

export function LimeVisualizer({ limeData, friendlyFeatureNames }) {
  if (!limeData || !Array.isArray(limeData) || limeData.length === 0) {
    return (
      <div className="error-message">
        No explanation data available
      </div>
    );
  }

  // Process the LIME data for visualization
  const processedData = limeData.map(item => {
    const [condition, weight] = item;
    
    // Handle the fallback case
    if (condition === "No significant factor") {
      return {
        feature: "No significant factor",
        condition: "Not applicable",
        weight: weight,
        friendlyName: "No significant factor"
      };
    }
    
    // Parse the condition string (e.g., "Glucose > 140")
    const parts = condition.split(" ");
    const feature = parts[0];
    const operator = parts[1]; // > or <=
    const threshold = parts.slice(2).join(" ");
    
    return {
      feature,
      condition: `${operator} ${threshold}`,
      weight: weight,
      friendlyName: friendlyFeatureNames[feature] || feature
    };
  });
  
  // Sort by absolute weight (most significant first)
  processedData.sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight));

  // Maximum width for bars (percentage of container)
  const maxBarWidth = 80;
  
  return (
    <div className="lime-visualizer">
      <h4>Feature Impact Analysis</h4>
      
      <div className="lime-bars-container">
        {processedData.map((item, index) => {
          const absWeight = Math.abs(item.weight);
          const barWidth = (absWeight / Math.max(...processedData.map(d => Math.abs(d.weight)))) * maxBarWidth;
          
          return (
            <div key={index} className="lime-bar-item">
              <div className="lime-feature-info">
                <div className="lime-feature-name">{item.friendlyName}</div>
                <div className="lime-condition">{item.condition}</div>
              </div>
              
              <div className="lime-bar-wrapper">
                {item.weight < 0 ? (
                  <div className="lime-bar-container negative">
                    <div 
                      className="lime-bar" 
                      style={{ width: `${barWidth}%` }}
                    ></div>
                    <span className="lime-value">{(item.weight * 100).toFixed(1)}%</span>
                  </div>
                ) : (
                  <div className="lime-bar-container positive">
                    <div 
                      className="lime-bar" 
                      style={{ width: `${barWidth}%` }}
                    ></div>
                    <span className="lime-value">+{(item.weight * 100).toFixed(1)}%</span>
                  </div>
                )}
              </div>
              
              <div className="lime-explanation">
                {item.weight > 0 
                  ? `Having ${item.friendlyName.toLowerCase()} ${item.condition} increases your risk.`
                  : `Having ${item.friendlyName.toLowerCase()} ${item.condition} decreases your risk.`}
              </div>
            </div>
          );
        })}
      </div>
      
      <div className="lime-legend">
        <div className="legend-item positive">
          <span className="legend-color"></span>
          Risk Increasing Factors
        </div>
        <div className="legend-item negative">
          <span className="legend-color"></span>
          Risk Decreasing Factors
        </div>
      </div>
    </div>
  );
}