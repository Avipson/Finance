import { aggregateTransactionsByGroup, computeAnalyticsMetrics, convertToCSV } from './analytics';

describe('Analytics Utils', () => {
  const sampleTransactions = [
    { id: 1, amount: -1000, date: '2025-01-01', category: 'Food', payment_method_id: 1 },
    { id: 2, amount: -2000, date: '2025-01-15', category: 'Transport', payment_method_id: 2 },
    { id: 3, amount: -1500, date: '2025-02-01', category: 'Food', payment_method_id: 1 },
    { id: 4, amount: 5000, date: '2025-02-15', category: 'Salary', payment_method_id: 3 },
  ];

  const samplePaymentMethods = [
    { id: 1, name: 'Credit Card', method_type: 'CREDIT_CARD' },
    { id: 2, name: 'UPI', method_type: 'UPI' },
    { id: 3, name: 'Bank Transfer', method_type: 'BANK_TRANSFER' },
  ];

  describe('aggregateTransactionsByGroup', () => {
    it('should aggregate by category correctly', () => {
      const result = aggregateTransactionsByGroup(sampleTransactions, 'category', samplePaymentMethods);
      expect(result).toEqual({
        'Food': 2500,
        'Transport': 2000
      });
    });

    it('should aggregate by month correctly', () => {
      const result = aggregateTransactionsByGroup(sampleTransactions, 'month', samplePaymentMethods);
      expect(result).toEqual({
        '2025-01': 3000,
        '2025-02': 1500
      });
    });

    it('should aggregate by payment method correctly', () => {
      const result = aggregateTransactionsByGroup(sampleTransactions, 'payment', samplePaymentMethods);
      expect(result).toEqual({
        'Credit Card': 2500,
        'UPI': 2000
      });
    });

    it('should respect date range filters', () => {
      const result = aggregateTransactionsByGroup(sampleTransactions, 'category', samplePaymentMethods, {
        startDate: '2025-02-01',
        endDate: '2025-02-28'
      });
      expect(result).toEqual({
        'Food': 1500
      });
    });

    it('should respect topN filter', () => {
      const result = aggregateTransactionsByGroup(sampleTransactions, 'category', samplePaymentMethods, {
        topN: 1
      });
      expect(result).toEqual({
        'Food': 2500,
        'Other': 2000
      });
    });
  });

  describe('computeAnalyticsMetrics', () => {
    it('should compute basic metrics correctly', () => {
      const metrics = computeAnalyticsMetrics(sampleTransactions, samplePaymentMethods);
      expect(metrics).toEqual({
        totalSpend: 4500,
        transactionCount: 3,
        topCategory: 'Food',
        topPayment: 'Credit Card',
        avgPerMonth: 2250,
        highestMonth: '2025-01',
        highestAmount: 3000,
        monthMap: {
          '2025-01': 3000,
          '2025-02': 1500
        },
        catMap: {
          'Food': 2500,
          'Transport': 2000
        },
        pmMap: {
          'Credit Card': 2500,
          'UPI': 2000
        }
      });
    });

    it('should handle empty transactions', () => {
      const metrics = computeAnalyticsMetrics([], samplePaymentMethods);
      expect(metrics.totalSpend).toBe(0);
      expect(metrics.transactionCount).toBe(0);
      expect(metrics.topCategory).toBe('N/A');
    });
  });

  describe('convertToCSV', () => {
    it('should convert data to CSV format', () => {
      const data = { Food: 2500, Transport: 2000 };
      const csv = convertToCSV(data);
      expect(csv).toBe('Label,Amount\\nFood,"2,500.00"\\nTransport,"2,000.00"');
    });

    it('should handle empty data', () => {
      const csv = convertToCSV({});
      expect(csv).toBe('Label,Amount');
    });
  });
});