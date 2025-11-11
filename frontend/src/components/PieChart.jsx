import React from 'react';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';
import { Pie } from 'react-chartjs-2';

ChartJS.register(ArcElement, Tooltip, Legend);

const defaultOptions = {
  responsive: true,
  plugins: {
    tooltip: {
      callbacks: {
        label: function(context) {
          const label = context.label || '';
          const value = context.parsed;
          const percentage = ((value / context.dataset.data.reduce((a,b) => a+b, 0)) * 100).toFixed(1);
          return `${label}: ₹${value.toLocaleString('en-IN', {minimumFractionDigits:2})} (${percentage}%)`;
        }
      }
    },
    legend: {
      position: 'bottom',
      labels: {
        padding: 20,
        usePointStyle: true
      }
    }
  }
};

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

  const options = {
    ...defaultOptions,
    plugins: {
      ...defaultOptions.plugins,
      tooltip: {
        ...defaultOptions.plugins.tooltip,
        callbacks: {
          label: function(context) {
            const label = context.label || '';
            const value = context.parsed || 0;
            const total = context.dataset.data.reduce((a,b) => a+b, 0);
            const percentage = ((value / total) * 100).toFixed(1);
            return `${label}: ₹${value.toLocaleString('en-IN', {minimumFractionDigits:2})} (${percentage}%)`;
          }
        }
      }
    }
  };

  return (
    <div style={{ maxWidth: '400px', margin: '0 auto' }}>
      <Pie data={chartData} options={{ responsive: true }} />
    </div>
  );
}