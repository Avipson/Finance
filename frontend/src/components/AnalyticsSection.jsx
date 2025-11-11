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
  endDate
}) {
  const totalSpend = transactions.filter(t => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0);
  const totalCredit = transactions.filter(t => t.amount > 0).reduce((s, t) => s + t.amount, 0);

  const metrics = computeAnalyticsMetrics(transactions, paymentMethods, { startDate, endDate });
  const growthMetrics = computeGrowthMetrics(transactions, paymentMethods, { startDate, endDate });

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
      if (analyticsGroupBy === 'month') {
        return transactions.filter(t => t.amount < 0).reduce((acc, tx) => {
          const m = new Date(tx.date).toISOString().slice(0,7);
          acc[m] = (acc[m] || 0) + Math.abs(tx.amount);
          return acc;
        }, {});
      }
      if (analyticsGroupBy === 'payment') {
        return transactions.filter(t => t.amount < 0).reduce((acc, tx) => {
          const pm = paymentMethods.find(m => m.id === tx.payment_method_id)?.name || `Method ${tx.payment_method_id}`;
          acc[pm] = (acc[pm] || 0) + Math.abs(tx.amount);
          return acc;
        }, {});
      }
      return transactions.filter(t => t.amount < 0).reduce((acc, tx) => {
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
        {/* Summary Cards */}
        <div className="col-md-6">
          <div className="card shadow-lg border-0 h-100 glass-card">
            <div className="card-body p-4">
              <div className="d-flex align-items-center gap-3 mb-3">
                <div className="p-3 rounded-circle" style={{ background: 'linear-gradient(135deg, #ef4444 0%, #f87171 100%)' }}>
                  <i className="bi bi-arrow-down-circle fs-3 text-white"></i>
                </div>
                <h5 className="mb-0 fw-semibold" style={{ color: '#1e293b' }}>Total Spend</h5>
              </div>
              <h2 className="display-4 fw-bold mb-0" style={{ color: '#ef4444' }}>₹{totalSpend.toLocaleString('en-IN', {minimumFractionDigits:2})}</h2>
            </div>
          </div>
        </div>

        <div className="col-md-6">
          <div className="card shadow-lg border-0 h-100 glass-card">
            <div className="card-body p-4">
              <div className="d-flex align-items-center gap-3 mb-3">
                <div className="p-3 rounded-circle" style={{ background: 'linear-gradient(135deg, #10b981 0%, #34d399 100%)' }}>
                  <i className="bi bi-arrow-up-circle fs-3 text-white"></i>
                </div>
                <h5 className="mb-0 fw-semibold" style={{ color: '#1e293b' }}>Total Credit</h5>
              </div>
              <h2 className="display-4 fw-bold mb-0" style={{ color: '#10b981' }}>₹{totalCredit.toLocaleString('en-IN', {minimumFractionDigits:2})}</h2>
            </div>
          </div>
        </div>
      </div>

      {/* Group By Selector */}
      <div className="card shadow glass-card mb-4">
        <div className="card-body">
          <div className="d-flex align-items-center gap-3">
            <label className="fw-semibold mb-0" style={{ color: '#1e293b' }}>
              <i className="bi bi-funnel me-2" style={{ color: '#6366f1' }}></i>
              Group by:
            </label>
            <select 
              value={analyticsGroupBy} 
              onChange={(e) => setAnalyticsGroupBy(e.target.value)} 
              className="form-select w-auto"
            >
              <option value="category">Category</option>
              <option value="month">Month</option>
              <option value="payment">Payment Method</option>
            </select>
          </div>
        </div>
      </div>

      {/* Charts and Insights */}
      <div className="row g-4">
        <div className="col-lg-6">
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

        <div className="col-lg-6">
          <div className="card shadow glass-card h-100">
            <div className="card-body" style={{ color: '#1e293b' }}>
              <h5 className="mb-4 fw-bold" style={{ color: '#1e293b' }}>
                <i className="bi bi-lightbulb me-2" style={{ color: '#f59e0b' }}></i>
                Insights & Trends
              </h5>

              {/* Summary */}
              <div className="mb-4">
                <h6 className="mb-3 fw-semibold" style={{ color: '#64748b' }}>Summary</h6>
                <ul className="list-unstyled" style={{ color: '#1e293b' }}>
                  <li className="mb-2">
                    <i className="bi bi-cash-stack me-2" style={{ color: '#6366f1' }}></i>
                    <strong>Total Spend:</strong> ₹{metrics.totalSpend.toLocaleString('en-IN', {minimumFractionDigits:2})}
                  </li>
                  <li className="mb-2">
                    <i className="bi bi-calendar-month me-2" style={{ color: '#10b981' }}></i>
                    <strong>Monthly Average:</strong> ₹{metrics.avgPerMonth.toLocaleString('en-IN', {minimumFractionDigits:2})}
                  </li>
                  <li className="mb-2">
                    <i className="bi bi-receipt me-2" style={{ color: '#3b82f6' }}></i>
                    <strong>Transactions:</strong> {metrics.transactionCount}
                  </li>
                </ul>
              </div>

              {/* Top Spends */}
              <div className="mb-4">
                <h6 className="mb-3 fw-semibold" style={{ color: '#64748b' }}>Top Spends</h6>
                <ul className="list-unstyled" style={{ color: '#1e293b' }}>
                  <li className="mb-2">
                    <i className="bi bi-star-fill me-2" style={{ color: '#f59e0b' }}></i>
                    <strong>Top Category:</strong> {metrics.topCategory}
                  </li>
                  <li className="mb-2">
                    <i className="bi bi-credit-card me-2" style={{ color: '#6366f1' }}></i>
                    <strong>Top Payment:</strong> {metrics.topPayment}
                  </li>
                  <li className="mb-2">
                    <i className="bi bi-graph-up me-2" style={{ color: '#10b981' }}></i>
                    <strong>Peak Month:</strong> {metrics.highestMonth}
                  </li>
                </ul>
              </div>

              {/* Month-over-Month Changes */}
              {growthMetrics.maxIncrease.month && (
                <div className="mb-4">
                  <h6 className="mb-3 fw-semibold" style={{ color: '#64748b' }}>Month-over-Month Changes</h6>
                  <ul className="list-unstyled" style={{ color: '#1e293b' }}>
                    <li className="mb-2">
                      <strong>Largest Increase:</strong>{' '}
                      {formatChange(growthMetrics.maxIncrease.amount, growthMetrics.maxIncrease.percentage)}
                      <div className="small ms-4" style={{ color: '#64748b' }}>
                        {growthMetrics.maxIncrease.month}
                      </div>
                    </li>
                    <li className="mb-2">
                      <strong>Largest Decrease:</strong>{' '}
                      {formatChange(growthMetrics.maxDecrease.amount, growthMetrics.maxDecrease.percentage)}
                      <div className="small ms-4" style={{ color: '#64748b' }}>
                        {growthMetrics.maxDecrease.month}
                      </div>
                    </li>
                  </ul>
                </div>
              )}

              {/* Spending Patterns */}
              <div>
                <h6 className="mb-3 fw-semibold" style={{ color: '#64748b' }}>Spending Patterns</h6>
                <ul className="list-unstyled" style={{ color: '#1e293b' }}>
                  <li className="mb-2">
                    <i className="bi bi-calendar-week me-2" style={{ color: '#3b82f6' }}></i>
                    <strong>Weekday Avg:</strong> ₹{growthMetrics.patterns.avgWeekdaySpend.toLocaleString('en-IN', {minimumFractionDigits:2})}
                  </li>
                  <li className="mb-2">
                    <i className="bi bi-calendar-check me-2" style={{ color: '#10b981' }}></i>
                    <strong>Weekend Avg:</strong> ₹{growthMetrics.patterns.avgWeekendSpend.toLocaleString('en-IN', {minimumFractionDigits:2})}
                  </li>
                  {Object.entries(growthMetrics.categoryGrowth).map(([category, data]) => (
                    data.avgMonthlyGrowth !== 0 && (
                      <li key={category} className="mb-2">
                        <i className="bi bi-tag me-2" style={{ color: '#f59e0b' }}></i>
                        <strong>{category}:</strong>{' '}
                        {formatChange(0, data.avgMonthlyGrowth)} /month
                      </li>
                    )
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
