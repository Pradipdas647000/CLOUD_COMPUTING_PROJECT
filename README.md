# Cloud-Based CPU Scheduling & Virtual Machine Resource Allocation Simulator

An interactive full-stack academic project that simulates OS CPU scheduling algorithms (**FCFS**, **SJF Non-Preemptive**, **Round Robin**, **SRTF**, and **Priority**), visualizes execution through dynamic **Gantt charts**, compares performance with **Chart.js**, simulates **Virtual Machine resource allocation**, and documents **Oracle VirtualBox**, **Ubuntu Linux**, and **Amazon AWS EC2** experiments.

---

## Project Folder Structure 

```text
CLOUD_COMPUTING_PROJECT/
├── index.html                  # Dashboard, Sidebar Navigation & All 6 Interactive Views
├── styles.css                  # Blue/Purple/Dark Theme + Light Mode + Responsive Styles
├── js/
│   ├── algorithms.js           # Pure CPU Scheduling Engine (FCFS, SJF, RR, SRTF, Priority)
│   ├── vmAllocator.js          # VM Resource Placement Engine (First-Fit, Best-Fit, Worst-Fit)
│   ├── charts.js               # Chart.js Visualizations (Dashboard, Comparison, VM Charts)
│   ├── api.js                  # Spring Boot REST API Client + LocalStorage Fallback
│   └── app.js                  # Main UI Controller, Validation & Playback
├── backend/
│   ├── pom.xml                 # Java 11 + Spring Boot 2.7.18 + JPA + MySQL
│   └── src/main/
│       ├── java/com/cloudsim/
│       │   ├── CloudSimApplication.java
│       │   ├── config/CorsConfig.java
│       │   ├── controller/     # Health, Simulation, VM Config, EC2 Experiment REST APIs
│       │   ├── model/          # JPA Entities & Request DTOs
│       │   ├── repository/     # Spring Data JPA Repositories
│       │   └── service/        # CpuSchedulerService (Server-side FCFS, SJF, RR, SRTF, Priority)
│       └── resources/application.properties
├── database/
│   └── schema.sql              # MySQL 8.0 Schema & Sample Seed Data
├── lab-scripts/
│   ├── benchmark_vm.sh         # Ubuntu stress-ng / mpstat / vmstat benchmarking script
│   ├── deploy_ec2_nginx.sh     # Deploy frontend on Ubuntu EC2 with Nginx
│   └── sample_processes.py     # Workload generator
└── EC2_LAB_AND_REPORT.md       # Academic Lab Guide & Report Template
```

---

## Quick Start (Frontend — Runs Immediately)

1. Start a local static server from the project root:
   ```bash
   python3 -m http.server 8080
   ```
2. Open **http://localhost:8080** in your browser.
   - All scheduling algorithms, Gantt charts, Chart.js graphs, VM allocation, and logbooks work immediately in **Client-Side Mode** (`localStorage`).

---

## Full-Stack Setup (Java Spring Boot + MySQL)

1. **Create the MySQL Database**:
   ```bash
   mysql -u root -p < database/schema.sql
   ```
2. **Configure Database Credentials** (if different from `root`/`root`):
   Edit `backend/src/main/resources/application.properties` or set environment variables:
   ```bash
   export DB_URL="jdbc:mysql://localhost:3306/cloud_scheduler_db?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC"
   export DB_USERNAME="root"
   export DB_PASSWORD="your_password"
   ```
3. **Run the Spring Boot Backend**:
   ```bash
   cd backend
   mvn spring-boot:run
   ```
   The API starts on **http://localhost:8081**. Refresh the frontend at **http://localhost:8080** and the status badge will switch to **Spring Boot + MySQL Connected**.
