import React from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

const defaultOptions = {
  responsive: true,
  plugins: {
    legend: {
      display: false,
    },
    tooltip: {
      callbacks: {
        label: function(context) {
          const value = context.parsed.y;
          return `₹${value.toLocaleString('en-IN', {minimumFractionDigits:2, maximumFractionDigits:2})}`;
        }
      }
    }
  },
  scales: {
    y: {
      beginAtZero: true,
      ticks: {
        callback: function(value) {
          return `₹${value.toLocaleString('en-IN', {maximumFractionDigits:0})}`;
        }
      }
    }
  },
  onClick: (event, elements, chart) => {
    if (elements.length > 0) {
      const dataIndex = elements[0].index;
      const label = chart.data.labels[dataIndex];
      const value = chart.data.datasets[0].data[dataIndex];
      console.log('Clicked:', { label, value });
      if (typeof chart.options.onBarClick === 'function') {
        chart.options.onBarClick(label, value);
      }
    }
  }
};

export default function BarChart({ data, color = '#7c3aed', onBarClick }) {
  const chartData = {
    labels: Object.keys(data),
    datasets: [
      {
        data: Object.values(data),
        backgroundColor: color,
        borderColor: `${color}88`,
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
            const value = context.parsed.y || 0;
            return `₹${value.toLocaleString('en-IN', {minimumFractionDigits:2})}`;
          }
        }
      }
    },
    onBarClick: onBarClick
  };

  return (
    <div style={{ maxWidth: '600px', margin: '0 auto' }}>
      <Bar data={chartData} options={options} />
    </div>
  );
}