# Cloud-Based CPU Scheduling & VM Resource Allocation Simulator

**Project Topic Number 5** — Interactive CPU Scheduling Simulator, VM Resource Allocator, and VirtualBox vs. Amazon EC2 Lab Guide.

## Features
- **CPU Scheduling Simulator**:
  - Algorithms: **FCFS**, **SJF (Non-Preemptive)**, **SRTF (Preemptive SJF)**, **Round Robin** (configurable quantum $q$), and **Priority Scheduling**.
  - Interactive **Gantt Chart** with color-coded blocks, `IDLE` intervals, and step-by-step playback animation (**Play / Pause / Step / Reset** + Speed slider).
  - Per-process & aggregate metrics: **Completion Time (CT)**, **Turnaround Time (TAT)**, **Waiting Time (WT)**, **Response Time (RT)**, **CPU Utilization (%)**, **Throughput**, and **Context Switches**.
  - **Compare All Algorithms** side-by-side on the same workload.
- **VM Resource Allocation Simulator**:
  - Model **VirtualBox Local VMs** and **Amazon EC2** instances (`t2.micro`, `t3.small`, `c5.large`, `m5.xlarge`).
  - Simulate **First-Fit**, **Best-Fit**, and **Worst-Fit** workload placement with live vCPU & RAM utilization bars.
- **VirtualBox & Amazon EC2 Lab Scripts** (`lab-scripts/`):
  - `benchmark_vm.sh`: Benchmarks CPU and memory utilization using `stress-ng`, `mpstat`, `vmstat`, and `free -h`.
  - `deploy_ec2_nginx.sh`: Deploys the web simulator on Ubuntu Amazon EC2 using Nginx.

## Quick Start (Local)
Serve the project locally with Python:
```bash
python3 -m http.server 8080
```
Then open `http://localhost:8080` in your browser.
