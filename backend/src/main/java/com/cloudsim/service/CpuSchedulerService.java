package com.cloudsim.service;

import com.cloudsim.model.ProcessInput;
import java.util.*;
import org.springframework.stereotype.Service;

@Service
public class CpuSchedulerService {

  private static class ProcState {
    String pid;
    int arrivalTime;
    int burstTime;
    int priority;
    int originalIndex;
    int remaining;
    Integer startTime = null;
    int completionTime = 0;

    ProcState(ProcessInput p, int idx) {
      this.pid = p.getPid();
      this.arrivalTime = p.getArrivalTime();
      this.burstTime = p.getBurstTime();
      this.priority = p.getPriority();
      this.originalIndex = idx;
      this.remaining = p.getBurstTime();
    }
  }

  public Map<String, Object> simulate(String algo, List<ProcessInput> inputs, int quantum) {
    String key = algo == null ? "fcfs" : algo.toLowerCase(Locale.ROOT);
    switch (key) {
      case "sjf":
        return runNonPreemptive(inputs, "SJF (Non-Preemptive)",
            Comparator.comparingInt((ProcState p) -> p.burstTime)
                .thenComparingInt(p -> p.arrivalTime)
                .thenComparingInt(p -> p.originalIndex));
      case "priority":
        return runNonPreemptive(inputs, "Priority (Non-Preemptive)",
            Comparator.comparingInt((ProcState p) -> p.priority)
                .thenComparingInt(p -> p.arrivalTime)
                .thenComparingInt(p -> p.originalIndex));
      case "srtf":
        return runSRTF(inputs);
      case "rr":
        return runRoundRobin(inputs, Math.max(1, quantum));
      case "fcfs":
      default:
        return runNonPreemptive(inputs, "FCFS",
            Comparator.comparingInt((ProcState p) -> p.arrivalTime)
                .thenComparingInt(p -> p.originalIndex));
    }
  }

  private List<ProcState> cloneInputs(List<ProcessInput> inputs) {
    List<ProcState> list = new ArrayList<>();
    for (int i = 0; i < inputs.size(); i++) {
      list.add(new ProcState(inputs.get(i), i));
    }
    return list;
  }

  private Map<String, Object> runNonPreemptive(
      List<ProcessInput> inputs, String label, Comparator<ProcState> cmp) {
    List<ProcState> procs = cloneInputs(inputs);
    List<ProcState> remaining = new ArrayList<>(procs);
    List<Map<String, Object>> timeline = new ArrayList<>();
    int time = 0;
    int contextSwitches = 0;
    String lastPid = null;

    while (!remaining.isEmpty()) {
      int currentTime = time;
      List<ProcState> available = new ArrayList<>();
      for (ProcState p : remaining) {
        if (p.arrivalTime <= currentTime) available.add(p);
      }

      if (available.isEmpty()) {
        int nextArrival = remaining.stream().mapToInt(p -> p.arrivalTime).min().orElse(time);
        timeline.add(segment("IDLE", time, nextArrival, Collections.emptyList()));
        time = nextArrival;
        lastPid = "IDLE";
        continue;
      }

      available.sort(cmp);
      ProcState chosen = available.get(0);
      List<String> rq = new ArrayList<>();
      for (int i = 1; i < available.size(); i++) rq.add(available.get(i).pid);

      if (lastPid != null && !lastPid.equals(chosen.pid) && !"IDLE".equals(lastPid)) {
        contextSwitches++;
      }

      chosen.startTime = time;
      int end = time + chosen.burstTime;
      chosen.completionTime = end;
      timeline.add(segment(chosen.pid, time, end, rq));

      time = end;
      lastPid = chosen.pid;
      remaining.remove(chosen);
    }

    return finalizeResult(label, procs, timeline, contextSwitches);
  }

  private Map<String, Object> runSRTF(List<ProcessInput> inputs) {
    List<ProcState> procs = cloneInputs(inputs);
    List<Map<String, Object>> timeline = new ArrayList<>();
    int completed = 0;
    int n = procs.size();
    int time = 0;
    int contextSwitches = 0;
    String lastPid = null;

    while (completed < n) {
      int currentTime = time;
      List<ProcState> available = new ArrayList<>();
      for (ProcState p : procs) {
        if (p.arrivalTime <= currentTime && p.remaining > 0) available.add(p);
      }

      if (available.isEmpty()) {
        int nextArrival = procs.stream().filter(p -> p.remaining > 0)
            .mapToInt(p -> p.arrivalTime).min().orElse(time);
        timeline.add(segment("IDLE", time, nextArrival, Collections.emptyList()));
        time = nextArrival;
        lastPid = "IDLE";
        continue;
      }

      available.sort(Comparator.comparingInt((ProcState p) -> p.remaining)
          .thenComparingInt(p -> p.arrivalTime)
          .thenComparingInt(p -> p.originalIndex));

      ProcState chosen = available.get(0);
      List<String> rq = new ArrayList<>();
      for (int i = 1; i < available.size(); i++) rq.add(available.get(i).pid);

      if (chosen.startTime == null) chosen.startTime = time;
      if (lastPid != null && !lastPid.equals(chosen.pid) && !"IDLE".equals(lastPid)) {
        contextSwitches++;
      }

      chosen.remaining -= 1;
      timeline.add(segment(chosen.pid, time, time + 1, rq));
      time += 1;
      lastPid = chosen.pid;

      if (chosen.remaining == 0) {
        chosen.completionTime = time;
        completed++;
      }
    }

    return finalizeResult("SRTF (Preemptive SJF)", procs, timeline, contextSwitches);
  }

  private Map<String, Object> runRoundRobin(List<ProcessInput> inputs, int q) {
    List<ProcState> procs = cloneInputs(inputs);
    procs.sort(Comparator.comparingInt((ProcState p) -> p.arrivalTime)
        .thenComparingInt(p -> p.originalIndex));

    List<Map<String, Object>> timeline = new ArrayList<>();
    Deque<ProcState> queue = new ArrayDeque<>();
    int nextToArrive = 0;
    int n = procs.size();
    int time = 0;
    int completed = 0;
    int contextSwitches = 0;
    String lastPid = null;

    while (nextToArrive < n && procs.get(nextToArrive).arrivalTime <= 0) {
      queue.addLast(procs.get(nextToArrive++));
    }

    while (completed < n) {
      if (queue.isEmpty()) {
        int nextArrival = procs.get(nextToArrive).arrivalTime;
        timeline.add(segment("IDLE", time, nextArrival, Collections.emptyList()));
        time = nextArrival;
        lastPid = "IDLE";
        while (nextToArrive < n && procs.get(nextToArrive).arrivalTime <= time) {
          queue.addLast(procs.get(nextToArrive++));
        }
        continue;
      }

      ProcState chosen = queue.removeFirst();
      if (chosen.startTime == null) chosen.startTime = time;
      if (lastPid != null && !lastPid.equals(chosen.pid) && !"IDLE".equals(lastPid)) {
        contextSwitches++;
      }

      int exec = Math.min(q, chosen.remaining);
      int end = time + exec;
      chosen.remaining -= exec;

      while (nextToArrive < n && procs.get(nextToArrive).arrivalTime <= end) {
        queue.addLast(procs.get(nextToArrive++));
      }

      List<String> rq = new ArrayList<>();
      for (ProcState p : queue) rq.add(p.pid);

      if (chosen.remaining > 0) {
        queue.addLast(chosen);
      } else {
        chosen.completionTime = end;
        completed++;
      }

      timeline.add(segment(chosen.pid, time, end, rq));
      time = end;
      lastPid = chosen.pid;
    }

    return finalizeResult("Round Robin (q=" + q + ")", procs, timeline, contextSwitches);
  }

  private Map<String, Object> segment(String pid, int start, int end, List<String> rq) {
    Map<String, Object> seg = new LinkedHashMap<>();
    seg.put("pid", pid);
    seg.put("start", start);
    seg.put("end", end);
    seg.put("readyQueue", rq);
    return seg;
  }

  private Map<String, Object> finalizeResult(
      String algorithm, List<ProcState> procs, List<Map<String, Object>> rawTimeline, int contextSwitches) {
    List<Map<String, Object>> timeline = new ArrayList<>();
    for (Map<String, Object> seg : rawTimeline) {
      int start = (int) seg.get("start");
      int end = (int) seg.get("end");
      if (start == end) continue;
      if (!timeline.isEmpty()) {
        Map<String, Object> prev = timeline.get(timeline.size() - 1);
        if (prev.get("pid").equals(seg.get("pid")) && (int) prev.get("end") == start) {
          prev.put("end", end);
          prev.put("readyQueue", seg.get("readyQueue"));
          continue;
        }
      }
      timeline.add(seg);
    }

    double totalTat = 0, totalWt = 0, totalRt = 0;
    List<Map<String, Object>> results = new ArrayList<>();
    for (ProcState p : procs) {
      int tat = p.completionTime - p.arrivalTime;
      int wt = tat - p.burstTime;
      int rt = p.startTime - p.arrivalTime;
      totalTat += tat;
      totalWt += wt;
      totalRt += rt;
      Map<String, Object> row = new LinkedHashMap<>();
      row.put("pid", p.pid);
      row.put("arrivalTime", p.arrivalTime);
      row.put("burstTime", p.burstTime);
      row.put("priority", p.priority);
      row.put("startTime", p.startTime);
      row.put("completionTime", p.completionTime);
      row.put("turnaroundTime", tat);
      row.put("waitingTime", wt);
      row.put("responseTime", rt);
      results.add(row);
    }

    int totalTime = timeline.isEmpty() ? 0 : (int) timeline.get(timeline.size() - 1).get("end");
    int idleTime = timeline.stream()
        .filter(s -> "IDLE".equals(s.get("pid")))
        .mapToInt(s -> (int) s.get("end") - (int) s.get("start"))
        .sum();
    int busyTime = totalTime - idleTime;
    int n = results.size();

    Map<String, Object> metrics = new LinkedHashMap<>();
    metrics.put("avgTurnaroundTime", n > 0 ? totalTat / n : 0.0);
    metrics.put("avgWaitingTime", n > 0 ? totalWt / n : 0.0);
    metrics.put("avgResponseTime", n > 0 ? totalRt / n : 0.0);
    metrics.put("cpuUtilization", totalTime > 0 ? (busyTime * 100.0) / totalTime : 0.0);
    metrics.put("throughput", totalTime > 0 ? (double) n / totalTime : 0.0);
    metrics.put("totalTime", totalTime);
    metrics.put("idleTime", idleTime);
    metrics.put("contextSwitches", contextSwitches);

    Map<String, Object> out = new LinkedHashMap<>();
    out.put("algorithm", algorithm);
    out.put("timeline", timeline);
    out.put("processes", results);
    out.put("metrics", metrics);
    return out;
  }
}
