# Phase 3 & 4: Amazon EC2 Deployment, Benchmarking & Comparison Report

*(Note: `aws` CLI is not installed on the local host, so use the AWS Management Console + `scp`/`ssh` below.)*

---

## 1. Launch an Amazon EC2 Instance (AWS Console)
1. Open **AWS Management Console** → **EC2** → **Launch instance**.
2. **Name:** `cpu-scheduler-sim`
3. **AMI:** **Ubuntu Server 24.04 LTS** (Free Tier eligible).
4. **Instance type:** `t2.micro` (1 vCPU, 1 GB RAM) or `t3.micro` (2 vCPU, 1 GB RAM).
5. **Key pair:** Create or select a `.pem` key pair (e.g., `ec2-sim-key.pem`) and save it locally (`chmod 400 ~/Downloads/ec2-sim-key.pem`).
6. **Network settings (Security Group):**
   - Allow **SSH (TCP 22)** from **My IP**
   - Allow **HTTP (TCP 80)** from **Anywhere (`0.0.0.0/0`)**
7. Click **Launch instance** and copy its **Public IPv4 address** (`<EC2_IP>`).

---

## 2. Upload Project & Connect via SSH
From your local terminal:
```bash
chmod 400 ~/Downloads/ec2-sim-key.pem

# Upload the simulator + lab scripts to EC2
scp -i ~/Downloads/ec2-sim-key.pem -r /home/pradip0007/Documents/CLOUD_COMPUTING_PROJECT ubuntu@<EC2_IP>:~/simulator

# Connect to the EC2 instance
ssh -i ~/Downloads/ec2-sim-key.pem ubuntu@<EC2_IP>
```

---

## 3. Run Benchmarks & Deploy the Web Simulator on EC2
Inside your EC2 SSH session:
```bash
cd ~/simulator

# 1. Run CPU & memory benchmarks (saves vm_benchmark_*.log)
chmod +x lab-scripts/*.sh
./lab-scripts/benchmark_vm.sh
python3 lab-scripts/sample_processes.py

# 2. Deploy the interactive web simulator on Port 80 via Nginx
sudo ./lab-scripts/deploy_ec2_nginx.sh
```
Open `http://<EC2_IP>` in your browser to verify the live cloud-hosted simulator.

---

## 4. VirtualBox vs. Amazon EC2 Comparison (Fill with Your Observed Logs)

| Metric / Feature | VirtualBox (`Ubuntu-VM`) | Amazon EC2 (`t2.micro` / `t3.micro`) |
| :--- | :--- | :--- |
| **Hypervisor** | Type-2 (VirtualBox) | Type-1 / AWS Nitro / Xen |
| **vCPUs / RAM** | 2 vCPUs / 4096 MB | 1–2 vCPUs / 1024 MB |
| **CPU `%usr` / `%sys` (during `stress-ng`)** | *(from `mpstat`)* | *(from `mpstat`)* |
| **CPU Steal Time (`%steal`)** | *(from `mpstat`)* | *(from `mpstat`)* |
| **Context Switches (`cs/s`)** | *(from `vmstat`)* | *(from `vmstat`)* |
| **Free / Used RAM** | *(from `free -h`)* | *(from `free -h`)* |

### EC2 Instance Configuration Comparison
| Instance Type | vCPUs | RAM | Use Case |
| :--- | :---: | :---: | :--- |
| `t2.micro` | 1 | 1 GB | Free Tier, burstable baseline CPU |
| `t3.small` | 2 | 2 GB | General burstable workloads (Nitro) |
| `c5.large` | 2 | 4 GB | Compute-optimized CPU-bound tasks |
| `m5.xlarge` | 4 | 16 GB | Balanced general-purpose cloud apps |
