package com.cloudsim.model;

import java.time.LocalDateTime;
import javax.persistence.*;
import javax.validation.constraints.Max;
import javax.validation.constraints.Min;
import javax.validation.constraints.NotBlank;

@Entity
@Table(name = "ec2_experiment_logs")
public class Ec2ExperimentLog {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @NotBlank
  @Column(nullable = false, length = 64)
  private String environment;

  @NotBlank
  @Column(name = "instance_id_or_name", nullable = false, length = 120)
  private String instanceIdOrName;

  @NotBlank
  @Column(name = "instance_type", nullable = false, length = 64)
  private String instanceType;

  @NotBlank
  @Column(name = "region_or_host", nullable = false, length = 80)
  private String regionOrHost;

  @NotBlank
  @Column(name = "workload_command", nullable = false, length = 255)
  private String workloadCommand;

  @Min(0) @Max(100)
  @Column(name = "measured_cpu_percent", nullable = false)
  private double measuredCpuPercent;

  @Min(0) @Max(100)
  @Column(name = "measured_ram_percent", nullable = false)
  private double measuredRamPercent;

  @Column(columnDefinition = "TEXT")
  private String notes;

  @Column(name = "recorded_at", nullable = false, updatable = false)
  private LocalDateTime recordedAt = LocalDateTime.now();

  public Long getId() { return id; }
  public String getEnvironment() { return environment; }
  public void setEnvironment(String environment) { this.environment = environment; }
  public String getInstanceIdOrName() { return instanceIdOrName; }
  public void setInstanceIdOrName(String instanceIdOrName) { this.instanceIdOrName = instanceIdOrName; }
  public String getInstanceType() { return instanceType; }
  public void setInstanceType(String instanceType) { this.instanceType = instanceType; }
  public String getRegionOrHost() { return regionOrHost; }
  public void setRegionOrHost(String regionOrHost) { this.regionOrHost = regionOrHost; }
  public String getWorkloadCommand() { return workloadCommand; }
  public void setWorkloadCommand(String workloadCommand) { this.workloadCommand = workloadCommand; }
  public double getMeasuredCpuPercent() { return measuredCpuPercent; }
  public void setMeasuredCpuPercent(double measuredCpuPercent) { this.measuredCpuPercent = measuredCpuPercent; }
  public double getMeasuredRamPercent() { return measuredRamPercent; }
  public void setMeasuredRamPercent(double measuredRamPercent) { this.measuredRamPercent = measuredRamPercent; }
  public String getNotes() { return notes; }
  public void setNotes(String notes) { this.notes = notes; }
  public LocalDateTime getRecordedAt() { return recordedAt; }
}
