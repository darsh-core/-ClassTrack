import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import DashboardCard from '../components/common/DashboardCard';
import Modal from '../components/common/Modal';
import { CreditCard, Plus, CheckCircle, Search, FileText } from 'lucide-react';

export default function Fees() {
  const { hasRole } = useAuth();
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
    loadMetadata();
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
            <p style={{ fontSize: 13, color: 'var(--text-muted)', padding: 12, background: '#f8fafc' }}>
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
