package com.cloudsim.model;

import java.time.LocalDateTime;
import javax.persistence.*;
import javax.validation.constraints.Min;
import javax.validation.constraints.NotBlank;

@Entity
@Table(name = "vm_configs")
public class VmConfig {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @NotBlank
  @Column(name = "vm_name", nullable = false, length = 100)
  private String vmName;

  @NotBlank
  @Column(nullable = false, length = 64)
  private String provider;

  @NotBlank
  @Column(name = "instance_type", nullable = false, length = 64)
  private String instanceType;

  @Min(1)
  @Column(name = "vcpu_cores", nullable = false)
  private int vcpuCores;

  @Min(1)
  @Column(name = "ram_gb", nullable = false)
  private double ramGb;

  @Min(1)
  @Column(name = "storage_gb", nullable = false)
  private int storageGb;

  @Column(name = "os_name", nullable = false, length = 100)
  private String osName = "Ubuntu 24.04 LTS";

  @Column(name = "created_at", nullable = false, updatable = false)
  private LocalDateTime createdAt = LocalDateTime.now();

  public Long getId() { return id; }
  public void setId(Long id) { this.id = id; }
  public String getVmName() { return vmName; }
  public void setVmName(String vmName) { this.vmName = vmName; }
  public String getProvider() { return provider; }
  public void setProvider(String provider) { this.provider = provider; }
  public String getInstanceType() { return instanceType; }
  public void setInstanceType(String instanceType) { this.instanceType = instanceType; }
  public int getVcpuCores() { return vcpuCores; }
  public void setVcpuCores(int vcpuCores) { this.vcpuCores = vcpuCores; }
  public double getRamGb() { return ramGb; }
  public void setRamGb(double ramGb) { this.ramGb = ramGb; }
  public int getStorageGb() { return storageGb; }
  public void setStorageGb(int storageGb) { this.storageGb = storageGb; }
  public String getOsName() { return osName; }
  public void setOsName(String osName) { this.osName = osName; }
  public LocalDateTime getCreatedAt() { return createdAt; }
}
