import { runAlgorithm } from "./algorithms.js";
import { HOST_PRESETS, allocateWorkloads } from "./vmAllocator.js";

const PALETTE = [
  "#2563eb",
  "#0891b2",
  "#7c3aed",
  "#db2777",
  "#ea580c",
  "#16a34a",
  "#ca8a04",
  "#4f46e5",
  "#0d9488",
  "#be123c",
];

const PRESETS = {
  convoy: [
    { pid: "P1", arrivalTime: 0, burstTime: 12, priority: 3 },
    { pid: "P2", arrivalTime: 1, burstTime: 2, priority: 1 },
    { pid: "P3", arrivalTime: 2, burstTime: 1, priority: 2 },
    { pid: "P4", arrivalTime: 3, burstTime: 3, priority: 4 },
  ],
  balanced: [
    { pid: "P1", arrivalTime: 0, burstTime: 5, priority: 2 },
    { pid: "P2", arrivalTime: 1, burstTime: 3, priority: 1 },
    { pid: "P3", arrivalTime: 2, burstTime: 8, priority: 4 },
    { pid: "P4", arrivalTime: 4, burstTime: 4, priority: 3 },
  ],
  "rr-burst": [
    { pid: "P1", arrivalTime: 0, burstTime: 6, priority: 2 },
    { pid: "P2", arrivalTime: 0, burstTime: 4, priority: 1 },
    { pid: "P3", arrivalTime: 2, burstTime: 9, priority: 3 },
    { pid: "P4", arrivalTime: 3, burstTime: 2, priority: 1 },
    { pid: "P5", arrivalTime: 5, burstTime: 3, priority: 2 },
  ],
  priority: [
    { pid: "P1", arrivalTime: 0, burstTime: 7, priority: 4 },
    { pid: "P2", arrivalTime: 1, burstTime: 4, priority: 1 },
    { pid: "P3", arrivalTime: 2, burstTime: 5, priority: 3 },
    { pid: "P4", arrivalTime: 3, burstTime: 2, priority: 2 },
  ],
};

// State
let processes = [...PRESETS.balanced.map((p) => ({ ...p }))];
let currentResult = null;
let playbackIndex = -1;
let playbackTimer = null;

// VM Allocator State
let hosts = [
  { id: 1, name: "VirtualBox-VM-1", ...HOST_PRESETS["vbox-2-2048"] },
  { id: 2, name: "EC2-t2.micro-1", ...HOST_PRESETS["ec2-t2-micro"] },
  { id: 3, name: "EC2-t3.small-1", ...HOST_PRESETS["ec2-t3-small"] },
];
let nextHostId = 4;
let vmTasks = [
  { id: 1, name: "Auth-Service", cpu: 0.5, ram: 512, assignedHost: null },
  { id: 2, name: "Gantt-Web-UI", cpu: 1, ram: 512, assignedHost: null },
  { id: 3, name: "Stress-Worker", cpu: 1, ram: 1024, assignedHost: null },
  { id: 4, name: "Metrics-Logger", cpu: 0.5, ram: 512, assignedHost: null },
];
let nextTaskId = 5;

// DOM Elements
const tabBtns = document.querySelectorAll(".tab-btn");
const tabPanels = document.querySelectorAll(".tab-panel");
const algoSelect = document.getElementById("algoSelect");
const quantumField = document.getElementById("quantumField");
const quantumInput = document.getElementById("quantumInput");
const presetSelect = document.getElementById("presetSelect");
const randomBtn = document.getElementById("randomBtn");
const addProcessForm = document.getElementById("addProcessForm");
const processTableBody = document.querySelector("#processTable tbody");
const runSimBtn = document.getElementById("runSimBtn");
const compareAllBtn = document.getElementById("compareAllBtn");
const clearProcessesBtn = document.getElementById("clearProcessesBtn");
const ganttContainer = document.getElementById("ganttContainer");
const resultsTableBody = document.querySelector("#resultsTable tbody");
const comparisonCard = document.getElementById("comparisonCard");
const comparisonTableBody = document.querySelector("#comparisonTable tbody");
const comparisonQuantumBadge = document.getElementById("comparisonQuantumBadge");

// Playback DOM
const playPauseBtn = document.getElementById("playPauseBtn");
const stepBtn = document.getElementById("stepBtn");
const resetPlayBtn = document.getElementById("resetPlayBtn");
const speedSlider = document.getElementById("speedSlider");
const clockDisplay = document.getElementById("clockDisplay");
const runningDisplay = document.getElementById("runningDisplay");
const readyQueueDisplay = document.getElementById("readyQueueDisplay");

// Tab Switching
tabBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    const target = btn.dataset.tab;
    tabBtns.forEach((b) => {
      b.classList.toggle("active", b === btn);
      b.setAttribute("aria-selected", b === btn ? "true" : "false");
    });
    tabPanels.forEach((panel) => {
      panel.classList.toggle("active", panel.id === `tab-${target}`);
    });
  });
});

// Color Helper
function getColorForPid(pid) {
  if (pid === "IDLE") return "#cbd5e1";
  const idx = processes.findIndex((p) => p.pid === pid);
  if (idx >= 0) return PALETTE[idx % PALETTE.length];
  let hash = 0;
  for (let i = 0; i < pid.length; i++) hash = pid.charCodeAt(i) + ((hash << 5) - hash);
  return PALETTE[Math.abs(hash) % PALETTE.length];
}

// Render Process Table
function renderProcessTable() {
  if (processes.length === 0) {
    processTableBody.innerHTML =
      '<tr><td colspan="5" class="empty-hint">No processes added. Add one above or load a preset.</td></tr>';
    return;
  }

  processTableBody.innerHTML = processes
    .map(
      (p, idx) => `
      <tr>
        <td><strong>${p.pid}</strong></td>
        <td>${p.arrivalTime}</td>
        <td>${p.burstTime}</td>
        <td>${p.priority}</td>
        <td><button class="btn btn-danger-outline btn-sm" data-remove-idx="${idx}" type="button">Remove</button></td>
      </tr>`
    )
    .join("");

  processTableBody.querySelectorAll("[data-remove-idx]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.dataset.removeIdx);
      processes.splice(idx, 1);
      renderProcessTable();
    });
  });

  document.getElementById("pidInput").value = `P${processes.length + 1}`;
}

algoSelect.addEventListener("change", () => {
  quantumField.style.display = algoSelect.value === "rr" ? "flex" : "none";
});

presetSelect.addEventListener("change", () => {
  const key = presetSelect.value;
  if (key && PRESETS[key]) {
    processes = PRESETS[key].map((p) => ({ ...p }));
    renderProcessTable();
    executeSimulation();
  }
});

randomBtn.addEventListener("click", () => {
  const count = 4 + Math.floor(Math.random() * 3);
  processes = Array.from({ length: count }, (_, i) => ({
    pid: `P${i + 1}`,
    arrivalTime: Math.floor(Math.random() * 6),
    burstTime: 1 + Math.floor(Math.random() * 9),
    priority: 1 + Math.floor(Math.random() * 5),
  }));
  presetSelect.value = "";
  renderProcessTable();
  executeSimulation();
});

addProcessForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const pid = document.getElementById("pidInput").value.trim() || `P${processes.length + 1}`;
  const arrivalTime = Math.max(0, Number(document.getElementById("arrivalInput").value));
  const burstTime = Math.max(1, Number(document.getElementById("burstInput").value));
  const priority = Math.max(1, Number(document.getElementById("priorityInput").value));

  if (processes.some((p) => p.pid.toLowerCase() === pid.toLowerCase())) {
    alert(`Process "${pid}" already exists. Use a unique PID.`);
    return;
  }

  processes.push({ pid, arrivalTime, burstTime, priority });
  renderProcessTable();
});

clearProcessesBtn.addEventListener("click", () => {
  stopPlayback();
  processes = [];
  currentResult = null;
  renderProcessTable();
  ganttContainer.innerHTML = '<p class="empty-hint">Add processes and click <strong>Run Simulation</strong>.</p>';
  resultsTableBody.innerHTML = '<tr><td colspan="9" class="empty-hint">No simulation results yet.</td></tr>';
  comparisonCard.style.display = "none";
  resetMetricDisplays();
});

function resetMetricDisplays() {
  ["avgTatVal", "avgWtVal", "avgRtVal", "cpuUtilVal", "throughputVal", "csVal"].forEach(
    (id) => (document.getElementById(id).textContent = "—")
  );
  clockDisplay.textContent = "0";
  runningDisplay.textContent = "—";
  readyQueueDisplay.textContent = "—";
}

function renderGantt(result, activeIdx = -1) {
  const { timeline, metrics } = result;
  if (!timeline.length) {
    ganttContainer.innerHTML = '<p class="empty-hint">Empty timeline.</p>';
    return;
  }

  const total = Math.max(1, metrics.totalTime);
  const trackHtml = timeline
    .map((seg, idx) => {
      const duration = seg.end - seg.start;
      const widthPct = (duration / total) * 100;
      const isIdle = seg.pid === "IDLE";
      const bg = getColorForPid(seg.pid);
      const dimmed = activeIdx >= 0 && idx > activeIdx ? "dimmed" : "";
      const activeNow = activeIdx === idx ? "active-now" : "";
      return `
        <div class="gantt-block ${isIdle ? "idle" : ""} ${dimmed} ${activeNow}"
             style="width: ${widthPct}%; background: ${bg};"
             title="${seg.pid}: ${seg.start} → ${seg.end} (Duration: ${duration})">
          <span>${seg.pid}</span>
          <span class="gantt-sub">${duration}u</span>
        </div>`;
    })
    .join("");

  const ticksHtml = timeline
    .map((seg, idx) => {
      const widthPct = ((seg.end - seg.start) / total) * 100;
      const endLabel = idx === timeline.length - 1 ? `<span class="gantt-tick-end">${seg.end}</span>` : "";
      return `
        <div class="gantt-tick-item" style="width: ${widthPct}%;">
          <span>${seg.start}</span>
          ${endLabel}
        </div>`;
    })
    .join("");

  ganttContainer.innerHTML = `
    <div class="gantt-track">${trackHtml}</div>
    <div class="gantt-ticks">${ticksHtml}</div>
  `;

  if (activeIdx >= 0 && timeline[activeIdx]) {
    const seg = timeline[activeIdx];
    clockDisplay.textContent = `${seg.start} → ${seg.end}`;
    runningDisplay.textContent = seg.pid;
    readyQueueDisplay.textContent = seg.readyQueue.length ? seg.readyQueue.join(", ") : "Empty";
  } else {
    clockDisplay.textContent = `0 → ${metrics.totalTime}`;
    runningDisplay.textContent = "Complete";
    readyQueueDisplay.textContent = "—";
  }
}

function renderResults(result) {
  const { metrics, processes: procResults } = result;
  document.getElementById("avgTatVal").textContent = metrics.avgTurnaroundTime.toFixed(2);
  document.getElementById("avgWtVal").textContent = metrics.avgWaitingTime.toFixed(2);
  document.getElementById("avgRtVal").textContent = metrics.avgResponseTime.toFixed(2);
  document.getElementById("cpuUtilVal").textContent = `${metrics.cpuUtilization.toFixed(1)}%`;
  document.getElementById("throughputVal").textContent = `${metrics.throughput.toFixed(3)} /u`;
  document.getElementById("csVal").textContent = metrics.contextSwitches;

  resultsTableBody.innerHTML = procResults
    .map(
      (p) => `
      <tr>
        <td><strong>${p.pid}</strong></td>
        <td>${p.arrivalTime}</td>
        <td>${p.burstTime}</td>
        <td>${p.priority}</td>
        <td>${p.startTime}</td>
        <td>${p.completionTime}</td>
        <td>${p.turnaroundTime}</td>
        <td>${p.waitingTime}</td>
        <td>${p.responseTime}</td>
      </tr>`
    )
    .join("");
}

function executeSimulation() {
  if (processes.length === 0) {
    alert("Please add at least one process first.");
    return;
  }
  stopPlayback();
  playbackIndex = -1;
  currentResult = runAlgorithm(algoSelect.value, processes, quantumInput.value);
  renderGantt(currentResult, -1);
  renderResults(currentResult);
}

runSimBtn.addEventListener("click", executeSimulation);

compareAllBtn.addEventListener("click", () => {
  if (processes.length === 0) {
    alert("Please add at least one process first.");
    return;
  }
  const q = Math.max(1, Number(quantumInput.value) || 2);
  const algos = ["fcfs", "sjf", "srtf", "rr", "priority"];
  const allResults = algos.map((a) => runAlgorithm(a, processes, q));

  comparisonQuantumBadge.textContent = `Round Robin Quantum = ${q}`;
  comparisonTableBody.innerHTML = allResults
    .map(
      (r) => `
      <tr>
        <td><strong>${r.algorithm}</strong></td>
        <td>${r.metrics.avgTurnaroundTime.toFixed(2)}</td>
        <td>${r.metrics.avgWaitingTime.toFixed(2)}</td>
        <td>${r.metrics.avgResponseTime.toFixed(2)}</td>
        <td>${r.metrics.cpuUtilization.toFixed(1)}%</td>
        <td>${r.metrics.throughput.toFixed(3)} /u</td>
        <td>${r.metrics.contextSwitches}</td>
      </tr>`
    )
    .join("");

  comparisonCard.style.display = "block";
});

// Playback Controls
function stopPlayback() {
  if (playbackTimer) {
    clearInterval(playbackTimer);
    playbackTimer = null;
  }
  playPauseBtn.textContent = "Play";
}

function advanceStep() {
  if (!currentResult || !currentResult.timeline.length) return false;
  playbackIndex++;
  if (playbackIndex >= currentResult.timeline.length) {
    playbackIndex = -1;
    renderGantt(currentResult, -1);
    stopPlayback();
    return false;
  }
  renderGantt(currentResult, playbackIndex);
  return true;
}

playPauseBtn.addEventListener("click", () => {
  if (!currentResult) executeSimulation();
  if (!currentResult) return;

  if (playbackTimer) {
    stopPlayback();
  } else {
    if (playbackIndex < 0 || playbackIndex >= currentResult.timeline.length - 1) {
      playbackIndex = -1;
    }
    playPauseBtn.textContent = "Pause";
    advanceStep();
    playbackTimer = setInterval(advanceStep, Number(speedSlider.value));
  }
});

stepBtn.addEventListener("click", () => {
  if (!currentResult) executeSimulation();
  stopPlayback();
  advanceStep();
});

resetPlayBtn.addEventListener("click", () => {
  stopPlayback();
  playbackIndex = -1;
  if (currentResult) renderGantt(currentResult, -1);
});

// ========================
// TAB 2: VM ALLOCATOR
// ========================
const hostsList = document.getElementById("hostsList");
const hostPresetSelect = document.getElementById("hostPresetSelect");
const addHostBtn = document.getElementById("addHostBtn");
const vmPolicySelect = document.getElementById("vmPolicySelect");
const addVmTaskForm = document.getElementById("addVmTaskForm");
const vmTasksTableBody = document.querySelector("#vmTasksTable tbody");
const runAllocBtn = document.getElementById("runAllocBtn");

function renderHosts(hostStates = null) {
  const list = hostStates || hosts.map((h) => ({ ...h, usedCpu: 0, usedRam: 0, assignedTasks: [] }));
  if (list.length === 0) {
    hostsList.innerHTML = '<p class="empty-hint">No hosts configured. Add a VirtualBox or EC2 host above.</p>';
    return;
  }

  hostsList.innerHTML = list
    .map((h) => {
      const cpuPct = Math.min(100, (h.usedCpu / h.totalCpu) * 100);
      const ramPct = Math.min(100, (h.usedRam / h.totalRam) * 100);
      const cpuCls = cpuPct >= 90 ? "full" : cpuPct >= 70 ? "high" : "";
      const ramCls = ramPct >= 90 ? "full" : ramPct >= 70 ? "high" : "";

      return `
        <div class="host-item">
          <div class="host-head">
            <div>
              <div class="host-title">${h.name} <span class="badge">${h.hypervisor}</span></div>
              <div class="host-meta">${h.label} • Tasks: ${h.assignedTasks.length ? h.assignedTasks.join(", ") : "None"}</div>
            </div>
            <button class="btn btn-danger-outline btn-sm" data-remove-host="${h.id}" type="button">Remove</button>
          </div>
          <div class="bar-wrap">
            <div class="bar-label"><span>CPU</span><span>${h.usedCpu} / ${h.totalCpu} vCPU (${cpuPct.toFixed(0)}%)</span></div>
            <div class="bar-track"><div class="bar-fill ${cpuCls}" style="width: ${cpuPct}%"></div></div>
          </div>
          <div class="bar-wrap">
            <div class="bar-label"><span>RAM</span><span>${h.usedRam} / ${h.totalRam} MB (${ramPct.toFixed(0)}%)</span></div>
            <div class="bar-track"><div class="bar-fill ${ramCls}" style="width: ${ramPct}%"></div></div>
          </div>
        </div>`;
    })
    .join("");

  hostsList.querySelectorAll("[data-remove-host]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = Number(btn.dataset.removeHost);
      hosts = hosts.filter((h) => h.id !== id);
      runVmAllocation();
    });
  });
}

function renderVmTasks(taskResults = null) {
  const list = taskResults || vmTasks;
  vmTasksTableBody.innerHTML = list
    .map((t) => {
      const statusHtml =
        t.assignedHost === null
          ? '<span class="status-err">Unassigned / Rejected</span>'
          : `<span class="status-ok">${t.assignedHost}</span>`;
      return `
        <tr>
          <td><strong>${t.name}</strong></td>
          <td>${t.cpu}</td>
          <td>${t.ram} MB</td>
          <td>${statusHtml}</td>
          <td><button class="btn btn-danger-outline btn-sm" data-remove-task="${t.id}" type="button">Remove</button></td>
        </tr>`;
    })
    .join("");

  vmTasksTableBody.querySelectorAll("[data-remove-task]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = Number(btn.dataset.removeTask);
      vmTasks = vmTasks.filter((t) => t.id !== id);
      runVmAllocation();
    });
  });
}

function runVmAllocation() {
  const { hostStates, taskResults } = allocateWorkloads(hosts, vmTasks, vmPolicySelect.value);
  renderHosts(hostStates);
  renderVmTasks(taskResults);

  const allocatedCount = taskResults.filter((t) => t.assignedHost !== null).length;
  document.getElementById("allocTotal").textContent = taskResults.length;
  document.getElementById("allocSuccess").textContent = allocatedCount;
  document.getElementById("allocRejected").textContent = taskResults.length - allocatedCount;
}

addHostBtn.addEventListener("click", () => {
  const presetKey = hostPresetSelect.value;
  const preset = HOST_PRESETS[presetKey];
  if (!preset) return;
  hosts.push({
    id: nextHostId++,
    name: `${preset.label.replace(/\s+/g, "-")}-${nextHostId - 1}`,
    ...preset,
  });
  runVmAllocation();
});

addVmTaskForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const name = document.getElementById("taskNameInput").value.trim();
  const cpu = Number(document.getElementById("taskCpuInput").value);
  const ram = Number(document.getElementById("taskRamInput").value);
  vmTasks.push({ id: nextTaskId++, name, cpu, ram, assignedHost: null });
  document.getElementById("taskNameInput").value = "";
  runVmAllocation();
});

runAllocBtn.addEventListener("click", runVmAllocation);
vmPolicySelect.addEventListener("change", runVmAllocation);

// Initial render
renderProcessTable();
executeSimulation();
runVmAllocation();
