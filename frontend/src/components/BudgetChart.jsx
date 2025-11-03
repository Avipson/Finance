import React from 'react';
import { Pie } from 'react-chartjs-2';

const COLORS = [
  '#7c3aed', '#2563eb', '#06b6d4', '#059669',
  '#84cc16', '#ca8a04', '#dc2626', '#c026d3'
];

export function BudgetChart({ budgets }) {
  const data = {
    labels: budgets.map(b => b.category),
    datasets: [
      {
        data: budgets.map(b => b.amount),
        backgroundColor: COLORS,
        borderColor: COLORS.map(c => `${c}88`),
        borderWidth: 1,
      },
      {
        data: budgets.map(b => Math.min(b.current_spending, b.amount)),
        backgroundColor: COLORS.map(c => `${c}88`),
        borderWidth: 0,
      }
    ],
  };

  const options = {
    responsive: true,
    plugins: {
      legend: {
        position: 'bottom',
      },
      title: {
        display: true,
        text: 'Budget vs. Spending'
      }
    }
  };

  return (
    <div style={{ maxWidth: '400px', margin: '0 auto' }}>
      <Pie data={data} options={options} />
    </div>
  );
}