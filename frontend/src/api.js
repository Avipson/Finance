const rawApiBase = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'
const API_BASE = rawApiBase.replace(/\/+$/, '')

const headers = {
  'Content-Type': 'application/json'
}

export async function listPaymentMethods() {
  const res = await fetch(`${API_BASE}/transactions/payment-methods`, { headers })
  return res.json()
}

export async function createPaymentMethod(data) {
  const res = await fetch(`${API_BASE}/transactions/payment-methods`, {
    method: 'POST',
    headers,
    body: JSON.stringify(data)
  })
  return res.json()
}

export async function getCategories() {
  const res = await fetch(`${API_BASE}/transactions/categories`, { headers })
  return res.json()
}

export async function listAccounts() {
  const res = await fetch(`${API_BASE}/accounts/`, { headers })
  return res.json()
}

export async function createAccount(name, currency = 'USD') {
  const res = await fetch(`${API_BASE}/accounts/`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ name, currency }),
  })
  return res.json()
}

export async function listTransactions(params = {}) {
  const queryString = new URLSearchParams(params).toString()
  const url = `${API_BASE}/transactions/${queryString ? `?${queryString}` : ''}`
  const res = await fetch(url, { headers })
  return res.json()
}

export async function createTransaction(payload) {
  const res = await fetch(`${API_BASE}/transactions/`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  })
  return res.json()
}

export async function deleteTransaction(transactionId) {
  const res = await fetch(`${API_BASE}/transactions/${transactionId}`, {
    method: 'DELETE',
    headers,
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Delete failed' }))
    throw new Error(err.detail || 'Delete failed')
  }
  return res.json()
}

export async function listRecurringTransactions() {
  const res = await fetch(`${API_BASE}/transactions/recurring`, { headers })
  return res.json()
}

export async function duplicateTransaction(transactionId) {
  const res = await fetch(`${API_BASE}/transactions/${transactionId}/duplicate`, {
    method: 'POST',
    headers
  })
  return res.json()
}

export async function listBudgets() {
  const res = await fetch(`${API_BASE}/budgets/`, { headers })
  return res.json()
}

export async function createBudget(payload) {
  const res = await fetch(`${API_BASE}/budgets/`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  })
  return res.json()
}
