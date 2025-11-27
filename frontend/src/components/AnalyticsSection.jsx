import React from 'react';
import PieChart from './PieChart';
import { computeAnalyticsMetrics } from '../utils/analytics';
import { computeGrowthMetrics } from '../utils/analytics-growth';

export default function AnalyticsSection({
  transactions,
  paymentMethods,
  analyticsGroupBy,
  setAnalyticsGroupBy,
  startDate,
  endDate,
  setStartDate,
  setEndDate
}) {
  const [transactionType, setTransactionType] = React.useState('debit');
  const [showComparison, setShowComparison] = React.useState(false);

  const totalSpend = transactions.filter(t => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0);
  const totalCredit = transactions.filter(t => t.amount > 0).reduce((s, t) => s + t.amount, 0);

  const relevantTransactions = React.useMemo(() => {
    if (transactionType === 'all') return transactions;
    return transactions.filter(tx => (transactionType === 'debit' ? tx.amount < 0 : tx.amount >= 0));
  }, [transactions, transactionType]);

  const metrics = computeAnalyticsMetrics(relevantTransactions, paymentMethods, { startDate, endDate });
  const growthMetrics = computeGrowthMetrics(relevantTransactions, paymentMethods, { startDate, endDate });
  const netCashflow = totalCredit - totalSpend;
  const avgTicketSize = metrics.transactionCount ? metrics.totalSpend / metrics.transactionCount : 0;

  // Calculate spending velocity (transactions per day)
  const dateRange = startDate && endDate
    ? Math.ceil((new Date(endDate) - new Date(startDate)) / (1000 * 60 * 60 * 24))
    : 30;
  const spendingVelocity = metrics.transactionCount / dateRange;

  // Previous period comparison
  const getPreviousPeriodMetrics = () => {
    if (!startDate || !endDate) return null;
    const start = new Date(startDate);
    const end = new Date(endDate);
    const duration = end - start;
    const prevEnd = new Date(start);
    const prevStart = new Date(start.getTime() - duration);

    const prevTransactions = transactions.filter(tx => {
      const txDate = new Date(tx.date);
      return txDate >= prevStart && txDate < start;
    });

    return computeAnalyticsMetrics(prevTransactions, paymentMethods, {});
  };

  const prevMetrics = showComparison ? getPreviousPeriodMetrics() : null;

  const monthlyBreakdown = Object.entries(metrics.monthMap)
    .map(([month, value]) => ({
      month,
      label: new Date(`${month}-01T00:00:00`).toLocaleString('default', { month: 'long', year: 'numeric' }),
      value
    }))
    .sort((a, b) => b.month.localeCompare(a.month));

  const categoryHighlights = Object.entries(metrics.catMap)
    .sort((a, b) => b[1] - a[1])
    .map(([label, amount]) => ({ label, amount }));

  const paymentHighlights = Object.entries(metrics.pmMap)
    .sort((a, b) => b[1] - a[1])
    .map(([label, amount]) => ({ label, amount }));

  const quickRanges = [
    { label: '7D', days: 7 },
    { label: '30D', days: 30 },
    { label: '90D', days: 90 },
    { label: '1Y', days: 365 }
  ];

  const handleQuickRange = (days) => {
    if (!setStartDate || !setEndDate) return;
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - (days - 1));
    setEndDate(end.toISOString().slice(0, 10));
    setStartDate(start.toISOString().slice(0, 10));
  };

  const clearRange = () => {
    if (!setStartDate || !setEndDate) return;
    setStartDate('');
    setEndDate('');
  };

  const formatChange = (change, percentage) => {
    const color = change >= 0 ? '#22c55e' : '#ef4444';
    const symbol = change >= 0 ? '↑' : '↓';
    return (
      <span style={{ color, fontWeight: '600', fontSize: '0.9rem' }}>
        {symbol} ₹{Math.abs(change).toLocaleString('en-IN', { minimumFractionDigits: 2 })} ({Math.abs(percentage).toFixed(1)}%)
      </span>
    );
  };

  const getTrendIndicator = (current, previous) => {
    if (!previous || previous === 0) return null; // Avoid division by zero or meaningless comparison
    const change = ((current - previous) / previous) * 100;
    const isPositive = change >= 0;
    return (
      <div className={`d-flex align-items-center gap-1 mt-1 ${isPositive ? 'text-success' : 'text-danger'}`} style={{ fontSize: '0.85rem', fontWeight: '600' }}>
        <i className={`bi ${isPositive ? 'bi-arrow-up-right' : 'bi-arrow-down-right'}`}></i>
        {Math.abs(change).toFixed(1)}% vs last period
      </div>
    );
  };

  const getChartData = () => {
    try {
      const dataset = relevantTransactions;
      if (analyticsGroupBy === 'month') {
        return dataset.filter(t => t.amount < 0).reduce((acc, tx) => {
          const m = new Date(tx.date).toISOString().slice(0, 7);
          acc[m] = (acc[m] || 0) + Math.abs(tx.amount);
          return acc;
        }, {});
      }
      if (analyticsGroupBy === 'payment') {
        return dataset.filter(t => t.amount < 0).reduce((acc, tx) => {
          const pm = paymentMethods.find(m => m.id === tx.payment_method_id)?.name || `Method ${tx.payment_method_id}`;
          acc[pm] = (acc[pm] || 0) + Math.abs(tx.amount);
          return acc;
        }, {});
      }
      return dataset.filter(t => t.amount < 0).reduce((acc, tx) => {
        const cat = tx.category || 'Uncategorized';
        acc[cat] = (acc[cat] || 0) + Math.abs(tx.amount);
        return acc;
      }, {});
    } catch (err) {
      console.error('Error aggregating analytics data:', err);
      return {};
    }
  };

  return (
    <section>
      {/* Metric Cards */}
      <div className="row g-4 mb-4">
        {[{
          label: 'Total Spend',
          value: metrics.totalSpend,
          icon: 'bi-arrow-down-circle',
          gradient: 'linear-gradient(135deg, #ef4444 0%, #f87171 100%)'
        }, {
          label: 'Total Credit',
          value: totalCredit,
          icon: 'bi-arrow-up-circle',
          gradient: 'linear-gradient(135deg, #10b981 0%, #34d399 100%)'
        }, {
          label: 'Net Cashflow',
          value: netCashflow,
          icon: 'bi-cash-stack',
          gradient: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)'
        }, {
          label: 'Avg Ticket Size',
          value: avgTicketSize,
          icon: 'bi-receipt',
          gradient: 'linear-gradient(135deg, #f59e0b 0%, #fbbf24 100%)'
        }].map(card => (
          <div className="col-12 col-sm-6 col-lg-3" key={card.label}>
            <div className="card shadow h-100 glass-card">
              <div className="card-body p-4">
                <div className="d-flex align-items-center gap-3 mb-3">
                  <div className="p-3 rounded-circle" style={{ background: card.gradient }}>
                    <i className={`bi ${card.icon} fs-4 text-white`}></i>
                  </div>
                  <div>
                    <p className="text-muted text-uppercase small mb-1">{card.label}</p>
                    <h3 className="mb-0 fw-bold" style={{ color: '#1e1b4b' }}>
                      {card.label.includes('Ticket') ? `₹${Math.abs(card.value).toLocaleString('en-IN', { minimumFractionDigits: 2 })}` : `₹${Math.abs(card.value).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`}
                    </h3>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Enhanced Filter Controls */}
      <div className="card shadow glass-card mb-4">
        <div className="card-body">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h5 className="mb-0 fw-bold" style={{ color: '#1e293b' }}>
              <i className="bi bi-sliders me-2" style={{ color: '#6366f1' }}></i>
              Filters & Options
            </h5>
            <button
              className={`btn btn-sm ${showComparison ? 'btn-primary' : 'btn-outline-primary'}`}
              onClick={() => setShowComparison(!showComparison)}
              disabled={!startDate || !endDate}
            >
              <i className="bi bi-arrow-left-right me-2"></i>
              {showComparison ? 'Hide' : 'Show'} Comparison
            </button>
          </div>
          <div className="row g-3 align-items-end analytics-filters">
            <div className="col-12 col-md-6 col-xl-3">
              <label className="fw-semibold text-uppercase text-muted d-block mb-2" style={{ fontSize: '0.75rem', letterSpacing: '0.5px' }}>Group by</label>
              <select
                value={analyticsGroupBy}
                onChange={(e) => setAnalyticsGroupBy(e.target.value)}
                className="form-select"
              >
                <option value="category">Category</option>
                <option value="month">Month</option>
                <option value="payment">Payment Method</option>
              </select>
            </div>
            <div className="col-12 col-md-6 col-xl-2">
              <label className="fw-semibold text-uppercase text-muted d-block mb-2" style={{ fontSize: '0.75rem', letterSpacing: '0.5px' }}>Transaction type</label>
              <select
                value={transactionType}
                onChange={(e) => setTransactionType(e.target.value)}
                className="form-select"
              >
                <option value="debit">Debits (spend)</option>
                <option value="credit">Credits (income)</option>
                <option value="all">All</option>
              </select>
            </div>
            <div className="col-6 col-md-4 col-xl-2">
              <label className="fw-semibold text-uppercase text-muted d-block mb-2" style={{ fontSize: '0.75rem', letterSpacing: '0.5px' }}>Start date</label>
              <input
                type="date"
                className="form-control"
                value={startDate}
                onChange={(e) => setStartDate && setStartDate(e.target.value)}
              />
            </div>
            <div className="col-6 col-md-4 col-xl-2">
              <label className="fw-semibold text-uppercase text-muted d-block mb-2" style={{ fontSize: '0.75rem', letterSpacing: '0.5px' }}>End date</label>
              <input
                type="date"
                className="form-control"
                value={endDate}
                onChange={(e) => setEndDate && setEndDate(e.target.value)}
              />
            </div>
            <div className="col-12 col-xl-3 d-flex gap-2 analytics-quick-select">
              {quickRanges.map(range => (
                <button
                  type="button"
                  key={range.label}
                  className="btn btn-outline-secondary w-100"
                  onClick={() => handleQuickRange(range.days)}
                >
                  {range.label}
                </button>
              ))}
              <button type="button" className="btn btn-outline-danger" onClick={clearRange}>Clear</button>
            </div>
          </div>
        </div>
      </div>

      <div className="row g-4">
        <div className="col-xl-5">
          <div className="card shadow glass-card h-100">
            <div className="card-body">
              <h5 className="mb-4 fw-bold" style={{ color: '#1e293b' }}>
                <i className="bi bi-pie-chart me-2" style={{ color: '#6366f1' }}></i>
                Distribution ({analyticsGroupBy === 'category' ? 'Category' : analyticsGroupBy === 'month' ? 'Month' : 'Payment Method'})
              </h5>
              <PieChart data={getChartData()} />
            </div>
          </div>
        </div>

        <div className="col-xl-7">
          <div className="card shadow glass-card h-100">
            <div className="card-body" style={{ color: '#1e293b' }}>
              <h5 className="mb-4 fw-bold" style={{ color: '#1e293b' }}>
                <i className="bi bi-lightbulb me-2" style={{ color: '#f59e0b' }}></i>
                Insights & Trends
              </h5>

              <div className="row g-3 mb-4">
                <div className="col-sm-6">
                  <div className="border rounded-4 p-3 h-100">
                    <p className="text-muted text-uppercase mb-2" style={{ fontSize: '0.75rem', fontWeight: '600', letterSpacing: '0.5px' }}>Monthly Average</p>
                    <h4 className="fw-bold mb-2" style={{ fontSize: '1.5rem', color: '#1e293b' }}>₹{metrics.avgPerMonth.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</h4>
                    <p className="text-muted mb-0" style={{ fontSize: '0.85rem' }}>{metrics.highestMonth ? `Peak: ${metrics.highestMonth}` : 'Awaiting data'}</p>
                  </div>
                </div>
                <div className="col-sm-6">
                  <div className="border rounded-4 p-3 h-100">
                    <p className="text-muted text-uppercase mb-2" style={{ fontSize: '0.75rem', fontWeight: '600', letterSpacing: '0.5px' }}>Transactions</p>
                    <h4 className="fw-bold mb-2" style={{ fontSize: '1.5rem', color: '#1e293b' }}>{metrics.transactionCount}</h4>
                    <p className="text-muted mb-0" style={{ fontSize: '0.85rem' }}>Avg ticket: ₹{avgTicketSize.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
                  </div>
                </div>
              </div>

              <div className="row g-4">
                <div className="col-md-6">
                  <h6 className="mb-3 fw-semibold" style={{ color: '#64748b', fontSize: '0.95rem' }}>Top Categories</h6>
                  <ul className="list-unstyled mb-0">
                    {categoryHighlights.slice(0, 3).map(item => (
                      <li key={item.label} className="mb-3">
                        <div className="d-flex justify-content-between align-items-center mb-2">
                          <span style={{ fontSize: '0.9rem', color: '#1e293b' }}>{item.label}</span>
                          <strong style={{ fontSize: '0.95rem', color: '#1e293b' }}>₹{item.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong>
                        </div>
                        <div className="progress" style={{ height: '8px', borderRadius: '4px' }}>
                          <div className="progress-bar" style={{ width: `${(item.amount / metrics.totalSpend) * 100}%` }}></div>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="col-md-6">
                  <h6 className="mb-3 fw-semibold" style={{ color: '#64748b', fontSize: '0.95rem' }}>Top Payment Methods</h6>
                  <ul className="list-unstyled mb-0">
                    {paymentHighlights.slice(0, 3).map(item => (
                      <li key={item.label} className="mb-3">
                        <div className="d-flex justify-content-between align-items-center mb-2">
                          <span style={{ fontSize: '0.9rem', color: '#1e293b' }}>{item.label}</span>
                          <strong style={{ fontSize: '0.95rem', color: '#1e293b' }}>₹{item.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong>
                        </div>
                        <div className="progress" style={{ height: '8px', borderRadius: '4px' }}>
                          <div className="progress-bar bg-success" style={{ width: `${(item.amount / metrics.totalSpend) * 100}%` }}></div>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {growthMetrics.maxIncrease.month && (
                <div className="mt-4">
                  <h6 className="mb-3 fw-semibold" style={{ color: '#64748b' }}>Month-over-Month Changes</h6>
                  <div className="row g-3">
                    <div className="col-sm-6">
                      <div className="border rounded-4 p-3 h-100">
                        <p className="text-muted small mb-1">Largest Increase</p>
                        {formatChange(growthMetrics.maxIncrease.amount, growthMetrics.maxIncrease.percentage)}
                        <p className="small text-muted mb-0">{growthMetrics.maxIncrease.month}</p>
                      </div>
                    </div>
                    <div className="col-sm-6">
                      <div className="border rounded-4 p-3 h-100">
                        <p className="text-muted small mb-1">Largest Decrease</p>
                        {formatChange(growthMetrics.maxDecrease.amount, growthMetrics.maxDecrease.percentage)}
                        <p className="small text-muted mb-0">{growthMetrics.maxDecrease.month}</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="mt-4">
                <h6 className="mb-3 fw-semibold" style={{ color: '#64748b' }}>Spending Patterns</h6>
                <div className="row g-3">
                  <div className="col-sm-6">
                    <div className="border rounded-4 p-3">
                      <p className="text-muted small mb-1">Weekday Avg</p>
                      <h5 className="mb-0">₹{growthMetrics.patterns.avgWeekdaySpend.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</h5>
                    </div>
                  </div>
                  <div className="col-sm-6">
                    <div className="border rounded-4 p-3">
                      <p className="text-muted small mb-1">Weekend Avg</p>
                      <h5 className="mb-0">₹{growthMetrics.patterns.avgWeekendSpend.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</h5>
                    </div>
                  </div>
                </div>
                <div className="mt-3">
                  {Object.entries(growthMetrics.categoryGrowth).slice(0, 3).map(([category, data]) => (
                    <div key={category} className="d-flex justify-content-between align-items-center py-2 border-bottom">
                      <span>{category}</span>
                      <span className={data.avgMonthlyGrowth >= 0 ? 'text-success' : 'text-danger'}>
                        {data.avgMonthlyGrowth >= 0 ? '+' : ''}{data.avgMonthlyGrowth.toFixed(1)}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* NEW: Advanced Insights Section */}
      <div className="row g-4 mt-1">
        <div className="col-lg-4">
          <div className="card shadow glass-card h-100">
            <div className="card-body">
              <h5 className="mb-4 fw-bold" style={{ color: '#1e293b' }}>
                <i className="bi bi-speedometer2 me-2" style={{ color: '#8b5cf6' }}></i>
                Spending Velocity
              </h5>
              <div className="text-center mb-4">
                <div className="display-4 fw-bold" style={{ color: '#6366f1' }}>
                  {spendingVelocity.toFixed(1)}
                </div>
                <p className="text-muted mb-0">transactions per day</p>
              </div>
              <div className="border-top pt-3">
                <div className="d-flex justify-content-between mb-2">
                  <span className="text-muted">Total Transactions</span>
                  <strong>{metrics.transactionCount}</strong>
                </div>
                <div className="d-flex justify-content-between mb-2">
                  <span className="text-muted">Date Range</span>
                  <strong>{dateRange} days</strong>
                </div>
                <div className="d-flex justify-content-between">
                  <span className="text-muted">Avg per Week</span>
                  <strong>{(spendingVelocity * 7).toFixed(1)}</strong>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="col-lg-8">
          <div className="card shadow glass-card h-100">
            <div className="card-body">
              <h5 className="mb-4 fw-bold" style={{ color: '#1e293b' }}>
                <i className="bi bi-calendar-week me-2" style={{ color: '#10b981' }}></i>
                Day of Week Analysis
              </h5>
              <div className="row g-3">
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, idx) => {
                  const dayTransactions = relevantTransactions.filter(tx => {
                    const txDay = new Date(tx.date).getDay();
                    return txDay === (idx + 1) % 7;
                  });
                  const dayTotal = dayTransactions.reduce((sum, tx) => sum + Math.abs(tx.amount), 0);
                  const maxDay = Math.max(...['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((_, i) => {
                    const dt = relevantTransactions.filter(tx => new Date(tx.date).getDay() === (i + 1) % 7);
                    return dt.reduce((sum, tx) => sum + Math.abs(tx.amount), 0);
                  }));
                  const percentage = maxDay > 0 ? (dayTotal / maxDay) * 100 : 0;

                  return (
                    <div key={day} className="col">
                      <div className="text-center">
                        <div className="mb-2" style={{ fontSize: '0.75rem', fontWeight: '600', color: '#64748b' }}>
                          {day}
                        </div>
                        <div
                          className="rounded"
                          style={{
                            height: '80px',
                            background: `linear-gradient(to top, rgba(99, 102, 241, ${percentage / 100}) 0%, rgba(139, 92, 246, ${percentage / 150}) 100%)`,
                            border: '1px solid rgba(99, 102, 241, 0.2)',
                            display: 'flex',
                            alignItems: 'flex-end',
                            justifyContent: 'center',
                            padding: '8px',
                            transition: 'all 0.3s ease',
                            cursor: 'pointer'
                          }}
                          title={`₹${dayTotal.toLocaleString('en-IN')} - ${dayTransactions.length} transactions`}
                        >
                          <span style={{ fontSize: '0.7rem', fontWeight: '700', color: percentage > 50 ? '#fff' : '#6366f1' }}>
                            {dayTransactions.length}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="mt-3 text-center">
                <small className="text-muted">Hover over bars to see transaction details</small>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="row g-4 mt-1">
        <div className="col-lg-7">
          <div className="card shadow glass-card h-100">
            <div className="card-body">
              <h5 className="mb-4 fw-bold" style={{ color: '#1e293b' }}>
                <i className="bi bi-calendar4-week me-2" style={{ color: '#3b82f6' }}></i>
                Monthly Breakdown
              </h5>
              <div className="table-responsive">
                <table className="table align-middle">
                  <thead className="table-light">
                    <tr>
                      <th>Month</th>
                      <th className="text-end">Spend</th>
                      <th style={{ width: '40%' }}>Share</th>
                    </tr>
                  </thead>
                  <tbody>
                    {monthlyBreakdown.slice(0, 6).map(item => (
                      <tr key={item.month}>
                        <td>{item.label}</td>
                        <td className="text-end">₹{item.value.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                        <td>
                          <div className="progress" style={{ height: '6px' }}>
                            <div className="progress-bar bg-info" style={{ width: `${(item.value / metrics.totalSpend) * 100}%` }}></div>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {monthlyBreakdown.length === 0 && (
                      <tr>
                        <td colSpan="3" className="text-center text-muted">No monthly data yet</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
        <div className="col-lg-5">
          <div className="card shadow glass-card h-100">
            <div className="card-body">
              <h5 className="mb-4 fw-bold" style={{ color: '#1e293b' }}>
                <i className="bi bi-activity me-2" style={{ color: '#10b981' }}></i>
                Activity Snapshot
              </h5>
              <ul className="list-unstyled mb-4">
                <li className="mb-2">
                  <strong>Transactions:</strong> {metrics.transactionCount}
                </li>
                <li className="mb-2">
                  <strong>Top Category:</strong> {metrics.topCategory}
                </li>
                <li className="mb-2">
                  <strong>Top Payment:</strong> {metrics.topPayment}
                </li>
              </ul>
              <div className="border rounded-4 p-3 mb-3">
                <p className="text-muted small mb-1">Weekday vs Weekend</p>
                <div className="d-flex justify-content-between">
                  <span>Weekday</span>
                  <strong>₹{growthMetrics.patterns.weekdaySpend?.total?.toLocaleString?.('en-IN', { minimumFractionDigits: 2 }) || '0.00'}</strong>
                </div>
                <div className="d-flex justify-content-between">
                  <span>Weekend</span>
                  <strong>₹{growthMetrics.patterns.weekendSpend?.total?.toLocaleString?.('en-IN', { minimumFractionDigits: 2 }) || '0.00'}</strong>
                </div>
              </div>
              <p className="small text-muted mb-0">Use the filters above to focus on a specific time window or grouping.</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
