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
import ErrorBoundary from './components/ErrorBoundary';
import { DEFAULT_CATEGORIES, PAYMENT_METHODS, TRANSACTION_TYPES } from './constants';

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
  const today = new Date().toISOString().slice(0, 10); // YYYY-MM-DD for date inputs
  const [view, setView] = useState('overview'); // 'overview' or 'analytics'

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
    const formData = new FormData(e.target);
    const amount = parseFloat(formData.get('amount'));
    const isDebit = formData.get('transactionType') === 'DEBIT';

    try {
      setLoading(true);
      await createTransaction({
        account_id: parseInt(formData.get('account')),
        amount: isDebit ? -Math.abs(amount) : Math.abs(amount),
        note: formData.get('note'),
        category: formData.get('category'),
        payment_method_id: parseInt(formData.get('paymentMethod')),
        date: formData.get('date')
      });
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

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
              <div style={{ padding: 20, border: '1px solid #ddd', borderRadius: 8 }}>
                <h3>Spending by Category</h3>
                <PieChart data={transactions.filter(t => t.amount < 0).reduce((acc, tx) => { const cat = tx.category || 'Uncategorized'; acc[cat] = (acc[cat] || 0) + Math.abs(tx.amount); return acc; }, {})} />
              </div>
              <div style={{ padding: 20, border: '1px solid #ddd', borderRadius: 8 }}>
                <h3>Quick Metrics</h3>
                <ul>
                  <li>Transactions: {transactions.length}</li>
                  <li>Average Transaction Amount: ₹{(transactions.reduce((s,t)=>s+Math.abs(t.amount),0)/Math.max(transactions.length,1)).toFixed(2)}</li>
                  <li>Top Category: {(() => { const map = transactions.reduce((acc, tx) => { const c = tx.category || 'Uncategorized'; acc[c] = (acc[c]||0) + Math.abs(tx.amount); return acc; }, {}); const entries = Object.entries(map); if (!entries.length) return 'N/A'; entries.sort((a,b)=>b[1]-a[1]); return entries[0][0]; })()}</li>
                </ul>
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
                  <label style={{ display: 'block', marginBottom: '5px' }}>Amount</label>
                  <div style={{ display: 'flex', alignItems: 'center' }}>
                    <span style={{ padding: '8px', backgroundColor: '#f0f0f0', borderRadius: '4px 0 0 4px' }}>₹</span>
                    <input
                      name="amount"
                      type="number"
                      step="0.01"
                      placeholder="Amount"
                      required
                      autoFocus
                      style={{ 
                        padding: '8px',
                        flex: 1,
                        borderRadius: '0 4px 4px 0',
                        border: '1px solid #ccc'
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Transaction Type and Payment Method Row */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '5px' }}>Transaction Type</label>
                  <select 
                    value={selectedTransactionType}
                    onChange={(e) => setSelectedTransactionType(e.target.value)}
                    name="transactionType"
                    style={{ padding: '8px', width: '100%' }}
                    defaultValue="DEBIT"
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