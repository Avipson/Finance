import React, { useState, useEffect } from 'react';
import { PieChart } from './components/PieChart';
import { BudgetChart } from './components/BudgetChart';
import {
  register,
  login,
  listAccounts,
  createAccount,
  listTransactions,
  createTransaction,
  listBudgets,
  createBudget
} from './api';

export default function App() {
  // Auth state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoggedIn, setIsLoggedIn] = useState(!!localStorage.getItem('token'));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Data state
  const [accounts, setAccounts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [budgets, setBudgets] = useState([]);
  
  // Form state
  const [accountName, setAccountName] = useState('');
  const [selectedAccount, setSelectedAccount] = useState(null);
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurringPeriod, setRecurringPeriod] = useState('monthly');

  useEffect(() => {
    if (isLoggedIn) {
      refreshData()
    }
  }, [isLoggedIn])

  async function refreshData() {
    if (!isLoggedIn) return;
    
    setLoading(true);
    setError(null);
    try {
      const ac = await listAccounts()
      setAccounts(ac || [])
      const tx = await listTransactions()
      setTransactions(tx || [])
      const budgets = await listBudgets()
      setBudgets(budgets || [])
      if ((ac || []).length && !selectedAccount) {
        setSelectedAccount((ac || [])[0].id)
      }
    } catch (err) {
      console.error('Error fetching data:', err);
      setError(err.message || 'Failed to load data');
      if (err.message?.includes('Unauthorized')) {
        setIsLoggedIn(false);
        localStorage.removeItem('token');
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister(e) {
    e.preventDefault()
    await register(email, password)
    await login(email, password)
    await refreshData()
  }

  async function handleLogin(e) {
    e.preventDefault()
    await login(email, password)
    await refreshData()
  }

  async function handleCreateAccount(e) {
    e.preventDefault()
    await createAccount(accountName)
    setAccountName('')
    await refreshData()
  }

  async function handleAddTransaction(e) {
    e.preventDefault()
    if (!selectedAccount) return
    await createTransaction({ account_id: selectedAccount, amount: parseFloat(amount), note })
    setAmount('')
    setNote('')
    await refreshData()
  }

  const grouped = transactions.reduce((acc, t) => {
    const k = t.category || 'uncategorized'
    acc[k] = (acc[k] || 0) + (t.amount || 0)
    return acc
  }, {})

  if (loading) {
    return (
      <div className="app">
        <header>
          <h1>Finance Tracker</h1>
        </header>
        <div className="loading">Loading...</div>
      </div>
    );
  }

  return (
    <div className="app">
      <header>
        <h1>Finance Tracker</h1>
        {isLoggedIn && (
          <button onClick={() => {
            localStorage.removeItem('token');
            setIsLoggedIn(false);
          }}>Logout</button>
        )}
      </header>

      {error && (
        <div className="error">
          {error}
        </div>
      )}

      {!isLoggedIn ? (
        <section className="auth">
          <form onSubmit={handleLogin}>
            <input placeholder="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            <input placeholder="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
            <div className="row">
              <button type="submit">Login</button>
              <button onClick={handleRegister} type="button">Register</button>
            </div>
          </form>
        </section>
      ) : (
        <div className="authenticated-content">

      <section className="accounts">
        <h2>Accounts</h2>
        <form onSubmit={handleCreateAccount} className="row">
          <input placeholder="Account name" value={accountName} onChange={(e) => setAccountName(e.target.value)} />
          <button type="submit">Create</button>
        </form>
        <ul>
          {accounts.map(a => (
            <li key={a.id}>
              <label>
                <input type="radio" name="acct" checked={selectedAccount === a.id} onChange={() => setSelectedAccount(a.id)} /> {a.name}
              </label>
            </li>
          ))}
        </ul>
      </section>

      <section className="add-transaction">
        <h2>Add Expense</h2>
        <form onSubmit={handleAddTransaction}>
          <input placeholder="amount" value={amount} onChange={(e) => setAmount(e.target.value)} />
          <input placeholder="note/merchant" value={note} onChange={(e) => setNote(e.target.value)} />
          <button type="submit">Add</button>
        </form>
      </section>

      <section className="transactions">
        <h2>Recent Transactions</h2>
        <table>
          <thead>
            <tr><th>Date</th><th>Account</th><th>Amount</th><th>Category</th><th>Note</th></tr>
          </thead>
          <tbody>
            {transactions.map(t => (
              <tr key={t.id}><td>{new Date(t.date).toLocaleString()}</td><td>{t.account_id}</td><td>{t.amount}</td><td>{t.category}</td><td>{t.note}</td></tr>
            ))}
          </tbody>
        </table>
      </section>

      <aside className="summary">
        <h3>Category Breakdown</h3>
        <ul>
          {Object.entries(grouped).map(([k,v]) => (
            <li key={k}>{k}: {v}</li>
          ))}
        </ul>
      </aside>
    </div>
  )
}
