import { runAlgorithm } from "./algorithms.js";
import { allocateWorkloads } from "./vmAllocator.js";
import {
  renderAlgoComparisonChart,
  renderUtilizationChart,
  renderVmResourceChart,
  renderDashboardMemoryDoughnut,
} from "./charts.js";
import {
  checkBackendHealth,
  isBackendOnline,
  saveSimulationRecord,
  fetchSimulationHistory,
  fetchVmConfigs,
  createVmConfig,
  deleteVmConfig,
  fetchExperiments,
  createExperiment,
  deleteExperiment,
} from "./api.js";

const PROCESS_COLORS = [
  "#6366f1", "#8b5cf6", "#06b6d4", "#10b981",
  "#f59e0b", "#ec4899", "#3b82f6", "#14b8a6",
];

const SAMPLE_WORKLOADS = {
  convoy: [
    { pid: "P1", arrivalTime: 0, burstTime: 24, priority: 2 },
    { pid: "P2", arrivalTime: 1, burstTime: 3, priority: 1 },
    { pid: "P3", arrivalTime: 2, burstTime: 3, priority: 3 },
  ],
  "idle-gap": [
    { pid: "P1", arrivalTime: 0, burstTime: 3, priority: 1 },
    { pid: "P2", arrivalTime: 6, burstTime: 4, priority: 2 },
    { pid: "P3", arrivalTime: 8, burstTime: 2, priority: 1 },
    { pid: "P4", arrivalTime: 14, burstTime: 5, priority: 3 },
  ],
  "rr-burst": [
    { pid: "P1", arrivalTime: 0, burstTime: 5, priority: 2 },
    { pid: "P2", arrivalTime: 1, burstTime: 3, priority: 1 },
    { pid: "P3", arrivalTime: 2, burstTime: 8, priority: 4 },
    { pid: "P4", arrivalTime: 4, burstTime: 4, priority: 3 },
  ],
  "equal-burst": [
    { pid: "P1", arrivalTime: 0, burstTime: 4, priority: 2 },
    { pid: "P2", arrivalTime: 1, burstTime: 4, priority: 1 },
    { pid: "P3", arrivalTime: 2, burstTime: 4, priority: 3 },
    { pid: "P4", arrivalTime: 3, burstTime: 4, priority: 2 },
  ],
};

const DEFAULT_VMS = [
  { id: 1, vmName: "Local-Ubuntu-VBox", provider: "Oracle VirtualBox", instanceType: "Custom Type-2 VM", vcpuCores: 2, ramGb: 4, storageGb: 40, osName: "Ubuntu 24.04 LTS" },
  { id: 2, vmName: "EC2-FreeTier-Node", provider: "Amazon EC2", instanceType: "t2.micro", vcpuCores: 1, ramGb: 1, storageGb: 8, osName: "Ubuntu Server 24.04 LTS" },
  { id: 3, vmName: "EC2-Web-App", provider: "Amazon EC2", instanceType: "t3.small", vcpuCores: 2, ramGb: 2, storageGb: 20, osName: "Ubuntu Server 24.04 LTS" },
  { id: 4, vmName: "EC2-Compute-Worker", provider: "Amazon EC2", instanceType: "c5.large", vcpuCores: 2, ramGb: 4, storageGb: 50, osName: "Ubuntu Server 24.04 LTS" },
];

const DEFAULT_EXPERIMENTS = [
  {
    id: 1,
    environment: "Oracle VirtualBox",
    instanceIdOrName: "vbox-ubuntu-24",
    instanceType: "2 vCPU / 4 GB",
    regionOrHost: "Local Laptop Host",
    workloadCommand: "stress-ng --cpu 2 --timeout 30s",
    measuredCpuPercent: 98.4,
    measuredRamPercent: 42.1,
    notes: "Observed Type-2 hypervisor overhead ~4% on host CPU.",
  },
  {
    id: 2,
    environment: "Amazon EC2",
    instanceIdOrName: "i-0a1b2c3d4e5fdemo",
    instanceType: "t2.micro",
    regionOrHost: "ap-south-1",
    workloadCommand: "stress-ng --cpu 1 --vm 1 --vm-bytes 256M --timeout 30s",
    measuredCpuPercent: 99.1,
    measuredRamPercent: 68.5,
    notes: "Burstable vCPU saturated; CPU credits consumed during test.",
  },
];

// Application State
let processes = structuredClone(SAMPLE_WORKLOADS["rr-burst"]);
let currentSimResult = null;
let playbackIndex = 0;
let playbackTimer = null;
let vmConfigs = [];
let vmTasks = [
  { name: "SpringBoot-API", cpu: 1, ram: 1.5 },
  { name: "MySQL-Database", cpu: 1, ram: 1.5 },
  { name: "Nginx-Frontend", cpu: 1, ram: 0.5 },
  { name: "Analytics-Worker", cpu: 1, ram: 2.0 },
];
let vmAllocationResult = null;
let experiments = [];
let simHistory = [];

// DOM Helpers
const $ = (id) => document.getElementById(id);

function getPidColor(pid) {
  if (pid === "IDLE") return null;
  let hash = 0;
  for (let i = 0; i < pid.length; i++) hash = pid.charCodeAt(i) + ((hash << 5) - hash);
  return PROCESS_COLORS[Math.abs(hash) % PROCESS_COLORS.length];
}

// ============================================================================
// NAVIGATION & THEME
// ============================================================================
function switchTab(tabName) {
  document.querySelectorAll(".nav-item").forEach((btn) => {
    const active = btn.dataset.tab === tabName;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-selected", String(active));
  });
  document.querySelectorAll(".tab-panel").forEach((panel) => {
    panel.classList.toggle("active", panel.id === `tab-${tabName}`);
  });
  $("sidebar").classList.remove("open");

  if (tabName === "dashboard") renderDashboard();
  if (tabName === "analysis") renderPerformanceAnalysis();
  if (tabName === "vm-allocator") renderVmChartsAndAllocation();
}

function initNavigationAndTheme() {
  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });
  document.querySelectorAll("[data-goto]").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.goto));
  });
  $("menuToggleBtn").addEventListener("click", () => {
    $("sidebar").classList.toggle("open");
  });

  const savedTheme = localStorage.getItem("cloudsim_theme") || "dark";
  document.documentElement.setAttribute("data-theme", savedTheme);
  $("themeToggleBtn").textContent = savedTheme === "dark" ? "☀️" : "🌙";

  $("themeToggleBtn").addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme");
    const next = current === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("cloudsim_theme", next);
    $("themeToggleBtn").textContent = next === "dark" ? "☀️" : "🌙";
    renderDashboard();
    renderPerformanceAnalysis();
    renderVmChartsAndAllocation();
  });

  $("resetAllBtn").addEventListener("click", () => {
    processes = structuredClone(SAMPLE_WORKLOADS["rr-burst"]);
    $("algoSelect").value = "fcfs";
    $("quantumInput").value = "2";
    toggleQuantumField();
    renderProcessTable();
    runAndRenderSimulation(false);
    renderPerformanceAnalysis();
    renderDashboard();
  });
}

// ============================================================================
// CPU SCHEDULING SIMULATOR & GANTT CHART
// ============================================================================
function toggleQuantumField() {
  $("quantumField").style.display = $("algoSelect").value === "rr" ? "flex" : "none";
}

function renderProcessTable() {
  const tbody = document.querySelector("#processTable tbody");
  if (processes.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" class="muted-text">No processes added yet.</td></tr>`;
    return;
  }
  tbody.innerHTML = processes
    .map(
      (p, idx) => `
      <tr>
        <td><strong>${p.pid}</strong></td>
        <td>${p.arrivalTime}</td>
        <td>${p.burstTime}</td>
        <td>${p.priority}</td>
        <td><button class="btn btn-danger-outline btn-sm remove-proc-btn" data-idx="${idx}" type="button">Remove</button></td>
      </tr>`
    )
    .join("");

  tbody.querySelectorAll(".remove-proc-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      processes.splice(Number(btn.dataset.idx), 1);
      renderProcessTable();
      if (processes.length > 0) runAndRenderSimulation(false);
      else clearSimulationDisplay();
    });
  });
}

function clearSimulationDisplay() {
  stopPlayback();
  currentSimResult = null;
  $("ganttContainer").innerHTML = `<div class="empty-state">Add at least one process and click <strong>Run Simulation</strong>.</div>`;
  $("ganttLegend").innerHTML = "";
  $("summaryMetrics").innerHTML = "";
  document.querySelector("#metricsTable tbody").innerHTML = "";
  $("simClock").textContent = "0";
  $("simRunning").textContent = "—";
  $("simReadyQueue").textContent = "—";
}

async function runAndRenderSimulation(persist = true) {
  if (processes.length === 0) {
    clearSimulationDisplay();
    return;
  }
  const algo = $("algoSelect").value;
  const quantum = Math.max(1, Number($("quantumInput").value) || 2);
  $("quantumInput").value = String(quantum);

  currentSimResult = runAlgorithm(algo, processes, quantum);
  stopPlayback();
  playbackIndex = currentSimResult.timeline.length;

  renderGanttChart();
  renderMetricsTable();
  renderSummaryMetrics();
  renderDashboard();
  renderPerformanceAnalysis();

  if (persist) {
    await saveSimulationRecord({
      algorithm: currentSimResult.algorithm,
      timeQuantum: algo === "rr" ? quantum : null,
      processCount: processes.length,
      ...currentSimResult.metrics,
      requestPayload: { algorithm: algo, quantum, processes },
    });
    simHistory = await fetchSimulationHistory();
    renderHistoryTable();
  }
}

function renderGanttChart() {
  if (!currentSimResult) return;
  const { timeline, algorithm } = currentSimResult;
  const totalTime = timeline.length ? timeline[timeline.length - 1].end : 1;

  $("simAlgoLabel").textContent = algorithm;

  const blocksHtml = timeline
    .map((seg, idx) => {
      const duration = seg.end - seg.start;
      const pct = Math.max(6, (duration / totalTime) * 100);
      const isIdle = seg.pid === "IDLE";
      const color = isIdle ? "" : `background: ${getPidColor(seg.pid)};`;
      const dimmed = idx >= playbackIndex ? "dimmed" : "";
      return `
        <div class="gantt-block ${isIdle ? "idle" : ""} ${dimmed}"
             style="flex: ${pct} 0 auto; ${color}"
             title="${seg.pid}: ${seg.start} → ${seg.end} (Duration: ${duration})">
          <span>${seg.pid}</span>
          <span class="gantt-time">${seg.start}–${seg.end}</span>
        </div>`;
    })
    .join("");

  $("ganttContainer").innerHTML = `<div class="gantt-track">${blocksHtml}</div>`;

  // Legend
  const uniquePids = [...new Set(processes.map((p) => p.pid))];
  $("ganttLegend").innerHTML = uniquePids
    .map(
      (pid) => `
      <span class="legend-item">
        <span class="legend-dot" style="background:${getPidColor(pid)}"></span>
        ${pid}
      </span>`
    )
    .join("");

  // Update status bar for current playbackIndex
  if (playbackIndex === 0) {
    $("simClock").textContent = "0";
    $("simRunning").textContent = "Ready";
    $("simReadyQueue").textContent = "—";
  } else {
    const activeSeg = timeline[Math.min(playbackIndex - 1, timeline.length - 1)];
    $("simClock").textContent = `${activeSeg.start} → ${activeSeg.end}`;
    $("simRunning").textContent = playbackIndex >= timeline.length ? "Complete" : activeSeg.pid;
    $("simReadyQueue").textContent = activeSeg.readyQueue && activeSeg.readyQueue.length ? activeSeg.readyQueue.join(", ") : "—";
  }
}

function renderMetricsTable() {
  const tbody = document.querySelector("#metricsTable tbody");
  tbody.innerHTML = currentSimResult.processes
    .map(
      (p) => `
      <tr>
        <td><strong>${p.pid}</strong></td>
        <td>${p.arrivalTime}</td>
        <td>${p.burstTime}</td>
        <td>${p.startTime}</td>
        <td>${p.completionTime}</td>
        <td>${p.turnaroundTime}</td>
        <td>${p.waitingTime}</td>
        <td>${p.responseTime}</td>
      </tr>`
    )
    .join("");
}

function renderSummaryMetrics() {
  const m = currentSimResult.metrics;
  const items = [
    ["Avg Waiting Time", `${m.avgWaitingTime.toFixed(2)} u`],
    ["Avg Turnaround Time", `${m.avgTurnaroundTime.toFixed(2)} u`],
    ["Avg Response Time", `${m.avgResponseTime.toFixed(2)} u`],
    ["CPU Utilization", `${m.cpuUtilization.toFixed(1)}%`],
    ["Throughput", `${m.throughput.toFixed(3)} /u`],
    ["Context Switches", `${m.contextSwitches}`],
  ];
  $("summaryMetrics").innerHTML = items
    .map(
      ([label, val]) => `
      <div class="metric-chip">
        <div class="m-label">${label}</div>
        <div class="m-val">${val}</div>
      </div>`
    )
    .join("");
}

function stopPlayback() {
  if (playbackTimer) {
    clearInterval(playbackTimer);
    playbackTimer = null;
  }
  $("playPauseBtn").textContent = "▶ Play";
}

function initSchedulerEvents() {
  $("algoSelect").addEventListener("change", () => {
    toggleQuantumField();
    runAndRenderSimulation(true);
  });

  $("quantumInput").addEventListener("change", () => {
    if ($("algoSelect").value === "rr") runAndRenderSimulation(true);
  });

  $("presetSelect").addEventListener("change", (e) => {
    const key = e.target.value;
    if (!key || !SAMPLE_WORKLOADS[key]) return;
    processes = structuredClone(SAMPLE_WORKLOADS[key]);
    renderProcessTable();
    runAndRenderSimulation(true);
    e.target.value = "";
  });

  $("randomBtn").addEventListener("click", () => {
    const count = 4 + Math.floor(Math.random() * 2);
    processes = Array.from({ length: count }, (_, i) => ({
      pid: `P${i + 1}`,
      arrivalTime: Math.floor(Math.random() * 6),
      burstTime: 1 + Math.floor(Math.random() * 9),
      priority: 1 + Math.floor(Math.random() * 5),
    }));
    renderProcessTable();
    runAndRenderSimulation(true);
  });

  $("addProcessForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const errEl = $("processError");
    errEl.textContent = "";

    const pid = $("pidInput").value.trim().toUpperCase();
    const arrivalTime = Number($("arrivalInput").value);
    const burstTime = Number($("burstInput").value);
    const priority = Number($("priorityInput").value);

    if (!pid) {
      errEl.textContent = "Process ID cannot be empty.";
      return;
    }
    if (processes.some((p) => p.pid.toUpperCase() === pid)) {
      errEl.textContent = `Process ID "${pid}" already exists.`;
      return;
    }
    if (!Number.isFinite(arrivalTime) || arrivalTime < 0) {
      errEl.textContent = "Arrival Time must be 0 or greater.";
      return;
    }
    if (!Number.isFinite(burstTime) || burstTime < 1) {
      errEl.textContent = "Burst Time must be at least 1.";
      return;
    }

    processes.push({ pid, arrivalTime, burstTime, priority: Math.max(1, priority || 1) });
    $("pidInput").value = `P${processes.length + 1}`;
    renderProcessTable();
    runAndRenderSimulation(true);
  });

  $("runSimBtn").addEventListener("click", () => runAndRenderSimulation(true));
  $("clearProcessesBtn").addEventListener("click", () => {
    processes = [];
    renderProcessTable();
    clearSimulationDisplay();
  });

  $("playPauseBtn").addEventListener("click", () => {
    if (!currentSimResult) return;
    if (playbackTimer) {
      stopPlayback();
      return;
    }
    if (playbackIndex >= currentSimResult.timeline.length) playbackIndex = 0;
    $("playPauseBtn").textContent = "⏸ Pause";
    const speed = Number($("speedRange").value) || 500;
    playbackTimer = setInterval(() => {
      if (playbackIndex < currentSimResult.timeline.length) {
        playbackIndex++;
        renderGanttChart();
      } else {
        stopPlayback();
      }
    }, speed);
  });

  $("stepBtn").addEventListener("click", () => {
    if (!currentSimResult) return;
    stopPlayback();
    if (playbackIndex >= currentSimResult.timeline.length) playbackIndex = 0;
    else playbackIndex++;
    renderGanttChart();
  });

  $("resetPlaybackBtn").addEventListener("click", () => {
    if (!currentSimResult) return;
    stopPlayback();
    playbackIndex = currentSimResult.timeline.length;
    renderGanttChart();
  });
}

// ============================================================================
// PERFORMANCE ANALYSIS (FCFS vs SJF vs ROUND ROBIN)
// ============================================================================
function computeCoreComparison() {
  if (processes.length === 0) return [];
  const q = Math.max(1, Number($("quantumInput").value) || 2);
  return [
    runAlgorithm("fcfs", processes, q),
    runAlgorithm("sjf", processes, q),
    runAlgorithm("rr", processes, q),
  ];
}

function renderPerformanceAnalysis() {
  const q = Math.max(1, Number($("quantumInput").value) || 2);
  $("analysisQuantum").textContent = String(q);
  const results = computeCoreComparison();
  if (results.length === 0) return;

  const bestWait = [...results].sort((a, b) => a.metrics.avgWaitingTime - b.metrics.avgWaitingTime)[0];
  $("analysisWinnerBanner").innerHTML = `
    <strong>Lowest Average Waiting Time:</strong> ${bestWait.algorithm}
    (${bestWait.metrics.avgWaitingTime.toFixed(2)} u avg WT, ${bestWait.metrics.avgTurnaroundTime.toFixed(2)} u avg TAT).
  `;

  renderAlgoComparisonChart("analysisTimeChart", results);
  renderUtilizationChart("analysisUtilChart", results);

  const tbody = document.querySelector("#comparisonTable tbody");
  tbody.innerHTML = results
    .map(
      (r) => `
      <tr>
        <td><strong>${r.algorithm}</strong></td>
        <td>${r.metrics.avgWaitingTime.toFixed(2)} u</td>
        <td>${r.metrics.avgTurnaroundTime.toFixed(2)} u</td>
        <td>${r.metrics.avgResponseTime.toFixed(2)} u</td>
        <td>${r.metrics.cpuUtilization.toFixed(1)}%</td>
        <td>${r.metrics.throughput.toFixed(3)} /u</td>
        <td>${r.metrics.contextSwitches}</td>
      </tr>`
    )
    .join("");
}

// ============================================================================
// DASHBOARD
// ============================================================================
function renderDashboard() {
  $("dashTotalProcesses").textContent = String(processes.length);
  if (currentSimResult) {
    const m = currentSimResult.metrics;
    $("dashActiveAlgo").textContent = `Active: ${currentSimResult.algorithm}`;
    $("dashCpuUtil").textContent = `${m.cpuUtilization.toFixed(1)}%`;
    $("dashThroughput").textContent = `Throughput: ${m.throughput.toFixed(3)} /u`;
    $("dashAvgWait").textContent = `${m.avgWaitingTime.toFixed(2)} u`;
    $("dashAvgTat").textContent = `Avg TAT: ${m.avgTurnaroundTime.toFixed(2)} u`;
  }

  const totalRam = vmConfigs.reduce((acc, v) => acc + Number(v.ramGb), 0);
  const usedRam = vmAllocationResult
    ? vmAllocationResult.hostStates.reduce((acc, h) => acc + h.usedRam / 1024, 0)
    : 0;
  const memPct = totalRam > 0 ? (usedRam / totalRam) * 100 : 0;

  $("dashMemUtil").textContent = `${memPct.toFixed(1)}%`;
  $("dashVmCount").textContent = `${vmConfigs.length} VM Configs Ready`;

  const comparison = computeCoreComparison();
  if (comparison.length > 0) {
    renderAlgoComparisonChart("dashAlgoChart", comparison);
  }
  renderDashboardMemoryDoughnut("dashMemChart", memPct);
  renderHistoryTable();
}

function renderHistoryTable() {
  const tbody = document.querySelector("#historyTable tbody");
  if (!simHistory || simHistory.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8" class="muted-text">No simulation runs recorded yet.</td></tr>`;
    return;
  }
  tbody.innerHTML = simHistory
    .slice(0, 8)
    .map(
      (h) => `
      <tr>
        <td><strong>${h.algorithm}</strong></td>
        <td>${h.processCount}</td>
        <td>${Number(h.avgWaitingTime).toFixed(2)} u</td>
        <td>${Number(h.avgTurnaroundTime).toFixed(2)} u</td>
        <td>${Number(h.avgResponseTime).toFixed(2)} u</td>
        <td>${Number(h.cpuUtilization).toFixed(1)}%</td>
        <td>${Number(h.throughput).toFixed(3)} /u</td>
        <td>${h.createdAt ? new Date(h.createdAt).toLocaleTimeString() : "—"}</td>
      </tr>`
    )
    .join("");
}

// ============================================================================
// VM RESOURCE ALLOCATION
// ============================================================================
function renderVmConfigTable() {
  const tbody = document.querySelector("#vmConfigTable tbody");
  tbody.innerHTML = vmConfigs
    .map(
      (v) => `
      <tr>
        <td><strong>${v.vmName}</strong><br><span class="muted-text">${v.osName}</span></td>
        <td>${v.provider}<br><span class="muted-text">${v.instanceType}</span></td>
        <td>${v.vcpuCores}</td>
        <td>${v.ramGb} GB</td>
        <td>${v.storageGb} GB</td>
        <td><button class="btn btn-danger-outline btn-sm del-vm-btn" data-id="${v.id}" type="button">Delete</button></td>
      </tr>`
    )
    .join("");

  tbody.querySelectorAll(".del-vm-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      await deleteVmConfig(btn.dataset.id);
      vmConfigs = vmConfigs.filter((v) => String(v.id) !== String(btn.dataset.id));
      renderVmConfigTable();
      renderVmChartsAndAllocation();
      renderDashboard();
    });
  });
}

function renderVmChartsAndAllocation() {
  renderVmResourceChart("vmCompareChart", vmConfigs);

  const hosts = vmConfigs.map((v) => ({
    name: v.vmName,
    label: `${v.provider} (${v.instanceType})`,
    totalCpu: Number(v.vcpuCores),
    totalRam: Math.round(Number(v.ramGb) * 1024),
  }));

  const tasksInMb = vmTasks.map((t) => ({
    name: t.name,
    cpu: Number(t.cpu),
    ram: Math.round(Number(t.ram) * 1024),
  }));

  const policy = $("allocationPolicySelect").value;
  vmAllocationResult = allocateWorkloads(hosts, tasksInMb, policy);

  const taskBody = document.querySelector("#vmTaskTable tbody");
  taskBody.innerHTML = vmAllocationResult.taskResults
    .map(
      (t, idx) => `
      <tr>
        <td><strong>${t.name}</strong></td>
        <td>${t.cpu}</td>
        <td>${(t.ram / 1024).toFixed(1)} GB</td>
        <td>${t.assignedHost ? `<span class="accent-emerald">${t.assignedHost}</span>` : `<span style="color:var(--danger)">Unallocated</span>`}</td>
        <td><button class="btn btn-danger-outline btn-sm del-task-btn" data-idx="${idx}" type="button">Remove</button></td>
      </tr>`
    )
    .join("");

  taskBody.querySelectorAll(".del-task-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      vmTasks.splice(Number(btn.dataset.idx), 1);
      renderVmChartsAndAllocation();
      renderDashboard();
    });
  });

  $("vmHostCards").innerHTML = vmAllocationResult.hostStates
    .map((h) => {
      const cpuPct = h.totalCpu ? Math.min(100, (h.usedCpu / h.totalCpu) * 100) : 0;
      const ramPct = h.totalRam ? Math.min(100, (h.usedRam / h.totalRam) * 100) : 0;
      return `
      <div class="vm-host-card">
        <div class="vm-host-head">
          <span>${h.name}</span>
          <span class="muted-text">${h.assignedTasks.length ? h.assignedTasks.join(", ") : "Idle"}</span>
        </div>
        <div class="progress-row">
          <span>vCPU: ${h.usedCpu} / ${h.totalCpu} cores (${cpuPct.toFixed(0)}%)</span>
          <div class="progress-bar"><div class="progress-fill" style="width:${cpuPct}%"></div></div>
        </div>
        <div class="progress-row">
          <span>RAM: ${(h.usedRam / 1024).toFixed(1)} / ${(h.totalRam / 1024).toFixed(1)} GB (${ramPct.toFixed(0)}%)</span>
          <div class="progress-bar"><div class="progress-fill ram" style="width:${ramPct}%"></div></div>
        </div>
      </div>`;
    })
    .join("");
}

function initVmEvents() {
  $("addVmForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const errEl = $("vmError");
    errEl.textContent = "";

    const vmName = $("vmNameInput").value.trim();
    const provider = $("vmProviderInput").value;
    const instanceType = $("vmTypeInput").value.trim();
    const vcpuCores = Number($("vmCpuInput").value);
    const ramGb = Number($("vmRamInput").value);
    const storageGb = Number($("vmStorageInput").value);
    const osName = $("vmOsInput").value.trim() || "Ubuntu 24.04 LTS";

    if (!vmName || !instanceType) {
      errEl.textContent = "VM Name and Instance Type are required.";
      return;
    }
    if (vcpuCores < 1 || ramGb < 0.5 || storageGb < 8) {
      errEl.textContent = "Please enter valid vCPU (>=1), RAM (>=0.5 GB), and Storage (>=8 GB).";
      return;
    }

    const saved = await createVmConfig({ vmName, provider, instanceType, vcpuCores, ramGb, storageGb, osName });
    vmConfigs.unshift(saved);
    $("vmNameInput").value = "";
    renderVmConfigTable();
    renderVmChartsAndAllocation();
    renderDashboard();
  });

  $("loadVmPresetsBtn").addEventListener("click", async () => {
    vmConfigs = structuredClone(DEFAULT_VMS);
    renderVmConfigTable();
    renderVmChartsAndAllocation();
    renderDashboard();
  });

  $("addTaskForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = $("taskNameInput").value.trim();
    const cpu = Math.max(1, Number($("taskCpuInput").value) || 1);
    const ram = Math.max(0.5, Number($("taskRamInput").value) || 0.5);
    if (!name) return;
    vmTasks.push({ name, cpu, ram });
    $("taskNameInput").value = "";
    renderVmChartsAndAllocation();
    renderDashboard();
  });

  $("runVmAllocBtn").addEventListener("click", () => {
    renderVmChartsAndAllocation();
    renderDashboard();
  });
  $("allocationPolicySelect").addEventListener("change", () => {
    renderVmChartsAndAllocation();
    renderDashboard();
  });
}

// ============================================================================
// AWS EC2 EXPERIMENT LOGBOOK & UBUNTU COMMANDS
// ============================================================================
function renderExperimentTable() {
  const tbody = document.querySelector("#experimentTable tbody");
  tbody.innerHTML = experiments
    .map(
      (ex) => `
      <tr>
        <td>${ex.environment}</td>
        <td><strong>${ex.instanceIdOrName}</strong></td>
        <td>${ex.instanceType}</td>
        <td>${ex.regionOrHost}</td>
        <td><code>${ex.workloadCommand}</code></td>
        <td>${Number(ex.measuredCpuPercent).toFixed(1)}%</td>
        <td>${Number(ex.measuredRamPercent).toFixed(1)}%</td>
        <td>${ex.notes || "—"}</td>
        <td><button class="btn btn-danger-outline btn-sm del-exp-btn" data-id="${ex.id}" type="button">Delete</button></td>
      </tr>`
    )
    .join("");

  tbody.querySelectorAll(".del-exp-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      await deleteExperiment(btn.dataset.id);
      experiments = experiments.filter((e) => String(e.id) !== String(btn.dataset.id));
      renderExperimentTable();
    });
  });
}

function initEc2AndUbuntuEvents() {
  $("experimentForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const errEl = $("expError");
    errEl.textContent = "";

    const log = {
      environment: $("expEnv").value,
      instanceIdOrName: $("expInstanceId").value.trim(),
      instanceType: $("expInstanceType").value.trim(),
      regionOrHost: $("expRegion").value.trim(),
      workloadCommand: $("expCommand").value.trim(),
      measuredCpuPercent: Number($("expCpu").value),
      measuredRamPercent: Number($("expRam").value),
      notes: $("expNotes").value.trim(),
    };

    if (!log.instanceIdOrName || !log.instanceType || !log.regionOrHost || !log.workloadCommand) {
      errEl.textContent = "Please fill in Instance ID, Type, Region/Host, and Workload Command.";
      return;
    }
    if (log.measuredCpuPercent < 0 || log.measuredCpuPercent > 100 || log.measuredRamPercent < 0 || log.measuredRamPercent > 100) {
      errEl.textContent = "Measured CPU and RAM percentages must be between 0 and 100.";
      return;
    }

    const saved = await createExperiment(log);
    experiments.unshift(saved);
    $("experimentForm").reset();
    $("expCpu").value = "85.0";
    $("expRam").value = "54.0";
    renderExperimentTable();
  });

  document.querySelectorAll(".copy-cmd-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(btn.dataset.cmd);
        const orig = btn.textContent;
        btn.textContent = "Copied!";
        setTimeout(() => { btn.textContent = orig; }, 1200);
      } catch {
        btn.textContent = "Copy failed";
      }
    });
  });
}

// ============================================================================
// BOOTSTRAP
// ============================================================================
async function bootstrap() {
  initNavigationAndTheme();
  initSchedulerEvents();
  initVmEvents();
  initEc2AndUbuntuEvents();

  const online = await checkBackendHealth();
  const badge = $("backendStatusBadge");
  if (online) {
    badge.className = "status-pill online";
    badge.textContent = "● Spring Boot + MySQL Connected";
  } else {
    badge.className = "status-pill offline";
    badge.textContent = "● Client-Side Mode (LocalStorage)";
  }

  vmConfigs = await fetchVmConfigs(DEFAULT_VMS);
  experiments = await fetchExperiments(DEFAULT_EXPERIMENTS);
  simHistory = await fetchSimulationHistory();

  renderProcessTable();
  renderVmConfigTable();
  renderVmChartsAndAllocation();
  renderExperimentTable();

  toggleQuantumField();
  await runAndRenderSimulation(false);

  $("refreshAnalysisBtn").addEventListener("click", renderPerformanceAnalysis);
}

bootstrap();
