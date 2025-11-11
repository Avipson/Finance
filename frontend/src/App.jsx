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
import Header from './components/Header';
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

  const totalSpend = transactions.filter(t => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0);
  const totalCredit = transactions.filter(t => t.amount > 0).reduce((s, t) => s + t.amount, 0);

  return (
    <div 
      className="min-vh-100" 
      style={{
        background: 'linear-gradient(-45deg, #e0c3fc, #8ec5fc, #fbc2eb, #a6c1ee)',
        backgroundSize: '400% 400%',
        animation: 'gradientShift 15s ease infinite'
      }}
    >
      <div className="container-fluid py-4 px-3 px-md-4">
        
        <Header totalSpend={totalSpend} totalCredit={totalCredit} />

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

        <div className="mb-4">
          <ul className="nav nav-pills nav-fill shadow-sm glass-card" style={{ borderRadius: '12px', padding: '8px' }}>
            <li className="nav-item">
              <button 
                className={`nav-link ${view === 'overview' ? 'active' : ''}`}
                onClick={() => setView('overview')}
                style={{ borderRadius: '8px', fontWeight: '600' }}
              >
                <i className="bi bi-grid-3x3-gap me-2"></i>
                Overview
              </button>
            </li>
            <li className="nav-item">
              <button 
                className={`nav-link ${view === 'analytics' ? 'active' : ''}`}
                onClick={() => setView('analytics')}
                style={{ borderRadius: '8px', fontWeight: '600' }}
              >
                <i className="bi bi-graph-up me-2"></i>
                Analytics
              </button>
            </li>
          </ul>
        </div>

        <main>
          {view === 'overview' && (
            <>
              <AccountsSection 
                accounts={accounts}
                transactions={transactions}
                onCreateAccount={handleCreateAccount}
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
