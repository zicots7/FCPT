import React, { useState, useRef, useEffect, useMemo } from 'react';
import { chatbotApi } from '../Apis/Chatbot/chatbotApi'; // Adjust path if your file sits elsewhere
import type {
  ServiceMode,
  ChatMessage,
  DisputeResolveRequest,
  MilestoneRiskPredict,
  ProposalGeneration,
  LogsResponseDTO,
  Milestone,
  Payment,
  Projects,
} from '../Types/Types';
import { DisputeResolveForm } from './DisputeResolve';
import { MilestoneRiskForm } from './MilestoneRisk';
import { ProposalGenForm } from './GenerateProposal';

export interface ProjectContextData {
  project: Projects;
  milestones: Milestone[];
  payments: Payment[];
  logs: LogsResponseDTO[];
  totalPaid: number;
  totalPending: number;
}

interface ResolveyChatbotProps {
  projectContext: ProjectContextData;
  onClose?: () => void;
}

const MODE_META: Record<ServiceMode, { label: string; badge: string; desc: string; icon: string }> = {
  DISPUTE_RESOLVE: {
    label: 'Dispute Resolve',
    badge: 'bg-danger',
    desc: 'Mediate freelance disputes with structured evidence',
    icon: 'bi-shield-exclamation',
  },
  MILESTONE_RISK: {
    label: 'Milestone Risk Predict',
    badge: 'bg-warning text-dark',
    desc: 'Analyze risk score, factors, and escalation advice',
    icon: 'bi-graph-up-arrow',
  },
  PROPOSAL_GEN: {
    label: 'Proposal Generation',
    badge: 'bg-primary',
    desc: 'Draft complete proposals, scope, timeline & terms',
    icon: 'bi-file-earmark-text',
  },
};

const nowTime = () =>
  new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

function buildDisputeInitialData(ctx: ProjectContextData): DisputeResolveRequest {
  const latestDispute = ctx.logs.find((l) => l.interactionType === 'dispute');
  const deliverables = ctx.milestones.map((m) => m.description).join('; ');

  return {
    projectDetails: `${ctx.project.title} (${ctx.project.platform}) - ${ctx.project.description}`,
    agreedAmount:
      latestDispute?.details.amountDisputed ||
      `₹${ctx.project.totalValue} (Paid: ₹${ctx.totalPaid}, Pending: ₹${ctx.totalPending})`,
    clientDispute: latestDispute?.details.reason || '',
    deliverables,
  };
}

function buildRiskInitialData(ctx: ProjectContextData): MilestoneRiskPredict {
  const unpaidCount = ctx.milestones.filter((m) => m.isPaid === 'No').length;
  const disputeCount = ctx.logs.filter((l) => l.interactionType === 'dispute').length;
  const revisionCount = ctx.logs.filter((l) => l.interactionType === 'revision_request').length;

  const factors: string[] = [];
  if (unpaidCount > 0) factors.push(`${unpaidCount} unpaid milestone(s)`);
  if (disputeCount > 0) factors.push(`${disputeCount} logged dispute(s)`);
  if (revisionCount > 0) factors.push(`${revisionCount} revision request(s)`);
  if (ctx.totalPending > 0) factors.push(`Pending balance: ₹${ctx.totalPending}`);

  const computedScore = Math.min(
    100,
    unpaidCount * 15 + disputeCount * 30 + revisionCount * 10
  );
  const riskLevel =
    computedScore >= 70 ? 'HIGH' : computedScore >= 35 ? 'MEDIUM' : 'LOW';

  return {
    riskScore: computedScore,
    riskLevel,
    primaryRiskFactors: factors.length > 0 ? factors : ['No active blockers detected'],
    recommendation:
      unpaidCount > 0
        ? 'Confirm milestone sign-off before starting remaining deliverables.'
        : 'Maintain current delivery cadence.',
    escalationAdvice:
      disputeCount > 0
        ? 'Escalate to platform mediation with logged deliverables and payment receipts.'
        : 'No escalation required yet; monitor deadline.',
  };
}

function buildProposalInitialData(ctx: ProjectContextData): ProposalGeneration {
  const contractLog = ctx.logs.find((l) => l.interactionType === 'contract');
  const timeline: Record<string, string> = {};

  ctx.milestones.forEach((m, idx) => {
    timeline[`Milestone ${idx + 1} (Due ${m.dueDate})`] = `${m.description} — ₹${m.amount}`;
  });

  return {
    proposalTitle: `${ctx.project.title} — ${ctx.project.client}`,
    executiveSummary: ctx.project.description,
    scopeOfWork: ctx.milestones.map((m) => m.description),
    timeline,
    estimatedCost: `₹${ctx.project.totalValue}`,
    deliverables:
      contractLog?.details.deliverables ?? ctx.milestones.map((m) => m.description),
    termsAndConditions:
      contractLog?.details.paymentTerms ??
      `Platform: ${ctx.project.platform}. Deadline: ${ctx.project.deadline}.`,
  };
}

export const ResolveyChatbot: React.FC<ResolveyChatbotProps> = ({
  projectContext,
  onClose,
}) => {
  const [mode, setMode] = useState<ServiceMode>('DISPUTE_RESOLVE');
  const [isLoading, setIsLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-1',
      sender: 'bot',
      mode: 'DISPUTE_RESOLVE',
      timestamp: nowTime(),
      text: `Loaded data for "${projectContext.project.title}". Edit any pre-filled field below and send to backend.`,
    },
  ]);

  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const disputeInitial = useMemo(
    () => buildDisputeInitialData(projectContext),
    [projectContext]
  );
  const riskInitial = useMemo(
    () => buildRiskInitialData(projectContext),
    [projectContext]
  );
  const proposalInitial = useMemo(
    () => buildProposalInitialData(projectContext),
    [projectContext]
  );

  const appendError = (targetMode: ServiceMode, err: unknown) => {
    const text = err instanceof Error ? err.message : 'Request failed.';
    setMessages((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        sender: 'bot',
        mode: targetMode,
        timestamp: nowTime(),
        text: `Error: ${text}`,
      },
    ]);
  };

  // Handler 1: Dispute Resolve -> POST /resolvey/dispute/sendDispute
  const handleDisputeSubmit = async (payload: DisputeResolveRequest) => {
    setIsLoading(true);
    setMessages((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        sender: 'user',
        mode: 'DISPUTE_RESOLVE',
        timestamp: nowTime(),
        disputePayload: payload,
      },
    ]);

    try {
      const res = await chatbotApi.resolveDispute(payload);
      let replyText: string;

      if (typeof res === 'string') {
        replyText = res;
      } else {
        const obj = res as DisputeResolveRequest & {
          resolutionAdvice?: string;
          message?: string;
        };
        replyText =
          obj.resolutionAdvice ??
          obj.message ??
          JSON.stringify(obj, null, 2);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          sender: 'bot',
          mode: 'DISPUTE_RESOLVE',
          timestamp: nowTime(),
          text: replyText,
        },
      ]);
    } catch (err) {
      appendError('DISPUTE_RESOLVE', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Handler 2: Milestone Risk Predict -> POST /resolvey/risk/predictRisk
  const handleRiskSubmit = async (payload: MilestoneRiskPredict) => {
    setIsLoading(true);
    setMessages((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        sender: 'user',
        mode: 'MILESTONE_RISK',
        timestamp: nowTime(),
        text: `Submit Milestone Risk evaluation (Score: ${payload.riskScore}, Level: ${payload.riskLevel})`,
      },
    ]);

    try {
      const res = await chatbotApi.predictMilestoneRisk(payload);
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          sender: 'bot',
          mode: 'MILESTONE_RISK',
          timestamp: nowTime(),
          riskPayload: res,
        },
      ]);
    } catch (err) {
      appendError('MILESTONE_RISK', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Handler 3: Proposal Generation -> POST /resolvey/generateProposal
  const handleProposalSubmit = async (payload: ProposalGeneration) => {
    setIsLoading(true);
    setMessages((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        sender: 'user',
        mode: 'PROPOSAL_GEN',
        timestamp: nowTime(),
        text: `Generate Proposal: "${payload.proposalTitle}" (${payload.estimatedCost})`,
      },
    ]);

    try {
      const res = await chatbotApi.generateProposal(payload);
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          sender: 'bot',
          mode: 'PROPOSAL_GEN',
          timestamp: nowTime(),
          proposalPayload: res,
        },
      ]);
    } catch (err) {
      appendError('PROPOSAL_GEN', err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="container py-4" style={{ maxWidth: '960px' }}>
      <div className="card shadow-sm border-0 overflow-hidden">
        {/* Header */}
        <div className="card-header bg-dark text-white d-flex justify-content-between align-items-center py-3 px-4">
          <div>
            <h5 className="mb-0 fw-bold">
              <i className="bi bi-robot me-2"></i>Resolvey AI Assistant
            </h5>
            <small className="text-white-50">{MODE_META[mode].desc}</small>
          </div>
          <div className="d-flex align-items-center gap-2">
            <span className={`badge ${MODE_META[mode].badge} px-3 py-2`}>
              <i className={`bi ${MODE_META[mode].icon} me-1`}></i>
              {MODE_META[mode].label}
            </span>
            {onClose && (
              <button
                type="button"
                className="btn-close btn-close-white"
                aria-label="Close chatbot"
                onClick={onClose}
              />
            )}
          </div>
        </div>

        {/* Mode Selector Tabs */}
        <div className="bg-light border-bottom px-3 py-2">
          <ul className="nav nav-pills nav-fill gap-2">
            {(Object.keys(MODE_META) as ServiceMode[]).map((key) => (
              <li className="nav-item" key={key}>
                <button
                  type="button"
                  className={`nav-link py-2 fw-semibold ${
                    mode === key ? 'active' : 'text-secondary bg-white border'
                  }`}
                  onClick={() => setMode(key)}
                >
                  <i className={`bi ${MODE_META[key].icon} me-2`}></i>
                  {MODE_META[key].label}
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Chat History Window */}
        <div
          className="card-body bg-body-tertiary overflow-auto p-4"
          style={{ height: '420px' }}
        >
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`d-flex mb-3 ${
                msg.sender === 'user' ? 'justify-content-end' : 'justify-content-start'
              }`}
            >
              <div
                className={`p-3 rounded-3 shadow-sm ${
                  msg.sender === 'user'
                    ? 'bg-primary text-white'
                    : 'bg-white border text-dark'
                }`}
                style={{ maxWidth: '82%' }}
              >
                <div className="d-flex justify-content-between align-items-center gap-3 mb-1">
                  <small
                    className={`fw-bold ${
                      msg.sender === 'user' ? 'text-white-50' : 'text-primary'
                    }`}
                  >
                    {msg.sender === 'user' ? 'You' : 'Resolvey AI'} • {MODE_META[msg.mode].label}
                  </small>
                  <small className={msg.sender === 'user' ? 'text-white-50' : 'text-muted'}>
                    {msg.timestamp}
                  </small>
                </div>

                {msg.text && <p className="mb-0" style={{ whiteSpace: 'pre-wrap' }}>{msg.text}</p>}

                {msg.disputePayload && (
                  <div className="small mt-2">
                    <div><strong>Agreed Amount:</strong> {msg.disputePayload.agreedAmount}</div>
                    <div><strong>Project Details:</strong> {msg.disputePayload.projectDetails}</div>
                    <div><strong>Client Dispute:</strong> {msg.disputePayload.clientDispute}</div>
                    <div><strong>Deliverables:</strong> {msg.disputePayload.deliverables}</div>
                  </div>
                )}

                {msg.riskPayload && (
                  <div className="mt-2 small">
                    <div className="d-flex align-items-center gap-2 mb-2">
                      <span className="fw-bold">Risk Score: {msg.riskPayload.riskScore}/100</span>
                      <span
                        className={`badge ${
                          msg.riskPayload.riskLevel.toUpperCase() === 'HIGH'
                            ? 'bg-danger'
                            : msg.riskPayload.riskLevel.toUpperCase() === 'MEDIUM'
                            ? 'bg-warning text-dark'
                            : 'bg-success'
                        }`}
                      >
                        {msg.riskPayload.riskLevel}
                      </span>
                    </div>
                    <div className="progress mb-2" style={{ height: '8px' }}>
                      <div
                        className={`progress-bar ${
                          msg.riskPayload.riskScore >= 70
                            ? 'bg-danger'
                            : msg.riskPayload.riskScore >= 40
                            ? 'bg-warning'
                            : 'bg-success'
                        }`}
                        style={{
                          width: `${Math.min(100, Math.max(0, msg.riskPayload.riskScore))}%`,
                        }}
                      />
                    </div>
                    <div className="mb-2">
                      <strong>Primary Risk Factors:</strong>
                      <ul className="mb-0 ps-3">
                        {msg.riskPayload.primaryRiskFactors.map((factor, i) => (
                          <li key={i}>{factor}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="mb-1">
                      <strong>Recommendation:</strong> {msg.riskPayload.recommendation}
                    </div>
                    <div className="alert alert-light border py-2 px-2 mb-0 mt-2">
                      <strong>Escalation Advice:</strong> {msg.riskPayload.escalationAdvice}
                    </div>
                  </div>
                )}

                {msg.proposalPayload && (
                  <div className="mt-2 small">
                    <h6 className="fw-bold text-dark mb-1">
                      {msg.proposalPayload.proposalTitle}
                    </h6>
                    <p className="text-muted mb-2">{msg.proposalPayload.executiveSummary}</p>
                    <div className="mb-2">
                      <strong>Estimated Cost:</strong>{' '}
                      <span className="badge bg-success-subtle text-success border border-success-subtle">
                        {msg.proposalPayload.estimatedCost}
                      </span>
                    </div>
                    <div className="mb-2">
                      <strong>Scope of Work:</strong>
                      <ul className="mb-0 ps-3">
                        {msg.proposalPayload.scopeOfWork.map((item, i) => (
                          <li key={i}>{item}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="mb-2">
                      <strong>Timeline:</strong>
                      <table className="table table-sm table-bordered mt-1 mb-0">
                        <tbody>
                          {Object.entries(msg.proposalPayload.timeline).map(([phase, detail]) => (
                            <tr key={phase}>
                              <th className="bg-light" style={{ width: '32%' }}>{phase}</th>
                              <td>{detail}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="mb-2">
                      <strong>Deliverables:</strong>
                      <ul className="mb-0 ps-3">
                        {msg.proposalPayload.deliverables.map((d, i) => (
                          <li key={i}>{d}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="border-top pt-2 text-muted">
                      <strong>Terms &amp; Conditions:</strong> {msg.proposalPayload.termsAndConditions}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}

          {isLoading && (
            <div className="d-flex justify-content-start mb-3">
              <div className="bg-white border rounded-3 px-3 py-2 shadow-sm">
                <div className="spinner-border spinner-border-sm text-primary me-2" role="status" />
                <span className="small text-muted">Processing {MODE_META[mode].label}...</span>
              </div>
            </div>
          )}

          <div ref={chatEndRef} />
        </div>

        {/* Render the active child component inside the footer */}
        <div className="card-footer bg-white p-3 border-top">
          {mode === 'DISPUTE_RESOLVE' && (
            <DisputeResolveForm
              key={`dispute-${projectContext.project.pid}`}
              isLoading={isLoading}
              initialData={disputeInitial}
              onSubmit={handleDisputeSubmit}
            />
          )}
          {mode === 'MILESTONE_RISK' && (
            <MilestoneRiskForm
              key={`risk-${projectContext.project.pid}`}
              isLoading={isLoading}
              initialData={riskInitial}
              onSubmit={handleRiskSubmit}
            />
          )}
          {mode === 'PROPOSAL_GEN' && (
            <ProposalGenForm
              key={`proposal-${projectContext.project.pid}`}
              isLoading={isLoading}
              initialData={proposalInitial}
              onSubmit={handleProposalSubmit}
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default ResolveyChatbot;