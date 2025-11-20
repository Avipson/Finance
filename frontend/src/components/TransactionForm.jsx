import React, { useState } from 'react';
import { PAYMENT_METHODS, TRANSACTION_TYPES } from '../constants';

export default function TransactionForm({
  accounts,
  categories,
  paymentMethods,
  selectedPaymentMethodId,
  setSelectedPaymentMethodId,
  amountValue,
  setAmountValue,
  selectedTransactionType,
  setSelectedTransactionType,
  hasExplicitSign,
  setHasExplicitSign,
  newCategory,
  setNewCategory,
  onSubmit,
  onAddCategory,
  onAddPaymentMethod,
  onSetDefaultPaymentMethod,
  onDeletePaymentMethod,
  onDeleteCategory,
  customCategories,
  today
}) {
  const [showPaymentQuickActions, setShowPaymentQuickActions] = useState(false);
  const [showCategoryQuickActions, setShowCategoryQuickActions] = useState(false);

  return (
    <section className="mb-4">
      <div className="card shadow glass-card">
        <div className="card-body">
          <h2 className="mb-4 fw-bold" style={{ color: '#1e293b' }}>
            <i className="bi bi-plus-circle me-2" style={{ color: '#10b981' }}></i>
            Add Transaction
          </h2>

          {/* Main Transaction Form - 2 Column Layout */}
          <form onSubmit={onSubmit}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px 0' }}>
              {/* Account */}
              <div style={{ flex: '0 0 48%', maxWidth: '48%', paddingRight: '8px' }}>
                <label className="form-label fw-semibold" style={{ color: '#1e293b' }}>
                  <i className="bi bi-bank me-2" style={{ color: '#6366f1' }}></i>Account
                </label>
                <select 
                  name="account" 
                  className="form-select"
                  required 
                  defaultValue={accounts.length > 0 ? accounts[0].id : ''}
                >
                  {accounts.map(account => (
                    <option key={account.id} value={account.id}>{account.name}</option>
                  ))}
                </select>
              </div>

              {/* Amount */}
              <div style={{ flex: '0 0 48%', maxWidth: '48%', paddingLeft: '8px' }}>
                <label className="form-label fw-semibold" style={{ color: '#1e293b' }}>
                  <i className="bi bi-currency-rupee me-2" style={{ color: '#6366f1' }}></i>
                  Amount
                  <span className="text-muted small ms-2">(Use +/- for credit/debit)</span>
                </label>
                <div className="input-group">
                  <span className="input-group-text">₹</span>
                  <input
                    name="amount"
                    type="text"
                    className="form-control"
                    pattern="[+-]?[0-9]*\.?[0-9]+"
                    placeholder="Enter amount (e.g., -2000 or +1500)"
                    required
                    autoFocus
                    value={amountValue}
                    onChange={(e) => {
                      const val = e.target.value.trim();
                      setAmountValue(val);
                      if (val.startsWith('+')) {
                        setSelectedTransactionType('CREDIT');
                        setHasExplicitSign(true);
                      } else if (val.startsWith('-')) {
                        setSelectedTransactionType('DEBIT');
                        setHasExplicitSign(true);
                      } else if (val !== '') {
                        setSelectedTransactionType('DEBIT');
                        setHasExplicitSign(false);
                      }
                    }}
                    style={{
                      backgroundColor: amountValue.startsWith('+') ? '#d1fae5' : 
                                    amountValue.startsWith('-') ? '#fee2e2' : 
                                    '#fff'
                    }}
                  />
                </div>
              </div>

              {/* Transaction Type */}
              <div style={{ flex: '0 0 48%', maxWidth: '48%', paddingRight: '8px' }}>
                <label className="form-label fw-semibold" style={{ color: '#1e293b' }}>
                  <i className="bi bi-arrow-left-right me-2" style={{ color: '#6366f1' }}></i>
                  Transaction Type
                  <span className="text-muted small ms-2">(Auto-updates with +/-)</span>
                </label>
                <select 
                  value={selectedTransactionType}
                  onChange={(e) => setSelectedTransactionType(e.target.value)}
                  name="transactionType"
                  className="form-select"
                  disabled={hasExplicitSign}
                >
                  {Object.entries(TRANSACTION_TYPES).map(([key, label]) => (
                    <option key={key} value={key}>{label}</option>
                  ))}
                </select>
              </div>

              {/* Payment Method */}
              <div style={{ flex: '0 0 48%', maxWidth: '48%', paddingLeft: '8px' }}>
                <label className="form-label fw-semibold" style={{ color: '#1e293b' }}>
                  <i className="bi bi-credit-card me-2" style={{ color: '#6366f1' }}></i>Payment Method
                </label>
                {paymentMethods.length > 0 ? (
                  <select
                    name="paymentMethod"
                    className="form-select"
                    required
                    value={selectedPaymentMethodId || ''}
                    onChange={(e) => setSelectedPaymentMethodId?.(e.target.value)}
                  >
                    {paymentMethods.map(pm => (
                      <option key={pm.id} value={pm.id}>
                        {pm.name} ({pm.method_type})
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="alert alert-warning py-2 px-3">
                    <small className="text-muted">Add a payment method using Quick Actions first.</small>
                  </div>
                )}
              </div>

              {/* Date */}
              <div style={{ flex: '0 0 48%', maxWidth: '48%', paddingRight: '8px' }}>
                <label className="form-label fw-semibold" style={{ color: '#1e293b' }}>
                  <i className="bi bi-calendar me-2" style={{ color: '#6366f1' }}></i>Date
                </label>
                <input
                  name="date"
                  type="date"
                  className="form-control"
                  defaultValue={today}
                  required
                />
              </div>

              {/* Category */}
              <div style={{ flex: '0 0 48%', maxWidth: '48%', paddingLeft: '8px' }}>
                <label className="form-label fw-semibold" style={{ color: '#1e293b' }}>
                  <i className="bi bi-tag me-2" style={{ color: '#6366f1' }}></i>Category
                </label>
                <select name="category" className="form-select" required>
                  {categories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              {/* Description */}
              <div className="col-12">
                <label className="form-label fw-semibold" style={{ color: '#1e293b' }}>
                  <i className="bi bi-pencil me-2" style={{ color: '#6366f1' }}></i>Description (Optional)
                </label>
                <input
                  name="note"
                  type="text"
                  className="form-control"
                  placeholder="Add a note about this transaction"
                />
              </div>

              {/* Submit Button */}
              <div className="col-12">
                <button type="submit" className="btn btn-primary btn-lg w-100">
                  <i className="bi bi-check-circle me-2"></i>
                  Add Transaction
                </button>
              </div>
            </div>
          </form>

          <div className="mt-4">
            <h5 className="mb-3 fw-semibold" style={{ color: '#1e293b' }}>
              <i className="bi bi-plus-circle me-2" style={{ color: '#6366f1' }}></i>
              Quick Actions
            </h5>

            <div className="d-flex flex-column flex-lg-row gap-3">
              <div className="flex-fill order-lg-1">
                <button
                  className="btn btn-outline-primary w-100 d-flex justify-content-between align-items-center"
                  type="button"
                  onClick={() => setShowPaymentQuickActions((prev) => !prev)}
                >
                  <span><i className="bi bi-credit-card me-2"></i>Payment Methods</span>
                  <i className={`bi ${showPaymentQuickActions ? 'bi-caret-up-fill' : 'bi-caret-down-fill'}`}></i>
                </button>
                {showPaymentQuickActions && (
                  <div className="mt-2">
                    <div className="card border-primary">
                      <div className="card-body">
                        <form onSubmit={onAddPaymentMethod}>
                          <div className="mb-2">
                            <select name="methodType" className="form-select form-select-sm" required>
                              {Object.entries(PAYMENT_METHODS).map(([key, label]) => (
                                <option key={key} value={key}>{label}</option>
                              ))}
                            </select>
                          </div>
                          <div className="mb-2">
                            <input
                              name="methodName"
                              className="form-control form-control-sm"
                              placeholder="Name (e.g., HDFC Credit Card)"
                              required
                            />
                          </div>
                          <div className="mb-2">
                            <input
                              name="methodDetails"
                              className="form-control form-control-sm"
                              placeholder="Additional Details"
                            />
                          </div>
                          <div className="form-check mb-2">
                            <input className="form-check-input" type="checkbox" name="isDefault" value="true" id="defaultCheck" />
                            <label className="form-check-label small" htmlFor="defaultCheck">
                              Set as default
                            </label>
                          </div>
                          <button type="submit" className="btn btn-primary btn-sm w-100">
                            <i className="bi bi-plus-lg me-1"></i>Add Method
                          </button>
                        </form>

                        <div className="mt-3">
                          <p className="text-muted small mb-2">Manage existing</p>
                          {paymentMethods.length === 0 ? (
                            <p className="small text-muted mb-0">No payment methods yet.</p>
                          ) : (
                            <div className="d-flex flex-column gap-2">
                              {paymentMethods.map((pm) => (
                                <div key={pm.id} className="d-flex justify-content-between align-items-center bg-light rounded px-3 py-2">
                                  <div>
                                    <strong>{pm.name}</strong>
                                    <div className="text-muted small">
                                      {pm.method_type}{pm.is_default ? ' · Default' : ''}
                                    </div>
                                  </div>
                                  <div className="d-flex gap-2">
                                    {!pm.is_default && (
                                      <button
                                        type="button"
                                        className="btn btn-outline-primary btn-sm"
                                        onClick={() => onSetDefaultPaymentMethod?.(pm.id)}
                                      >
                                        Set Default
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      className="btn btn-outline-danger btn-sm"
                                      onClick={() => onDeletePaymentMethod?.(pm.id, pm.name)}
                                    >
                                      Delete
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex-fill order-lg-2">
                <button
                  className="btn btn-outline-success w-100 d-flex justify-content-between align-items-center"
                  type="button"
                  onClick={() => setShowCategoryQuickActions((prev) => !prev)}
                >
                  <span><i className="bi bi-tag me-2"></i>Custom Categories</span>
                  <i className={`bi ${showCategoryQuickActions ? 'bi-caret-up-fill' : 'bi-caret-down-fill'}`}></i>
                </button>
                {showCategoryQuickActions && (
                  <div className="mt-2">
                    <div className="card border-success">
                      <div className="card-body">
                        <form onSubmit={onAddCategory}>
                          <div className="input-group">
                            <input
                              value={newCategory}
                              onChange={(e) => setNewCategory(e.target.value)}
                              className="form-control"
                              placeholder="New Category"
                            />
                            <button type="submit" className="btn btn-success">
                              <i className="bi bi-plus-lg"></i>
                            </button>
                          </div>
                        </form>

                        {customCategories?.length > 0 && (
                          <div className="mt-3">
                            <p className="text-muted small mb-2">Saved categories</p>
                            <div className="d-flex flex-wrap gap-2">
                              {customCategories.map((cat) => (
                                <span key={cat} className="badge bg-light text-dark d-flex align-items-center gap-2">
                                  {cat}
                                  <button
                                    type="button"
                                    className="btn btn-sm btn-link text-danger p-0"
                                    onClick={() => onDeleteCategory?.(cat)}
                                  >
                                    <i className="bi bi-x"></i>
                                  </button>
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
