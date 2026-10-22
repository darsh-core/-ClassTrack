import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import Modal from '../components/common/Modal';
import { Plus, UserCheck, Search, Link2 } from 'lucide-react';

export default function Parents() {
  const { hasRole } = useAuth();
  const canManage = hasRole(['SCHOOL_ADMIN', 'PRINCIPAL']);

  const [parents, setParents] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  // Modals
  const [isAddParentOpen, setIsAddParentOpen] = useState(false);
  const [isLinkOpen, setIsLinkOpen] = useState(false);
  const [selectedParent, setSelectedParent] = useState(null);

  // Forms
  const [parentForm, setParentForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    relationship: 'Father',
    studentId: '',
  });

  const [linkForm, setLinkForm] = useState({
    parentId: '',
    studentId: '',
    relationship: 'Guardian',
  });

  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    loadStudents();
    loadParents();
  }, [search]);

  async function loadStudents() {
    try {
      const res = await api.students.getAll();
      if (res.students) setStudents(res.students);
    } catch (err) {
      console.error(err);
    }
  }

  async function loadParents() {
    try {
      setLoading(true);
      const res = await api.parents.getAll({ search });
      if (res.success) {
        setParents(res.parents || []);
      }
    } catch (err) {
      setError(err.message || 'Failed to load parents.');
    } finally {
      setLoading(false);
    }
  }

  async function handleViewDetails(id) {
    try {
      const res = await api.parents.getById(id);
      if (res.success) {
        setSelectedParent(res.parent);
      }
    } catch (err) {
      alert(err.message);
    }
  }

  async function handleCreateParent(e) {
    e.preventDefault();
    setFormError('');
    try {
      setFormSubmitting(true);
      const res = await api.parents.create(parentForm);
      if (res.success) {
        setIsAddParentOpen(false);
        setParentForm({
          fullName: '',
          email: '',
          phone: '',
          relationship: 'Father',
          studentId: '',
        });
        loadParents();
      }
    } catch (err) {
      setFormError(err.message || 'Failed to create parent account.');
    } finally {
      setFormSubmitting(false);
    }
  }

  async function handleLinkStudent(e) {
    e.preventDefault();
    setFormError('');
    try {
      setFormSubmitting(true);
      const res = await api.parents.linkStudent(linkForm.parentId, {
        studentId: linkForm.studentId,
        relationship: linkForm.relationship,
      });
      if (res.success) {
        setIsLinkOpen(false);
        if (selectedParent && selectedParent.id === linkForm.parentId) {
          handleViewDetails(linkForm.parentId);
        }
        loadParents();
      }
    } catch (err) {
      setFormError(err.message || 'Failed to link student.');
    } finally {
      setFormSubmitting(false);
    }
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 700 }}>Parent & Guardian Directory</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>
            Manage guardian user accounts, permissions, and linked enrolled children
          </p>
        </div>
        {canManage && (
          <button className="btn btn-primary" onClick={() => setIsAddParentOpen(true)}>
            <Plus size={16} />
            <span>Add Guardian</span>
          </button>
        )}
      </div>

      <ErrorMessage message={error} />

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-body" style={{ padding: '14px 20px' }}>
          <div style={{ position: 'relative', maxWidth: 360 }}>
            <Search size={16} style={{ position: 'absolute', left: 12, top: 11, color: 'var(--text-muted)' }} />
            <input
              type="text"
              className="form-control"
              style={{ paddingLeft: 36 }}
              placeholder="Search by parent name, phone, email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-body" style={{ padding: 0 }}>
          {loading ? (
            <LoadingSpinner message="Loading guardian accounts..." />
          ) : parents.length === 0 ? (
            <div style={{ padding: 36, textAlign: 'center', color: 'var(--text-muted)' }}>
              No parent accounts found.
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Guardian Name</th>
                  <th>Primary Relationship</th>
                  <th>Email Address</th>
                  <th>Phone</th>
                  <th>Linked Children</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {parents.map((p) => (
                  <tr key={p.id}>
                    <td style={{ fontWeight: 600 }}>{p.full_name}</td>
                    <td>{p.relationship || 'Guardian'}</td>
                    <td>{p.email}</td>
                    <td>{p.phone || '-'}</td>
                    <td>
                      <span className="badge badge-info">{p.linked_children_count || 0} Children</span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleViewDetails(p.id)}
                        >
                          View Profile
                        </button>
                        {canManage && (
                          <button
                            className="btn btn-teal btn-sm"
                            onClick={() => {
                              setLinkForm((f) => ({ ...f, parentId: p.id }));
                              setIsLinkOpen(true);
                            }}
                          >
                            <Link2 size={13} /> Link Child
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

      {/* Add Parent Modal */}
      <Modal isOpen={isAddParentOpen} onClose={() => setIsAddParentOpen(false)} title="Register Parent / Guardian">
        <ErrorMessage message={formError} />
        <form onSubmit={handleCreateParent}>
          <div className="form-group">
            <label className="form-label">Full Name *</label>
            <input
              type="text"
              className="form-control"
              placeholder="e.g. Meera Patel"
              required
              value={parentForm.fullName}
              onChange={(e) => setParentForm({ ...parentForm, fullName: e.target.value })}
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Email Address *</label>
              <input
                type="email"
                className="form-control"
                placeholder="parent@example.com"
                required
                value={parentForm.email}
                onChange={(e) => setParentForm({ ...parentForm, email: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Phone Number</label>
              <input
                type="tel"
                className="form-control"
                placeholder="Phone number"
                value={parentForm.phone}
                onChange={(e) => setParentForm({ ...parentForm, phone: e.target.value })}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Relationship to Student</label>
              <select
                className="form-control"
                value={parentForm.relationship}
                onChange={(e) => setParentForm({ ...parentForm, relationship: e.target.value })}
              >
                <option value="Father">Father</option>
                <option value="Mother">Mother</option>
                <option value="Guardian">Guardian</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Link Enrolled Student</label>
              <select
                className="form-control"
                value={parentForm.studentId}
                onChange={(e) => setParentForm({ ...parentForm, studentId: e.target.value })}
              >
                <option value="">Link later</option>
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.full_name} ({s.admission_number})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsAddParentOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={formSubmitting}>
              {formSubmitting ? 'Registering...' : 'Save Guardian'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Link Child Modal */}
      <Modal isOpen={isLinkOpen} onClose={() => setIsLinkOpen(false)} title="Link Ward to Parent">
        <ErrorMessage message={formError} />
        <form onSubmit={handleLinkStudent}>
          <div className="form-group">
            <label className="form-label">Select Student *</label>
            <select
              className="form-control"
              required
              value={linkForm.studentId}
              onChange={(e) => setLinkForm({ ...linkForm, studentId: e.target.value })}
            >
              <option value="">Select student</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.full_name} ({s.admission_number})
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Relationship</label>
            <select
              className="form-control"
              value={linkForm.relationship}
              onChange={(e) => setLinkForm({ ...linkForm, relationship: e.target.value })}
            >
              <option value="Father">Father</option>
              <option value="Mother">Mother</option>
              <option value="Guardian">Guardian</option>
            </select>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsLinkOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-teal" disabled={formSubmitting}>
              {formSubmitting ? 'Linking...' : 'Confirm Link'}
            </button>
          </div>
        </form>
      </Modal>

      {/* View Parent Details Modal */}
      {selectedParent && (
        <Modal
          isOpen={!!selectedParent}
          onClose={() => setSelectedParent(null)}
          title={`Guardian Profile: ${selectedParent.full_name}`}
          maxWidth={580}
        >
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 14, marginBottom: 16 }}>
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Email</div>
              <strong>{selectedParent.email}</strong>
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Phone</div>
              <div>{selectedParent.phone || 'N/A'}</div>
            </div>
          </div>

          <h4 style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 10 }}>
            Linked Wards / Students
          </h4>
          {selectedParent.children?.length === 0 ? (
            <p style={{ fontSize: 13, color: 'var(--text-muted)', padding: 12, background: '#f8fafc' }}>
              No students currently linked.
            </p>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Student Name</th>
                  <th>Admission No</th>
                  <th>Class</th>
                  <th>Relationship</th>
                </tr>
              </thead>
              <tbody>
                {selectedParent.children?.map((c) => (
                  <tr key={c.id}>
                    <td style={{ fontWeight: 600 }}>{c.full_name}</td>
                    <td>{c.admission_number}</td>
                    <td>{c.class_name ? `${c.class_name} - ${c.section_name}` : '-'}</td>
                    <td>{c.guardian_relationship || 'Child'}</td>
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
