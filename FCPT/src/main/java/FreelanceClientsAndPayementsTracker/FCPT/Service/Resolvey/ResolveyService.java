package FreelanceClientsAndPayementsTracker.FCPT.Service.Resolvey;

import FreelanceClientsAndPayementsTracker.FCPT.DTO.Resolvey.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.time.Duration;

@Service
public class ResolveyService {
    private final RestClient restClient;

    public ResolveyService(@Value("${ai-service.base-url}") String baseUrl) {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(15));
        factory.setReadTimeout(Duration.ofSeconds(75));

        this.restClient = RestClient.builder()
                .baseUrl(baseUrl)
                .requestFactory(factory)
                .build();
    }

    public ProposalResponseDto generateProposal(ProposalRequestDto request) {
        return restClient.post()
                .uri("/ai/generateProposal")
                .contentType(MediaType.APPLICATION_JSON)
                .body(request)
                .retrieve()
                .body(ProposalResponseDto.class);
    }

    public MilestoneRiskPredictResponse predictRisk(MilestoneRiskPredictRequest request) {
        return restClient.post()
                .uri("/ai/risk/predictRisk")
                .contentType(MediaType.APPLICATION_JSON)
                .body(request)
                .retrieve()
                .body(MilestoneRiskPredictResponse.class);
    }

    public DisputeResponseDto resolveDispute(DisputeRequestDto request) {
        return restClient.post()
                .uri("/ai/dispute/sendDispute")
                .contentType(MediaType.APPLICATION_JSON)
                .body(request)
                .retrieve()
                .body(DisputeResponseDto.class);
    }
}
