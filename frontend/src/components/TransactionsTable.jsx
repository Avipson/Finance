import React, { useMemo, useState } from 'react';

export default function TransactionsTable({
  transactions,
  accounts,
  paymentMethods = [],
  onDelete,
  title = 'Recent Transactions',
  toolbar = null,
  statusTag = null,
}) {
  const [showOverflowDropdown, setShowOverflowDropdown] = useState(false);
  const paymentMethodsById = useMemo(() => {
    const map = new Map();
    paymentMethods.forEach((method) => {
      if (method?.id != null) {
        map.set(method.id, method);
      }
    });
    return map;
  }, [paymentMethods]);

  const topTransactions = transactions.slice(0, 10);
  const overflowTransactions = transactions.length > 10 ? transactions.slice(10) : [];

  return (
    <section className="mb-4">
      <div className="card shadow glass-card">
        <div className="card-body">
          <div className="d-flex flex-column flex-xxl-row align-items-xxl-center justify-content-between gap-4 mb-4">
            <div>
              <p className="text-muted text-uppercase fw-semibold small mb-1">Live feed</p>
              <h2 className="card-title mb-0 d-flex align-items-center gap-2" style={{ letterSpacing: '-0.5px' }}>
                <span className="badge rounded-circle bg-info-subtle d-inline-flex align-items-center justify-content-center" style={{ width: '38px', height: '38px' }}>
                  <i className="bi bi-list-ul text-info"></i>
                </span>
                <span>{title}</span>
              </h2>
            </div>
            {(statusTag || toolbar) && (
              <div className="d-flex flex-column flex-lg-row align-items-stretch gap-3 w-100 w-xxl-auto">
                {statusTag && <div className="flex-shrink-0 align-self-lg-center">{statusTag}</div>}
                {toolbar && <div className="flex-grow-1 flex-lg-grow-0">{toolbar}</div>}
              </div>
            )}
          </div>
          
          <div className="table-responsive">
            <table className="table table-hover align-middle">
              <thead className="table-light">
                <tr>
                  <th><i className="bi bi-calendar3 me-1"></i>Date</th>
                  <th><i className="bi bi-bank me-1"></i>Account</th>
                  <th><i className="bi bi-credit-card me-1"></i>Payment Method</th>
                  <th><i className="bi bi-currency-rupee me-1"></i>Amount</th>
                  <th><i className="bi bi-chat-left-text me-1"></i>Description</th>
                  <th><i className="bi bi-tag me-1"></i>Category</th>
                  <th className="text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {transactions.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="text-center text-muted py-4">
                      <i className="bi bi-inbox fs-1 d-block mb-2"></i>
                      No transactions yet. Add your first transaction above!
                    </td>
                  </tr>
                ) : (
                  topTransactions.map(tx => (
                    <tr key={tx.id}>
                      <td>
                        <span className="badge bg-secondary">
                          {new Date(tx.date).toLocaleDateString('en-IN')}
                        </span>
                      </td>
                      <td className="fw-semibold">
                        {accounts.find(a => a.id === tx.account_id)?.name}
                      </td>
                      <td>
                        {paymentMethodsById.get(tx.payment_method_id) ? (
                          <div className="d-flex flex-column">
                            <span className="fw-semibold">
                              {paymentMethodsById.get(tx.payment_method_id)?.name}
                            </span>
                            <span className="text-muted small text-uppercase">
                              {paymentMethodsById.get(tx.payment_method_id)?.method_type || '—'}
                            </span>
                          </div>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>
                      <td>
                        <span className={`badge ${tx.amount >= 0 ? 'bg-success' : 'bg-danger'} fs-6`}>
                          {tx.amount >= 0 ? '+' : '-'}₹{Math.abs(tx.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </span>
                      </td>
                      <td className="text-muted">
                        {tx.note || <em className="text-muted">No description</em>}
                      </td>
                      <td>
                        <span className="badge bg-info">
                          {tx.category || 'Uncategorized'}
                        </span>
                      </td>
                      <td className="text-center">
                        <button 
                          onClick={() => onDelete(tx.id)} 
                          className="btn btn-danger btn-sm"
                          title="Delete transaction"
                        >
                          <i className="bi bi-trash"></i>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {overflowTransactions.length > 0 && (
            <div className="mt-4 overflow-panel rounded-4 border p-3 bg-light-subtle">
              <div className="d-flex flex-wrap gap-2 justify-content-between align-items-center">
                <div>
                  <p className="text-muted text-uppercase small mb-0">Archive</p>
                  <h6 className="fw-semibold mb-0">
                    {overflowTransactions.length} older transaction{overflowTransactions.length > 1 ? 's' : ''}
                  </h6>
                </div>
                <button
                  type="button"
                  className="btn btn-outline-primary d-flex align-items-center gap-2"
                  onClick={() => setShowOverflowDropdown((prev) => !prev)}
                >
                  <i className={`bi ${showOverflowDropdown ? 'bi-chevron-up' : 'bi-chevron-down'}`}></i>
                  {showOverflowDropdown ? 'Hide' : 'View more'}
                </button>
              </div>

              {showOverflowDropdown && (
                <div className="mt-3 list-group list-group-flush" style={{ maxHeight: '360px', overflowY: 'auto' }}>
                  {overflowTransactions.map((tx) => (
                    <div
                      key={tx.id}
                      className="list-group-item bg-transparent border-0 border-bottom py-3 px-0"
                    >
                      <div className="d-flex justify-content-between align-items-start gap-3">
                        <div>
                          <div className="d-flex align-items-center gap-2 flex-wrap">
                            <span className="badge bg-secondary">
                              {tx.date ? new Date(tx.date).toLocaleDateString('en-IN') : '—'}
                            </span>
                            <span className="fw-semibold">
                              {accounts.find((a) => a.id === tx.account_id)?.name || 'Unknown account'}
                            </span>
                            <span className="badge bg-light text-dark">
                              {paymentMethodsById.get(tx.payment_method_id)?.name || 'Payment n/a'}
                            </span>
                          </div>
                          <div className="text-muted small mt-1">
                            <i className="bi bi-tag me-1"></i>
                            {tx.category || 'Uncategorised'}
                          </div>
                          {tx.note && (
                            <div className="text-muted small mt-1">
                              <i className="bi bi-chat-left-dots me-1"></i>
                              {tx.note}
                            </div>
                          )}
                        </div>
                        <div className="text-end">
                          <div className={`badge ${tx.amount >= 0 ? 'bg-success' : 'bg-danger'} fs-6`}>
                            {tx.amount >= 0 ? '+' : '-'}₹{Math.abs(tx.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          </div>
                          {onDelete && (
                            <button
                              type="button"
                              className="btn btn-link text-danger p-0 mt-2"
                              onClick={() => onDelete(tx.id)}
                            >
                              <i className="bi bi-trash"></i>
                              <span className="visually-hidden">Delete</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
