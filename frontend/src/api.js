const API_BASE = 'http://127.0.0.1:8000'

function authHeaders() {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

export async function register(email, password) {
  try {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) {
      const error = await res.json();
      throw new Error(error.detail || 'Registration failed');
    }
    return res.json();
  } catch (err) {
    console.error('Register API error:', err);
    throw err;
  }
}

export async function login(email, password) {
  try {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) {
      const error = await res.json();
      throw new Error(error.detail || 'Login failed');
    }
    const data = await res.json();
    if (data.access_token) {
      localStorage.setItem('token', data.access_token);
      console.log('Token stored:', data.access_token.substring(0, 10) + '...');
    }
    return data;
  } catch (err) {
    console.error('Login API error:', err);
    throw err;
  }
}

export async function listAccounts() {
  const res = await fetch(`${API_BASE}/accounts/`, { headers: { ...authHeaders() } })
  return res.json()
}

export async function createAccount(name, currency = 'USD') {
  const res = await fetch(`${API_BASE}/accounts/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ name, currency }),
  })
  return res.json()
}

export async function listTransactions(params = {}) {
  const queryString = new URLSearchParams(params).toString()
  const url = `${API_BASE}/transactions/${queryString ? `?${queryString}` : ''}`
  const res = await fetch(url, { headers: { ...authHeaders() } })
  return res.json()
}

export async function createTransaction(payload) {
  const res = await fetch(`${API_BASE}/transactions/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(payload),
  })
  return res.json()
}

export async function listRecurringTransactions() {
  const res = await fetch(`${API_BASE}/transactions/recurring`, {
    headers: { ...authHeaders() }
  })
  return res.json()
}

export async function duplicateTransaction(transactionId) {
  const res = await fetch(`${API_BASE}/transactions/${transactionId}/duplicate`, {
    method: 'POST',
    headers: { ...authHeaders() }
  })
  return res.json()
}

export async function listBudgets() {
  const res = await fetch(`${API_BASE}/budgets/`, {
    headers: { ...authHeaders() }
  })
  return res.json()
}

export async function createBudget(payload) {
  const res = await fetch(`${API_BASE}/budgets/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(payload),
  })
  return res.json()
}
