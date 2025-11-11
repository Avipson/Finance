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
import AccountsSection from './components/AccountsSection';
import TransactionForm from './components/TransactionForm';
import TransactionsTable from './components/TransactionsTable';
import AnalyticsSection from './components/AnalyticsSection';
import { DEFAULT_CATEGORIES } from './constants';

export default function App() {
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
  const today = new Date().toISOString().slice(0, 10);
  const [view, setView] = useState('overview');
  const [analyticsGroupBy, setAnalyticsGroupBy] = useState('category');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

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

  async function handleDeleteAccount(accountId, accountName) {
    if (window.confirm(`Are you sure you want to delete "${accountName}"?\n\nAll transactions associated with this account will remain but won't be linked to any account.`)) {
      try {
        setLoading(true);
        // Call delete API (we need to add this to api.js)
        const response = await fetch(`http://127.0.0.1:8000/accounts/${accountId}`, {
          method: 'DELETE',
        });
        if (!response.ok) throw new Error('Failed to delete account');
        await refreshData();
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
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
    const amount = parseFloat(amountValue.replace(/^[+-]/, ''));
    
    let finalAmount;
    if (amountValue.startsWith('+')) {
      finalAmount = Math.abs(amount);
      setSelectedTransactionType('CREDIT');
    } else if (amountValue.startsWith('-')) {
      finalAmount = -Math.abs(amount);
      setSelectedTransactionType('DEBIT');
    } else {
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
    <div 
      className="min-vh-100" 
      style={{
        background: 'linear-gradient(-45deg, #e0c3fc, #8ec5fc, #fbc2eb, #a6c1ee)',
        backgroundSize: '400% 400%',
        animation: 'gradientShift 15s ease infinite'
      }}
    >
      <div className="container py-4" style={{ maxWidth: '1400px' }}>
        
        {/* Integrated Header with Navigation */}
        <div className="mb-4 d-flex justify-content-between align-items-center">
          <div className="d-flex align-items-center gap-3">
            <div 
              className="d-flex align-items-center justify-content-center"
              style={{ 
                width: '48px', 
                height: '48px',
                borderRadius: '12px',
                background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
                boxShadow: '0 4px 12px rgba(99, 102, 241, 0.3)'
              }}
            >
              <i className="bi bi-wallet2 fs-4 text-white"></i>
            </div>
            <h3 
              className="mb-0 fw-bold" 
              style={{ 
                background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
                fontSize: '28px',
                letterSpacing: '-0.5px'
              }}
            >
              Finance Tracker
            </h3>
          </div>
          
          <div className="d-flex gap-2">
            <button 
              className={`btn ${view === 'overview' ? 'btn-primary' : 'btn-outline-secondary'}`}
              onClick={() => setView('overview')}
              style={{ borderRadius: '10px', fontWeight: '600' }}
            >
              <i className="bi bi-grid-3x3-gap me-2"></i>
              Overview
            </button>
            <button 
              className={`btn ${view === 'analytics' ? 'btn-primary' : 'btn-outline-secondary'}`}
              onClick={() => setView('analytics')}
              style={{ borderRadius: '10px', fontWeight: '600' }}
            >
              <i className="bi bi-graph-up me-2"></i>
              Analytics
            </button>
          </div>
        </div>

        {error && (
          <div className="alert alert-danger alert-dismissible fade show shadow" role="alert">
            <i className="bi bi-exclamation-triangle-fill me-2"></i>
            {error}
            <button type="button" className="btn-close" onClick={() => setError(null)}></button>
          </div>
        )}
        
        {loading && (
          <div className="alert alert-info shadow" role="alert">
            <div className="d-flex align-items-center">
              <div className="spinner-border spinner-border-sm me-3" role="status"></div>
              <span>Loading...</span>
            </div>
          </div>
        )}

        <main>
          {view === 'overview' && (
            <>
              <AccountsSection 
                accounts={accounts}
                transactions={transactions}
                onCreateAccount={handleCreateAccount}
                onDeleteAccount={handleDeleteAccount}
              />

              <TransactionForm
                accounts={accounts}
                categories={categories}
                paymentMethods={paymentMethods}
                amountValue={amountValue}
                setAmountValue={setAmountValue}
                selectedTransactionType={selectedTransactionType}
                setSelectedTransactionType={setSelectedTransactionType}
                hasExplicitSign={hasExplicitSign}
                setHasExplicitSign={setHasExplicitSign}
                newCategory={newCategory}
                setNewCategory={setNewCategory}
                onSubmit={handleCreateTransaction}
                onAddCategory={handleNewCategory}
                onAddPaymentMethod={handleAddPaymentMethod}
                today={today}
              />

              <TransactionsTable
                transactions={transactions}
                accounts={accounts}
                onDelete={deleteTransactionById}
              />
            </>
          )}

          {view === 'analytics' && (
            <AnalyticsSection
              transactions={transactions}
              paymentMethods={paymentMethods}
              analyticsGroupBy={analyticsGroupBy}
              setAnalyticsGroupBy={setAnalyticsGroupBy}
              startDate={startDate}
              endDate={endDate}
            />
          )}
        </main>
      </div>
    </div>
  );
}
