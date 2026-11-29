package com.cloudsim.model;

import java.time.LocalDateTime;
import javax.persistence.*;

@Entity
@Table(name = "simulation_records")
public class SimulationRecord {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @Column(nullable = false, length = 64)
  private String algorithm;

  @Column(name = "time_quantum")
  private Integer timeQuantum;

  @Column(name = "process_count", nullable = false)
  private int processCount;

  @Column(name = "avg_turnaround_time", nullable = false)
  private double avgTurnaroundTime;

  @Column(name = "avg_waiting_time", nullable = false)
  private double avgWaitingTime;

  @Column(name = "avg_response_time", nullable = false)
  private double avgResponseTime;

  @Column(name = "cpu_utilization", nullable = false)
  private double cpuUtilization;

  @Column(nullable = false)
  private double throughput;

  @Column(name = "context_switches", nullable = false)
  private int contextSwitches;

  @Lob
  @Column(name = "workload_json", nullable = false)
  private String workloadJson;

  @Column(name = "created_at", nullable = false, updatable = false)
  private LocalDateTime createdAt = LocalDateTime.now();

  public Long getId() { return id; }
  public String getAlgorithm() { return algorithm; }
  public void setAlgorithm(String algorithm) { this.algorithm = algorithm; }
  public Integer getTimeQuantum() { return timeQuantum; }
  public void setTimeQuantum(Integer timeQuantum) { this.timeQuantum = timeQuantum; }
  public int getProcessCount() { return processCount; }
  public void setProcessCount(int processCount) { this.processCount = processCount; }
  public double getAvgTurnaroundTime() { return avgTurnaroundTime; }
  public void setAvgTurnaroundTime(double avgTurnaroundTime) { this.avgTurnaroundTime = avgTurnaroundTime; }
  public double getAvgWaitingTime() { return avgWaitingTime; }
  public void setAvgWaitingTime(double avgWaitingTime) { this.avgWaitingTime = avgWaitingTime; }
  public double getAvgResponseTime() { return avgResponseTime; }
  public void setAvgResponseTime(double avgResponseTime) { this.avgResponseTime = avgResponseTime; }
  public double getCpuUtilization() { return cpuUtilization; }
  public void setCpuUtilization(double cpuUtilization) { this.cpuUtilization = cpuUtilization; }
  public double getThroughput() { return throughput; }
  public void setThroughput(double throughput) { this.throughput = throughput; }
  public int getContextSwitches() { return contextSwitches; }
  public void setContextSwitches(int contextSwitches) { this.contextSwitches = contextSwitches; }
  public String getWorkloadJson() { return workloadJson; }
  public void setWorkloadJson(String workloadJson) { this.workloadJson = workloadJson; }
  public LocalDateTime getCreatedAt() { return createdAt; }
}
