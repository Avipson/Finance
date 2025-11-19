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
    { label: '30D', days: 30 },
    { label: '90D', days: 90 },
    { label: '180D', days: 180 }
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
      <span style={{ color }}>
        {symbol} ₹{Math.abs(change).toLocaleString('en-IN', {minimumFractionDigits:2})} ({Math.abs(percentage).toFixed(1)}%)
      </span>
    );
  };

  const getChartData = () => {
    try {
      const dataset = relevantTransactions;
      if (analyticsGroupBy === 'month') {
        return dataset.filter(t => t.amount < 0).reduce((acc, tx) => {
          const m = new Date(tx.date).toISOString().slice(0,7);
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
                      {card.label.includes('Transactions') ? card.value : `₹${Math.abs(card.value).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`}
                    </h3>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="card shadow glass-card mb-4">
        <div className="card-body">
          <div className="row g-3 align-items-end">
            <div className="col-12 col-md-6 col-xl-3">
              <label className="fw-semibold text-uppercase small text-muted">Group by</label>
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
              <label className="fw-semibold text-uppercase small text-muted">Transaction type</label>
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
              <label className="fw-semibold text-uppercase small text-muted">Start date</label>
              <input
                type="date"
                className="form-control"
                value={startDate}
                onChange={(e) => setStartDate && setStartDate(e.target.value)}
              />
            </div>
            <div className="col-6 col-md-4 col-xl-2">
              <label className="fw-semibold text-uppercase small text-muted">End date</label>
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
                    <p className="text-muted text-uppercase small mb-2">Monthly Average</p>
                    <h4 className="fw-bold mb-1">₹{metrics.avgPerMonth.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</h4>
                    <p className="small text-muted mb-0">{metrics.highestMonth ? `Peak: ${metrics.highestMonth}` : 'Awaiting data'}</p>
                  </div>
                </div>
                <div className="col-sm-6">
                  <div className="border rounded-4 p-3 h-100">
                    <p className="text-muted text-uppercase small mb-2">Transactions</p>
                    <h4 className="fw-bold mb-1">{metrics.transactionCount}</h4>
                    <p className="small text-muted mb-0">Avg ticket: ₹{avgTicketSize.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
                  </div>
                </div>
              </div>

              <div className="row g-4">
                <div className="col-md-6">
                  <h6 className="mb-3 fw-semibold" style={{ color: '#64748b' }}>Top Categories</h6>
                  <ul className="list-unstyled mb-0">
                    {categoryHighlights.slice(0, 3).map(item => (
                      <li key={item.label} className="mb-3">
                        <div className="d-flex justify-content-between">
                          <span>{item.label}</span>
                          <strong>₹{item.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong>
                        </div>
                        <div className="progress" style={{ height: '6px' }}>
                          <div className="progress-bar" style={{ width: `${(item.amount / metrics.totalSpend) * 100}%` }}></div>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="col-md-6">
                  <h6 className="mb-3 fw-semibold" style={{ color: '#64748b' }}>Top Payment Methods</h6>
                  <ul className="list-unstyled mb-0">
                    {paymentHighlights.slice(0, 3).map(item => (
                      <li key={item.label} className="mb-3">
                        <div className="d-flex justify-content-between">
                          <span>{item.label}</span>
                          <strong>₹{item.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong>
                        </div>
                        <div className="progress" style={{ height: '6px' }}>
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
