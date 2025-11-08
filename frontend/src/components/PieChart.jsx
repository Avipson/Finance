import React from 'react';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';
import { Pie } from 'react-chartjs-2';

ChartJS.register(ArcElement, Tooltip, Legend);

const COLORS = [
  '#7c3aed', '#2563eb', '#06b6d4', '#059669', '#84cc16',
  '#ca8a04', '#dc2626', '#c026d3', '#475569'
];

export default function PieChart({ data }) {
  const chartData = {
    labels: Object.keys(data),
    datasets: [
      {
        data: Object.values(data),
        backgroundColor: COLORS,
        borderColor: COLORS.map(c => `${c}88`),
        borderWidth: 1,
      },
    ],
  };

  return (
    <div style={{ maxWidth: '400px', margin: '0 auto' }}>
      <Pie data={chartData} options={{ responsive: true }} />
    </div>
  );
}