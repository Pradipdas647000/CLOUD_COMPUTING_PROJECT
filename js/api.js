/**
 * Spring Boot REST API Client with automatic localStorage fallback.
 * Connects to http://localhost:8081/api when Spring Boot + MySQL is running.
 */

const API_BASE = window.CLOUDSIM_API_BASE || "http://localhost:8081/api";

const STORAGE_KEYS = {
  HISTORY: "cloudsim_sim_history_v2",
  VMS: "cloudsim_vm_configs_v2",
  EXPERIMENTS: "cloudsim_ec2_experiments_v2",
};

let backendOnline = false;

export async function checkBackendHealth() {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1200);
    const res = await fetch(`${API_BASE}/health`, { signal: controller.signal });
    clearTimeout(timer);
    if (res.ok) {
      backendOnline = true;
      return true;
    }
  } catch (_) {
    // Backend not running; fall back to client-side mode
  }
  backendOnline = false;
  return false;
}

export function isBackendOnline() {
  return backendOnline;
}

function readLocal(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // ignore storage quota errors
  }
}

export async function saveSimulationRecord(record) {
  if (backendOnline) {
    try {
      const res = await fetch(`${API_BASE}/simulations/run`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(record.requestPayload),
      });
      if (res.ok) return await res.json();
    } catch {
      // fallback below
    }
  }
  const history = readLocal(STORAGE_KEYS.HISTORY, []);
  const entry = {
    id: Date.now(),
    algorithm: record.algorithm,
    timeQuantum: record.timeQuantum ?? null,
    processCount: record.processCount,
    avgTurnaroundTime: record.avgTurnaroundTime,
    avgWaitingTime: record.avgWaitingTime,
    avgResponseTime: record.avgResponseTime,
    cpuUtilization: record.cpuUtilization,
    throughput: record.throughput,
    contextSwitches: record.contextSwitches,
    createdAt: new Date().toISOString(),
  };
  history.unshift(entry);
  writeLocal(STORAGE_KEYS.HISTORY, history.slice(0, 20));
  return entry;
}

export async function fetchSimulationHistory() {
  if (backendOnline) {
    try {
      const res = await fetch(`${API_BASE}/simulations/history`);
      if (res.ok) return await res.json();
    } catch {
      // fallback
    }
  }
  return readLocal(STORAGE_KEYS.HISTORY, []);
}

export async function fetchVmConfigs(defaultVms) {
  if (backendOnline) {
    try {
      const res = await fetch(`${API_BASE}/vms`);
      if (res.ok) {
        const list = await res.json();
        if (list.length > 0) return list;
      }
    } catch {
      // fallback
    }
  }
  const local = readLocal(STORAGE_KEYS.VMS, null);
  if (local && local.length > 0) return local;
  writeLocal(STORAGE_KEYS.VMS, defaultVms);
  return defaultVms;
}

export async function createVmConfig(vm) {
  if (backendOnline) {
    try {
      const res = await fetch(`${API_BASE}/vms`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(vm),
      });
      if (res.ok) return await res.json();
    } catch {
      // fallback
    }
  }
  const list = readLocal(STORAGE_KEYS.VMS, []);
  const entry = { ...vm, id: Date.now() };
  list.unshift(entry);
  writeLocal(STORAGE_KEYS.VMS, list);
  return entry;
}

export async function deleteVmConfig(id) {
  if (backendOnline) {
    try {
      await fetch(`${API_BASE}/vms/${id}`, { method: "DELETE" });
    } catch {
      // fallback
    }
  }
  const list = readLocal(STORAGE_KEYS.VMS, []).filter((v) => String(v.id) !== String(id));
  writeLocal(STORAGE_KEYS.VMS, list);
}

export async function fetchExperiments(defaultLogs) {
  if (backendOnline) {
    try {
      const res = await fetch(`${API_BASE}/experiments`);
      if (res.ok) {
        const list = await res.json();
        if (list.length > 0) return list;
      }
    } catch {
      // fallback
    }
  }
  const local = readLocal(STORAGE_KEYS.EXPERIMENTS, null);
  if (local && local.length > 0) return local;
  writeLocal(STORAGE_KEYS.EXPERIMENTS, defaultLogs);
  return defaultLogs;
}

export async function createExperiment(log) {
  if (backendOnline) {
    try {
      const res = await fetch(`${API_BASE}/experiments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(log),
      });
      if (res.ok) return await res.json();
    } catch {
      // fallback
    }
  }
  const list = readLocal(STORAGE_KEYS.EXPERIMENTS, []);
  const entry = { ...log, id: Date.now(), recordedAt: new Date().toISOString() };
  list.unshift(entry);
  writeLocal(STORAGE_KEYS.EXPERIMENTS, list);
  return entry;
}

export async function deleteExperiment(id) {
  if (backendOnline) {
    try {
      await fetch(`${API_BASE}/experiments/${id}`, { method: "DELETE" });
    } catch {
      // fallback
    }
  }
  const list = readLocal(STORAGE_KEYS.EXPERIMENTS, []).filter((e) => String(e.id) !== String(id));
  writeLocal(STORAGE_KEYS.EXPERIMENTS, list);
}
