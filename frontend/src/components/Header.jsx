import React from 'react';

export default function Header({ totalSpend, totalCredit }) {
  return (
    <header className="mb-4">
      <div className="card shadow glass-card border-0">
        <div className="card-body py-3">
          <div className="d-flex justify-content-between align-items-center">
            <div className="d-flex align-items-center gap-2">
              <i className="bi bi-wallet2 fs-4" style={{ color: '#6366f1' }}></i>
              <h3 className="mb-0 fw-bold" style={{ color: '#1e293b' }}>Finance Tracker</h3>
            </div>
            <div className="d-flex gap-3 align-items-center">
              <div style={{ fontSize: '14px' }}>
                <span style={{ color: '#64748b' }}>Spend: </span>
                <strong style={{ color: '#ef4444' }}>₹{totalSpend.toLocaleString('en-IN', {minimumFractionDigits:0})}</strong>
              </div>
              <div style={{ 
                height: '20px', 
                width: '1px', 
                background: '#e2e8f0' 
              }}></div>
              <div style={{ fontSize: '14px' }}>
                <span style={{ color: '#64748b' }}>Credit: </span>
                <strong style={{ color: '#10b981' }}>₹{totalCredit.toLocaleString('en-IN', {minimumFractionDigits:0})}</strong>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
