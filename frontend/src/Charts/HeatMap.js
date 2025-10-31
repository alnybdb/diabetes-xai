import React, { useRef, useEffect } from 'react';
import * as d3 from 'd3';

export function HeatMap({ data, features }) {
  const containerRef = useRef();

  useEffect(() => {
    if (!data || !features || data.length === 0 || features.length === 0) return;

    // Clear any existing chart
    d3.select(containerRef.current).selectAll("*").remove();

    // Set up dimensions
    const containerWidth = containerRef.current.offsetWidth || 500;
    const margin = { top: 50, right: 20, bottom: 50, left: 120 };
    const width = containerWidth - margin.left - margin.right;
    const height = data.length * 60;

    // Create SVG
    const svg = d3.select(containerRef.current)
      .append("svg")
      .attr("width", containerWidth)
      .attr("height", height + margin.top + margin.bottom)
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    // Create scales
    const x = d3.scaleBand()
      .domain(features)
      .range([0, width])
      .padding(0.05);

    const y = d3.scaleBand()
      .domain(data.map(d => d.model))
      .range([0, height])
      .padding(0.05);

    // Get all values for color scale
    let allValues = [];
    data.forEach(d => {
      features.forEach(f => {
        if (d.contributions[f] !== undefined) {
          allValues.push(Math.abs(d.contributions[f]));
        }
      });
    });

    // Create color scale - darker color means higher impact
    const colorScale = d3.scaleSequential()
      .interpolator(d3.interpolateBlues)
      .domain([0, d3.max(allValues) || 1]);

    // Add tooltip
    const tooltip = d3.select("body")
      .append("div")
      .attr("class", "tooltip")
      .style("opacity", 0)
      .style("position", "absolute")
      .style("background-color", "white")
      .style("border", "1px solid #ddd")
      .style("border-radius", "4px")
      .style("padding", "8px")
      .style("pointer-events", "none")
      .style("font-size", "12px");

    // Add cells for each feature and model
    data.forEach(row => {
      features.forEach(feature => {
        if (row.contributions[feature] !== undefined) {
          svg.append("rect")
            .attr("x", x(feature))
            .attr("y", y(row.model))
            .attr("width", x.bandwidth())
            .attr("height", y.bandwidth())
            .style("fill", colorScale(Math.abs(row.contributions[feature])))
            .style("stroke", "#fff")
            .style("stroke-width", 1)
            .on("mouseover", (event) => {
              // Highlight cell
              d3.select(event.currentTarget)
                .attr("stroke", "#000")
                .attr("stroke-width", 2);
              
              // Show tooltip
              tooltip.transition()
                .duration(200)
                .style("opacity", 0.9);
              
              tooltip.html(`
                <strong>${row.model}</strong><br/>
                ${feature}: ${row.contributions[feature].toFixed(4)}<br/>
                ${Math.abs(row.contributions[feature]).toFixed(4)} impact magnitude
              `)
                .style("left", (event.pageX + 10) + "px")
                .style("top", (event.pageY - 28) + "px");
            })
            .on("mouseout", (event) => {
              // Remove highlight
              d3.select(event.currentTarget)
                .attr("stroke", "#fff")
                .attr("stroke-width", 1);
              
              // Hide tooltip
              tooltip.transition()
                .duration(500)
                .style("opacity", 0);
            });

          // Add text to cells with significant values
          if (Math.abs(row.contributions[feature]) > 0.01) {
            svg.append("text")
              .attr("x", x(feature) + x.bandwidth() / 2)
              .attr("y", y(row.model) + y.bandwidth() / 2)
              .attr("dy", ".35em")
              .attr("text-anchor", "middle")
              .style("fill", Math.abs(row.contributions[feature]) > 0.3 ? "white" : "black")
              .style("font-size", "12px")
              .text(row.contributions[feature].toFixed(2));
          }
        }
      });
    });

    // Add X axis
    svg.append("g")
      .attr("transform", `translate(0,${height})`)
      .call(d3.axisBottom(x))
      .selectAll("text")
      .style("text-anchor", "end")
      .attr("dx", "-.8em")
      .attr("dy", ".15em")
      .attr("transform", "rotate(-45)");

    // Add X axis label
    svg.append("text")
      .attr("text-anchor", "middle")
      .attr("x", width / 2)
      .attr("y", height + margin.bottom - 5)
      .text("Features");

    // Add Y axis
    svg.append("g")
      .call(d3.axisLeft(y));

    // Add Y axis label
    svg.append("text")
      .attr("text-anchor", "middle")
      .attr("transform", "rotate(-90)")
      .attr("y", -margin.left + 20)
      .attr("x", -height / 2)
      .text("Models");

    // Add title
    svg.append("text")
      .attr("x", width / 2)
      .attr("y", -margin.top / 2)
      .attr("text-anchor", "middle")
      .style("font-size", "16px")
      .style("font-weight", "bold")
      .text("Feature Contribution by Model");

    // Clean up on unmount
    return () => {
      tooltip.remove();
    };
  }, [data, features]);

  return (
    <div 
      ref={containerRef} 
      className="chart-container" 
      style={{ width: '100%', minHeight: '300px' }}
    ></div>
  );
}