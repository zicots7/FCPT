import React, { useEffect, useState } from 'react';
import type{ DisputeResolveRequest } from '../Types/Types';

interface Props {
  isLoading: boolean;
  onSubmit: (payload: DisputeResolveRequest) => void;
  initialData?: DisputeResolveRequest | null;
}

export const DisputeResolveForm: React.FC<Props> = ({ isLoading, onSubmit,initialData }) => {
  const [form, setForm] = useState<DisputeResolveRequest>({
    projectDetails: '',
    agreedAmount: '',
    clientDispute: '',
    deliverables: '',
  });
useEffect(() => {
    if (initialData) {
      setForm({
        projectDetails: initialData.projectDetails ?? '',
        agreedAmount: initialData.agreedAmount ?? '',
        clientDispute: initialData.clientDispute ?? '',
        deliverables: initialData.deliverables ?? '',
      });
    }
  }, [initialData]);
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({ ...form });
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="row g-2">
        <div className="col-md-8">
          <label className="form-label small fw-semibold mb-1">Project Details</label>
          <input
            type="text"
            className="form-control form-control-sm"
            placeholder="e.g., Spring Boot REST API + React dashboard"
            value={form.projectDetails}
            onChange={(e) => setForm({ ...form, projectDetails: e.target.value })}
            required
          />
        </div>
        <div className="col-md-4">
          <label className="form-label small fw-semibold mb-1">Agreed Amount</label>
          <input
            type="text"
            className="form-control form-control-sm"
            placeholder="e.g., $1,200"
            value={form.agreedAmount}
            onChange={(e) => setForm({ ...form, agreedAmount: e.target.value })}
            required
          />
        </div>
        <div className="col-md-6">
          <label className="form-label small fw-semibold mb-1">Client Dispute</label>
          <textarea
            className="form-control form-control-sm"
            rows={2}
            placeholder="Describe the client's complaint..."
            value={form.clientDispute}
            onChange={(e) => setForm({ ...form, clientDispute: e.target.value })}
            required
          />
        </div>
        <div className="col-md-6">
          <label className="form-label small fw-semibold mb-1">Deliverables</label>
          <textarea
            className="form-control form-control-sm"
            rows={2}
            placeholder="List agreed deliverables..."
            value={form.deliverables}
            onChange={(e) => setForm({ ...form, deliverables: e.target.value })}
            required
          />
        </div>
      </div>

      <div className="d-flex justify-content-end mt-3">
        <button
          type="submit"
          className="btn btn-danger btn-sm px-4 fw-semibold"
          disabled={isLoading}
        >
          <i className="bi bi-send-fill me-2"></i>
          Send to Dispute Resolve
        </button>
      </div>
    </form>
  );
};