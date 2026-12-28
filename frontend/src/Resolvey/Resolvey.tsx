import React, { useState, useRef, useEffect, useMemo } from 'react';
import type {
  ServiceMode,
  ChatMessage,
  DisputeResolveRequest,
  MilestoneRiskRequest,
  MilestoneRiskResponse,
  ProposalGeneration,
  ProposalGenerationResponse,
  LogsResponseDTO,
  Milestone,
  Payment,
  Projects,
} from '../Types/Types';
import { chatbotApi } from '../Apis/resolvey/resolvey';
import { DisputeResolveForm } from './DisputeResolve';
import { MilestoneRiskForm } from './MilestoneRisk';
import { ProposalGenForm } from './GenerateProposal';

export interface DisputeResolveResponse {
  disputeValidity?: number;
  coreIssue?: string;
  freelancerLiability?: string;
  suggestionsResponse?: string;
  negotiationStrategy?: string;
  redFlags?: string[];
  recommendedAction?: string;
  resolutionAdvice?: string;
  message?: string;
}

type ResolveyChatMessage = Omit<ChatMessage, 'riskResult' | 'proposalResult'> & {
  disputeResult?: DisputeResolveResponse;
  riskResult?: MilestoneRiskResponse | string;
  proposalResult?:
    | (Omit<ProposalGenerationResponse, 'timeline'> & {
        timeline?: Record<string, string> | string[] | string | null;
      })
    | string;
};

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

const MODE_META: Record<ServiceMode, { label: string; badge: string; desc: string }> = {
  DISPUTE_RESOLVE: {
    label: 'Dispute Resolve',
    badge: 'bg-danger',
    desc: 'Mediate freelance disputes with structured evidence',
  },
  MILESTONE_RISK: {
    label: 'Risk Predict',
    badge: 'bg-warning text-dark',
    desc: 'Analyze risk score, factors, and escalation advice',
  },
  PROPOSAL_GEN: {
    label: 'Proposal Gen',
    badge: 'bg-primary',
    desc: 'Draft complete proposals, scope, timeline & terms',
  },
};

const nowTime = () =>
  new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

const makeId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

function tryParseJsonObject<T extends object>(value: unknown): T | null {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value as T;
  }
  if (typeof value === 'string') {
    const cleaned = value
      .trim()
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
    if (!cleaned.startsWith('{')) return null;
    try {
      const parsed: unknown = JSON.parse(cleaned);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as T;
      }
    } catch {
      return null;
    }
  }
  return null;
}

function formatReadableFallback(value: unknown): string {
  if (typeof value === 'string') return value;
  if (!value || typeof value !== 'object') return String(value ?? '');
  const obj = value as Record<string, unknown>;
  const lines: string[] = [];

  for (const [key, val] of Object.entries(obj)) {
    if (val === undefined || val === null || val === '') continue;
    const label = key.replace(/([A-Z])/g, ' $1').replace(/^./, (ch) => ch.toUpperCase());

    if (Array.isArray(val)) {
      if (val.length > 0) {
        lines.push(`${label}:\n${val.map((item) => `- ${String(item)}`).join('\n')}`);
      }
    } else if (typeof val === 'object') {
      const entries = Object.entries(val as Record<string, unknown>);
      if (entries.length > 0) {
        lines.push(
          `${label}:\n${entries.map(([k, v]) => `  - ${k}: ${String(v)}`).join('\n')}`
        );
      }
    } else {
      lines.push(`${label}: ${String(val)}`);
    }
  }
  return lines.join('\n\n');
}

function buildDisputeInitialData(ctx: ProjectContextData): DisputeResolveRequest {
  const latestDispute = ctx.logs.find((l) => l.interactionType === 'dispute');
  const rawAmount = latestDispute?.details.amountDisputed;
  const parsedAmount =
    typeof rawAmount === 'number'
      ? rawAmount
      : Number(String(rawAmount ?? ctx.project.totalValue).replace(/[^\d.]/g, '')) || 0;

  const deliverables = (ctx.milestones ?? []).map((m) => m.description).filter(Boolean);

  return {
    projectDetails: `${ctx.project.title} (${ctx.project.platform}) - ${ctx.project.description}`,
    agreedAmount: parsedAmount,
    clientDispute: latestDispute?.details.reason || '',
    deliverables,
  };
}

function buildRiskInitialData(ctx: ProjectContextData): MilestoneRiskRequest {
  return {
    projectId: String(ctx.project.pid),
    clientPaymentHistory: String((ctx.payments ?? []).length),
    currentMilestoneDeadline: ctx.project.deadline || '',
    completionPercentage: 0,
    daysElapsed: 0,
    totalDays: 30,
    previousMilestoneDelays: 0,
  };
}

function buildProposalInitialData(ctx: ProjectContextData): ProposalGeneration {
  return {
    projectType: ctx.project.title || 'Web Application',
    clientRequirements: ctx.project.description || '',
    techStack: '',
    freelancerExperience: '2',
  };
}

export const ResolveyChatbot: React.FC<ResolveyChatbotProps> = ({
  projectContext,
  onClose,
}) => {
  const [mode, setMode] = useState<ServiceMode>('DISPUTE_RESOLVE');
  const [minimized, setMinimized] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ResolveyChatMessage[]>(() => [
    {
      id: 'welcome-1',
      sender: 'bot',
      mode: 'DISPUTE_RESOLVE',
      timestamp: nowTime(),
      text: `Loaded "${projectContext.project.title}". Edit any field below and send.`,
    },
  ]);

  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!minimized) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isLoading, minimized]);

  const disputeInitial = useMemo(() => buildDisputeInitialData(projectContext), [projectContext]);
  const riskInitial = useMemo(() => buildRiskInitialData(projectContext), [projectContext]);
  const proposalInitial = useMemo(() => buildProposalInitialData(projectContext), [projectContext]);

  const appendError = (targetMode: ServiceMode, err: unknown) => {
    const ax = err as {
      response?: { status?: number; data?: unknown };
      message?: string;
    };
    const dataText =
      ax?.response?.data !== undefined
        ? typeof ax.response.data === 'string'
          ? ax.response.data
          : formatReadableFallback(ax.response.data)
        : ax?.message || 'Request failed.';
    const text = `${ax?.response?.status ? `HTTP ${ax.response.status}: ` : ''}${dataText}`;

    setMessages((prev) => [
      ...prev,
      {
        id: makeId(),
        sender: 'bot',
        mode: targetMode,
        timestamp: nowTime(),
        text: `Error: ${text}`,
      },
    ]);
  };

  const handleCopyReply = async (id: string, text: string) => {
    try {
      await navigator.clipboard?.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1500);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDisputeSubmit = async (payload: DisputeResolveRequest) => {
    setIsLoading(true);
    const cleanPayload: DisputeResolveRequest = {
      projectDetails: String(payload.projectDetails ?? ''),
      agreedAmount: Number(payload.agreedAmount) || 0,
      clientDispute: String(payload.clientDispute ?? ''),
      deliverables: Array.isArray(payload.deliverables)
        ? payload.deliverables.map((d) => String(d).trim()).filter(Boolean)
        : String(payload.deliverables ?? '')
            .split(/[\n,]/)
            .map((d) => d.trim())
            .filter(Boolean),
    };

    setMessages((prev) => [
      ...prev,
      {
        id: makeId(),
        sender: 'user',
        mode: 'DISPUTE_RESOLVE',
        timestamp: nowTime(),
        disputePayload: cleanPayload,
      },
    ]);

    try {
      const res: unknown = await chatbotApi.resolveDispute(cleanPayload);
      const parsed = tryParseJsonObject<DisputeResolveResponse>(res);
      setMessages((prev) => [
        ...prev,
        parsed
          ? {
              id: makeId(),
              sender: 'bot',
              mode: 'DISPUTE_RESOLVE',
              timestamp: nowTime(),
              disputeResult: parsed,
            }
          : {
              id: makeId(),
              sender: 'bot',
              mode: 'DISPUTE_RESOLVE',
              timestamp: nowTime(),
              text: String(res ?? ''),
            },
      ]);
    } catch (err) {
      appendError('DISPUTE_RESOLVE', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRiskSubmit = async (payload: MilestoneRiskRequest) => {
    setIsLoading(true);
    const cleanPayload: MilestoneRiskRequest = {
      projectId: String(payload.projectId ?? ''),
      clientPaymentHistory: String(payload.clientPaymentHistory ?? '0'),
      currentMilestoneDeadline: String(payload.currentMilestoneDeadline ?? ''),
      completionPercentage: Number(payload.completionPercentage) || 0,
      daysElapsed: Number(payload.daysElapsed) || 0,
      totalDays: Number(payload.totalDays) || 30,
      previousMilestoneDelays: Number(payload.previousMilestoneDelays) || 0,
    };

    setMessages((prev) => [
      ...prev,
      {
        id: makeId(),
        sender: 'user',
        mode: 'MILESTONE_RISK',
        timestamp: nowTime(),
        riskPayload: cleanPayload,
        text: `Predict Risk: Project ${cleanPayload.projectId || 'Untitled'} (${cleanPayload.completionPercentage}%)`,
      },
    ]);

    try {
      const res: unknown = await chatbotApi.predictMilestoneRisk(cleanPayload);
      const parsed = tryParseJsonObject<MilestoneRiskResponse>(res);
      setMessages((prev) => [
        ...prev,
        {
          id: makeId(),
          sender: 'bot',
          mode: 'MILESTONE_RISK',
          timestamp: nowTime(),
          riskResult: parsed ?? String(res ?? ''),
        },
      ]);
    } catch (err) {
      appendError('MILESTONE_RISK', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleProposalSubmit = async (payload: ProposalGeneration) => {
    setIsLoading(true);
    const cleanPayload: ProposalGeneration = {
      projectType: String(payload.projectType ?? ''),
      clientRequirements: String(payload.clientRequirements ?? ''),
      techStack: String(payload.techStack ?? ''),
      freelancerExperience: String(payload.freelancerExperience ?? '0'),
    };

    setMessages((prev) => [
      ...prev,
      {
        id: makeId(),
        sender: 'user',
        mode: 'PROPOSAL_GEN',
        timestamp: nowTime(),
        proposalPayload: cleanPayload,
        text: `Generate Proposal: "${cleanPayload.projectType || 'Untitled Project'}"${
          cleanPayload.techStack ? ` (${cleanPayload.techStack})` : ''
        }`,
      },
    ]);

    try {
      const res: unknown = await chatbotApi.generateProposal(cleanPayload);
      const parsed = tryParseJsonObject<
        Omit<ProposalGenerationResponse, 'timeline'> & {
          timeline?: Record<string, string> | string[] | string | null;
        }
      >(res);

      setMessages((prev) => [
        ...prev,
        {
          id: makeId(),
          sender: 'bot',
          mode: 'PROPOSAL_GEN',
          timestamp: nowTime(),
          proposalResult: parsed ?? String(res ?? ''),
        },
      ]);
    } catch (err) {
      appendError('PROPOSAL_GEN', err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="card shadow-lg border-0 d-flex flex-column h-100 overflow-hidden">
      <div className="card-header bg-dark text-white d-flex justify-content-between align-items-center gap-2 py-2 px-3">
        <div className="overflow-hidden">
          <div className="fw-bold small text-truncate">Resolvey AI</div>
          <div className="text-white-50 small text-truncate">{MODE_META[mode].desc}</div>
        </div>

        <div className="d-flex align-items-center gap-1 flex-shrink-0">
          <span className={`badge ${MODE_META[mode].badge} d-none d-sm-inline-block`}>
            {MODE_META[mode].label}
          </span>
          <button
            type="button"
            className="btn btn-sm btn-outline-light py-0 px-2"
            aria-label={minimized ? 'Expand chat' : 'Minimize chat'}
            onClick={() => setMinimized((prev) => !prev)}
          >
            {minimized ? '+' : '-'}
          </button>
          <button
            type="button"
            className="btn btn-sm btn-outline-light py-0 px-2"
            aria-label="Close chat"
            onClick={() => onClose?.()}
            disabled={!onClose}
          >
            &times;
          </button>
        </div>
      </div>

      {!minimized && (
        <>
          <div className="card-header bg-light border-bottom p-2">
            <ul className="nav nav-pills nav-fill gap-1">
              {(Object.keys(MODE_META) as ServiceMode[]).map((key) => (
                <li className="nav-item" key={key}>
                  <button
                    type="button"
                    className={`nav-link btn-sm py-1 px-2 small fw-semibold ${
                      mode === key ? 'active bg-dark text-white' : 'text-secondary bg-white border'
                    }`}
                    onClick={() => setMode(key)}
                  >
                    {MODE_META[key].label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="card-body bg-body-tertiary overflow-auto p-3 flex-grow-1">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`d-flex mb-3 ${
                  msg.sender === 'user' ? 'justify-content-end' : 'justify-content-start'
                }`}
              >
                <div
                  className={`p-3 rounded-3 shadow-sm text-break ${
                    msg.sender === 'user'
                      ? 'bg-primary text-white w-75'
                      : 'bg-white border text-dark w-100'
                  }`}
                >
                  <div className="d-flex justify-content-between align-items-center gap-2 mb-1">
                    <small
                      className={`fw-bold ${
                        msg.sender === 'user' ? 'text-white-50' : 'text-primary'
                      }`}
                    >
                      {msg.sender === 'user' ? 'You' : 'Resolvey AI'} &bull; {MODE_META[msg.mode].label}
                    </small>
                    <small className={msg.sender === 'user' ? 'text-white-50' : 'text-muted'}>
                      {msg.timestamp}
                    </small>
                  </div>

                  {msg.text && <p className="mb-0 small text-break">{msg.text}</p>}

                  {msg.disputePayload && (
                    <div className="small mt-2">
                      <div><strong>Agreed Amount:</strong> ₹{msg.disputePayload.agreedAmount}</div>
                      <div><strong>Project:</strong> {msg.disputePayload.projectDetails}</div>
                      <div><strong>Dispute:</strong> {msg.disputePayload.clientDispute}</div>
                      {(msg.disputePayload.deliverables ?? []).length > 0 && (
                        <div>
                          <strong>Deliverables:</strong>
                          <ul className="mb-0 ps-3">
                            {msg.disputePayload.deliverables.map((d, i) => (
                              <li key={i}>{d}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}

                  {msg.disputeResult && (
                    <div className="mt-2 small">
                      {(msg.disputeResult.disputeValidity !== undefined ||
                        msg.disputeResult.freelancerLiability) && (
                        <div className="d-flex flex-wrap gap-1 mb-2">
                          {msg.disputeResult.disputeValidity !== undefined && (
                            <span className="badge bg-dark">
                              Validity: {msg.disputeResult.disputeValidity}/10
                            </span>
                          )}
                          {msg.disputeResult.freelancerLiability && (
                            <span className="badge bg-info text-dark">
                              Liability: {msg.disputeResult.freelancerLiability}
                            </span>
                          )}
                        </div>
                      )}
                      {msg.disputeResult.coreIssue && (
                        <p className="mb-2"><strong>Core Issue:</strong> {msg.disputeResult.coreIssue}</p>
                      )}
                      {msg.disputeResult.recommendedAction && (
                        <p className="mb-2">
                          <strong>Recommended Action:</strong> {msg.disputeResult.recommendedAction}
                        </p>
                      )}
                      {msg.disputeResult.negotiationStrategy && (
                        <p className="mb-2">
                          <strong>Negotiation:</strong> {msg.disputeResult.negotiationStrategy}
                        </p>
                      )}
                      {Array.isArray(msg.disputeResult.redFlags) &&
                        msg.disputeResult.redFlags.length > 0 && (
                          <div className="mb-2">
                            <strong className="text-danger">Red Flags:</strong>
                            <ul className="mb-0 ps-3">
                              {msg.disputeResult.redFlags.map((flag, i) => (
                                <li key={i}>{flag}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      {msg.disputeResult.suggestionsResponse && (
                        <div className="border-top pt-2">
                          <div className="d-flex justify-content-between align-items-center mb-1">
                            <strong>Suggested Reply</strong>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-secondary py-0 px-2"
                              onClick={() =>
                                handleCopyReply(msg.id, msg.disputeResult!.suggestionsResponse!)
                              }
                            >
                              {copiedId === msg.id ? 'Copied' : 'Copy'}
                            </button>
                          </div>
                          <p className="mb-0 text-break">{msg.disputeResult.suggestionsResponse}</p>
                        </div>
                      )}
                      {!msg.disputeResult.coreIssue &&
                        !msg.disputeResult.suggestionsResponse &&
                        !msg.disputeResult.recommendedAction && (
                          <p className="mb-0 text-break">
                            {msg.disputeResult.resolutionAdvice ??
                              msg.disputeResult.message ??
                              formatReadableFallback(msg.disputeResult)}
                          </p>
                        )}
                    </div>
                  )}

                  {msg.riskResult && (
                    <div className="mt-2 small">
                      {typeof msg.riskResult === 'string' ? (
                        <p className="mb-0 text-break">{msg.riskResult}</p>
                      ) : (
                        <>
                          <p className="mb-2">
                            <strong>Risk Score:</strong> {Number(msg.riskResult.riskScore ?? 0)}/100 (
                            {String(msg.riskResult.riskLevel ?? 'UNKNOWN')})
                          </p>
                          {Array.isArray(msg.riskResult.primaryRiskFactors) &&
                            msg.riskResult.primaryRiskFactors.length > 0 && (
                              <div className="mb-2">
                                <strong>Risk Factors:</strong>
                                <ul className="mb-0 ps-3">
                                  {msg.riskResult.primaryRiskFactors.map((factor, i) => (
                                    <li key={i}>{factor}</li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          {msg.riskResult.recommendation && (
                            <p className="mb-2">
                              <strong>Recommendation:</strong> {msg.riskResult.recommendation}
                            </p>
                          )}
                          {msg.riskResult.escalationAdvice && (
                            <p className="mb-0">
                              <strong>Escalation:</strong> {msg.riskResult.escalationAdvice}
                            </p>
                          )}
                        </>
                      )}
                    </div>
                  )}

                  {msg.proposalResult && (
                    <div className="mt-2 small">
                      {typeof msg.proposalResult === 'string' ? (
                        <p className="mb-0 text-break">{msg.proposalResult}</p>
                      ) : (
                        <>
                          {msg.proposalResult.proposalTitle && (
                            <p className="fw-bold mb-1">{msg.proposalResult.proposalTitle}</p>
                          )}
                          {msg.proposalResult.executiveSummary && (
                            <p className="mb-2">{msg.proposalResult.executiveSummary}</p>
                          )}
                          {msg.proposalResult.estimatedCost && (
                            <p className="mb-2">
                              <strong>Estimated Cost:</strong> {msg.proposalResult.estimatedCost}
                            </p>
                          )}
                          {Array.isArray(msg.proposalResult.scopeOfWork) &&
                            msg.proposalResult.scopeOfWork.length > 0 && (
                              <div className="mb-2">
                                <strong>Scope of Work:</strong>
                                <ul className="mb-0 ps-3">
                                  {msg.proposalResult.scopeOfWork.map((item, i) => (
                                    <li key={i}>{item}</li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          {msg.proposalResult.timeline &&
                            (typeof msg.proposalResult.timeline === 'string' ? (
                              <p className="mb-2">
                                <strong>Timeline:</strong> {msg.proposalResult.timeline}
                              </p>
                            ) : Array.isArray(msg.proposalResult.timeline) ? (
                              msg.proposalResult.timeline.length > 0 && (
                                <div className="mb-2">
                                  <strong>Timeline:</strong>
                                  <ul className="mb-0 ps-3">
                                    {msg.proposalResult.timeline.map((item, i) => (
                                      <li key={i}>{String(item)}</li>
                                    ))}
                                  </ul>
                                </div>
                              )
                            ) : (
                              Object.keys(msg.proposalResult.timeline).length > 0 && (
                                <div className="mb-2">
                                  <strong>Timeline:</strong>
                                  <ul className="mb-0 ps-3">
                                    {Object.entries(msg.proposalResult.timeline).map(
                                      ([phase, detail]) => (
                                        <li key={phase}>
                                          {phase}: {String(detail)}
                                        </li>
                                      )
                                    )}
                                  </ul>
                                </div>
                              )
                            ))}
                          {Array.isArray(msg.proposalResult.deliverables) &&
                            msg.proposalResult.deliverables.length > 0 && (
                              <div className="mb-2">
                                <strong>Deliverables:</strong>
                                <ul className="mb-0 ps-3">
                                  {msg.proposalResult.deliverables.map((d, i) => (
                                    <li key={i}>{d}</li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          {msg.proposalResult.termsAndConditions && (
                            <p className="mb-0">
                              <strong>Terms:</strong> {msg.proposalResult.termsAndConditions}
                            </p>
                          )}
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="d-flex justify-content-start mb-3">
                <div className="bg-white border rounded-3 px-3 py-2 shadow-sm">
                  <div
                    className="spinner-border spinner-border-sm text-primary me-2"
                    role="status"
                  />
                  <span className="small text-muted">Processing {MODE_META[mode].label}...</span>
                </div>
              </div>
            )}

            <div ref={chatEndRef} />
          </div>

          <div className="card-footer bg-white p-3 border-top overflow-auto">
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
        </>
      )}
    </div>
  );
};

export default ResolveyChatbot;