import React from 'react';
import { PAYMENT_METHODS, TRANSACTION_TYPES } from '../constants';

export default function TransactionForm({
  accounts,
  categories,
  paymentMethods,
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
  today
}) {
  return (
    <section className="mb-4">
      <div className="card shadow glass-card">
        <div className="card-body">
          <h2 className="card-title mb-4">
            <i className="bi bi-plus-circle me-2 text-success"></i>
            Add Transaction
          </h2>

          {/* Quick Actions Row */}
          <div className="row g-3 mb-4">
            <div className="col-md-6">
              <div className="card border-primary">
                <div className="card-body">
                  <h6 className="card-subtitle mb-3 text-primary">
                    <i className="bi bi-credit-card me-2"></i>
                    Add Payment Method
                  </h6>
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
                </div>
              </div>
            </div>

            <div className="col-md-6">
              <div className="card border-success">
                <div className="card-body">
                  <h6 className="card-subtitle mb-3 text-success">
                    <i className="bi bi-tag me-2"></i>
                    Add Custom Category
                  </h6>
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
                </div>
              </div>
            </div>
          </div>

          {/* Main Transaction Form */}
          <form onSubmit={onSubmit}>
            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label fw-semibold">
                  <i className="bi bi-bank me-1"></i>Account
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

              <div className="col-md-6">
                <label className="form-label fw-semibold">
                  <i className="bi bi-currency-rupee me-1"></i>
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

              <div className="col-md-6">
                <label className="form-label fw-semibold">
                  <i className="bi bi-arrow-left-right me-1"></i>
                  Transaction Type
                  <span className="text-muted small ms-2">(Auto-updates with +/-)</span>
                </label>
                <select 
                  value={selectedTransactionType}
                  onChange={(e) => setSelectedTransactionType(e.target.value)}
                  name="transactionType"
                  className="form-select"
                  disabled={hasExplicitSign}
                  style={{
                    backgroundColor: selectedTransactionType === 'CREDIT' ? '#dcfce7' : '#fee2e2',
                    opacity: hasExplicitSign ? 0.7 : 1
                  }}
                >
                  {Object.entries(TRANSACTION_TYPES).map(([key, label]) => (
                    <option key={key} value={key}>{label}</option>
                  ))}
                </select>
              </div>

              <div className="col-md-6">
                <label className="form-label fw-semibold">
                  <i className="bi bi-credit-card-2-front me-1"></i>Payment Method
                </label>
                <select
                  name="paymentMethod"
                  className="form-select"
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

              <div className="col-md-6">
                <label className="form-label fw-semibold">
                  <i className="bi bi-calendar-event me-1"></i>Date
                </label>
                <input
                  name="date"
                  type="date"
                  className="form-control"
                  defaultValue={today}
                />
              </div>

              <div className="col-md-6">
                <label className="form-label fw-semibold">
                  <i className="bi bi-tag me-1"></i>Category
                </label>
                <select
                  name="category"
                  className="form-select"
                  defaultValue={categories.length > 0 ? categories[0] : 'Other'}
                >
                  {categories.map(category => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
              </div>

              <div className="col-12">
                <label className="form-label fw-semibold">
                  <i className="bi bi-chat-left-text me-1"></i>Description (Optional)
                </label>
                <input
                  name="note"
                  className="form-control"
                  placeholder="Enter description"
                />
              </div>

              <div className="col-12">
                <button 
                  type="submit" 
                  className="btn btn-primary btn-lg w-100"
                >
                  <i className="bi bi-check-circle me-2"></i>
                  Add Transaction
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
