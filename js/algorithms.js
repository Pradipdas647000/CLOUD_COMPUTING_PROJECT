/**
 * Pure CPU Scheduling Engine
 * Supports: FCFS, SJF (Non-Preemptive), SRTF (Preemptive SJF), Round Robin, Priority (Non-Preemptive)
 */

function cloneProcesses(processes) {
  return processes.map((p, idx) => ({
    pid: String(p.pid),
    arrivalTime: Number(p.arrivalTime),
    burstTime: Number(p.burstTime),
    priority: Number(p.priority ?? 1),
    originalIndex: idx,
    remaining: Number(p.burstTime),
    startTime: null,
    completionTime: 0,
    turnaroundTime: 0,
    waitingTime: 0,
    responseTime: 0,
  }));
}

function finalizeResult(algorithm, procs, rawTimeline, contextSwitches) {
  // Merge consecutive segments with the same PID
  const timeline = [];
  for (const seg of rawTimeline) {
    if (seg.start === seg.end) continue;
    const prev = timeline[timeline.length - 1];
    if (prev && prev.pid === seg.pid && prev.end === seg.start) {
      prev.end = seg.end;
      prev.readyQueue = seg.readyQueue;
    } else {
      timeline.push({ ...seg });
    }
  }

  let totalTat = 0;
  let totalWt = 0;
  let totalRt = 0;

  const results = procs.map((p) => {
    const tat = p.completionTime - p.arrivalTime;
    const wt = tat - p.burstTime;
    const rt = p.startTime - p.arrivalTime;
    totalTat += tat;
    totalWt += wt;
    totalRt += rt;
    return {
      pid: p.pid,
      arrivalTime: p.arrivalTime,
      burstTime: p.burstTime,
      priority: p.priority,
      startTime: p.startTime,
      completionTime: p.completionTime,
      turnaroundTime: tat,
      waitingTime: wt,
      responseTime: rt,
    };
  });

  const totalTime = timeline.length ? timeline[timeline.length - 1].end : 0;
  const idleTime = timeline
    .filter((s) => s.pid === "IDLE")
    .reduce((acc, s) => acc + (s.end - s.start), 0);
  const busyTime = totalTime - idleTime;
  const n = results.length;

  return {
    algorithm,
    timeline,
    processes: results,
    metrics: {
      avgTurnaroundTime: n ? totalTat / n : 0,
      avgWaitingTime: n ? totalWt / n : 0,
      avgResponseTime: n ? totalRt / n : 0,
      cpuUtilization: totalTime ? (busyTime / totalTime) * 100 : 0,
      throughput: totalTime ? n / totalTime : 0,
      totalTime,
      idleTime,
      contextSwitches,
    },
  };
}

function runNonPreemptive(processes, comparator, label) {
  const procs = cloneProcesses(processes);
  const remaining = [...procs];
  const timeline = [];
  let time = 0;
  let contextSwitches = 0;
  let lastPid = null;

  while (remaining.length > 0) {
    const available = remaining.filter((p) => p.arrivalTime <= time);
    if (available.length === 0) {
      const nextArrival = Math.min(...remaining.map((p) => p.arrivalTime));
      timeline.push({ pid: "IDLE", start: time, end: nextArrival, readyQueue: [] });
      time = nextArrival;
      lastPid = "IDLE";
      continue;
    }

    available.sort(comparator);
    const chosen = available[0];
    const readyQueue = available.slice(1).map((p) => p.pid);

    if (lastPid !== null && lastPid !== chosen.pid && lastPid !== "IDLE") {
      contextSwitches++;
    }

    chosen.startTime = time;
    const end = time + chosen.burstTime;
    chosen.completionTime = end;
    timeline.push({ pid: chosen.pid, start: time, end, readyQueue });

    time = end;
    lastPid = chosen.pid;
    const idx = remaining.indexOf(chosen);
    remaining.splice(idx, 1);
  }

  return finalizeResult(label, procs, timeline, contextSwitches);
}

export function runFCFS(processes) {
  return runNonPreemptive(
    processes,
    (a, b) => a.arrivalTime - b.arrivalTime || a.originalIndex - b.originalIndex,
    "FCFS"
  );
}

export function runSJF(processes) {
  return runNonPreemptive(
    processes,
    (a, b) =>
      a.burstTime - b.burstTime ||
      a.arrivalTime - b.arrivalTime ||
      a.originalIndex - b.originalIndex,
    "SJF (Non-Preemptive)"
  );
}

export function runPriority(processes) {
  return runNonPreemptive(
    processes,
    (a, b) =>
      a.priority - b.priority ||
      a.arrivalTime - b.arrivalTime ||
      a.originalIndex - b.originalIndex,
    "Priority (Non-Preemptive)"
  );
}

export function runSRTF(processes) {
  const procs = cloneProcesses(processes);
  const n = procs.length;
  const timeline = [];
  let completed = 0;
  let time = 0;
  let lastPid = null;
  let contextSwitches = 0;

  while (completed < n) {
    const available = procs.filter((p) => p.arrivalTime <= time && p.remaining > 0);
    if (available.length === 0) {
      const nextArrival = Math.min(
        ...procs.filter((p) => p.remaining > 0).map((p) => p.arrivalTime)
      );
      timeline.push({ pid: "IDLE", start: time, end: nextArrival, readyQueue: [] });
      time = nextArrival;
      lastPid = "IDLE";
      continue;
    }

    available.sort(
      (a, b) =>
        a.remaining - b.remaining ||
        a.arrivalTime - b.arrivalTime ||
        a.originalIndex - b.originalIndex
    );

    const chosen = available[0];
    const readyQueue = available.slice(1).map((p) => p.pid);

    if (chosen.startTime === null) {
      chosen.startTime = time;
    }
    if (lastPid !== null && lastPid !== chosen.pid && lastPid !== "IDLE") {
      contextSwitches++;
    }

    chosen.remaining -= 1;
    timeline.push({ pid: chosen.pid, start: time, end: time + 1, readyQueue });
    time += 1;
    lastPid = chosen.pid;

    if (chosen.remaining === 0) {
      chosen.completionTime = time;
      completed++;
    }
  }

  return finalizeResult("SRTF (Preemptive SJF)", procs, timeline, contextSwitches);
}

export function runRoundRobin(processes, quantum = 2) {
  const q = Math.max(1, Number(quantum) || 2);
  const procs = cloneProcesses(processes).sort(
    (a, b) => a.arrivalTime - b.arrivalTime || a.originalIndex - b.originalIndex
  );
  const n = procs.length;
  const timeline = [];
  const queue = [];
  let nextToArrive = 0;
  let time = 0;
  let completed = 0;
  let lastPid = null;
  let contextSwitches = 0;

  const enqueueArrivals = (upToTime) => {
    while (nextToArrive < n && procs[nextToArrive].arrivalTime <= upToTime) {
      queue.push(procs[nextToArrive]);
      nextToArrive++;
    }
  };

  enqueueArrivals(0);

  while (completed < n) {
    if (queue.length === 0) {
      const nextArrival = procs[nextToArrive].arrivalTime;
      timeline.push({ pid: "IDLE", start: time, end: nextArrival, readyQueue: [] });
      time = nextArrival;
      lastPid = "IDLE";
      enqueueArrivals(time);
      continue;
    }

    const chosen = queue.shift();
    if (chosen.startTime === null) {
      chosen.startTime = time;
    }
    if (lastPid !== null && lastPid !== chosen.pid && lastPid !== "IDLE") {
      contextSwitches++;
    }

    const exec = Math.min(q, chosen.remaining);
    const end = time + exec;
    chosen.remaining -= exec;

    enqueueArrivals(end);
    const readyQueueSnapshot = queue.map((p) => p.pid);
    if (chosen.remaining > 0) {
      queue.push(chosen);
    } else {
      chosen.completionTime = end;
      completed++;
    }

    timeline.push({ pid: chosen.pid, start: time, end, readyQueue: readyQueueSnapshot });
    time = end;
    lastPid = chosen.pid;
  }

  return finalizeResult(`Round Robin (q=${q})`, procs, timeline, contextSwitches);
}

export function runAlgorithm(algo, processes, quantum = 2) {
  switch (algo) {
    case "fcfs":
      return runFCFS(processes);
    case "sjf":
      return runSJF(processes);
    case "srtf":
      return runSRTF(processes);
    case "rr":
      return runRoundRobin(processes, quantum);
    case "priority":
      return runPriority(processes);
    default:
      return runFCFS(processes);
  }
}
