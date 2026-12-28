import React, { useEffect, useState } from 'react';
import type { DisputeResolveRequest } from '../Types/Types';

interface Props {
  isLoading: boolean;
  onSubmit: (payload: DisputeResolveRequest) => void;
  initialData?: DisputeResolveRequest | null;
}

interface DisputeFormState {
  projectDetails: string;
  agreedAmount: string;
  clientDispute: string;
  deliverablesText: string;
}

export const DisputeResolveForm: React.FC<Props> = ({ isLoading, onSubmit, initialData }) => {
  const [form, setForm] = useState<DisputeFormState>({
    projectDetails: '',
    agreedAmount: '',
    clientDispute: '',
    deliverablesText: '',
  });

  useEffect(() => {
    if (initialData) {
      setForm({
        projectDetails: initialData.projectDetails ?? '',
        agreedAmount:
          initialData.agreedAmount !== undefined ? String(initialData.agreedAmount) : '',
        clientDispute: initialData.clientDispute ?? '',
        deliverablesText: Array.isArray(initialData.deliverables)
          ? initialData.deliverables.join('\n')
          : String(initialData.deliverables ?? ''),
      });
    }
  }, [initialData]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const deliverables = form.deliverablesText
      .split(/[\n,]/)
      .map((d) => d.trim())
      .filter(Boolean);

    onSubmit({
      projectDetails: form.projectDetails.trim(),
      agreedAmount: Number(String(form.agreedAmount).replace(/[^\d.]/g, '')) || 0,
      clientDispute: form.clientDispute.trim(),
      deliverables,
    });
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
          <label className="form-label small fw-semibold mb-1">Agreed Amount (₹)</label>
          <input
            type="number"
            min={0}
            step="any"
            className="form-control form-control-sm"
            placeholder="e.g., 25000"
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
          <label className="form-label small fw-semibold mb-1">Deliverables (one per line)</label>
          <textarea
            className="form-control form-control-sm"
            rows={2}
            placeholder="List agreed deliverables..."
            value={form.deliverablesText}
            onChange={(e) => setForm({ ...form, deliverablesText: e.target.value })}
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