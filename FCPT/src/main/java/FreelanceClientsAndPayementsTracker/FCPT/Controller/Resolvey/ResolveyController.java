package FreelanceClientsAndPayementsTracker.FCPT.Controller.Resolvey;

import FreelanceClientsAndPayementsTracker.FCPT.DTO.Resolvey.*;
import FreelanceClientsAndPayementsTracker.FCPT.Service.Resolvey.ResolveyService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
@RestController
@RequestMapping("/FCPT/resolvey")
public class ResolveyController {
    private final ResolveyService chatAiClient;

    public ResolveyController(ResolveyService chatAiClient) {
        this.chatAiClient = chatAiClient;
    }

    @PostMapping("/generateProposal")
    public ResponseEntity<ProposalResponseDto> generateProposal(@RequestBody ProposalRequestDto request) {
        return ResponseEntity.ok(chatAiClient.generateProposal(request));
    }

    @PostMapping("/risk/predictRisk")
    public ResponseEntity<MilestoneRiskPredictResponse> predictRisk(@RequestBody MilestoneRiskPredictRequest request) {
        return ResponseEntity.ok(chatAiClient.predictRisk(request));
    }

    @PostMapping("/dispute/sendDispute")
    public ResponseEntity<DisputeResponseDto> resolveDispute(@RequestBody DisputeRequestDto request) {
        return ResponseEntity.ok(chatAiClient.resolveDispute(request));
    }
}
