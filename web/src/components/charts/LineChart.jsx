import React from "react";

const defaultHeight = 300;
const defaultWidth = 500;

const LineChart = ({
  points,
  label: chartLabel,
  height = defaultHeight,
  width = defaultWidth,
}) => {
  const maxValue = Math.max(...points.map((p) => p.value), 1);
  const padding = 40;
  const chartWidth = width - padding * 2;
  const chartHeight = height - padding * 2;

  const xScale = (i) =>
    (i / (points.length - 1)) * chartWidth + padding;
  const yScale = (v) => ((maxValue - v) / maxValue) * chartHeight + padding;

  const generatePath = () =>
    points
      .map((p, i) => `${i === 0 ? "M" : "L"} ${xScale(i)} ${yScale(p.value)}`)
      .join(" ");

  return (
    <svg width={width} height={height} viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
      <rect x={padding - 5} y={padding - 5} width={chartWidth + 10} height={chartHeight + 10} fill="none" stroke="#ccc" strokeWidth={1} />

      <path d={generatePath()} fill="none" stroke="#3b82f6" strokeWidth={2} />

      {/* X axis */}
      <line
        x1={padding}
        y1={chartHeight + padding}
        x2={width - padding}
        y2={chartHeight + padding}
        stroke="#666"
        strokeWidth={1}
      />
      {/* Y axis */}
      <line
        x1={padding}
        y1={padding}
        x2={padding}
        y2={chartHeight + padding}
        stroke="#666"
        strokeWidth={1}
      />

      {/* X axis labels */}
      {points.map((p, i) => (
        <text
          key={i}
          x={xScale(i)}
          y={chartHeight + padding + 15}
          textAnchor="middle"
          fontSize="12"
          fill="#555"
        >
          {p.label}
        </text>
      ))}

      {/* Y axis ticks */}
      {Array.from({ length: 5 }, (_, i) => {
        const tickValue = (maxValue * (4 - i)) / 4;
        const y = yScale(tickValue);
        return (
          <>

            <line
              x1={padding - 5}
              y1={y}
              x2={padding}
              y2={y}
              stroke="#666"
              strokeWidth={1}
            />
            <text
              x={padding - 8}
              y={y + 4}
              fontSize="11"
              fill="#555"
              textAnchor="end"
            >
              {tickValue}
            </text>
          </>
        );
      })}

      {/* Chart label */}
      {chartLabel && (
        <text
          x={width / 2}
          y={20}
          textAnchor="middle"
          fontSize="14"
          fill="#111827"
        >
          {chartLabel}
        </text>
      )}
    </svg>
  );
};

export default LineChart;
