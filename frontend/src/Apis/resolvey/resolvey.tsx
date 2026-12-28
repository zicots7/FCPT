import api from '../Interceptor/Axios';
import type {
  DisputeResolveRequest,
  MilestoneRiskRequest,
  MilestoneRiskResponse,
  ProposalGeneration,
  ProposalGenerationResponse,
} from '../../Types/Types';

const LLM_TIMEOUT_MS = 90000;

export interface DisputeResolveResponse {
  resolutionAdvice?: string;
  message?: string;
}

export const chatbotApi = {
  resolveDispute: async (
    payload: DisputeResolveRequest
  ): Promise<DisputeResolveResponse | string> => {
    const { data } = await api.post<DisputeResolveResponse | string>(
      '/resolvey/dispute/sendDispute',
      payload,
      { timeout: LLM_TIMEOUT_MS }
    );
    return data;
  },

  predictMilestoneRisk: async (
    payload: MilestoneRiskRequest
  ): Promise<MilestoneRiskResponse> => {
    const { data } = await api.post<MilestoneRiskResponse>(
      '/resolvey/risk/predictRisk',
      payload,
      { timeout: LLM_TIMEOUT_MS }
    );
    return data;
  },

  generateProposal: async (
    payload: ProposalGeneration
  ): Promise<ProposalGenerationResponse | string> => {
    const { data } = await api.post<ProposalGenerationResponse | string>(
      '/resolvey/generateProposal',
      payload,
      { timeout: LLM_TIMEOUT_MS }
    );
    return data;
  },
};