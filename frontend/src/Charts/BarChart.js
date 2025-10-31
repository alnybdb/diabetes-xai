import React, { useRef, useEffect } from 'react';
import * as d3 from 'd3';

export function BarChart({ data }) {
  const containerRef = useRef();

  useEffect(() => {
    if (!data || data.length === 0) return;

    // Clear previous chart
    d3.select(containerRef.current).selectAll("*").remove();

    // Set up dimensions
    const containerWidth = containerRef.current.offsetWidth || 500;
    const margin = { top: 20, right: 30, bottom: 40, left: 120 };
    const width = containerWidth - margin.left - margin.right;
    const height = data.length * 40 + margin.top + margin.bottom;

    // Create SVG
    const svg = d3.select(containerRef.current)
      .append("svg")
      .attr("width", containerWidth)
      .attr("height", height)
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    // Create scales
    const x = d3.scaleLinear()
      .domain([
        d3.min(data, d => d.weight) < 0 ? d3.min(data, d => d.weight) * 1.1 : 0, 
        d3.max(data, d => d.weight) * 1.1
      ])
      .range([0, width])
      .nice();

    const y = d3.scaleBand()
      .domain(data.map(d => d.feature))
      .range([0, height - margin.top - margin.bottom])
      .padding(0.2);

    // Add X axis
    svg.append("g")
      .attr("transform", `translate(0,${height - margin.top - margin.bottom})`)
      .call(d3.axisBottom(x).ticks(5).tickFormat(d => `${(d * 100).toFixed(1)}%`));

    // Add X axis label
    svg.append("text")
      .attr("text-anchor", "middle")
      .attr("x", width / 2)
      .attr("y", height - margin.top)
      .text("Impact on Risk");

    // Add Y axis
    svg.append("g")
      .call(d3.axisLeft(y));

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

    // Add bars
    svg.selectAll(".bar")
      .data(data)
      .enter()
      .append("rect")
      .attr("class", "bar")
      .attr("x", d => d.weight < 0 ? x(d.weight) : x(0))
      .attr("y", d => y(d.feature))
      .attr("width", d => Math.abs(x(d.weight) - x(0)))
      .attr("height", y.bandwidth())
      .attr("fill", d => d.weight >= 0 ? "#4682B4" : "#FF6B6B")
      .style("cursor", "pointer")
      .on("mouseover", (event, d) => {
        tooltip.transition()
          .duration(200)
          .style("opacity", 0.9);
        tooltip.html(`
          <strong>${d.feature}</strong><br/>
          Impact: ${(d.weight * 100).toFixed(2)}%<br/>
          ${d.weight >= 0 ? 'Increases risk' : 'Decreases risk'}
        `)
          .style("left", (event.pageX + 10) + "px")
          .style("top", (event.pageY - 28) + "px");
        
        d3.select(event.target)
          .attr("stroke", "#333")
          .attr("stroke-width", 2);
      })
      .on("mouseout", (event) => {
        tooltip.transition()
          .duration(500)
          .style("opacity", 0);
          
        d3.select(event.target)
          .attr("stroke", "none");
      });

    // Add a zero line
    svg.append("line")
      .attr("x1", x(0))
      .attr("x2", x(0))
      .attr("y1", 0)
      .attr("y2", height - margin.top - margin.bottom)
      .attr("stroke", "#333")
      .attr("stroke-width", 1)
      .attr("stroke-dasharray", "4");

    // Add labels to the bars
    svg.selectAll(".bar-label")
      .data(data)
      .enter()
      .append("text")
      .attr("class", "bar-label")
      .attr("x", d => {
        const barX = d.weight < 0 ? x(d.weight) : x(0);
        const barWidth = Math.abs(x(d.weight) - x(0));
        return d.weight < 0 ? barX - 5 : barX + barWidth + 5;
      })
      .attr("y", d => y(d.feature) + y.bandwidth() / 2)
      .attr("dy", "0.35em")
      .attr("text-anchor", d => d.weight < 0 ? "end" : "start")
      .text(d => `${(d.weight * 100).toFixed(1)}%`)
      .attr("fill", "#333")
      .attr("font-size", "12px");

    // Clean up on unmount
    return () => {
      tooltip.remove();
    };
  }, [data]);

  return (
    <div 
      ref={containerRef} 
      className="chart-container" 
      style={{ width: '100%', minHeight: '200px' }}
    ></div>
  );
}