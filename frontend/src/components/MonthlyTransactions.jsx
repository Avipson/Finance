import React from 'react';

export default function MonthlyTransactions({
  groups,
  accountsById,
  selectedYear,
  onYearChange,
  availableYears,
  transactionSearch,
  onSearchChange,
  onDownload,
}) {
  const hasData = groups.length > 0;

  return (
    <section className="mb-4">
      <div className="card shadow glass-card">
        <div className="card-body">
          <div className="d-flex flex-column flex-lg-row justify-content-between gap-3 mb-4">
            <div>
              <h2 className="card-title mb-2 d-flex align-items-center gap-2">
                <i className="bi bi-columns-gap text-primary"></i>
                Transactions Board
              </h2>
              <p className="text-muted mb-0" style={{ fontSize: '0.95rem' }}>
                Browse all your transactions grouped month-by-month for easy tracking
              </p>
            </div>
            <div className="d-flex flex-column flex-md-row gap-2 align-items-md-center">
              <select
                value={selectedYear}
                onChange={(e) => onYearChange(e.target.value)}
                className="form-select"
                style={{ minWidth: '140px' }}
              >
                <option value="all">All Years</option>
                {availableYears.map((year) => (
                  <option key={year} value={year}>{year}</option>
                ))}
              </select>
              <div className="position-relative" style={{ minWidth: '200px' }}>
                <input
                  type="search"
                  className="form-control search-input-with-icon"
                  placeholder="Search..."
                  value={transactionSearch}
                  onChange={(e) => onSearchChange(e.target.value)}
                />
                <i className="bi bi-search search-icon-overlay"></i>
              </div>
              <button className="btn btn-outline-primary d-flex align-items-center gap-2" type="button" onClick={onDownload}>
                <i className="bi bi-file-earmark-spreadsheet"></i>
                Export
              </button>
            </div>
          </div>

          {!hasData && (
            <div className="text-center text-muted py-5">
              <i className="bi bi-calendar2-minus fs-1 d-block mb-3" style={{ opacity: 0.3 }}></i>
              <p className="mb-1 fw-semibold" style={{ fontSize: '1.1rem' }}>No transactions yet</p>
              <p className="mb-0">Add transactions to see them organized by month.</p>
            </div>
          )}

          {hasData && (
            <div className="month-board">
              {groups.map((group) => {
                const totalAmount = group.transactions.reduce((sum, tx) => sum + (tx.amount || 0), 0);
                const creditCount = group.transactions.filter(tx => tx.amount >= 0).length;
                const debitCount = group.transactions.filter(tx => tx.amount < 0).length;

                return (
                  <article className="month-column" key={group.key}>
                    <header className="month-column__header">
                      <div>
                        <h4 className="mb-1">{group.label}</h4>
                        <div className="d-flex gap-2 align-items-center flex-wrap">
                          <span className="badge bg-primary-subtle text-primary" style={{ fontSize: '0.75rem', padding: '4px 10px' }}>
                            {group.transactions.length} transactions
                          </span>
                          {creditCount > 0 && (
                            <span className="badge bg-success-subtle text-success" style={{ fontSize: '0.75rem', padding: '4px 10px' }}>
                              <i className="bi bi-arrow-up-circle me-1"></i>{creditCount} credits
                            </span>
                          )}
                          {debitCount > 0 && (
                            <span className="badge bg-danger-subtle text-danger" style={{ fontSize: '0.75rem', padding: '4px 10px' }}>
                              <i className="bi bi-arrow-down-circle me-1"></i>{debitCount} debits
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="text-end">
                        <div className={`fw-bold ${totalAmount >= 0 ? 'text-success' : 'text-danger'}`} style={{ fontSize: '1.25rem' }}>
                          {totalAmount >= 0 ? '+' : ''}₹{Math.abs(totalAmount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </div>
                        <small className="text-muted">Net Total</small>
                      </div>
                    </header>

                    <ul className="list-unstyled month-column__list">
                      {group.transactions.map((tx) => {
                        const accountName = accountsById.get(tx.account_id)?.name || 'Unknown account';
                        const amountClass = tx.amount >= 0 ? 'text-success' : 'text-danger';
                        const isCredit = tx.amount >= 0;

                        return (
                          <li key={tx.id} className="month-transaction">
                            <div className="flex-grow-1">
                              <div className="d-flex align-items-center gap-2 mb-2">
                                <div className={`month-transaction__amount ${amountClass}`}>
                                  {tx.amount >= 0 ? '+' : '-'}₹{Math.abs(tx.amount).toLocaleString('en-IN', {
                                    minimumFractionDigits: 2,
                                  })}
                                </div>
                                <span className={`badge ${isCredit ? 'bg-success' : 'bg-danger'}`} style={{ fontSize: '0.7rem', padding: '3px 8px' }}>
                                  {isCredit ? 'CREDIT' : 'DEBIT'}
                                </span>
                              </div>
                              <p className="fw-semibold mb-1" style={{ color: '#1e293b', fontSize: '0.95rem' }}>
                                {tx.category || 'Uncategorised'}
                              </p>
                              <small className="text-muted d-block" style={{ fontSize: '0.85rem' }}>
                                {tx.note || 'No description'}
                              </small>
                            </div>
                            <div className="text-end ms-3" style={{ minWidth: '120px' }}>
                              <span className="badge bg-light text-dark border mb-2 d-block" style={{ fontSize: '0.75rem' }}>
                                <i className="bi bi-building me-1"></i>{accountName}
                              </span>
                              <small className="text-muted d-block" style={{ fontSize: '0.8rem' }}>
                                <i className="bi bi-calendar3 me-1"></i>
                                {new Date(tx.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                              </small>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
