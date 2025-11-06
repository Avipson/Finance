import React, { useState, useEffect } from 'react';
import {
  listAccounts,
  createAccount,
  listTransactions,
  createTransaction,
  listPaymentMethods,
  createPaymentMethod,
  getCategories
} from './api';
import { DEFAULT_CATEGORIES, PAYMENT_METHODS, TRANSACTION_TYPES } from './constants';

export default function App() {
  const [error, setError] = useState(null);
  const [accounts, setAccounts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [loading, setLoading] = useState(false);
  const [newCategory, setNewCategory] = useState('');
  const [selectedTransactionType, setSelectedTransactionType] = useState('DEBIT');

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
      setAccounts(accountsData || []);
      setTransactions(transactionsData || []);
      setPaymentMethods(paymentMethodsData || []);
      setCategories(categoriesData || DEFAULT_CATEGORIES);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleAddPaymentMethod(e) {
    e.preventDefault();
    try {
      setLoading(true);
      const formData = new FormData(e.target);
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

  function handleNewCategory(e) {
    e.preventDefault();
    if (newCategory && !categories.includes(newCategory)) {
      setCategories([...categories, newCategory]);
      setNewCategory('');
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

  async function handleCreateTransaction(e) {
    e.preventDefault();
    const formData = new FormData(e.target);
    try {
      setLoading(true);
      let amount = parseFloat(formData.get('amount'));
      // Always make amount negative for DEBIT (default)
      amount = -Math.abs(amount);
      
      const note = formData.get('note');
      await createTransaction({
        account_id: parseInt(formData.get('account')),
        amount: amount,
        transaction_type: selectedTransactionType,
        payment_method_id: parseInt(formData.get('paymentMethod')),
        category: formData.get('category'),
        note: note || null  // Set to null if empty
      });
      e.target.reset();
      // Focus back on the amount input for quick entry
      const amountInput = e.target.querySelector('input[name="amount"]');
      if (amountInput) amountInput.focus();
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
            {accounts.map(account => (
              <div key={account.id} style={{ 
                padding: '15px',
                border: '1px solid #ddd',
                borderRadius: '4px',
                backgroundColor: '#f9f9f9'
              }}>
                <h3>{account.name}</h3>
                <p style={{ 
                  color: (account.balance || 0) >= 0 ? 'green' : 'red',
                  fontSize: '1.2em'
                }}>
                  Balance: ₹{Math.abs(account.balance || 0).toLocaleString('en-IN', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2
                  })}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section style={{ marginBottom: '40px' }}>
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
        </section>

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
                    <td style={{ padding: '10px', borderBottom: '1px solid #ddd' }}>
                      ${tx.amount.toFixed(2)}
                    </td>
                    <td style={{ padding: '10px', borderBottom: '1px solid #ddd' }}>
                      {tx.note}
                    </td>
                    <td style={{ padding: '10px', borderBottom: '1px solid #ddd' }}>
                      {tx.category || 'Uncategorized'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );

  return (
    <div className="app">
      <header>
        <h1>Finance Tracker</h1>
      </header>

      {error && <div className="error" style={{ color: 'red', padding: '10px' }}>{error}</div>}
      {loading && <div className="loading" style={{ padding: '10px' }}>Loading...</div>}

      <main style={{ padding: '20px' }}>
        <div className="dashboard">
          <section className="accounts" style={{ marginBottom: '30px' }}>
            <h2>Accounts</h2>
            <form onSubmit={async (e) => {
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
            }} style={{ marginBottom: '20px' }}>
              <input 
                name="accountName" 
                placeholder="New account name" 
                required 
                style={{ padding: '8px', marginRight: '10px' }}
              />
              <button type="submit" style={{ padding: '8px 16px' }}>Create Account</button>
            </form>
            <ul className="account-list" style={{ listStyle: 'none', padding: 0 }}>
              {accounts.map(account => (
                <li key={account.id} style={{ padding: '10px', border: '1px solid #ddd', marginBottom: '5px' }}>
                  {account.name} - Balance: ${account.balance?.toFixed(2) || '0.00'}
                </li>
              ))}
            </ul>
          </section>

          <section className="transactions" style={{ marginBottom: '30px' }}>
            <h2>Recent Transactions</h2>
            <form onSubmit={async (e) => {
              e.preventDefault();
              const formData = new FormData(e.target);
              try {
                setLoading(true);
                await createTransaction({
                  account_id: parseInt(formData.get('account')),
                  amount: parseFloat(formData.get('amount')),
                  note: formData.get('note')
                });
                e.target.reset();
                await refreshData();
              } catch (err) {
                setError(err.message);
              } finally {
                setLoading(false);
              }
            }} style={{ marginBottom: '20px' }}>
              <select 
                name="account" 
                required 
                style={{ padding: '8px', marginRight: '10px' }}
              >
                <option value="">Select Account</option>
                {accounts.map(account => (
                  <option key={account.id} value={account.id}>{account.name}</option>
                ))}
              </select>
              <input 
                name="amount" 
                type="number" 
                step="0.01" 
                placeholder="Amount" 
                required 
                style={{ padding: '8px', marginRight: '10px' }}
              />
              <input 
                name="note" 
                placeholder="Description" 
                required 
                style={{ padding: '8px', marginRight: '10px' }}
              />
              <button type="submit" style={{ padding: '8px 16px' }}>Add Transaction</button>
            </form>
            
            <table className="transaction-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th style={{ padding: '10px', borderBottom: '2px solid #ddd', textAlign: 'left' }}>Date</th>
                  <th style={{ padding: '10px', borderBottom: '2px solid #ddd', textAlign: 'left' }}>Account</th>
                  <th style={{ padding: '10px', borderBottom: '2px solid #ddd', textAlign: 'left' }}>Amount</th>
                  <th style={{ padding: '10px', borderBottom: '2px solid #ddd', textAlign: 'left' }}>Description</th>
                  <th style={{ padding: '10px', borderBottom: '2px solid #ddd', textAlign: 'left' }}>Category</th>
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
                    <td style={{ padding: '10px', borderBottom: '1px solid #ddd' }}>
                      ${tx.amount.toFixed(2)}
                    </td>
                    <td style={{ padding: '10px', borderBottom: '1px solid #ddd' }}>
                      {tx.note}
                    </td>
                    <td style={{ padding: '10px', borderBottom: '1px solid #ddd' }}>
                      {tx.category || 'Uncategorized'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          {transactions.length > 0 && (
            <section className="analytics">
              <h2>Spending by Category</h2>
              <PieChart data={transactions.reduce((acc, tx) => {
                const cat = tx.category || 'Uncategorized';
                acc[cat] = (acc[cat] || 0) + tx.amount;
                return acc;
              }, {})} />
            </section>
          )}
        </div>
      </main>
    </div>
  );
}