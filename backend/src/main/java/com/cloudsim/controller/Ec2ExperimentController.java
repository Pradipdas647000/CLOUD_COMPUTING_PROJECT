package com.cloudsim.controller;

import com.cloudsim.model.Ec2ExperimentLog;
import com.cloudsim.repository.Ec2ExperimentLogRepository;
import java.util.List;
import javax.validation.Valid;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/experiments")
public class Ec2ExperimentController {
  private final Ec2ExperimentLogRepository expRepo;

  public Ec2ExperimentController(Ec2ExperimentLogRepository expRepo) {
    this.expRepo = expRepo;
  }

  @GetMapping
  public List<Ec2ExperimentLog> listExperiments() {
    return expRepo.findAll(Sort.by(Sort.Direction.DESC, "recordedAt"));
  }

  @PostMapping
  public ResponseEntity<Ec2ExperimentLog> createExperiment(@Valid @RequestBody Ec2ExperimentLog log) {
    return ResponseEntity.ok(expRepo.save(log));
  }

  @DeleteMapping("/{id}")
  public ResponseEntity<Void> deleteExperiment(@PathVariable Long id) {
    if (expRepo.existsById(id)) {
      expRepo.deleteById(id);
    }
    return ResponseEntity.noContent().build();
  }
}
