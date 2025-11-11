// Analytics utility functions
export function aggregateTransactionsByGroup(transactions, groupBy, paymentMethods, options = {}) {
  const { startDate, endDate, topN } = options;
  
  // Filter by date range if provided
  let filteredTx = transactions;
  if (startDate || endDate) {
    filteredTx = transactions.filter(tx => {
      const txDate = new Date(tx.date);
      if (startDate && txDate < new Date(startDate)) return false;
      if (endDate && txDate > new Date(endDate)) return false;
      return true;
    });
  }

  // Only consider spend (negative amounts)
  const spendTx = filteredTx.filter(t => t.amount < 0);

  // Aggregate based on grouping
  const grouped = spendTx.reduce((acc, tx) => {
    let key;
    switch (groupBy) {
      case 'month':
        key = new Date(tx.date).toISOString().slice(0, 7); // YYYY-MM
        break;
      case 'payment':
        key = paymentMethods.find(m => m.id === tx.payment_method_id)?.name || `Method ${tx.payment_method_id}`;
        break;
      case 'category':
      default:
        key = tx.category || 'Uncategorized';
    }
    acc[key] = (acc[key] || 0) + Math.abs(tx.amount);
    return acc;
  }, {});

  // Sort and limit to top N if specified
  if (topN && topN > 0) {
    const entries = Object.entries(grouped);
    entries.sort((a, b) => b[1] - a[1]); // Sort by value descending
    
    // Take top N entries and sum the rest into "Other"
    const topEntries = entries.slice(0, topN);
    const otherSum = entries.slice(topN).reduce((sum, [_, value]) => sum + value, 0);
    
    const result = Object.fromEntries(topEntries);
    if (otherSum > 0) {
      result['Other'] = otherSum;
    }
    return result;
  }

  return grouped;
}

export function computeAnalyticsMetrics(transactions, paymentMethods, options = {}) {
  const { startDate, endDate } = options;
  
  // Filter by date range if provided
  let filteredTx = transactions;
  if (startDate || endDate) {
    filteredTx = transactions.filter(tx => {
      const txDate = new Date(tx.date);
      if (startDate && txDate < new Date(startDate)) return false;
      if (endDate && txDate > new Date(endDate)) return false;
      return true;
    });
  }

  const spendTx = filteredTx.filter(t => t.amount < 0);
  const totalSpend = spendTx.reduce((s, t) => s + Math.abs(t.amount), 0);

  // Category aggregation
  const catMap = spendTx.reduce((acc, tx) => {
    const c = tx.category || 'Uncategorized';
    acc[c] = (acc[c] || 0) + Math.abs(tx.amount);
    return acc;
  }, {});
  const topCategory = Object.entries(catMap).sort((a,b) => b[1]-a[1])[0]?.[0] || 'N/A';

  // Payment method aggregation
  const pmMap = spendTx.reduce((acc, tx) => {
    const pm = paymentMethods.find(m => m.id === tx.payment_method_id)?.name || `Method ${tx.payment_method_id}`;
    acc[pm] = (acc[pm] || 0) + Math.abs(tx.amount);
    return acc;
  }, {});
  const topPayment = Object.entries(pmMap).sort((a,b) => b[1]-a[1])[0]?.[0] || 'N/A';

  // Monthly aggregation
  const monthMap = spendTx.reduce((acc, tx) => {
    const m = new Date(tx.date).toISOString().slice(0,7);
    acc[m] = (acc[m] || 0) + Math.abs(tx.amount);
    return acc;
  }, {});
  const months = Object.keys(monthMap).sort();
  const avgPerMonth = months.length ? (Object.values(monthMap).reduce((s,v) => s+v, 0) / months.length) : 0;
  const [highestMonth = 'N/A', highestAmount = 0] = Object.entries(monthMap).sort((a,b) => b[1]-a[1])[0] || [];

  return {
    totalSpend,
    transactionCount: spendTx.length,
    topCategory,
    topPayment,
    avgPerMonth,
    highestMonth,
    highestAmount,
    monthMap,
    catMap,
    pmMap
  };
}

export function convertToCSV(data) {
  const rows = [
    ['Label', 'Amount'],
    ...Object.entries(data).map(([label, amount]) => [
      label,
      amount.toLocaleString('en-IN', {minimumFractionDigits: 2, maximumFractionDigits: 2})
    ])
  ];
  return rows.map(row => row.join(',')).join('\n');
}

export function downloadCSV(data, filename) {
  const csv = convertToCSV(data);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  if (navigator.msSaveBlob) {
    navigator.msSaveBlob(blob, filename);
    return;
  }
  link.href = URL.createObjectURL(blob);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}