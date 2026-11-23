import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import DashboardCard from '../components/common/DashboardCard';
import Modal from '../components/common/Modal';
import {
  CreditCard,
  Plus,
  CheckCircle,
  Search,
  FileText,
  ShieldCheck,
  CheckCircle2,
  Download,
  Printer,
  Smartphone,
  Lock,
  ArrowRight
} from 'lucide-react';

export default function Fees() {
  const { user, hasRole } = useAuth();
  const isStudent = user?.role === 'STUDENT';
  const canManage = hasRole(['SCHOOL_ADMIN', 'PRINCIPAL', 'ACCOUNTANT']);

  const [invoices, setInvoices] = useState([]);
  const [feeStructures, setFeeStructures] = useState([]);
  const [summary, setSummary] = useState(null);
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [academicYears, setAcademicYears] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Modals
  const [isCreateInvoiceOpen, setIsCreateInvoiceOpen] = useState(false);
  const [isRecordPaymentOpen, setIsRecordPaymentOpen] = useState(false);
  const [isCreateStructureOpen, setIsCreateStructureOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);

  // Student Online Payment Modal State
  const [payInvoice, setPayInvoice] = useState(null);
  const [payMethod, setPayMethod] = useState('UPI'); // 'UPI' | 'CARD' | 'NET_BANKING'
  const [upiId, setUpiId] = useState(`${user?.email?.split('@')[0].toLowerCase() || 'student'}@oksbi`);
  const [cardNumber, setCardNumber] = useState('4532 •••• •••• 8891');
  const [selectedBank, setSelectedBank] = useState('HDFC Bank');
  const [paymentSuccessData, setPaymentSuccessData] = useState(null);

  // Forms
  const [invoiceForm, setInvoiceForm] = useState({
    studentId: '',
    dueDate: '',
    items: [{ feeStructureId: '', description: 'Tuition Fee', amount: 15000 }],
  });

  const [paymentForm, setPaymentForm] = useState({
    invoiceId: '',
    amount: '',
    paymentMethod: 'UPI',
    transactionReference: '',
  });

  const [structureForm, setStructureForm] = useState({
    academicYearId: '',
    classId: '',
    feeName: '',
    amount: '',
    isMandatory: true,
  });

  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (!isStudent) {
      loadMetadata();
    }
    loadInvoicesAndSummary();
  }, [search, statusFilter]);

  async function loadMetadata() {
    try {
      const [studRes, clsRes, ayRes, fsRes] = await Promise.all([
        api.students.getAll(),
        api.academics.getClasses(),
        api.academics.getAcademicYears(),
        api.fees.getStructures(),
      ]);
      if (studRes.students) setStudents(studRes.students);
      if (clsRes.classes) setClasses(clsRes.classes);
      if (ayRes.academicYears) setAcademicYears(ayRes.academicYears);
      if (fsRes.feeStructures) setFeeStructures(fsRes.feeStructures);

      if (ayRes.academicYears?.length > 0 && clsRes.classes?.length > 0) {
        setStructureForm((f) => ({
          ...f,
          academicYearId: ayRes.academicYears[0].id,
          classId: clsRes.classes[0].id,
        }));
      }
      if (studRes.students?.length > 0) {
        setInvoiceForm((f) => ({ ...f, studentId: studRes.students[0].id }));
      }
    } catch (err) {
      console.error(err);
    }
  }

  async function loadInvoicesAndSummary() {
    try {
      setLoading(true);
      const params = {};
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;

      const [invRes, sumRes] = await Promise.all([
        api.fees.getInvoices(params),
        api.fees.getSummary(),
      ]);

      if (invRes.success) setInvoices(invRes.invoices || []);
      if (sumRes.success) setSummary(sumRes.summary);
    } catch (err) {
      setError(err.message || 'Failed to load fee information.');
    } finally {
      setLoading(false);
    }
  }

  async function handleOpenInvoiceDetails(id) {
    try {
      const res = await api.fees.getInvoice(id);
      if (res.success) {
        setSelectedInvoice(res.invoice);
      }
    } catch (err) {
      alert(err.message);
    }
  }

  function handleOpenStudentPay(inv) {
    const dueAmount = Number(inv.total_amount) - Number(inv.amount_paid);
    setPayInvoice(inv);
    setPaymentSuccessData(null);
    setFormError('');
    setIsRecordPaymentOpen(true);
  }

  async function handleConfirmOnlinePayment(e) {
    e.preventDefault();
    if (!payInvoice) return;
    setFormError('');
    try {
      setFormSubmitting(true);
      const dueAmount = Number(payInvoice.total_amount) - Number(payInvoice.amount_paid);
      const ref = `TXN-SKCT-${payMethod}-${Math.floor(100000 + Math.random() * 900000)}`;

      const res = await api.fees.recordPayment({
        invoiceId: payInvoice.id,
        amount: dueAmount.toString(),
        paymentMethod: payMethod,
        transactionReference: ref,
      });

      if (res.success) {
        setPaymentSuccessData({
          transactionReference: ref,
          amount: dueAmount,
          method: payMethod,
          paidAt: new Date().toISOString(),
          invoiceNumber: payInvoice.invoice_number,
        });
        loadInvoicesAndSummary();
      }
    } catch (err) {
      setFormError(err.message || 'Online payment failed.');
    } finally {
      setFormSubmitting(false);
    }
  }

  async function handleCreateInvoice(e) {
    e.preventDefault();
    setFormError('');
    try {
      setFormSubmitting(true);
      const res = await api.fees.createInvoice(invoiceForm);
      if (res.success) {
        setIsCreateInvoiceOpen(false);
        loadInvoicesAndSummary();
      }
    } catch (err) {
      setFormError(err.message || 'Failed to generate invoice.');
    } finally {
      setFormSubmitting(false);
    }
  }

  async function handleRecordPayment(e) {
    e.preventDefault();
    setFormError('');
    try {
      setFormSubmitting(true);
      const res = await api.fees.recordPayment(paymentForm);
      if (res.success) {
        setIsRecordPaymentOpen(false);
        if (selectedInvoice && selectedInvoice.id === paymentForm.invoiceId) {
          handleOpenInvoiceDetails(paymentForm.invoiceId);
        }
        loadInvoicesAndSummary();
      }
    } catch (err) {
      setFormError(err.message || 'Failed to record payment transaction.');
    } finally {
      setFormSubmitting(false);
    }
  }

  async function handleCreateStructure(e) {
    e.preventDefault();
    setFormError('');
    try {
      setFormSubmitting(true);
      const res = await api.fees.createStructure(structureForm);
      if (res.success) {
        setIsCreateStructureOpen(false);
        const fsRes = await api.fees.getStructures();
        if (fsRes.feeStructures) setFeeStructures(fsRes.feeStructures);
      }
    } catch (err) {
      setFormError(err.message || 'Failed to create fee structure.');
    } finally {
      setFormSubmitting(false);
    }
  }

  // ==========================================
  // 1. STUDENT VIEW: Online Fee Payment Portal
  // ==========================================
  if (isStudent) {
    const unpaidInvoices = invoices.filter((i) => i.status !== 'PAID');
    const paidInvoices = invoices.filter((i) => i.status === 'PAID');

    return (
      <div style={{ maxWidth: '1100px', margin: '0 auto', paddingBottom: '40px' }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <h1 style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text-primary)', margin: 0 }}>
              Online Fee Payment Portal
            </h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginTop: '4px' }}>
              Sri Krishna College of Technology • Autonomous Examination & Institutional Dues
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'var(--bg-subtle)', border: '1px solid var(--border-color)', padding: '6px 14px', borderRadius: '8px' }}>
            <Lock size={15} color="#16A34A" />
            <span style={{ fontSize: '12px', fontWeight: '700', color: '#166534' }}>
              256-Bit SSL Encrypted Campus Payment Gateway
            </span>
          </div>
        </div>

        <ErrorMessage message={error} />

        {/* Pending Invoices Card */}
        <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '16px', border: '1px solid var(--border-color)', overflow: 'hidden', marginBottom: '28px', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
          <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h2 style={{ fontSize: '17px', fontWeight: '800', color: 'var(--text-primary)', margin: 0 }}>
                Pending Institutional Invoices
              </h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '13px', margin: '3px 0 0' }}>
                Pay examination fees, skill certifications, and academic fees online
              </p>
            </div>
            <span style={{ fontSize: '12px', fontWeight: '700', color: '#DC2626', backgroundColor: '#FEF2F2', padding: '4px 10px', borderRadius: '6px' }}>
              {unpaidInvoices.length} Pending
            </span>
          </div>

          <div style={{ padding: 0 }}>
            {loading ? (
              <LoadingSpinner message="Checking outstanding fee balance..." />
            ) : unpaidInvoices.length === 0 ? (
              <div style={{ padding: '36px', textAlign: 'center', color: '#166534', backgroundColor: '#F0FDF4' }}>
                <CheckCircle2 size={36} color="#16A34A" style={{ margin: '0 auto 8px' }} />
                <div style={{ fontSize: '16px', fontWeight: '800' }}>No Pending Dues!</div>
                <div style={{ fontSize: '13px', color: '#15803D', marginTop: '2px' }}>
                  All your college examination and semester fees are fully settled.
                </div>
              </div>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ backgroundColor: 'var(--bg-subtle)', borderBottom: '1px solid var(--border-color)' }}>
                    <th style={{ padding: '14px 20px', fontSize: '12px', color: 'var(--text-muted)', fontWeight: '700' }}>INVOICE NO</th>
                    <th style={{ padding: '14px 20px', fontSize: '12px', color: 'var(--text-muted)', fontWeight: '700' }}>FEE DESCRIPTION</th>
                    <th style={{ padding: '14px 20px', fontSize: '12px', color: 'var(--text-muted)', fontWeight: '700' }}>DUE DATE</th>
                    <th style={{ padding: '14px 20px', fontSize: '12px', color: 'var(--text-muted)', fontWeight: '700' }}>TOTAL AMOUNT</th>
                    <th style={{ padding: '14px 20px', fontSize: '12px', color: 'var(--text-muted)', fontWeight: '700' }}>STATUS</th>
                    <th style={{ padding: '14px 20px', fontSize: '12px', color: 'var(--text-muted)', fontWeight: '700', textAlign: 'right' }}>ACTION</th>
                  </tr>
                </thead>
                <tbody>
                  {unpaidInvoices.map((inv) => {
                    const due = Number(inv.total_amount) - Number(inv.amount_paid);
                    return (
                      <tr key={inv.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                        <td style={{ padding: '14px 20px', fontWeight: '800', color: '#2563EB', fontSize: '13px' }}>
                          <code>{inv.invoice_number}</code>
                        </td>
                        <td style={{ padding: '14px 20px', fontSize: '13.5px', fontWeight: '700', color: 'var(--text-primary)' }}>
                          End Semester Autonomous Examination Fee (Nov/Dec 2026)
                        </td>
                        <td style={{ padding: '14px 20px', fontSize: '13px', color: '#DC2626', fontWeight: '700' }}>
                          {inv.due_date ? new Date(inv.due_date).toLocaleDateString() : 'Immediate'}
                        </td>
                        <td style={{ padding: '14px 20px', fontSize: '16px', fontWeight: '800', color: 'var(--text-primary)' }}>
                          ₹{due.toLocaleString()}
                        </td>
                        <td style={{ padding: '14px 20px' }}>
                          <span style={{ backgroundColor: '#FEF2F2', color: '#DC2626', padding: '3px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: '800' }}>
                            {inv.status}
                          </span>
                        </td>
                        <td style={{ padding: '14px 20px', textAlign: 'right' }}>
                          <button
                            type="button"
                            className="btn btn-primary"
                            onClick={() => handleOpenStudentPay(inv)}
                            style={{ padding: '8px 18px', fontWeight: '800', fontSize: '13px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                          >
                            <CreditCard size={15} />
                            <span>Pay ₹{due.toLocaleString()} Now</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Paid Fee History & Receipts Card */}
        <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '16px', border: '1px solid #E2E8F0', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
          <div style={{ padding: '20px 24px', borderBottom: '1px solid #F1F5F9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h2 style={{ fontSize: '17px', fontWeight: '800', color: 'var(--text-primary)', margin: 0 }}>
                Payment Receipts & Transaction History
              </h2>
              <p style={{ color: '#64748B', fontSize: '13px', margin: '3px 0 0' }}>
                Download official computerized receipts for tax / scholarship submission
              </p>
            </div>
            <span style={{ fontSize: '12px', fontWeight: '700', color: '#16A34A', backgroundColor: '#DCFCE7', padding: '4px 10px', borderRadius: '6px' }}>
              {paidInvoices.length} Settled
            </span>
          </div>

          <div style={{ padding: 0 }}>
            {paidInvoices.length === 0 ? (
              <div style={{ padding: '32px', textAlign: 'center', color: '#64748B', fontSize: '13.5px' }}>
                No completed payments yet. Once you settle fees above, receipts will appear here.
              </div>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ backgroundColor: 'var(--bg-subtle)', borderBottom: '1px solid var(--border-color)' }}>
                    <th style={{ padding: '14px 20px', fontSize: '12px', color: 'var(--text-muted)', fontWeight: '700' }}>INVOICE REF</th>
                    <th style={{ padding: '14px 20px', fontSize: '12px', color: 'var(--text-muted)', fontWeight: '700' }}>DESCRIPTION</th>
                    <th style={{ padding: '14px 20px', fontSize: '12px', color: 'var(--text-muted)', fontWeight: '700' }}>SETTLED DATE</th>
                    <th style={{ padding: '14px 20px', fontSize: '12px', color: 'var(--text-muted)', fontWeight: '700' }}>AMOUNT</th>
                    <th style={{ padding: '14px 20px', fontSize: '12px', color: 'var(--text-muted)', fontWeight: '700' }}>STATUS</th>
                    <th style={{ padding: '14px 20px', fontSize: '12px', color: 'var(--text-muted)', fontWeight: '700', textAlign: 'right' }}>RECEIPT</th>
                  </tr>
                </thead>
                <tbody>
                  {paidInvoices.map((inv) => (
                    <tr key={inv.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                      <td style={{ padding: '14px 20px', fontWeight: '800', color: '#2563EB', fontSize: '13px' }}>
                        <code>{inv.invoice_number}</code>
                      </td>
                      <td style={{ padding: '14px 20px', fontSize: '13.5px', fontWeight: '700', color: 'var(--text-primary)' }}>
                        End Semester Autonomous Examination Fee
                      </td>
                      <td style={{ padding: '14px 20px', fontSize: '13px', color: 'var(--text-secondary)' }}>
                        {new Date(inv.issue_date).toLocaleDateString()}
                      </td>
                      <td style={{ padding: '14px 20px', fontSize: '15px', fontWeight: '800', color: '#16A34A' }}>
                        ₹{Number(inv.total_amount).toLocaleString()}
                      </td>
                      <td style={{ padding: '14px 20px' }}>
                        <span style={{ backgroundColor: '#DCFCE7', color: '#166534', padding: '3px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: '800' }}>
                          PAID
                        </span>
                      </td>
                      <td style={{ padding: '14px 20px', textAlign: 'right' }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleOpenInvoiceDetails(inv.id)}
                          style={{ fontWeight: '700', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                        >
                          <Download size={13} /> View Receipt
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Student Payment Gateway Modal */}
        {payInvoice && (
          <Modal
            isOpen={isRecordPaymentOpen}
            onClose={() => setIsRecordPaymentOpen(false)}
            title={paymentSuccessData ? 'Payment Receipt' : `Pay Fees: ${payInvoice.invoice_number}`}
            maxWidth={540}
          >
            {paymentSuccessData ? (
              <div style={{ textAlign: 'center', padding: '16px 0' }}>
                <div style={{ width: '64px', height: '64px', borderRadius: '50%', backgroundColor: '#DCFCE7', color: '#16A34A', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                  <CheckCircle2 size={36} />
                </div>
                <h3 style={{ fontSize: '20px', fontWeight: '800', color: 'var(--text-primary)', margin: '0 0 6px 0' }}>
                  Payment Successful!
                </h3>
                <p style={{ color: '#64748B', fontSize: '13.5px', margin: '0 0 20px 0' }}>
                  Your fee payment has been confirmed and recorded in SKCT Treasury accounts.
                </p>

                <div style={{ backgroundColor: 'var(--bg-subtle)', border: '1px solid var(--border-color)', borderRadius: '10px', padding: '16px', textAlign: 'left', fontSize: '13px', display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '24px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Transaction ID:</span>
                    <strong style={{ color: 'var(--brand-l20)' }}>{paymentSuccessData.transactionReference}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Amount Paid:</span>
                    <strong style={{ color: '#16A34A', fontSize: '15px' }}>₹{paymentSuccessData.amount.toLocaleString()}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Payment Mode:</span>
                    <strong style={{ color: 'var(--text-primary)' }}>{paymentSuccessData.method}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#64748B' }}>Date & Timestamp:</span>
                    <strong>{new Date(paymentSuccessData.paidAt).toLocaleString()}</strong>
                  </div>
                </div>

                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setIsRecordPaymentOpen(false)}
                  style={{ width: '100%', fontWeight: '700' }}
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleConfirmOnlinePayment}>
                <ErrorMessage message={formError} />

                {/* Amount Summary */}
                <div style={{ backgroundColor: '#F0F9FF', border: '1px solid #BAE6FD', padding: '16px', borderRadius: '10px', marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontSize: '12px', color: '#0284C7', fontWeight: '700', textTransform: 'uppercase' }}>Amount to Pay</div>
                    <div style={{ fontSize: '24px', fontWeight: '900', color: 'var(--text-primary)', marginTop: '2px' }}>
                      ₹{(Number(payInvoice.total_amount) - Number(payInvoice.amount_paid)).toLocaleString()}
                    </div>
                  </div>
                  <div style={{ fontSize: '12px', color: '#64748B', textAlign: 'right' }}>
                    SKCT Exam Fee Nov 2026<br />
                    <code>{payInvoice.invoice_number}</code>
                  </div>
                </div>

                {/* Payment Methods */}
                <div style={{ marginBottom: '18px' }}>
                  <label className="form-label" style={{ marginBottom: '10px' }}>Choose Payment Option</label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
                    {[
                      { id: 'UPI', label: 'UPI / QR', icon: Smartphone },
                      { id: 'CARD', label: 'Debit Card', icon: CreditCard },
                      { id: 'NET_BANKING', label: 'Net Banking', icon: FileText },
                    ].map((m) => {
                      const Icon = m.icon;
                      const selected = payMethod === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setPayMethod(m.id)}
                          style={{
                            padding: '12px 8px',
                            borderRadius: '10px',
                            border: selected ? '2px solid var(--brand-d20)' : '1px solid var(--border-color)',
                            backgroundColor: selected ? 'rgba(0, 106, 204, 0.15)' : 'var(--bg-card)',
                            color: selected ? 'var(--brand-l20)' : 'var(--text-muted)',
                            cursor: 'pointer',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            gap: '6px',
                            fontWeight: '700',
                            fontSize: '12px'
                          }}
                        >
                          <Icon size={18} />
                          <span>{m.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Dynamic Payment Details */}
                {payMethod === 'UPI' && (
                  <div className="form-group" style={{ marginBottom: '20px' }}>
                    <label className="form-label">Virtual Payment Address (UPI ID) *</label>
                    <input
                      type="text"
                      className="form-control"
                      required
                      placeholder="e.g. mobile@upi or student@oksbi"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                    />
                    <div style={{ fontSize: '11px', color: '#64748B', marginTop: '4px' }}>
                      Google Pay, PhonePe, Paytm, BHIM or any UPI handle accepted.
                    </div>
                  </div>
                )}

                {payMethod === 'CARD' && (
                  <div style={{ marginBottom: '20px' }}>
                    <div className="form-group" style={{ marginBottom: '10px' }}>
                      <label className="form-label">Card Number</label>
                      <input
                        type="text"
                        className="form-control"
                        value={cardNumber}
                        onChange={(e) => setCardNumber(e.target.value)}
                      />
                    </div>
                    <div className="form-row">
                      <div className="form-group">
                        <label className="form-label">Expiry</label>
                        <input type="text" className="form-control" placeholder="12/28" defaultValue="08/29" />
                      </div>
                      <div className="form-group">
                        <label className="form-label">CVV</label>
                        <input type="password" className="form-control" maxLength="3" placeholder="•••" defaultValue="892" />
                      </div>
                    </div>
                  </div>
                )}

                {payMethod === 'NET_BANKING' && (
                  <div className="form-group" style={{ marginBottom: '20px' }}>
                    <label className="form-label">Select Bank</label>
                    <select
                      className="form-control"
                      value={selectedBank}
                      onChange={(e) => setSelectedBank(e.target.value)}
                    >
                      <option value="HDFC Bank">HDFC Bank</option>
                      <option value="State Bank of India">State Bank of India (SBI)</option>
                      <option value="ICICI Bank">ICICI Bank</option>
                      <option value="Canara Bank">Canara Bank</option>
                      <option value="Axis Bank">Axis Bank</option>
                    </select>
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setIsRecordPaymentOpen(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={formSubmitting} style={{ fontWeight: '800' }}>
                    {formSubmitting ? 'Authorizing Payment...' : `Confirm & Pay ₹${(Number(payInvoice.total_amount) - Number(payInvoice.amount_paid)).toLocaleString()}`}
                  </button>
                </div>
              </form>
            )}
          </Modal>
        )}

        {/* View Invoice Details Modal */}
        {selectedInvoice && (
          <Modal
            isOpen={!!selectedInvoice}
            onClose={() => setSelectedInvoice(null)}
            title={`Invoice: ${selectedInvoice.invoice_number}`}
            maxWidth={620}
          >
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 14, marginBottom: 16 }}>
              <div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Student Name</div>
                <strong>{selectedInvoice.student_name} ({selectedInvoice.admission_number})</strong>
              </div>
              <div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Payment Status</div>
                <span className={`badge ${selectedInvoice.status === 'PAID' ? 'badge-success' : 'badge-danger'}`}>
                  {selectedInvoice.status}
                </span>
              </div>
              <div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Issue Date</div>
                <div>{new Date(selectedInvoice.issue_date).toLocaleDateString()}</div>
              </div>
              <div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Total Invoiced</div>
                <div style={{ fontSize: 16, fontWeight: 800 }}>₹{Number(selectedInvoice.total_amount).toLocaleString()}</div>
              </div>
            </div>

            <h4 style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 8 }}>
              Invoice Items
            </h4>
            <table className="data-table" style={{ marginBottom: 16 }}>
              <thead>
                <tr>
                  <th>Description</th>
                  <th style={{ textAlign: 'right' }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {selectedInvoice.items?.map((item) => (
                  <tr key={item.id}>
                    <td>{item.description}</td>
                    <td style={{ textAlign: 'right', fontWeight: 600 }}>₹{Number(item.amount).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <h4 style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 8 }}>
              Recorded Payment Receipts
            </h4>
            {selectedInvoice.payments?.length === 0 ? (
              <p style={{ fontSize: 13, color: 'var(--text-muted)', padding: 12, background: 'var(--bg-subtle)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)' }}>
                No payments received yet.
              </p>
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Ref</th>
                    <th>Amount</th>
                    <th>Mode</th>
                    <th>Status</th>
                    <th>Paid Date</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedInvoice.payments?.map((p) => (
                    <tr key={p.id}>
                      <td><code>{p.transaction_reference}</code></td>
                      <td style={{ fontWeight: 600 }}>₹{Number(p.amount).toLocaleString()}</td>
                      <td>{p.payment_method}</td>
                      <td><span className="badge badge-success">{p.status}</span></td>
                      <td>{new Date(p.paid_at || p.created_at).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Modal>
        )}
      </div>
    );
  }

  // ==========================================
  // 2. ADMIN / ACCOUNTANT VIEW: Management Portal
  // ==========================================
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 700 }}>Fee Management & Accounting</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>
            Manage fee heads, invoice generations, transaction payments, and balance tracking
          </p>
        </div>
        {canManage && (
          <div style={{ display: 'flex', gap: 10 }}>
            <button className="btn btn-secondary" onClick={() => setIsCreateStructureOpen(true)}>
              <Plus size={15} /> Fee Head
            </button>
            <button className="btn btn-primary" onClick={() => setIsCreateInvoiceOpen(true)}>
              <Plus size={15} /> Issue Invoice
            </button>
          </div>
        )}
      </div>

      <ErrorMessage message={error} />

      {/* Summary Cards */}
      {summary && (
        <div className="stats-grid">
          <DashboardCard
            title="Total Billed"
            value={`₹${summary.totalInvoiced.toLocaleString()}`}
            subtext={`${summary.totalInvoices} Invoices Issued`}
            icon={CreditCard}
            color="blue"
          />
          <DashboardCard
            title="Total Collected"
            value={`₹${summary.totalCollected.toLocaleString()}`}
            subtext={`${summary.paidInvoices} Settled Invoices`}
            icon={CheckCircle}
            color="teal"
          />
          <DashboardCard
            title="Outstanding Dues"
            value={`₹${summary.outstandingBalance.toLocaleString()}`}
            subtext={`${summary.unpaidInvoices} Unpaid Invoices`}
            icon={CreditCard}
            color="rose"
          />
        </div>
      )}

      {/* Search & Filters */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-body" style={{ padding: '14px 20px', display: 'flex', gap: 14, flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 260 }}>
            <Search size={16} style={{ position: 'absolute', left: 12, top: 11, color: 'var(--text-muted)' }} />
            <input
              type="text"
              className="form-control"
              style={{ paddingLeft: 36 }}
              placeholder="Search by student name, invoice number..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div style={{ minWidth: 160 }}>
            <select
              className="form-control"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="UNPAID">Unpaid</option>
              <option value="PARTIAL">Partial</option>
              <option value="PAID">Paid</option>
            </select>
          </div>
        </div>
      </div>

      {/* Invoices Data Table */}
      <div className="card">
        <div className="card-body" style={{ padding: 0 }}>
          {loading ? (
            <LoadingSpinner message="Loading invoices..." />
          ) : invoices.length === 0 ? (
            <div style={{ padding: 36, textAlign: 'center', color: 'var(--text-muted)' }}>
              No invoices found matching criteria.
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Invoice No</th>
                  <th>Student Name</th>
                  <th>Class</th>
                  <th>Issue Date</th>
                  <th>Due Date</th>
                  <th>Total Amount</th>
                  <th>Amount Paid</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((inv) => (
                  <tr key={inv.id}>
                    <td><code>{inv.invoice_number}</code></td>
                    <td style={{ fontWeight: 600 }}>{inv.student_name}</td>
                    <td>{inv.class_name ? `${inv.class_name} - ${inv.section_name}` : '-'}</td>
                    <td>{new Date(inv.issue_date).toLocaleDateString()}</td>
                    <td>{inv.due_date ? new Date(inv.due_date).toLocaleDateString() : '-'}</td>
                    <td style={{ fontWeight: 700 }}>₹{Number(inv.total_amount).toLocaleString()}</td>
                    <td style={{ color: 'var(--brand-teal)', fontWeight: 600 }}>
                      ₹{Number(inv.amount_paid).toLocaleString()}
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          inv.status === 'PAID'
                            ? 'badge-success'
                            : inv.status === 'PARTIAL'
                            ? 'badge-warning'
                            : 'badge-danger'
                        }`}
                      >
                        {inv.status}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleOpenInvoiceDetails(inv.id)}
                        >
                          Details
                        </button>
                        {canManage && inv.status !== 'PAID' && (
                          <button
                            className="btn btn-teal btn-sm"
                            onClick={() => {
                              const remaining = Number(inv.total_amount) - Number(inv.amount_paid);
                              setPaymentForm({
                                invoiceId: inv.id,
                                amount: remaining.toString(),
                                paymentMethod: 'UPI',
                                transactionReference: '',
                              });
                              setIsRecordPaymentOpen(true);
                            }}
                          >
                            Pay
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Create Invoice Modal */}
      <Modal isOpen={isCreateInvoiceOpen} onClose={() => setIsCreateInvoiceOpen(false)} title="Issue Student Invoice">
        <ErrorMessage message={formError} />
        <form onSubmit={handleCreateInvoice}>
          <div className="form-group">
            <label className="form-label">Student *</label>
            <select
              className="form-control"
              required
              value={invoiceForm.studentId}
              onChange={(e) => setInvoiceForm({ ...invoiceForm, studentId: e.target.value })}
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.full_name} ({s.admission_number})
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Payment Due Date</label>
            <input
              type="date"
              className="form-control"
              value={invoiceForm.dueDate}
              onChange={(e) => setInvoiceForm({ ...invoiceForm, dueDate: e.target.value })}
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Fee Item Description *</label>
              <input
                type="text"
                className="form-control"
                required
                value={invoiceForm.items[0]?.description}
                onChange={(e) => {
                  const items = [...invoiceForm.items];
                  items[0].description = e.target.value;
                  setInvoiceForm({ ...invoiceForm, items });
                }}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Amount (₹) *</label>
              <input
                type="number"
                min="1"
                className="form-control"
                required
                value={invoiceForm.items[0]?.amount}
                onChange={(e) => {
                  const items = [...invoiceForm.items];
                  items[0].amount = e.target.value;
                  setInvoiceForm({ ...invoiceForm, items });
                }}
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsCreateInvoiceOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={formSubmitting}>
              {formSubmitting ? 'Generating...' : 'Issue Invoice'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Record Payment Modal */}
      <Modal isOpen={isRecordPaymentOpen} onClose={() => setIsRecordPaymentOpen(false)} title="Record Fee Payment">
        <ErrorMessage message={formError} />
        <form onSubmit={handleRecordPayment}>
          <div className="form-group">
            <label className="form-label">Payment Amount (₹) *</label>
            <input
              type="number"
              min="1"
              className="form-control"
              required
              value={paymentForm.amount}
              onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Payment Mode *</label>
            <select
              className="form-control"
              required
              value={paymentForm.paymentMethod}
              onChange={(e) => setPaymentForm({ ...paymentForm, paymentMethod: e.target.value })}
            >
              <option value="UPI">UPI / Digital</option>
              <option value="BANK_TRANSFER">Bank NEFT/RTGS</option>
              <option value="CHEQUE">Cheque / Demand Draft</option>
              <option value="CASH">Cash Counter</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Transaction / Cheque Reference</label>
            <input
              type="text"
              className="form-control"
              placeholder="e.g. UPI-REF-909282"
              value={paymentForm.transactionReference}
              onChange={(e) => setPaymentForm({ ...paymentForm, transactionReference: e.target.value })}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsRecordPaymentOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-teal" disabled={formSubmitting}>
              {formSubmitting ? 'Recording...' : 'Confirm Payment'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Create Fee Structure Modal */}
      <Modal isOpen={isCreateStructureOpen} onClose={() => setIsCreateStructureOpen(false)} title="Add Fee Structure Head">
        <ErrorMessage message={formError} />
        <form onSubmit={handleCreateStructure}>
          <div className="form-group">
            <label className="form-label">Fee Head Name *</label>
            <input
              type="text"
              className="form-control"
              placeholder="e.g. Science Lab Fee, Library Annual Fee"
              required
              value={structureForm.feeName}
              onChange={(e) => setStructureForm({ ...structureForm, feeName: e.target.value })}
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Class *</label>
              <select
                className="form-control"
                required
                value={structureForm.classId}
                onChange={(e) => setStructureForm({ ...structureForm, classId: e.target.value })}
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>{c.class_name}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Academic Year *</label>
              <select
                className="form-control"
                required
                value={structureForm.academicYearId}
                onChange={(e) => setStructureForm({ ...structureForm, academicYearId: e.target.value })}
              >
                {academicYears.map((ay) => (
                  <option key={ay.id} value={ay.id}>{ay.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Standard Amount (₹) *</label>
            <input
              type="number"
              min="0"
              className="form-control"
              required
              value={structureForm.amount}
              onChange={(e) => setStructureForm({ ...structureForm, amount: e.target.value })}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsCreateStructureOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={formSubmitting}>
              {formSubmitting ? 'Saving...' : 'Add Fee Head'}
            </button>
          </div>
        </form>
      </Modal>

      {/* View Invoice Details Modal */}
      {selectedInvoice && (
        <Modal
          isOpen={!!selectedInvoice}
          onClose={() => setSelectedInvoice(null)}
          title={`Invoice: ${selectedInvoice.invoice_number}`}
          maxWidth={620}
        >
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 14, marginBottom: 16 }}>
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Student Name</div>
              <strong>{selectedInvoice.student_name} ({selectedInvoice.admission_number})</strong>
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Payment Status</div>
              <span className={`badge ${selectedInvoice.status === 'PAID' ? 'badge-success' : 'badge-danger'}`}>
                {selectedInvoice.status}
              </span>
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Issue Date</div>
              <div>{new Date(selectedInvoice.issue_date).toLocaleDateString()}</div>
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Total Invoiced</div>
              <div style={{ fontSize: 16, fontWeight: 800 }}>₹{Number(selectedInvoice.total_amount).toLocaleString()}</div>
            </div>
          </div>

          <h4 style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 8 }}>
            Invoice Items
          </h4>
          <table className="data-table" style={{ marginBottom: 16 }}>
            <thead>
              <tr>
                <th>Description</th>
                <th style={{ textAlign: 'right' }}>Amount</th>
              </tr>
            </thead>
            <tbody>
              {selectedInvoice.items?.map((item) => (
                <tr key={item.id}>
                  <td>{item.description}</td>
                  <td style={{ textAlign: 'right', fontWeight: 600 }}>₹{Number(item.amount).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <h4 style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 8 }}>
            Recorded Payment Receipts
          </h4>
          {selectedInvoice.payments?.length === 0 ? (
            <p style={{ fontSize: 13, color: 'var(--text-muted)', padding: 12, background: 'var(--bg-subtle)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)' }}>
              No payments received yet.
            </p>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Ref</th>
                  <th>Amount</th>
                  <th>Mode</th>
                  <th>Status</th>
                  <th>Paid Date</th>
                </tr>
              </thead>
              <tbody>
                {selectedInvoice.payments?.map((p) => (
                  <tr key={p.id}>
                    <td><code>{p.transaction_reference}</code></td>
                    <td style={{ fontWeight: 600 }}>₹{Number(p.amount).toLocaleString()}</td>
                    <td>{p.payment_method}</td>
                    <td><span className="badge badge-success">{p.status}</span></td>
                    <td>{new Date(p.paid_at || p.created_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Modal>
      )}
    </div>
  );
}
