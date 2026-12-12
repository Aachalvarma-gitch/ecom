import React from "react";

const defaultHeight = 300;
const defaultWidth = 500;

const BarChart = ({
  data,
  label: chartLabel,
  height = defaultHeight,
  width = defaultWidth,
}) => {
  const maxValue = Math.max(...data.map((d) => d.value), 1);
  const padding = 40;
  const barWidth = ((width - padding * 2) / data.length) * 0.6;
  const chartHeight = height - padding * 2;

  const xScale = (i) => padding + i * ((width - padding * 2) / data.length) + barWidth / 2;
  const yScale = (v) => ((maxValue - v) / maxValue) * chartHeight + padding;

  return (
    <svg width={width} height={height} viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
      {/* Bars */}
      {data.map((item, i) => (
        <rect
          key={i}
          x={xScale(i) - barWidth / 2}
          y={yScale(item.value)}
          width={barWidth}
          height={chartHeight}
          fill="#3b82f6"
        />
      ))}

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
      {data.map((item, i) => (
        <text
          key={i}
          x={xScale(i)}
          y={chartHeight + padding + 18}
          textAnchor="middle"
          fontSize="11"
          fill="#555"
        >
          {item.label}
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

export default BarChart;
