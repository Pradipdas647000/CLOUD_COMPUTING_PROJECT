#!/usr/bin/env bash
set -euo pipefail

REPORT_FILE="vm_benchmark_$(hostname)_$(date +%Y%m%d_%H%M%S).log"

echo "=== Installing monitoring & stress tools (requires sudo) ==="
sudo apt-get update -y
sudo apt-get install -y htop sysstat stress-ng

echo "=== Capturing System Specifications ===" | tee "$REPORT_FILE"
{
  echo "Hostname: $(hostname)"
  echo "Kernel: $(uname -a)"
  echo "--- lscpu ---"
  lscpu | grep -E "Model name|CPU\(s\)|Hypervisor|Virtualization" || lscpu
  echo "--- free -h (Before) ---"
  free -h
} >> "$REPORT_FILE"

echo "=== Running CPU Stress Test (15s) & Logging mpstat ==="
stress-ng --cpu "$(nproc)" --timeout 15s --metrics-brief >> "$REPORT_FILE" 2>&1 &
STRESS_PID=$!
mpstat -P ALL 1 12 | tee -a "$REPORT_FILE"
wait "$STRESS_PID" || true

echo "=== Running Memory Stress Test (15s) & Logging vmstat ==="
stress-ng --vm 1 --vm-bytes 512M --timeout 15s --metrics-brief >> "$REPORT_FILE" 2>&1 &
VM_PID=$!
vmstat 1 12 | tee -a "$REPORT_FILE"
wait "$VM_PID" || true

echo "--- free -h (After) ---" >> "$REPORT_FILE"
free -h >> "$REPORT_FILE"

echo "Benchmark complete! Report saved to: $REPORT_FILE"
