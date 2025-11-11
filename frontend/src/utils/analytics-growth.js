// Additional analytics utilities
export function computeGrowthMetrics(transactions, paymentMethods, options = {}) {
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

  // Group by month
  const monthlySpend = spendTx.reduce((acc, tx) => {
    const month = new Date(tx.date).toISOString().slice(0, 7);
    acc[month] = (acc[month] || 0) + Math.abs(tx.amount);
    return acc;
  }, {});

  // Calculate month-over-month changes
  const months = Object.keys(monthlySpend).sort();
  const momChanges = {};
  let maxIncrease = { month: null, amount: 0, percentage: 0 };
  let maxDecrease = { month: null, amount: 0, percentage: 0 };

  for (let i = 1; i < months.length; i++) {
    const currentMonth = months[i];
    const prevMonth = months[i - 1];
    const change = monthlySpend[currentMonth] - monthlySpend[prevMonth];
    const percentage = (change / monthlySpend[prevMonth]) * 100;
    
    momChanges[currentMonth] = { 
      change,
      percentage,
      previousSpend: monthlySpend[prevMonth],
      currentSpend: monthlySpend[currentMonth]
    };

    if (percentage > maxIncrease.percentage) {
      maxIncrease = { 
        month: currentMonth, 
        amount: change,
        percentage 
      };
    }
    if (percentage < maxDecrease.percentage) {
      maxDecrease = { 
        month: currentMonth, 
        amount: change,
        percentage 
      };
    }
  }

  // Calculate spending patterns
  const patterns = {
    weekdaySpend: { total: 0, count: 0 },
    weekendSpend: { total: 0, count: 0 }
  };

  spendTx.forEach(tx => {
    const date = new Date(tx.date);
    const isWeekend = date.getDay() === 0 || date.getDay() === 6;
    const amount = Math.abs(tx.amount);
    
    if (isWeekend) {
      patterns.weekendSpend.total += amount;
      patterns.weekendSpend.count++;
    } else {
      patterns.weekdaySpend.total += amount;
      patterns.weekdaySpend.count++;
    }
  });

  patterns.avgWeekdaySpend = patterns.weekdaySpend.count ? 
    patterns.weekdaySpend.total / patterns.weekdaySpend.count : 0;
  patterns.avgWeekendSpend = patterns.weekendSpend.count ? 
    patterns.weekendSpend.total / patterns.weekendSpend.count : 0;

  // Category growth
  const categoryGrowth = {};
  const categories = [...new Set(spendTx.map(tx => tx.category || 'Uncategorized'))];
  
  categories.forEach(category => {
    const monthlyTotals = {};
    spendTx
      .filter(tx => (tx.category || 'Uncategorized') === category)
      .forEach(tx => {
        const month = new Date(tx.date).toISOString().slice(0, 7);
        monthlyTotals[month] = (monthlyTotals[month] || 0) + Math.abs(tx.amount);
      });
    
    // Calculate average monthly growth for category
    let totalGrowth = 0;
    let growthPoints = 0;
    const monthsWithData = Object.keys(monthlyTotals).sort();
    
    for (let i = 1; i < monthsWithData.length; i++) {
      const current = monthlyTotals[monthsWithData[i]];
      const previous = monthlyTotals[monthsWithData[i - 1]];
      if (previous > 0) {
        totalGrowth += ((current - previous) / previous) * 100;
        growthPoints++;
      }
    }
    
    categoryGrowth[category] = {
      avgMonthlyGrowth: growthPoints ? totalGrowth / growthPoints : 0,
      monthlyTotals
    };
  });

  return {
    monthlySpend,
    momChanges,
    maxIncrease,
    maxDecrease,
    patterns,
    categoryGrowth
  };
}