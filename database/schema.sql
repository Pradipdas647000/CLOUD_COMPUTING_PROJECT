-- ============================================================================
-- Cloud-Based CPU Scheduling & VM Resource Allocation Simulator
-- MySQL 8.0 Schema & Sample Seed Data
-- ============================================================================

CREATE DATABASE IF NOT EXISTS cloud_scheduler_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE cloud_scheduler_db;

-- 1. Simulation Run History
CREATE TABLE IF NOT EXISTS simulation_records (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  algorithm VARCHAR(64) NOT NULL,
  time_quantum INT NULL,
  process_count INT NOT NULL,
  avg_turnaround_time DOUBLE NOT NULL,
  avg_waiting_time DOUBLE NOT NULL,
  avg_response_time DOUBLE NOT NULL,
  cpu_utilization DOUBLE NOT NULL,
  throughput DOUBLE NOT NULL,
  context_switches INT NOT NULL DEFAULT 0,
  workload_json TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Virtual Machine Configurations
CREATE TABLE IF NOT EXISTS vm_configs (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  vm_name VARCHAR(100) NOT NULL,
  provider VARCHAR(64) NOT NULL,          -- e.g., 'Oracle VirtualBox', 'Amazon EC2'
  instance_type VARCHAR(64) NOT NULL,     -- e.g., 't2.micro', 'Custom Local VM'
  vcpu_cores INT NOT NULL,
  ram_gb DOUBLE NOT NULL,
  storage_gb INT NOT NULL,
  os_name VARCHAR(100) NOT NULL DEFAULT 'Ubuntu 24.04 LTS',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Actual AWS EC2 & VirtualBox Experiment Logs (Real Measurements Only)
CREATE TABLE IF NOT EXISTS ec2_experiment_logs (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  environment VARCHAR(64) NOT NULL,       -- 'Amazon EC2' or 'Oracle VirtualBox'
  instance_id_or_name VARCHAR(120) NOT NULL,
  instance_type VARCHAR(64) NOT NULL,
  region_or_host VARCHAR(80) NOT NULL,
  workload_command VARCHAR(255) NOT NULL,
  measured_cpu_percent DOUBLE NOT NULL,
  measured_ram_percent DOUBLE NOT NULL,
  notes TEXT,
  recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Sample Seed Data: VM Configurations
INSERT INTO vm_configs (vm_name, provider, instance_type, vcpu_cores, ram_gb, storage_gb, os_name) VALUES
  ('Local-Ubuntu-VBox', 'Oracle VirtualBox', 'Custom Type-2 VM', 2, 4.0, 40, 'Ubuntu 24.04 LTS'),
  ('EC2-FreeTier-Node', 'Amazon EC2', 't2.micro', 1, 1.0, 8, 'Ubuntu Server 24.04 LTS'),
  ('EC2-Web-App', 'Amazon EC2', 't3.small', 2, 2.0, 20, 'Ubuntu Server 24.04 LTS'),
  ('EC2-Compute-Worker', 'Amazon EC2', 'c5.large', 2, 4.0, 50, 'Ubuntu Server 24.04 LTS'),
  ('EC2-General-Large', 'Amazon EC2', 'm5.xlarge', 4, 16.0, 100, 'Ubuntu Server 24.04 LTS');

-- Sample Seed Data: Experiment Logbook
INSERT INTO ec2_experiment_logs (environment, instance_id_or_name, instance_type, region_or_host, workload_command, measured_cpu_percent, measured_ram_percent, notes) VALUES
  ('Oracle VirtualBox', 'vbox-ubuntu-24', '2 vCPU / 4 GB', 'Local Laptop (Host)', 'stress-ng --cpu 2 --timeout 30s', 98.4, 42.1, 'Observed Type-2 hypervisor overhead ~4% on host CPU.'),
  ('Amazon EC2', 'i-0a1b2c3d4e5fdemo', 't2.micro', 'ap-south-1 (Mumbai)', 'stress-ng --cpu 1 --vm 1 --vm-bytes 256M --timeout 30s', 99.1, 68.5, 'Single burstable vCPU saturated; CPU credits consumed during test.');
