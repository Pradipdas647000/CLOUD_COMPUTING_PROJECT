package com.cloudsim.model;

import java.util.List;
import javax.validation.Valid;
import javax.validation.constraints.Min;
import javax.validation.constraints.NotBlank;
import javax.validation.constraints.NotEmpty;

public class SimulationRequest {
  @NotBlank(message = "Algorithm is required")
  private String algorithm;

  @Min(value = 1, message = "Time quantum must be >= 1")
  private Integer quantum = 2;

  @NotEmpty(message = "At least one process is required")
  @Valid
  private List<ProcessInput> processes;

  public String getAlgorithm() { return algorithm; }
  public void setAlgorithm(String algorithm) { this.algorithm = algorithm; }
  public Integer getQuantum() { return quantum; }
  public void setQuantum(Integer quantum) { this.quantum = quantum; }
  public List<ProcessInput> getProcesses() { return processes; }
  public void setProcesses(List<ProcessInput> processes) { this.processes = processes; }
}
