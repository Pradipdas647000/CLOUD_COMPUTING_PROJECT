package com.cloudsim.model;

import javax.validation.constraints.Min;
import javax.validation.constraints.NotBlank;

public class ProcessInput {
  @NotBlank(message = "Process ID is required")
  private String pid;

  @Min(value = 0, message = "Arrival time must be >= 0")
  private int arrivalTime;

  @Min(value = 1, message = "Burst time must be >= 1")
  private int burstTime;

  @Min(value = 1, message = "Priority must be >= 1")
  private int priority = 1;

  public String getPid() { return pid; }
  public void setPid(String pid) { this.pid = pid; }
  public int getArrivalTime() { return arrivalTime; }
  public void setArrivalTime(int arrivalTime) { this.arrivalTime = arrivalTime; }
  public int getBurstTime() { return burstTime; }
  public void setBurstTime(int burstTime) { this.burstTime = burstTime; }
  public int getPriority() { return priority; }
  public void setPriority(int priority) { this.priority = priority; }
}
