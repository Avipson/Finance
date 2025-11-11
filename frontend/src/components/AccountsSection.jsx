import React from 'react';

export default function AccountsSection({ accounts, transactions, onCreateAccount, onDeleteAccount }) {
  return (
    <section className="mb-4">
      <div className="card shadow glass-card">
        <div className="card-body">
          <h2 className="mb-4 fw-bold" style={{ color: '#1e293b' }}>
            <i className="bi bi-bank me-2" style={{ color: '#6366f1' }}></i>
            Accounts
          </h2>
          
          <form onSubmit={onCreateAccount} className="mb-4">
            <div className="input-group">
              <span className="input-group-text bg-light">
                <i className="bi bi-plus-circle"></i>
              </span>
              <input
                name="accountName"
                className="form-control"
                placeholder="New account name"
                required
              />
              <button type="submit" className="btn btn-primary">
                <i className="bi bi-check-lg me-1"></i>
                Create Account
              </button>
            </div>
          </form>

          <div className="row g-3">
            {accounts.map(account => {
              const accTx = transactions.filter(t => t.account_id === account.id);
              const totalSpend = accTx.filter(t => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0);
              const totalCredit = accTx.filter(t => t.amount > 0).reduce((s, t) => s + t.amount, 0);
              const balance = totalCredit - totalSpend;
              
              const gradients = [
                'linear-gradient(135deg, #6366f1 0%, #818cf8 100%)',
                'linear-gradient(135deg, #ec4899 0%, #f472b6 100%)',
                'linear-gradient(135deg, #8b5cf6 0%, #a78bfa 100%)',
                'linear-gradient(135deg, #10b981 0%, #34d399 100%)',
                'linear-gradient(135deg, #f59e0b 0%, #fbbf24 100%)',
                'linear-gradient(135deg, #3b82f6 0%, #60a5fa 100%)'
              ];
              const gradient = gradients[account.id % gradients.length];
              
              return (
                <div key={account.id} className="col-md-6 col-lg-4">
                  <div 
                    className="card h-100 border-0 shadow-lg glass-card" 
                  >
                    <div className="card-body" style={{ color: '#1e293b', position: 'relative' }}>
                      <button
                        onClick={() => onDeleteAccount(account.id, account.name)}
                        className="btn btn-sm btn-outline-danger"
                        style={{
                          position: 'absolute',
                          top: '12px',
                          right: '12px',
                          borderRadius: '8px',
                          padding: '4px 8px'
                        }}
                        title="Delete account"
                      >
                        <i className="bi bi-trash"></i>
                      </button>
                      <h5 className="d-flex align-items-center gap-2 mb-3 fw-bold" style={{ color: '#1e293b' }}>
                        <i className="bi bi-credit-card-2-front" style={{ color: '#6366f1' }}></i>
                        {account.name}
                      </h5>
                      <hr style={{ borderColor: '#e2e8f0', margin: '1rem 0' }} />
                      <div className="d-flex justify-content-between mb-2" style={{ color: '#1e293b' }}>
                        <span>
                          <i className="bi bi-arrow-down me-1" style={{ color: '#ef4444' }}></i>Spend:
                        </span>
                        <strong style={{ color: '#ef4444' }}>₹{totalSpend.toLocaleString('en-IN', {minimumFractionDigits:2})}</strong>
                      </div>
                      <div className="d-flex justify-content-between mb-2" style={{ color: '#1e293b' }}>
                        <span>
                          <i className="bi bi-arrow-up me-1" style={{ color: '#10b981' }}></i>Credit:
                        </span>
                        <strong style={{ color: '#10b981' }}>₹{totalCredit.toLocaleString('en-IN', {minimumFractionDigits:2})}</strong>
                      </div>
                      <div className="d-flex justify-content-between pt-3 mt-3" style={{ borderTop: '1px solid #e2e8f0', color: '#1e293b' }}>
                        <span>
                          <i className="bi bi-wallet2 me-1" style={{ color: '#6366f1' }}></i>Balance:
                        </span>
                        <strong className="fs-5" style={{ color: '#6366f1' }}>₹{balance.toLocaleString('en-IN', {minimumFractionDigits:2})}</strong>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
