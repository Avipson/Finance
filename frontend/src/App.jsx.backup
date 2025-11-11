import React, { useState, useEffect } from 'react';
import {
  listAccounts,
  createAccount,
  listTransactions,
  createTransaction,
  deleteTransaction,
  listPaymentMethods,
  createPaymentMethod,
  getCategories
} from './api';
import PieChart from './components/PieChart';
import BarChart from './components/BarChart';
import ErrorBoundary from './components/ErrorBoundary';
import { DEFAULT_CATEGORIES, PAYMENT_METHODS, TRANSACTION_TYPES } from './constants';
import { aggregateTransactionsByGroup, computeAnalyticsMetrics, downloadCSV } from './utils/analytics';
import { computeGrowthMetrics } from './utils/analytics-growth';

export default function App() {
  console.log('App component rendering');

  const [error, setError] = useState(null);
  const [accounts, setAccounts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [loading, setLoading] = useState(false);
  const [newCategory, setNewCategory] = useState('');
  const [selectedTransactionType, setSelectedTransactionType] = useState('DEBIT');
  const [hasExplicitSign, setHasExplicitSign] = useState(false);
  const [amountValue, setAmountValue] = useState('');
  const today = new Date().toISOString().slice(0, 10); // YYYY-MM-DD for date inputs
  const [view, setView] = useState('overview'); // 'overview' or 'analytics'
  const [analyticsGroupBy, setAnalyticsGroupBy] = useState('category'); // 'category' | 'month' | 'payment'
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [topN, setTopN] = useState(5);
  const [chartType, setChartType] = useState('pie'); // 'pie' or 'bar'

  console.log('Current state:', { error, accounts, transactions, loading, view });

  useEffect(() => {
    refreshData();
  }, []);

  async function refreshData() {
    try {
      setLoading(true);
      const [accountsData, transactionsData, paymentMethodsData, categoriesData] = await Promise.all([
        listAccounts(),
        listTransactions(),
        listPaymentMethods(),
        getCategories()
      ]);
      setAccounts(accountsData);
      setTransactions(transactionsData);
      setPaymentMethods(paymentMethodsData);
      if (categoriesData?.length > 0) {
        setCategories(categoriesData);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function deleteTransactionById(id) {
    try {
      setLoading(true);
      await deleteTransaction(id);
      await refreshData();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateAccount(e) {
    e.preventDefault();
    const name = e.target.accountName.value;
    try {
      setLoading(true);
      await createAccount(name);
      e.target.accountName.value = '';
      await refreshData();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleNewCategory(e) {
    e.preventDefault();
    if (!newCategory) return;
    
    const updatedCategories = [...categories, newCategory];
    setCategories(updatedCategories);
    setNewCategory('');
  }

  async function handleCreateTransaction(e) {
    e.preventDefault();
    const amount = parseFloat(amountValue.replace(/^[+-]/, '')); // Remove sign for parsing
    
    // Determine transaction type based on explicit sign or selected type
    let finalAmount;
    if (amountValue.startsWith('+')) {
      finalAmount = Math.abs(amount); // Credit: positive amount
      setSelectedTransactionType('CREDIT');
    } else if (amountValue.startsWith('-')) {
      finalAmount = -Math.abs(amount); // Debit: negative amount
      setSelectedTransactionType('DEBIT');
    } else {
      // No sign: use transaction type dropdown
      finalAmount = selectedTransactionType === 'DEBIT' ? -Math.abs(amount) : Math.abs(amount);
    }

    try {
      setLoading(true);
      const formData = new FormData(e.target);
      await createTransaction({
        account_id: parseInt(formData.get('account')),
        amount: finalAmount,
        note: formData.get('note'),
        category: formData.get('category'),
        payment_method_id: parseInt(formData.get('paymentMethod')),
        date: formData.get('date')
      });
      setAmountValue('');
      e.target.reset();
      await refreshData();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleAddPaymentMethod(e) {
    e.preventDefault();
    const formData = new FormData(e.target);
    
    try {
      setLoading(true);
      await createPaymentMethod({
        method_type: formData.get('methodType'),
        name: formData.get('methodName'),
        details: formData.get('methodDetails'),
        is_default: formData.get('isDefault') === 'true'
      });
      e.target.reset();
      await refreshData();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="app" style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto' }}>
      <header>
        <h1>Finance Tracker</h1>
      </header>

      {error && <div style={{ color: 'red', padding: '10px', marginBottom: '20px' }}>{error}</div>}
      {loading && <div style={{ padding: '10px', marginBottom: '20px' }}>Loading...</div>}

      <main>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button onClick={() => setView('overview')} style={{ padding: '8px 12px', background: view === 'overview' ? '#6c5ce7' : '#eee', color: view === 'overview' ? 'white' : 'black', border: 'none', borderRadius: 6 }}>Overview</button>
            <button onClick={() => setView('analytics')} style={{ padding: '8px 12px', background: view === 'analytics' ? '#6c5ce7' : '#eee', color: view === 'analytics' ? 'white' : 'black', border: 'none', borderRadius: 6 }}>Analytics</button>
          </div>
          <div>
            {/* Overall totals */}
            <strong style={{ marginRight: 12 }}>Total Spend: </strong>
            <span style={{ color: 'red', marginRight: 20 }}>₹{transactions.filter(t => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0).toLocaleString('en-IN', {minimumFractionDigits:2, maximumFractionDigits:2})}</span>
            <strong style={{ marginRight: 12 }}>Total Credit: </strong>
            <span style={{ color: 'green' }}>₹{transactions.filter(t => t.amount > 0).reduce((s, t) => s + t.amount, 0).toLocaleString('en-IN', {minimumFractionDigits:2, maximumFractionDigits:2})}</span>
          </div>
        </div>

        

        {view === 'analytics' && (
          <section style={{ marginBottom: '40px' }}>
            <h2>Analytics & Metrics</h2>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px' }}>
              <div style={{ padding: 20, border: '1px solid #ddd', borderRadius: 8 }}>
                <h3>Total Spend</h3>
                <div style={{ fontSize: 22, color: 'red' }}>₹{transactions.filter(t => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0).toLocaleString('en-IN', {minimumFractionDigits:2, maximumFractionDigits:2})}</div>
              </div>
              <div style={{ padding: 20, border: '1px solid #ddd', borderRadius: 8 }}>
                <h3>Total Credit</h3>
                <div style={{ fontSize: 22, color: 'green' }}>₹{transactions.filter(t => t.amount > 0).reduce((s, t) => s + t.amount, 0).toLocaleString('en-IN', {minimumFractionDigits:2, maximumFractionDigits:2})}</div>
              </div>
            </div>

              {/* Controls to switch grouping */}
              <div style={{ marginBottom: 16 }}>
                <label style={{ marginRight: 8 }}>Group by:</label>
                <select value={analyticsGroupBy} onChange={(e) => setAnalyticsGroupBy(e.target.value)} style={{ padding: '6px' }}>
                  <option value="category">Category</option>
                  <option value="month">Month</option>
                  <option value="payment">Payment Method</option>
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                <div style={{ padding: 20, border: '1px solid #ddd', borderRadius: 8 }}>
                  <h3>Distribution ({analyticsGroupBy === 'category' ? 'Category' : analyticsGroupBy === 'month' ? 'Month' : 'Payment Method'})</h3>
                  {/* compute aggregated data based on selection */}
                  <PieChart data={(() => {
                    try {
                      if (analyticsGroupBy === 'month') {
                        return transactions.filter(t => t.amount < 0).reduce((acc, tx) => {
                          const m = new Date(tx.date).toISOString().slice(0,7); // YYYY-MM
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
                      // default: category
                      return transactions.filter(t => t.amount < 0).reduce((acc, tx) => { const cat = tx.category || 'Uncategorized'; acc[cat] = (acc[cat] || 0) + Math.abs(tx.amount); return acc; }, {});
                    } catch (err) {
                      console.error('Error aggregating analytics data:', err);
                      return {};
                    }
                  })()} />
                </div>

                <div style={{ padding: 20, border: '1px solid #ddd', borderRadius: 8 }}>
                  <h3>Insights & Trends</h3>
                  {(() => {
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

                    return (
                      <div>
                        <div style={{ marginBottom: 24 }}>
                          <h4 style={{ marginBottom: 12, color: '#475569' }}>Summary</h4>
                          <ul style={{ listStyleType: 'none', padding: 0, margin: 0 }}>
                            <li style={{ marginBottom: 8 }}>
                              <strong>Total Spend:</strong> ₹{metrics.totalSpend.toLocaleString('en-IN', {minimumFractionDigits:2})}
                            </li>
                            <li style={{ marginBottom: 8 }}>
                              <strong>Monthly Average:</strong> ₹{metrics.avgPerMonth.toLocaleString('en-IN', {minimumFractionDigits:2})}
                            </li>
                            <li style={{ marginBottom: 8 }}>
                              <strong>Transactions:</strong> {metrics.transactionCount}
                            </li>
                          </ul>
                        </div>

                        <div style={{ marginBottom: 24 }}>
                          <h4 style={{ marginBottom: 12, color: '#475569' }}>Top Spends</h4>
                          <ul style={{ listStyleType: 'none', padding: 0, margin: 0 }}>
                            <li style={{ marginBottom: 8 }}>
                              <strong>Top Category:</strong> {metrics.topCategory}
                            </li>
                            <li style={{ marginBottom: 8 }}>
                              <strong>Top Payment:</strong> {metrics.topPayment}
                            </li>
                            <li style={{ marginBottom: 8 }}>
                              <strong>Peak Month:</strong> {metrics.highestMonth}
                            </li>
                          </ul>
                        </div>

                        {growthMetrics.maxIncrease.month && (
                          <div style={{ marginBottom: 24 }}>
                            <h4 style={{ marginBottom: 12, color: '#475569' }}>Month-over-Month Changes</h4>
                            <ul style={{ listStyleType: 'none', padding: 0, margin: 0 }}>
                              <li style={{ marginBottom: 8 }}>
                                <strong>Largest Increase:</strong>{' '}
                                {formatChange(growthMetrics.maxIncrease.amount, growthMetrics.maxIncrease.percentage)}
                                <div style={{ fontSize: '0.9em', color: '#64748b', marginLeft: 20 }}>
                                  {growthMetrics.maxIncrease.month}
                                </div>
                              </li>
                              <li style={{ marginBottom: 8 }}>
                                <strong>Largest Decrease:</strong>{' '}
                                {formatChange(growthMetrics.maxDecrease.amount, growthMetrics.maxDecrease.percentage)}
                                <div style={{ fontSize: '0.9em', color: '#64748b', marginLeft: 20 }}>
                                  {growthMetrics.maxDecrease.month}
                                </div>
                              </li>
                            </ul>
                          </div>
                        )}

                        <div>
                          <h4 style={{ marginBottom: 12, color: '#475569' }}>Spending Patterns</h4>
                          <ul style={{ listStyleType: 'none', padding: 0, margin: 0 }}>
                            <li style={{ marginBottom: 8 }}>
                              <strong>Weekday Avg:</strong> ₹{growthMetrics.patterns.avgWeekdaySpend.toLocaleString('en-IN', {minimumFractionDigits:2})}
                            </li>
                            <li style={{ marginBottom: 8 }}>
                              <strong>Weekend Avg:</strong> ₹{growthMetrics.patterns.avgWeekendSpend.toLocaleString('en-IN', {minimumFractionDigits:2})}
                            </li>
                            {Object.entries(growthMetrics.categoryGrowth).map(([category, data]) => (
                              data.avgMonthlyGrowth !== 0 && (
                                <li key={category} style={{ marginBottom: 8 }}>
                                  <strong>{category}:</strong>{' '}
                                  {formatChange(0, data.avgMonthlyGrowth)} /month
                                </li>
                              )
                            ))}
                          </ul>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>
          </section>
        )}

        {/* Add Transaction and Recent Transactions sections are only for overview */}
        {view === 'overview' && (
          <div>
            <section style={{ marginBottom: '40px' }}>
              <h2>Accounts</h2>
              <form onSubmit={handleCreateAccount} style={{ marginBottom: '20px' }}>
                <input
                  name="accountName"
                  placeholder="New account name"
                  required
                  style={{ padding: '8px', marginRight: '10px' }}
                />
                <button type="submit" style={{ padding: '8px 16px' }}>Create Account</button>
              </form>
              <div style={{ display: 'grid', gap: '10px', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))' }}>
                {accounts.map(account => {
                  const accTx = transactions.filter(t => t.account_id === account.id);
                  const totalSpend = accTx.filter(t => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0);
                  const totalCredit = accTx.filter(t => t.amount > 0).reduce((s, t) => s + t.amount, 0);
                  return (
                    <div key={account.id} style={{ 
                      padding: '15px',
                      border: '1px solid #ddd',
                      borderRadius: '4px',
                      backgroundColor: '#f9f9f9'
                    }}>
                      <h3>{account.name}</h3>
                      <p style={{ color: 'red', margin: 0 }}>Total Spend: ₹{totalSpend.toLocaleString('en-IN', {minimumFractionDigits:2, maximumFractionDigits:2})}</p>
                      <p style={{ color: 'green', margin: 0 }}>Total Credit: ₹{totalCredit.toLocaleString('en-IN', {minimumFractionDigits:2, maximumFractionDigits:2})}</p>
                    </div>
                  );
                })}
              </div>
            </section>
            
            <h2>Add Transaction</h2>
          <div style={{ display: 'flex', gap: '20px', marginBottom: '30px' }}>
            <form onSubmit={handleAddPaymentMethod} style={{ 
              flex: '1',
              padding: '20px',
              border: '1px solid #ddd',
              borderRadius: '4px'
            }}>
              <h3>Add Payment Method</h3>
              <div style={{ display: 'grid', gap: '10px' }}>
                <select name="methodType" required style={{ padding: '8px' }}>
                  {Object.entries(PAYMENT_METHODS).map(([key, label]) => (
                    <option key={key} value={key}>{label}</option>
                  ))}
                </select>
                <input
                  name="methodName"
                  placeholder="Name (e.g., HDFC Credit Card)"
                  required
                  style={{ padding: '8px' }}
                />
                <input
                  name="methodDetails"
                  placeholder="Additional Details"
                  style={{ padding: '8px' }}
                />
                <label style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <input type="checkbox" name="isDefault" value="true" />
                  Set as default for this method type
                </label>
                <button type="submit" style={{ padding: '8px 16px' }}>Add Payment Method</button>
              </div>
            </form>

            <form onSubmit={handleNewCategory} style={{ 
              flex: '1',
              padding: '20px',
              border: '1px solid #ddd',
              borderRadius: '4px'
            }}>
              <h3>Add Custom Category</h3>
              <div style={{ display: 'flex', gap: '10px' }}>
                <input
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  placeholder="New Category"
                  style={{ padding: '8px', flex: 1 }}
                />
                <button type="submit" style={{ padding: '8px 16px' }}>Add</button>
              </div>
            </form>
          </div>

          <form onSubmit={handleCreateTransaction} style={{ 
            display: 'grid',
            gap: '10px',
            maxWidth: '600px',
            marginBottom: '20px'
          }}>
            <div style={{ display: 'grid', gap: '15px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                {/* Account and Amount Row */}
                <div>
                  <label style={{ display: 'block', marginBottom: '5px' }}>Account</label>
                  <select 
                    name="account" 
                    required 
                    defaultValue={accounts.length > 0 ? accounts[0].id : ''}
                    style={{ padding: '8px', width: '100%' }}
                  >
                    {accounts.map(account => (
                      <option key={account.id} value={account.id}>{account.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', marginBottom: '5px' }}>
                    Amount
                    <span style={{ fontSize: '0.8em', color: '#64748b', marginLeft: '8px' }}>
                      (Use +/- for credit/debit)
                    </span>
                  </label>
                  <div style={{ display: 'flex', alignItems: 'center' }}>
                    <span style={{ padding: '8px', backgroundColor: '#f0f0f0', borderRadius: '4px 0 0 4px' }}>₹</span>
                    <input
                      name="amount"
                      type="text"
                      pattern="[+-]?[0-9]*\.?[0-9]+"
                      placeholder="Enter amount (e.g., -2000 or +1500)"
                      required
                      autoFocus
                      value={amountValue}
                      onChange={(e) => {
                        const val = e.target.value.trim();
                        setAmountValue(val);
                        // Handle sign changes and transaction type
                        if (val.startsWith('+')) {
                          setSelectedTransactionType('CREDIT');
                          setHasExplicitSign(true);
                        } else if (val.startsWith('-')) {
                          setSelectedTransactionType('DEBIT');
                          setHasExplicitSign(true);
                        } else if (val !== '') {
                          setSelectedTransactionType('DEBIT'); // Default to debit for values without signs
                          setHasExplicitSign(false);
                        }
                      }}
                      style={{ 
                        padding: '8px',
                        flex: 1,
                        borderRadius: '0 4px 4px 0',
                        border: '1px solid #ccc',
                        backgroundColor: amountValue.startsWith('+') ? '#f0fdf4' : 
                                      amountValue.startsWith('-') ? '#fef2f2' : 
                                      '#fff'
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Transaction Type and Payment Method Row */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '5px' }}>
                    Transaction Type
                    <span style={{ fontSize: '0.8em', color: '#64748b', marginLeft: '8px' }}>
                      (Auto-updates with +/-)</span>
                  </label>
                  <select 
                    value={selectedTransactionType}
                    onChange={(e) => setSelectedTransactionType(e.target.value)}
                    name="transactionType"
                    style={{ 
                      padding: '8px', 
                      width: '100%',
                      backgroundColor: selectedTransactionType === 'CREDIT' ? '#dcfce7' : '#fee2e2',
                      color: selectedTransactionType === 'CREDIT' ? '#166534' : '#991b1b',
                      border: `1px solid ${selectedTransactionType === 'CREDIT' ? '#bbf7d0' : '#fecaca'}`,
                      opacity: hasExplicitSign ? 0.7 : 1,
                      cursor: hasExplicitSign ? 'not-allowed' : 'pointer'
                    }}
                    disabled={hasExplicitSign}
                  >
                    {Object.entries(TRANSACTION_TYPES).map(([key, label]) => (
                      <option key={key} value={key}>{label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', marginBottom: '5px' }}>Payment Method</label>
                  <select
                    name="paymentMethod"
                    style={{ padding: '8px', width: '100%' }}
                    defaultValue={paymentMethods.length > 0 ? 
                      (paymentMethods.find(m => m.is_default)?.id || paymentMethods[0].id) : 
                      ''}
                  >
                    {paymentMethods.map(method => (
                      <option key={method.id} value={method.id}>
                        {method.name} ({PAYMENT_METHODS[method.method_type]})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

                {/* Date Row (full width) */}
                <div>
                  <label style={{ display: 'block', marginBottom: '5px' }}>Date</label>
                  <input
                    name="date"
                    type="date"
                    defaultValue={today}
                    style={{ padding: '8px', width: '200px' }}
                  />
                </div>

              {/* Category and Description Row */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '5px' }}>Category</label>
                  <select
                    name="category"
                    style={{ padding: '8px', width: '100%' }}
                    defaultValue={categories.length > 0 ? categories[0] : 'Other'}
                  >
                    {categories.map(category => (
                      <option key={category} value={category}>{category}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', marginBottom: '5px' }}>Description (Optional)</label>
                  <input
                    name="note"
                    placeholder="Enter description"
                    style={{ padding: '8px', width: '100%' }}
                  />
                </div>
              </div>

              <button 
                type="submit" 
                style={{ 
                  padding: '12px', 
                  backgroundColor: '#6c5ce7', 
                  color: 'white', 
                  border: 'none', 
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontSize: '16px',
                  marginTop: '10px'
                }}
              >
                Add Transaction
              </button>
            </div>
          </form>

        <section>
          <h2>Recent Transactions</h2>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th style={{ padding: '10px', textAlign: 'left', borderBottom: '2px solid #ddd' }}>Date</th>
                  <th style={{ padding: '10px', textAlign: 'left', borderBottom: '2px solid #ddd' }}>Account</th>
                  <th style={{ padding: '10px', textAlign: 'left', borderBottom: '2px solid #ddd' }}>Amount</th>
                  <th style={{ padding: '10px', textAlign: 'left', borderBottom: '2px solid #ddd' }}>Description</th>
                  <th style={{ padding: '10px', textAlign: 'left', borderBottom: '2px solid #ddd' }}>Category</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map(tx => (
                  <tr key={tx.id}>
                      <td style={{ padding: '10px', borderBottom: '1px solid #ddd' }}>
                        {new Date(tx.date).toLocaleDateString()}
                      </td>
                      <td style={{ padding: '10px', borderBottom: '1px solid #ddd' }}>
                        {accounts.find(a => a.id === tx.account_id)?.name}
                      </td>
                      <td style={{ padding: '10px', borderBottom: '1px solid #ddd', color: tx.amount >= 0 ? 'green' : 'red' }}>
                        ₹{Math.abs(tx.amount).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td style={{ padding: '10px', borderBottom: '1px solid #ddd' }}>
                        {tx.note || '-'}
                      </td>
                      <td style={{ padding: '10px', borderBottom: '1px solid #ddd' }}>
                        {tx.category || 'Uncategorized'}
                      </td>
                      <td style={{ padding: '10px', borderBottom: '1px solid #ddd' }}>
                        <button onClick={() => deleteTransactionById(tx.id)} style={{ padding: '6px 10px', background: '#ff6b6b', color: 'white', border: 'none', borderRadius: '4px' }}>Delete</button>
                      </td>
                    </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
          </div>) }
      </main>
    </div>
  );
}