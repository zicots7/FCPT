import React, { useEffect, useState } from 'react';
import type{ MilestoneRiskPredict } from '../Types/Types';

interface Props {
  isLoading: boolean;
  onSubmit: (payload: MilestoneRiskPredict) => void;
  initialData?: MilestoneRiskPredict | null;
}

export const MilestoneRiskForm: React.FC<Props> = ({ isLoading, onSubmit,initialData }) => {
  const [form, setForm] = useState({
    riskScore: 0,
    riskLevel: 'MEDIUM',
    primaryRiskFactors: '',
    recommendation: '',
    escalationAdvice: '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload: MilestoneRiskPredict = {
      riskScore: Number(form.riskScore),
      riskLevel: form.riskLevel,
      primaryRiskFactors: form.primaryRiskFactors
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      recommendation: form.recommendation,
      escalationAdvice: form.escalationAdvice,
    };
    onSubmit(payload);
  };

  useEffect(() => {
    if (initialData) {
      setForm({
        riskScore: initialData.riskScore ?? 0,
        riskLevel: initialData.riskLevel ?? 'MEDIUM',
        primaryRiskFactors: (initialData.primaryRiskFactors ?? []).join('\n'),
        recommendation: initialData.recommendation ?? '',
        escalationAdvice: initialData.escalationAdvice ?? '',
      });
    }
  }, [initialData]);
  return (
    <form onSubmit={handleSubmit}>
      <div className="row g-2">
        <div className="col-md-4">
          <label className="form-label small fw-semibold mb-1">Risk Score (int)</label>
          <input
            type="number"
            min={0}
            max={100}
            className="form-control form-control-sm"
            value={form.riskScore}
            onChange={(e) => setForm({ ...form, riskScore: Number(e.target.value) })}
            required
          />
        </div>
        <div className="col-md-8">
          <label className="form-label small fw-semibold mb-1">Risk Level (String)</label>
          <select
            className="form-select form-select-sm"
            value={form.riskLevel}
            onChange={(e) => setForm({ ...form, riskLevel: e.target.value })}
          >
            <option value="LOW">LOW</option>
            <option value="MEDIUM">MEDIUM</option>
            <option value="HIGH">HIGH</option>
          </select>
        </div>
        <div className="col-md-4">
          <label className="form-label small fw-semibold mb-1">
            Primary Risk Factors (one per line)
          </label>
          <textarea
            className="form-control form-control-sm"
            rows={2}
            placeholder={'Delayed API docs\nScope creep'}
            value={form.primaryRiskFactors}
            onChange={(e) => setForm({ ...form, primaryRiskFactors: e.target.value })}
            required
          />
        </div>
        <div className="col-md-4">
          <label className="form-label small fw-semibold mb-1">Recommendation</label>
          <textarea
            className="form-control form-control-sm"
            rows={2}
            placeholder="Mitigation steps..."
            value={form.recommendation}
            onChange={(e) => setForm({ ...form, recommendation: e.target.value })}
            required
          />
        </div>
        <div className="col-md-4">
          <label className="form-label small fw-semibold mb-1">Escalation Advice</label>
          <textarea
            className="form-control form-control-sm"
            rows={2}
            placeholder="When & how to escalate..."
            value={form.escalationAdvice}
            onChange={(e) => setForm({ ...form, escalationAdvice: e.target.value })}
            required
          />
        </div>
      </div>

      <div className="d-flex justify-content-end mt-3">
        <button
          type="submit"
          className="btn btn-warning btn-sm px-4 fw-semibold"
          disabled={isLoading}
        >
          <i className="bi bi-send-fill me-2"></i>
          Send to Milestone Risk Predict
        </button>
      </div>
    </form>
  );
};