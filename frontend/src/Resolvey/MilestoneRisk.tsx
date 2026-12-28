import React, { useEffect, useState } from 'react';
import type { MilestoneRiskRequest } from '../Types/Types';

interface Props {
  isLoading: boolean;
  onSubmit: (payload: MilestoneRiskRequest) => void;
  initialData?: MilestoneRiskRequest | null;
}

export const MilestoneRiskForm: React.FC<Props> = ({ isLoading, onSubmit, initialData }) => {
  const [form, setForm] = useState<MilestoneRiskRequest>({
    projectId: '',
    clientPaymentHistory: '0',
    currentMilestoneDeadline: '',
    completionPercentage: 0,
    daysElapsed: 0,
    totalDays: 30,
    previousMilestoneDelays: 0,
  });

  useEffect(() => {
    if (initialData) {
      setForm({
        projectId: initialData.projectId ?? '',
        clientPaymentHistory: initialData.clientPaymentHistory ?? '0',
        currentMilestoneDeadline: initialData.currentMilestoneDeadline ?? '',
        completionPercentage: Number(initialData.completionPercentage ?? 0),
        daysElapsed: Number(initialData.daysElapsed ?? 0),
        totalDays: Number(initialData.totalDays ?? 30),
        previousMilestoneDelays: Number(initialData.previousMilestoneDelays ?? 0),
      });
    }
  }, [initialData]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      projectId: form.projectId.trim(),
      clientPaymentHistory: form.clientPaymentHistory.trim(),
      currentMilestoneDeadline: form.currentMilestoneDeadline.trim(),
      completionPercentage: Number(form.completionPercentage) || 0,
      daysElapsed: Number(form.daysElapsed) || 0,
      totalDays: Number(form.totalDays) || 30,
      previousMilestoneDelays: Number(form.previousMilestoneDelays) || 0,
    });
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="row g-2">
        <div className="col-md-4">
          <label className="form-label small fw-semibold mb-1">Project ID</label>
          <input
            type="text"
            className="form-control form-control-sm"
            value={form.projectId}
            onChange={(e) => setForm({ ...form, projectId: e.target.value })}
            required
          />
        </div>
        <div className="col-md-4">
          <label className="form-label small fw-semibold mb-1">Payment History Count</label>
          <input
            type="text"
            className="form-control form-control-sm"
            value={form.clientPaymentHistory}
            onChange={(e) => setForm({ ...form, clientPaymentHistory: e.target.value })}
            required
          />
        </div>
        <div className="col-md-4">
          <label className="form-label small fw-semibold mb-1">Deadline</label>
          <input
            type="text"
            className="form-control form-control-sm"
            placeholder="YYYY-MM-DD"
            value={form.currentMilestoneDeadline}
            onChange={(e) => setForm({ ...form, currentMilestoneDeadline: e.target.value })}
          />
        </div>
        <div className="col-md-3">
          <label className="form-label small fw-semibold mb-1">Completion %</label>
          <input
            type="number"
            min={0}
            max={100}
            className="form-control form-control-sm"
            value={form.completionPercentage}
            onChange={(e) => setForm({ ...form, completionPercentage: Number(e.target.value) })}
            required
          />
        </div>
        <div className="col-md-3">
          <label className="form-label small fw-semibold mb-1">Days Elapsed</label>
          <input
            type="number"
            min={0}
            className="form-control form-control-sm"
            value={form.daysElapsed}
            onChange={(e) => setForm({ ...form, daysElapsed: Number(e.target.value) })}
            required
          />
        </div>
        <div className="col-md-3">
          <label className="form-label small fw-semibold mb-1">Total Days</label>
          <input
            type="number"
            min={1}
            className="form-control form-control-sm"
            value={form.totalDays}
            onChange={(e) => setForm({ ...form, totalDays: Number(e.target.value) })}
            required
          />
        </div>
        <div className="col-md-3">
          <label className="form-label small fw-semibold mb-1">Previous Delays</label>
          <input
            type="number"
            min={0}
            className="form-control form-control-sm"
            value={form.previousMilestoneDelays}
            onChange={(e) => setForm({ ...form, previousMilestoneDelays: Number(e.target.value) })}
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