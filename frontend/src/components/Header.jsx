import React from 'react';

export default function Header({ totalSpend, totalCredit }) {
  return (
    <header className="mb-4">
      <div className="card shadow-lg border-0 glass-card">
        <div className="card-body py-4">
          <div className="d-flex justify-content-between align-items-center flex-wrap gap-3">
            <div className="d-flex align-items-center gap-3">
              <div className="p-3 rounded-circle" style={{ background: 'linear-gradient(135deg, #6366f1 0%, #818cf8 100%)' }}>
                <i className="bi bi-wallet2 fs-2 text-white"></i>
              </div>
              <div>
                <h1 className="mb-0 fw-bold" style={{ color: '#1e293b' }}>Finance Tracker</h1>
                <small style={{ color: '#64748b' }}>Manage your finances smartly</small>
              </div>
            </div>
            <div className="d-flex gap-3 align-items-center flex-wrap">
              <div className="badge bg-danger fs-6 px-4 py-3 shadow-sm">
                <i className="bi bi-arrow-down-circle me-2"></i>
                Spend: ₹{totalSpend.toLocaleString('en-IN', {minimumFractionDigits:2})}
              </div>
              <div className="badge bg-success fs-6 px-4 py-3 shadow-sm">
                <i className="bi bi-arrow-up-circle me-2"></i>
                Credit: ₹{totalCredit.toLocaleString('en-IN', {minimumFractionDigits:2})}
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
