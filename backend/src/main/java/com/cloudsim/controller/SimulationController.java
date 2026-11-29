package com.cloudsim.controller;

import com.cloudsim.model.SimulationRecord;
import com.cloudsim.model.SimulationRequest;
import com.cloudsim.repository.SimulationRecordRepository;
import com.cloudsim.service.CpuSchedulerService;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.List;
import java.util.Map;
import javax.validation.Valid;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/simulations")
public class SimulationController {
  private final CpuSchedulerService schedulerService;
  private final SimulationRecordRepository recordRepo;
  private final ObjectMapper objectMapper;

  public SimulationController(
      CpuSchedulerService schedulerService,
      SimulationRecordRepository recordRepo,
      ObjectMapper objectMapper) {
    this.schedulerService = schedulerService;
    this.recordRepo = recordRepo;
    this.objectMapper = objectMapper;
  }

  @PostMapping("/run")
  public ResponseEntity<Map<String, Object>> runSimulation(@Valid @RequestBody SimulationRequest req)
      throws Exception {
    int q = req.getQuantum() != null ? req.getQuantum() : 2;
    Map<String, Object> result = schedulerService.simulate(req.getAlgorithm(), req.getProcesses(), q);

    @SuppressWarnings("unchecked")
    Map<String, Object> metrics = (Map<String, Object>) result.get("metrics");

    SimulationRecord record = new SimulationRecord();
    record.setAlgorithm(String.valueOf(result.get("algorithm")));
    record.setTimeQuantum("rr".equalsIgnoreCase(req.getAlgorithm()) ? q : null);
    record.setProcessCount(req.getProcesses().size());
    record.setAvgTurnaroundTime(((Number) metrics.get("avgTurnaroundTime")).doubleValue());
    record.setAvgWaitingTime(((Number) metrics.get("avgWaitingTime")).doubleValue());
    record.setAvgResponseTime(((Number) metrics.get("avgResponseTime")).doubleValue());
    record.setCpuUtilization(((Number) metrics.get("cpuUtilization")).doubleValue());
    record.setThroughput(((Number) metrics.get("throughput")).doubleValue());
    record.setContextSwitches(((Number) metrics.get("contextSwitches")).intValue());
    record.setWorkloadJson(objectMapper.writeValueAsString(req.getProcesses()));

    SimulationRecord saved = recordRepo.save(record);
    result.put("recordId", saved.getId());
    return ResponseEntity.ok(result);
  }

  @GetMapping("/history")
  public List<SimulationRecord> getHistory() {
    return recordRepo.findAll(Sort.by(Sort.Direction.DESC, "createdAt"));
  }

  @DeleteMapping("/history/{id}")
  public ResponseEntity<Void> deleteHistory(@PathVariable Long id) {
    if (recordRepo.existsById(id)) {
      recordRepo.deleteById(id);
    }
    return ResponseEntity.noContent().build();
  }
}
