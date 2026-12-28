import { useEffect, useState } from "react";
import type { ProposalGeneration } from "../Types/Types";

interface Props {
  isLoading: boolean;
  onSubmit: (payload:ProposalGeneration ) => void;
  initialData?: ProposalGeneration | null;
}
export const ProposalGenForm: React.FC<Props> = ({ isLoading, onSubmit,initialData }) => {
  const [form, setForm] = useState({
    proposalTitle: '',
    executiveSummary: '',
    scopeOfWork: '',
    timeline: '',
    estimatedCost: '',
    deliverables: '',
    termsAndConditions: '',
  });

  const toList = (raw: string): string[] =>
    raw
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

  const toMap = (raw: string): Record<string, string> => {
    const map: Record<string, string> = {};
    raw.split('\n').forEach((line) => {
      const idx = line.indexOf(':');
      if (idx > -1) {
        const key = line.slice(0, idx).trim();
        const val = line.slice(idx + 1).trim();
        if (key) map[key] = val;
      }
    });
    return map;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload: ProposalGeneration = {
      proposalTitle: form.proposalTitle,
      executiveSummary: form.executiveSummary,
      scopeOfWork: toList(form.scopeOfWork),
      timeline: toMap(form.timeline),
      estimatedCost: form.estimatedCost,
      deliverables: toList(form.deliverables),
      termsAndConditions: form.termsAndConditions,
    };
    onSubmit(payload);
  };
  useEffect(() => {
    if (initialData) {
      const timelineText = Object.entries(initialData.timeline ?? {})
        .map(([phase, detail]) => `${phase}: ${detail}`)
        .join('\n');

      setForm({
        proposalTitle: initialData.proposalTitle ?? '',
        executiveSummary: initialData.executiveSummary ?? '',
        scopeOfWork: (initialData.scopeOfWork ?? []).join('\n'),
        timeline: timelineText,
        estimatedCost: initialData.estimatedCost ?? '',
        deliverables: (initialData.deliverables ?? []).join('\n'),
        termsAndConditions: initialData.termsAndConditions ?? '',
      });
    }
  }, [initialData]);

  return (
    <form onSubmit={handleSubmit}>
      <div className="row g-2">
        <div className="col-md-8">
          <label className="form-label small fw-semibold mb-1">Proposal Title</label>
          <input
            type="text"
            className="form-control form-control-sm"
            placeholder="e.g., E-Commerce Backend Modernization"
            value={form.proposalTitle}
            onChange={(e) => setForm({ ...form, proposalTitle: e.target.value })}
            required
          />
        </div>
        <div className="col-md-4">
          <label className="form-label small fw-semibold mb-1">Estimated Cost</label>
          <input
            type="text"
            className="form-control form-control-sm"
            placeholder="e.g., $3,500"
            value={form.estimatedCost}
            onChange={(e) => setForm({ ...form, estimatedCost: e.target.value })}
            required
          />
        </div>
        <div className="col-12">
          <label className="form-label small fw-semibold mb-1">Executive Summary</label>
          <textarea
            className="form-control form-control-sm"
            rows={2}
            placeholder="High-level summary of the proposal..."
            value={form.executiveSummary}
            onChange={(e) => setForm({ ...form, executiveSummary: e.target.value })}
            required
          />
        </div>
        <div className="col-md-4">
          <label className="form-label small fw-semibold mb-1">
            Scope of Work (one per line)
          </label>
          <textarea
            className="form-control form-control-sm"
            rows={2}
            placeholder={'Auth microservice\nDocker deployment'}
            value={form.scopeOfWork}
            onChange={(e) => setForm({ ...form, scopeOfWork: e.target.value })}
            required
          />
        </div>
        <div className="col-md-4">
          <label className="form-label small fw-semibold mb-1">
            Timeline (Phase: Details)
          </label>
          <textarea
            className="form-control form-control-sm"
            rows={2}
            placeholder={'Week 1: Setup\nWeek 2: Build'}
            value={form.timeline}
            onChange={(e) => setForm({ ...form, timeline: e.target.value })}
            required
          />
        </div>
        <div className="col-md-4">
          <label className="form-label small fw-semibold mb-1">
            Deliverables (one per line)
          </label>
          <textarea
            className="form-control form-control-sm"
            rows={2}
            placeholder={'Source code\nAPI docs'}
            value={form.deliverables}
            onChange={(e) => setForm({ ...form, deliverables: e.target.value })}
            required
          />
        </div>
        <div className="col-12">
          <label className="form-label small fw-semibold mb-1">Terms &amp; Conditions</label>
          <input
            type="text"
            className="form-control form-control-sm"
            placeholder="e.g., 50% upfront, 50% upon final delivery"
            value={form.termsAndConditions}
            onChange={(e) => setForm({ ...form, termsAndConditions: e.target.value })}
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