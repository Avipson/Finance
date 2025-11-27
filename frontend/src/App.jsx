import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  listAccounts,
  createAccount,
  listTransactions,
  createTransaction,
  deleteTransaction,
  listPaymentMethods,
  createPaymentMethod,
  updatePaymentMethod,
  deletePaymentMethodApi,
  getCategories,
  setAuthToken,
  deleteAccountApi
} from './api';
import AccountsSection from './components/AccountsSection';
import TransactionForm from './components/TransactionForm';
import TransactionsTable from './components/TransactionsTable';
import AnalyticsSection from './components/AnalyticsSection';
import MonthlyTransactions from './components/MonthlyTransactions';
import { DEFAULT_CATEGORIES } from './constants';
import {
  firebaseEnabled,
  signInWithGoogle,
  signOutFromGoogle,
  listenToAuthChanges
} from './firebase';
import { utils, writeFile } from 'xlsx';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000').replace(/\/+$/, '');
const CUSTOM_CATEGORIES_STORAGE_KEY = 'customCategories';

function getStoredCustomCategories() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_CATEGORIES_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function persistCustomCategories(categories) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(CUSTOM_CATEGORIES_STORAGE_KEY, JSON.stringify(categories));
}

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
  const [statementData, setStatementData] = useState(null);
  const [authUser, setAuthUser] = useState(null);
  const [authReady, setAuthReady] = useState(!firebaseEnabled);
  const [transactionSearch, setTransactionSearch] = useState('');
  const [selectedYear, setSelectedYear] = useState('all');
  const [selectedPaymentMethodId, setSelectedPaymentMethodId] = useState('');
  const [showAccountMenu, setShowAccountMenu] = useState(false);
  const [showMoreMobileTransactions, setShowMoreMobileTransactions] = useState(false);
  const transactionsList = Array.isArray(statementData?.transactions)
    ? statementData.transactions
    : [];
  const transactionsPreview = transactionsList.slice(0, 10);
  const insightsData = statementData?.insights || {};
  const insightPatterns = Array.isArray(insightsData.patterns) ? insightsData.patterns : [];
  const userDisplayName = authUser?.displayName || authUser?.email || '';
  const userFirstName = userDisplayName ? userDisplayName.split(' ')[0] : 'User';
  const userInitial = userDisplayName ? userDisplayName.trim().charAt(0).toUpperCase() : 'U';
  const accountMenuRef = useRef(null);

  const customCategories = useMemo(() => {
    return categories.filter((cat) => !DEFAULT_CATEGORIES.includes(cat));
  }, [categories]);

  const normalizedSearch = transactionSearch.trim().toLowerCase();

  const accountsById = useMemo(() => {
    const map = new Map();
    accounts.forEach((account) => {
      if (account?.id != null) {
        map.set(account.id, account);
      }
    });
    return map;
  }, [accounts]);

  const paymentMethodsById = useMemo(() => {
    const map = new Map();
    paymentMethods.forEach((method) => {
      if (method?.id != null) {
        map.set(method.id, method);
      }
    });
    return map;
  }, [paymentMethods]);

  useEffect(() => {
    if (!paymentMethods.length) {
      setSelectedPaymentMethodId('');
      return;
    }
    const currentSelectionExists = paymentMethods.some((pm) => String(pm.id) === selectedPaymentMethodId);
    if (currentSelectionExists) {
      return;
    }
    const defaultMethod = paymentMethods.find((pm) => pm.is_default);
    const fallbackId = defaultMethod?.id ?? paymentMethods[0]?.id;
    if (fallbackId != null) {
      setSelectedPaymentMethodId(String(fallbackId));
    }
  }, [paymentMethods]);

  function handleDownloadTransactions(data = transactions, filename = 'transactions.xlsx') {
    const rows = data.map((tx) => ({
      ID: tx.id ?? '',
      Date: tx.date ? new Date(tx.date).toLocaleDateString('en-IN') : 'N/A',
      Account_ID: tx.account_id ?? '',
      Account_Name: accountsById.get(tx.account_id)?.name || 'Unknown account',
      Category: tx.category || 'Uncategorised',
      Amount: tx.amount ?? 0,
      Transaction_Type: tx.transaction_type || (tx.amount >= 0 ? 'CREDIT' : 'DEBIT'),
      Note: tx.note || '',
      Payment_Method_ID: tx.payment_method_id ?? '',
      Payment_Method_Name: paymentMethodsById.get(tx.payment_method_id)?.name || '',
      Payment_Method_Type: paymentMethodsById.get(tx.payment_method_id)?.method_type || '',
    }));
    const worksheet = utils.json_to_sheet(rows);
    const workbook = utils.book_new();
    utils.book_append_sheet(workbook, worksheet, 'Transactions');
    writeFile(workbook, filename);
  }

  const searchedTransactions = useMemo(() => {
    if (!normalizedSearch) {
      return [...transactions].sort((a, b) => {
        const dateA = a?.date ? new Date(a.date).getTime() : 0;
        const dateB = b?.date ? new Date(b.date).getTime() : 0;
        return dateB - dateA;
      });
    }
    const filtered = transactions.filter((tx) => {
      const accountName = accountsById.get(tx.account_id)?.name || '';
      const note = tx.note || '';
      const category = tx.category || '';
      const paymentMethod = tx.payment_method || '';
      const transactionType = tx.transaction_type || '';
      return [note, category, accountName, paymentMethod, transactionType]
        .join(' ')
        .toLowerCase()
        .includes(normalizedSearch);
    });
    return filtered.sort((a, b) => {
      const dateA = a?.date ? new Date(a.date).getTime() : 0;
      const dateB = b?.date ? new Date(b.date).getTime() : 0;
      return dateB - dateA;
    });
  }, [transactions, normalizedSearch, accountsById]);

  const MOBILE_RECENT_LIMIT = 15;
  const hasMoreMobileTransactions = searchedTransactions.length > MOBILE_RECENT_LIMIT;
  const mobileRecentTransactions = showMoreMobileTransactions
    ? searchedTransactions
    : searchedTransactions.slice(0, MOBILE_RECENT_LIMIT);

  const availableYears = useMemo(() => {
    const set = new Set();
    transactions.forEach((tx) => {
      if (!tx?.date) return;
      const parsed = new Date(tx.date);
      if (!Number.isNaN(parsed)) {
        set.add(String(parsed.getFullYear()));
      }
    });
    return Array.from(set).sort((a, b) => Number(b) - Number(a));
  }, [transactions]);

  const filteredTransactionsByYear = useMemo(() => {
    if (selectedYear === 'all') return transactions;
    return transactions.filter((tx) => {
      if (!tx?.date) return false;
      const parsed = new Date(tx.date);
      if (Number.isNaN(parsed)) return false;
      return String(parsed.getFullYear()) === selectedYear;
    });
  }, [transactions, selectedYear]);

  const monthlyTransactionGroups = useMemo(() => {
    const map = new Map();
    filteredTransactionsByYear.forEach((tx) => {
      if (!tx?.date) return;
      const parsed = new Date(tx.date);
      if (Number.isNaN(parsed)) return;
      const month = parsed.getMonth();
      const year = parsed.getFullYear();
      const key = `${year}-${String(month + 1).padStart(2, '0')}`;
      if (!map.has(key)) {
        map.set(key, {
          key,
          label: parsed.toLocaleString('default', { month: 'long', year: 'numeric' }),
          order: year * 100 + month,
          transactions: []
        });
      }
      map.get(key).transactions.push(tx);
    });
    return Array.from(map.values()).sort((a, b) => b.order - a.order);
  }, [filteredTransactionsByYear]);

  useEffect(() => {
    if (selectedYear !== 'all' && !availableYears.includes(selectedYear)) {
      setSelectedYear('all');
    }
  }, [availableYears, selectedYear]);

  useEffect(() => {
    let unsubscribe = () => { };
    if (firebaseEnabled) {
      unsubscribe = listenToAuthChanges(async (user) => {
        setAuthUser(user);
        if (user) {
          const token = await user.getIdToken();
          setAuthToken(token);
          setAuthReady(true);
          refreshData(user);
        } else {
          setAuthToken(null);
          setAuthReady(false);
          setAccounts([]);
          setTransactions([]);
          setPaymentMethods([]);
        }
      });
    } else {
      refreshData();
    }
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const stored = getStoredCustomCategories();
    if (stored.length) {
      setCategories((prev) => Array.from(new Set([...(prev || []), ...stored])));
    }
  }, []);

  useEffect(() => {
    if (!showAccountMenu) return;
    function handleClickOutside(event) {
      if (accountMenuRef.current && !accountMenuRef.current.contains(event.target)) {
        setShowAccountMenu(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showAccountMenu]);

  async function refreshData(userContext = authUser) {
    if (firebaseEnabled && !userContext) {
      return;
    }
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
      const storedCustom = getStoredCustomCategories();
      if (categoriesData?.length > 0 || storedCustom.length > 0) {
        const baseCategories = categoriesData?.length ? categoriesData : DEFAULT_CATEGORIES;
        const merged = Array.from(new Set([...(baseCategories || []), ...storedCustom]));
        setCategories(merged);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleSetDefaultPaymentMethod(methodId) {
    try {
      setLoading(true);
      await updatePaymentMethod(methodId, { is_default: true });
      await refreshData();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleDeletePaymentMethod(methodId, name) {
    if (!window.confirm(`Delete payment method "${name}"?`)) return;
    try {
      setLoading(true);
      await deletePaymentMethodApi(methodId);
      await refreshData();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function handleDeleteCategory(category) {
    setCategories((prev) => prev.filter((cat) => cat !== category));
    const stored = getStoredCustomCategories();
    if (stored.includes(category)) {
      const nextStored = stored.filter((cat) => cat !== category);
      persistCustomCategories(nextStored);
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
        await deleteAccountApi(accountId);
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
    const trimmed = newCategory.trim();
    if (!trimmed) return;
    const stored = getStoredCustomCategories();
    if (!stored.includes(trimmed)) {
      const updatedStored = [...stored, trimmed];
      persistCustomCategories(updatedStored);
    }
    setCategories((prev) => Array.from(new Set([...(prev || []), trimmed])));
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
    <div className="min-vh-100">
      <div className="container py-4" style={{ maxWidth: '1400px' }}>

        {/* Integrated Header with Navigation */}
        <div className="mb-4 mobile-header">
          {/* Brand + Sign-in row */}
          <div className="d-flex justify-content-between align-items-center gap-3 flex-wrap">
            <div className="d-flex align-items-center gap-3">
              <div
                className="d-flex align-items-center justify-content-center"
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '12px',
                  background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
                  boxShadow: '0 4px 12px rgba(99, 102, 241, 0.3)'
                }}
              >
                <i className="bi bi-wallet2 text-white"></i>
              </div>
              <h3
                className="mb-0 fw-bold"
                style={{
                  background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text',
                  fontSize: '24px',
                  letterSpacing: '-0.5px'
                }}
              >
                Finance Tracker
              </h3>
            </div>

            {firebaseEnabled && (
              authUser ? (
                <div className="position-relative" ref={accountMenuRef}>
                  <button
                    className="btn btn-light d-flex align-items-center gap-2 px-2 py-2 shadow-sm"
                    type="button"
                    aria-haspopup="true"
                    aria-expanded={showAccountMenu}
                    style={{ borderRadius: '999px', border: '1px solid rgba(99,102,241,0.2)' }}
                    onClick={() => setShowAccountMenu((prev) => !prev)}
                  >
                    <div className="user-profile-chip">
                      <div className="user-profile-chip-name">
                        {userFirstName}
                      </div>
                      <div className="user-profile-chip-avatar">
                        {userInitial}
                      </div>
                    </div>
                    <i className={`bi ${showAccountMenu ? 'bi-chevron-up' : 'bi-chevron-down'} text-muted ms-1`}></i>
                  </button>
                  {showAccountMenu && (
                    <div
                      className="shadow border rounded-3 bg-white py-2"
                      style={{ minWidth: '200px', position: 'absolute', right: 0, top: 'calc(100% + 8px)', zIndex: 10 }}
                    >
                      <div className="px-3 py-1 text-muted small border-bottom">Account actions</div>
                      <button
                        className="dropdown-item d-flex align-items-center gap-2 text-danger"
                        onClick={async () => {
                          setShowAccountMenu(false);
                          await signOutFromGoogle();
                          setStatementData(null);
                        }}
                      >
                        <i className="bi bi-box-arrow-right"></i>
                        Sign Out
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <button className="btn btn-success" onClick={async () => {
                  try {
                    setLoading(true);
                    const { token } = await signInWithGoogle();
                    setAuthToken(token);
                    await refreshData();
                  } catch (err) {
                    setError(err.message);
                  } finally {
                    setLoading(false);
                  }
                }}>
                  <i className="bi bi-google me-2"></i>
                  Sign in with Google
                </button>
              )
            )}
          </div>

          {/* Desktop Navigation Buttons - own row, hidden on mobile */}
          <div className="desktop-nav-buttons d-flex align-items-center gap-2 flex-wrap mt-3">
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
            <button
              className={`btn ${view === 'ledger' ? 'btn-primary' : 'btn-outline-secondary'}`}
              onClick={() => setView('ledger')}
              style={{ borderRadius: '10px', fontWeight: '600' }}
            >
              <i className="bi bi-columns-gap me-2"></i>
              Transactions Board
            </button>
            <button
              className={`btn ${view === 'statements' ? 'btn-primary' : 'btn-outline-secondary'}`}
              onClick={() => setView('statements')}
              style={{ borderRadius: '10px', fontWeight: '600' }}
            >
              <i className="bi bi-file-earmark-arrow-up me-2"></i>
              Statements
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
          {firebaseEnabled && !authReady && (
            <div className="alert alert-warning shadow" role="alert">
              <div className="d-flex align-items-center">
                <div className="spinner-border spinner-border-sm me-3" role="status"></div>
                <span>Please sign in with Google to load your data.</span>
              </div>
            </div>
          )}

          {(!firebaseEnabled || authUser) && (
            <>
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
                    selectedPaymentMethodId={selectedPaymentMethodId}
                    setSelectedPaymentMethodId={setSelectedPaymentMethodId}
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
                    onSetDefaultPaymentMethod={handleSetDefaultPaymentMethod}
                    onDeletePaymentMethod={handleDeletePaymentMethod}
                    onDeleteCategory={handleDeleteCategory}
                    customCategories={customCategories}
                    today={today}
                  />

                  <div className="desktop-only">
                    <TransactionsTable
                      transactions={searchedTransactions}
                      accounts={accounts}
                      paymentMethods={paymentMethods}
                      onDelete={deleteTransactionById}
                      title="Recent Transactions"
                      statusTag={
                        <span className="status-chip">
                          <i className="bi bi-lightning-charge-fill me-2"></i>
                          {searchedTransactions.length} showing
                        </span>
                      }
                      toolbar={
                        <div className="transactions-toolbar d-flex flex-column flex-lg-row gap-3">
                          <div className="position-relative flex-grow-1">
                            <i className="bi bi-search search-icon"></i>
                            <input
                              type="search"
                              className="form-control search-control"
                              placeholder="Search notes, categories, accounts..."
                              value={transactionSearch}
                              onChange={(e) => setTransactionSearch(e.target.value)}
                            />
                          </div>
                          <button
                            className="btn btn-outline-primary d-flex align-items-center justify-content-center gap-2"
                            type="button"
                            onClick={() => handleDownloadTransactions(searchedTransactions)}
                          >
                            <i className="bi bi-download"></i>
                            Download Excel
                          </button>
                        </div>
                      }
                    />
                  </div>

                  <div className="mobile-only mt-4">
                    <div className="d-flex justify-content-between align-items-center mb-3">
                      <h5 className="mb-0 fw-bold">Recent Transactions</h5>
                      <span className="badge bg-primary">
                        {searchedTransactions.length} total
                      </span>
                    </div>

                    <div className="mb-3">
                      <div className="position-relative">
                        <i className="bi bi-search search-icon-overlay"></i>
                        <input
                          type="search"
                          className="form-control search-input-with-icon"
                          placeholder="Search notes, categories, accounts..."
                          value={transactionSearch}
                          onChange={(e) => setTransactionSearch(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="mobile-transaction-list">
                      {searchedTransactions.length === 0 ? (
                        <div className="text-center text-muted py-4">
                          <i className="bi bi-receipt fs-1 d-block mb-2"></i>
                          No transactions found
                        </div>
                      ) : (
                        mobileRecentTransactions.map((tx) => (
                          <div key={tx.id} className="mobile-transaction-card">
                            <div className="mobile-transaction-card__header">
                              <div>
                                <div className="fw-semibold">
                                  {tx.category || 'Uncategorised'}
                                </div>
                                <div className="small text-muted">
                                  {tx.date ? new Date(tx.date).toLocaleDateString('en-IN') : ' '}{' '}
                                  {accountsById.get(tx.account_id)?.name || 'Unknown account'}
                                </div>
                              </div>
                              <div
                                className={`mobile-transaction-card__amount ${
                                  tx.amount >= 0 ? 'text-success' : 'text-danger'
                                }`}
                              >
                                {tx.amount >= 0 ? '+' : '-'}{' '}
                                {Math.abs(tx.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                              </div>
                            </div>
                            {tx.note && (
                              <div className="mobile-transaction-card__details">
                                {tx.note}
                              </div>
                            )}
                          </div>
                        ))
                      )}
                    </div>

                    {hasMoreMobileTransactions && (
                      <div className="text-center mt-2">
                        <button
                          type="button"
                          className="btn btn-outline-primary btn-sm"
                          onClick={() => setShowMoreMobileTransactions((prev) => !prev)}
                        >
                          {showMoreMobileTransactions
                            ? 'Hide older transactions'
                            : `View more (${searchedTransactions.length - MOBILE_RECENT_LIMIT} more)`}
                        </button>
                      </div>
                    )}
                  </div>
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
                  setStartDate={setStartDate}
                  setEndDate={setEndDate}
                />
              )}

              {view === 'ledger' && (
                <MonthlyTransactions
                  groups={monthlyTransactionGroups}
                  accountsById={accountsById}
                  selectedYear={selectedYear}
                  onYearChange={setSelectedYear}
                  availableYears={availableYears}
                  transactionSearch={transactionSearch}
                  onSearchChange={setTransactionSearch}
                  onDownload={() => handleDownloadTransactions(filteredTransactionsByYear, 'transactions_board.xlsx')}
                />
              )}

              {view === 'statements' && (
                <div className="card shadow glass-card">
                  <div className="card-body">
                    <h2 className="mb-4 fw-bold" style={{ color: '#1e293b' }}>
                      <i className="bi bi-file-earmark-arrow-up me-2" style={{ color: '#6366f1' }}></i>
                      Bank Statements
                    </h2>

                    <div className="border rounded p-4 text-center" style={{ borderStyle: 'dashed', borderColor: '#6366f1' }}>
                      <input
                        type="file"
                        id="statement-upload"
                        className="d-none"
                        accept=".pdf,.csv,.xlsx,.xls"
                        onChange={async (e) => {
                          const file = e.target.files[0];
                          if (!file) return;

                          try {
                            setLoading(true);
                            const formData = new FormData();
                            formData.append('file', file);

                            const response = await fetch(`${API_BASE_URL}/api/statements/upload`, {
                              method: 'POST',
                              body: formData
                            });

                            if (!response.ok) throw new Error('Upload failed');
                            const data = await response.json();
                            setStatementData(data);
                            alert(`Statement processed successfully! Found ${data.transactions_count} transactions.`);
                          } catch (err) {
                            setError(err.message);
                          } finally {
                            setLoading(false);
                            e.target.value = '';
                          }
                        }}
                      />
                      <label
                        htmlFor="statement-upload"
                        className="btn btn-lg btn-outline-primary w-100"
                        style={{ cursor: 'pointer', borderRadius: '12px' }}
                      >
                        <i className="bi bi-cloud-arrow-up fs-1 mb-2 d-block" style={{ color: '#6366f1' }}></i>
                        <strong>Upload Bank Statement</strong>
                        <p className="small text-muted mt-2 mb-0">
                          Supported formats: PDF, CSV, Excel (.xlsx, .xls)
                        </p>
                        <p className="small text-muted mb-0">
                          AI will automatically categorize and analyze your transactions
                        </p>
                      </label>
                    </div>

                    <div className="mt-4">
                      <h5 className="fw-semibold mb-3" style={{ color: '#1e293b' }}>
                        <i className="bi bi-lightbulb me-2" style={{ color: '#f59e0b' }}></i>
                        What happens after upload?
                      </h5>
                      <div className="row g-3">
                        <div className="col-md-4">
                          <div className="text-center p-3">
                            <i className="bi bi-file-text fs-2 mb-2" style={{ color: '#6366f1' }}></i>
                            <h6 className="fw-semibold">Parse Statement</h6>
                            <small className="text-muted">Extract transaction data from your file</small>
                          </div>
                        </div>
                        <div className="col-md-4">
                          <div className="text-center p-3">
                            <i className="bi bi-robot fs-2 mb-2" style={{ color: '#10b981' }}></i>
                            <h6 className="fw-semibold">AI Categorization</h6>
                            <small className="text-muted">Smart categorization using LLM</small>
                          </div>
                        </div>
                        <div className="col-md-4">
                          <div className="text-center p-3">
                            <i className="bi bi-graph-up fs-2 mb-2" style={{ color: '#ec4899' }}></i>
                            <h6 className="fw-semibold">Generate Insights</h6>
                            <small className="text-muted">Get spending patterns and trends</small>
                          </div>
                        </div>
                      </div>
                    </div>

                    {statementData && (
                      <div className="mt-4">
                        <div className="card shadow">
                          <div className="card-body">
                            <div className="d-flex justify-content-between align-items-center mb-3">
                              <h4 className="mb-0 fw-bold" style={{ color: '#1e293b' }}>
                                <i className="bi bi-check-circle-fill me-2" style={{ color: '#10b981' }}></i>
                                Processing Results
                              </h4>
                              <div className="d-flex gap-2">
                                <button
                                  className="btn btn-outline-primary"
                                  onClick={() => {
                                    const dataStr = JSON.stringify(statementData, null, 2);
                                    const dataBlob = new Blob([dataStr], { type: 'application/json' });
                                    const url = URL.createObjectURL(dataBlob);
                                    const link = document.createElement('a');
                                    link.href = url;
                                    link.download = 'processed-statement.json';
                                    link.click();
                                  }}
                                >
                                  <i className="bi bi-download me-2"></i>
                                  Export JSON
                                </button>
                                <button
                                  className="btn btn-primary"
                                  onClick={async () => {
                                    try {
                                      setLoading(true);
                                      alert('Feature coming soon: Save to database');
                                    } catch (err) {
                                      setError(err.message);
                                    } finally {
                                      setLoading(false);
                                    }
                                  }}
                                >
                                  <i className="bi bi-database-add me-2"></i>
                                  Save to Database
                                </button>
                              </div>
                            </div>

                            <div className="row g-3 mb-4">
                              <div className="col-md-3">
                                <div className="text-center p-3 bg-light rounded">
                                  <h5 className="fw-bold text-primary">{statementData.transactions_count}</h5>
                                  <small className="text-muted">Transactions Found</small>
                                </div>
                              </div>
                              <div className="col-md-3">
                                <div className="text-center p-3 bg-light rounded">
                                  <h5 className="fw-bold text-success">
                                    ₹{Math.abs(statementData.insights?.total_credit || 0).toLocaleString()}
                                  </h5>
                                  <small className="text-muted">Total Credits</small>
                                </div>
                              </div>
                              <div className="col-md-3">
                                <div className="text-center p-3 bg-light rounded">
                                  <h5 className="fw-bold text-danger">
                                    ₹{Math.abs(statementData.insights?.total_spend || 0).toLocaleString()}
                                  </h5>
                                  <small className="text-muted">Total Spending</small>
                                </div>
                              </div>
                              <div className="col-md-3">
                                <div className="text-center p-3 bg-light rounded">
                                  <h5 className="fw-bold text-info">{statementData.file_type.toUpperCase()}</h5>
                                  <small className="text-muted">File Type</small>
                                </div>
                              </div>
                            </div>

                            <div className="table-responsive">
                              <table className="table table-hover">
                                <thead className="table-light">
                                  <tr>
                                    <th>Date</th>
                                    <th>Description</th>
                                    <th>Category</th>
                                    <th>Payment Method</th>
                                    <th>Amount</th>
                                    <th>Type</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {transactionsPreview.map((txn, index) => (
                                    <tr key={index}>
                                      <td>{txn.date}</td>
                                      <td>{txn.description}</td>
                                      <td>
                                        <span className="badge bg-secondary">{txn.category}</span>
                                        {txn.subcategory && (
                                          <small className="text-muted d-block">{txn.subcategory}</small>
                                        )}
                                      </td>
                                      <td>
                                        <span className="badge bg-info">{txn.payment_method || 'Other'}</span>
                                      </td>
                                      <td className={txn.amount < 0 ? 'text-danger' : 'text-success'}>
                                        ₹{Math.abs(txn.amount).toLocaleString()}
                                      </td>
                                      <td>
                                        <span className={`badge ${txn.type === 'DEBIT' ? 'bg-danger' : 'bg-success'}`}>
                                          {txn.type}
                                        </span>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                              {transactionsList.length > 10 && (
                                <p className="text-muted text-center">
                                  Showing first 10 of {statementData.transactions_count || transactionsList.length} transactions
                                </p>
                              )}
                            </div>

                            {statementData.insights && (
                              <div className="mt-4">
                                <h5 className="fw-semibold mb-3">
                                  <i className="bi bi-lightbulb me-2" style={{ color: '#f59e0b' }}></i>
                                  AI Insights
                                </h5>
                                <div className="row g-3">
                                  <div className="col-md-4">
                                    <h6>Top Categories</h6>
                                    <ul className="list-unstyled">
                                      {Object.entries(statementData.insights.top_categories || {}).slice(0, 5).map(([category, amount]) => (
                                        <li key={category} className="d-flex justify-content-between">
                                          <span>{category}</span>
                                          <span className="text-danger">₹{Math.abs(amount).toLocaleString()}</span>
                                        </li>
                                      ))}
                                    </ul>
                                  </div>
                                  <div className="col-md-4">
                                    <h6>Payment Methods</h6>
                                    <ul className="list-unstyled">
                                      {(() => {
                                        const paymentMethods = {};
                                        transactionsList.forEach(txn => {
                                          const method = txn.payment_method || 'Other';
                                          paymentMethods[method] = (paymentMethods[method] || 0) + 1;
                                        });
                                        return Object.entries(paymentMethods)
                                          .sort((a, b) => b[1] - a[1])
                                          .slice(0, 5)
                                          .map(([method, count]) => (
                                            <li key={method} className="d-flex justify-content-between">
                                              <span>{method.replace('_', ' ')}</span>
                                              <span className="text-primary">{count} txns</span>
                                            </li>
                                          ));
                                      })()}
                                    </ul>
                                  </div>
                                  <div className="col-md-4">
                                    <h6>Patterns & Insights</h6>
                                    <ul className="list-unstyled">
                                      {insightPatterns.map((pattern, index) => (
                                        <li key={index} className="text-muted">
                                          <i className="bi bi-arrow-right me-2"></i>
                                          {pattern}
                                        </li>
                                      ))}
                                    </ul>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </main>

        {/* Bottom Navigation - Mobile Only */}
        <nav className="bottom-nav">
          <button
            className={`bottom-nav__item ${view === 'overview' ? 'active' : ''}`}
            onClick={() => setView('overview')}
          >
            <i className="bi bi-house-door-fill"></i>
            <span>Home</span>
          </button>
          <button
            className={`bottom-nav__item ${view === 'analytics' ? 'active' : ''}`}
            onClick={() => setView('analytics')}
          >
            <i className="bi bi-graph-up"></i>
            <span>Analytics</span>
          </button>
          <button
            className={`bottom-nav__item ${view === 'ledger' ? 'active' : ''}`}
            onClick={() => setView('ledger')}
          >
            <i className="bi bi-columns-gap"></i>
            <span>Board</span>
          </button>
          <button
            className={`bottom-nav__item ${view === 'statements' ? 'active' : ''}`}
            onClick={() => setView('statements')}
          >
            <i className="bi bi-file-earmark-text"></i>
            <span>Statements</span>
          </button>
        </nav>
      </div>
    </div>
  );
}
