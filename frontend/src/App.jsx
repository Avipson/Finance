import React, { useState, useEffect } from 'react';
import {
  listAccounts,
  createAccount,
  listTransactions,
  createTransaction
} from './api';

export default function App() {
  const [error, setError] = useState(null);
  const [accounts, setAccounts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    refreshData();
  }, []);

  async function refreshData() {
    try {
      setLoading(true);
      const accountsData = await listAccounts();
      setAccounts(accountsData || []);
      const transactionsData = await listTransactions();
      setTransactions(transactionsData || []);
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

  async function handleCreateTransaction(e) {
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
                <p>Balance: ${account.balance?.toFixed(2) || '0.00'}</p>
              </div>
            ))}
          </div>
        </section>

        <section style={{ marginBottom: '40px' }}>
          <h2>Add Transaction</h2>
          <form onSubmit={handleCreateTransaction} style={{ 
            display: 'grid',
            gap: '10px',
            maxWidth: '600px',
            marginBottom: '20px'
          }}>
            <select 
              name="account" 
              required 
              style={{ padding: '8px' }}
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
              style={{ padding: '8px' }}
            />
            <input
              name="note"
              placeholder="Description"
              required
              style={{ padding: '8px' }}
            />
            <button type="submit" style={{ padding: '8px 16px' }}>Add Transaction</button>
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