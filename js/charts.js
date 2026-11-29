/**
 * Chart.js Visualization Manager
 * Renders Dashboard, Performance Comparison, and VM Resource Allocation charts.
 */

const chartInstances = {};

function getThemeColors() {
  const isLight = document.documentElement.getAttribute("data-theme") === "light";
  return {
    text: isLight ? "#1e293b" : "#cbd5e1",
    muted: isLight ? "#64748b" : "#94a3b8",
    grid: isLight ? "rgba(15, 23, 42, 0.08)" : "rgba(148, 163, 184, 0.12)",
    indigo: "#6366f1",
    purple: "#8b5cf6",
    cyan: "#06b6d4",
    emerald: "#10b981",
    amber: "#f59e0b",
  };
}

function destroyIfExists(id) {
  if (chartInstances[id]) {
    chartInstances[id].destroy();
    delete chartInstances[id];
  }
}

export function renderAlgoComparisonChart(canvasId, comparisonResults) {
  if (typeof window.Chart === "undefined") return;
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  destroyIfExists(canvasId);

  const c = getThemeColors();
  const labels = comparisonResults.map((r) => r.algorithm);

  chartInstances[canvasId] = new window.Chart(canvas, {
    type: "bar",
    data: {
      labels,
      datasets: [
        {
          label: "Avg Waiting Time",
          data: comparisonResults.map((r) => Number(r.metrics.avgWaitingTime.toFixed(2))),
          backgroundColor: "rgba(99, 102, 241, 0.85)",
          borderRadius: 6,
        },
        {
          label: "Avg Turnaround Time",
          data: comparisonResults.map((r) => Number(r.metrics.avgTurnaroundTime.toFixed(2))),
          backgroundColor: "rgba(139, 92, 246, 0.85)",
          borderRadius: 6,
        },
        {
          label: "Avg Response Time",
          data: comparisonResults.map((r) => Number(r.metrics.avgResponseTime.toFixed(2))),
          backgroundColor: "rgba(6, 182, 212, 0.85)",
          borderRadius: 6,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { labels: { color: c.text, font: { family: "Inter, sans-serif", size: 12 } } },
      },
      scales: {
        x: { ticks: { color: c.muted }, grid: { color: c.grid } },
        y: { beginAtZero: true, ticks: { color: c.muted }, grid: { color: c.grid } },
      },
    },
  });
}

export function renderUtilizationChart(canvasId, comparisonResults) {
  if (typeof window.Chart === "undefined") return;
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  destroyIfExists(canvasId);

  const c = getThemeColors();
  chartInstances[canvasId] = new window.Chart(canvas, {
    type: "bar",
    data: {
      labels: comparisonResults.map((r) => r.algorithm),
      datasets: [
        {
          label: "CPU Utilization (%)",
          data: comparisonResults.map((r) => Number(r.metrics.cpuUtilization.toFixed(1))),
          backgroundColor: "rgba(16, 185, 129, 0.85)",
          borderRadius: 6,
          yAxisID: "y",
        },
        {
          label: "Context Switches",
          data: comparisonResults.map((r) => r.metrics.contextSwitches),
          backgroundColor: "rgba(245, 158, 11, 0.85)",
          borderRadius: 6,
          yAxisID: "y1",
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { labels: { color: c.text } },
      },
      scales: {
        x: { ticks: { color: c.muted }, grid: { color: c.grid } },
        y: {
          beginAtZero: true,
          max: 100,
          position: "left",
          ticks: { color: c.muted },
          grid: { color: c.grid },
        },
        y1: {
          beginAtZero: true,
          position: "right",
          ticks: { color: c.muted },
          grid: { drawOnChartArea: false },
        },
      },
    },
  });
}

export function renderVmResourceChart(canvasId, vmConfigs) {
  if (typeof window.Chart === "undefined") return;
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  destroyIfExists(canvasId);

  const c = getThemeColors();
  chartInstances[canvasId] = new window.Chart(canvas, {
    type: "bar",
    data: {
      labels: vmConfigs.map((v) => v.vmName),
      datasets: [
        {
          label: "vCPU Cores",
          data: vmConfigs.map((v) => v.vcpuCores),
          backgroundColor: "rgba(99, 102, 241, 0.85)",
          borderRadius: 6,
        },
        {
          label: "RAM (GB)",
          data: vmConfigs.map((v) => v.ramGb),
          backgroundColor: "rgba(139, 92, 246, 0.85)",
          borderRadius: 6,
        },
        {
          label: "Storage (×10 GB)",
          data: vmConfigs.map((v) => Number((v.storageGb / 10).toFixed(1))),
          backgroundColor: "rgba(6, 182, 212, 0.75)",
          borderRadius: 6,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { labels: { color: c.text } },
      },
      scales: {
        x: { ticks: { color: c.muted }, grid: { color: c.grid } },
        y: { beginAtZero: true, ticks: { color: c.muted }, grid: { color: c.grid } },
      },
    },
  });
}

export function renderDashboardMemoryDoughnut(canvasId, usedRamPercent) {
  if (typeof window.Chart === "undefined") return;
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  destroyIfExists(canvasId);

  const c = getThemeColors();
  const used = Math.min(100, Math.max(0, Number(usedRamPercent.toFixed(1))));
  const free = Number((100 - used).toFixed(1));

  chartInstances[canvasId] = new window.Chart(canvas, {
    type: "doughnut",
    data: {
      labels: ["Allocated RAM (%)", "Available RAM (%)"],
      datasets: [
        {
          data: [used, free],
          backgroundColor: ["rgba(139, 92, 246, 0.9)", "rgba(99, 102, 241, 0.18)"],
          borderColor: ["rgba(139, 92, 246, 1)", "rgba(99, 102, 241, 0.35)"],
          borderWidth: 1,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: "68%",
      plugins: {
        legend: { position: "bottom", labels: { color: c.text } },
      },
    },
  });
}
