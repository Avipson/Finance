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
              <h2 className="card-title mb-1 d-flex align-items-center gap-2">
                <i className="bi bi-columns-gap text-primary"></i>
                Monthly Transactions Board
              </h2>
              <p className="text-muted mb-0">
                Browse all your transactions grouped month-by-month for a quick chronological scan.
              </p>
            </div>
            <div className="d-flex flex-column flex-md-row gap-2">
              <select
                value={selectedYear}
                onChange={(e) => onYearChange(e.target.value)}
                className="form-select"
              >
                <option value="all">All Years</option>
                {availableYears.map((year) => (
                  <option key={year} value={year}>{year}</option>
                ))}
              </select>
              <input
                type="search"
                className="form-control"
                placeholder="Search transactions"
                value={transactionSearch}
                onChange={(e) => onSearchChange(e.target.value)}
              />
              <button className="btn btn-outline-primary" type="button" onClick={onDownload}>
                <i className="bi bi-file-earmark-spreadsheet me-2"></i>
                Export Excel
              </button>
            </div>
          </div>

          {!hasData && (
            <div className="text-center text-muted py-5">
              <i className="bi bi-calendar2-minus fs-1 d-block mb-3"></i>
              <p className="mb-1 fw-semibold">No transactions yet</p>
              <p className="mb-0">Add a few transactions to see them grouped month-by-month.</p>
            </div>
          )}

          {hasData && (
            <div className="month-board">
              {groups.map((group) => (
                <article className="month-column" key={group.key}>
                  <header className="month-column__header">
                    <div>
                      <p className="text-muted mb-1">{group.transactions.length} items</p>
                      <h4 className="mb-0">{group.label}</h4>
                    </div>
                    <span className="badge bg-light text-dark">
                      ₹{group.transactions
                        .reduce((sum, tx) => sum + (tx.amount || 0), 0)
                        .toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </span>
                  </header>

                  <ul className="list-unstyled month-column__list">
                    {group.transactions.map((tx) => {
                      const accountName = accountsById.get(tx.account_id)?.name || 'Unknown account';
                      const amountClass = tx.amount >= 0 ? 'text-success' : 'text-danger';
                      return (
                        <li key={tx.id} className="month-transaction">
                          <div>
                            <p className="month-transaction__amount mb-1">
                              <span className={amountClass}>
                                {tx.amount >= 0 ? '+' : '-'}₹{Math.abs(tx.amount).toLocaleString('en-IN', {
                                  minimumFractionDigits: 2,
                                })}
                              </span>
                            </p>
                            <p className="fw-semibold mb-0">{tx.category || 'Uncategorised'}</p>
                            <small className="text-muted">{tx.note || 'No description'}</small>
                          </div>
                          <div className="text-end">
                            <span className="badge bg-info-subtle text-dark mb-1">
                              {accountName}
                            </span>
                            <p className="text-muted mb-0">
                              {new Date(tx.date).toLocaleDateString('en-IN')}
                            </p>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
