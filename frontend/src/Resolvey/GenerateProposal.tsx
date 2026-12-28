import React, { useEffect, useState } from 'react';
import type { ProposalGeneration } from '../Types/Types';

interface Props {
  isLoading: boolean;
  onSubmit: (payload: ProposalGeneration) => void;
  initialData?: ProposalGeneration | null;
}

export const ProposalGenForm: React.FC<Props> = ({ isLoading, onSubmit, initialData }) => {
  const [form, setForm] = useState<ProposalGeneration>({
    projectType: '',
    clientRequirements: '',
    techStack: '',
    freelancerExperience: '2',
  });

  useEffect(() => {
    if (initialData) {
      setForm({
        projectType: initialData.projectType ?? '',
        clientRequirements: initialData.clientRequirements ?? '',
        techStack: initialData.techStack ?? '',
        freelancerExperience: initialData.freelancerExperience ?? '2',
      });
    }
  }, [initialData]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      projectType: form.projectType.trim(),
      clientRequirements: form.clientRequirements.trim(),
      techStack: form.techStack.trim(),
      freelancerExperience: form.freelancerExperience.trim() || '0',
    });
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="row g-2">
        <div className="col-md-6">
          <label className="form-label small fw-semibold mb-1">Project Type</label>
          <input
            type="text"
            className="form-control form-control-sm"
            placeholder="e.g., Full-Stack Web Application"
            value={form.projectType}
            onChange={(e) => setForm({ ...form, projectType: e.target.value })}
            required
          />
        </div>
        <div className="col-md-6">
          <label className="form-label small fw-semibold mb-1">Tech Stack</label>
          <input
            type="text"
            className="form-control form-control-sm"
            placeholder="e.g., React, Spring Boot, PostgreSQL"
            value={form.techStack}
            onChange={(e) => setForm({ ...form, techStack: e.target.value })}
            required
          />
        </div>
        <div className="col-md-9">
          <label className="form-label small fw-semibold mb-1">Client Requirements</label>
          <textarea
            className="form-control form-control-sm"
            rows={2}
            placeholder="Describe features, goals, and deliverables..."
            value={form.clientRequirements}
            onChange={(e) => setForm({ ...form, clientRequirements: e.target.value })}
            required
          />
        </div>
        <div className="col-md-3">
          <label className="form-label small fw-semibold mb-1">Experience (yrs)</label>
          <input
            type="number"
            min={0}
            max={50}
            className="form-control form-control-sm"
            value={form.freelancerExperience}
            onChange={(e) => setForm({ ...form, freelancerExperience: e.target.value })}
            required
          />
        </div>
      </div>

      <div className="d-flex justify-content-end mt-3">
        <button
          type="submit"
          className="btn btn-primary btn-sm px-4 fw-semibold"
          disabled={isLoading}
        >
          <i className="bi bi-send-fill me-2"></i>
          Send to Proposal Generation
        </button>
      </div>
    </form>
  );
};