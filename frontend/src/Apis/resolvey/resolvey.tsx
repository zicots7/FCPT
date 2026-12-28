import api from '../Interceptor/Axios';

import type { DisputeResolveRequest,ProposalGeneration,MilestoneRiskPredict } from '../../Types/Types';

const LLM_TIMEOUT_MS = 30000;

export const chatbotApi = {

  resolveDispute: async (
    payload: DisputeResolveRequest
  ): Promise<DisputeResolveRequest | string> => {
    const { data } = await api.post<DisputeResolveRequest | string>(
      "/resolvey/dispute/sendDispute",
      payload,
      { timeout: LLM_TIMEOUT_MS }
    );
    return data;
  },

  predictMilestoneRisk: async (
    payload: MilestoneRiskPredict
  ): Promise<MilestoneRiskPredict> => {
    const { data } = await api.post<MilestoneRiskPredict>(
      "/resolvey/risk/predictRisk",
      payload,
      { timeout: LLM_TIMEOUT_MS }
    );
    return data;
  },

  generateProposal: async (
    payload: ProposalGeneration
  ): Promise<ProposalGeneration> => {
    const { data } = await api.post<ProposalGeneration>(
      "/resolvey/generateProposal",
      payload,
      { timeout: LLM_TIMEOUT_MS }
    );
    return data;
  },
};