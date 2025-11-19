const rawApiBase = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'
const API_BASE = rawApiBase.replace(/\/+$/, '')

let authToken = null

export function setAuthToken(token) {
  authToken = token
}

async function request(path, options = {}) {
  const defaultHeaders = { 'Content-Type': 'application/json' }
  const headers = {
    ...defaultHeaders,
    ...(options.headers || {}),
  }

  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  })

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}))
    throw new Error(errorBody.detail || response.statusText || 'Request failed')
  }

  if (response.status === 204) {
    return null
  }

  return response.json()
}

export function listPaymentMethods() {
  return request('/transactions/payment-methods')
}

export function createPaymentMethod(data) {
  return request('/transactions/payment-methods', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export function updatePaymentMethod(methodId, data) {
  return request(`/transactions/payment-methods/${methodId}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  })
}

export function deletePaymentMethodApi(methodId) {
  return request(`/transactions/payment-methods/${methodId}`, {
    method: 'DELETE',
  })
}

export function getCategories() {
  return request('/transactions/categories')
}

export function listAccounts() {
  return request('/accounts/')
}

export function createAccount(name, currency = 'USD') {
  return request('/accounts/', {
    method: 'POST',
    body: JSON.stringify({ name, currency }),
  })
}

export function deleteAccountApi(accountId) {
  return request(`/accounts/${accountId}`, {
    method: 'DELETE',
  })
}

export function listTransactions(params = {}) {
  const queryString = new URLSearchParams(params).toString()
  const path = `/transactions/${queryString ? `?${queryString}` : ''}`
  return request(path)
}

export function createTransaction(payload) {
  return request('/transactions/', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function deleteTransaction(transactionId) {
  await request(`/transactions/${transactionId}`, {
    method: 'DELETE',
  })
}

export function listRecurringTransactions() {
  return request('/transactions/recurring')
}

export function duplicateTransaction(transactionId) {
  return request(`/transactions/${transactionId}/duplicate`, {
    method: 'POST',
  })
}

export function listBudgets() {
  return request('/budgets/')
}

export function createBudget(payload) {
  return request('/budgets/', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}
