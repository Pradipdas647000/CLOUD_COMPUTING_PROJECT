/**
 * VM Resource Allocation Engine
 * Simulates placing workloads onto VirtualBox & AWS EC2 host configurations.
 */

export const HOST_PRESETS = {
  "vbox-2-2048": {
    label: "VirtualBox Local VM",
    hypervisor: "Type-2 (VirtualBox)",
    totalCpu: 2,
    totalRam: 2048,
  },
  "ec2-t2-micro": {
    label: "AWS EC2 t2.micro",
    hypervisor: "Xen / Burstable",
    totalCpu: 1,
    totalRam: 1024,
  },
  "ec2-t3-small": {
    label: "AWS EC2 t3.small",
    hypervisor: "AWS Nitro (Type-1)",
    totalCpu: 2,
    totalRam: 2048,
  },
  "ec2-c5-large": {
    label: "AWS EC2 c5.large",
    hypervisor: "AWS Nitro (Compute)",
    totalCpu: 2,
    totalRam: 4096,
  },
  "ec2-m5-xlarge": {
    label: "AWS EC2 m5.xlarge",
    hypervisor: "AWS Nitro (General)",
    totalCpu: 4,
    totalRam: 16384,
  },
};

export function allocateWorkloads(hosts, tasks, policy = "first-fit") {
  const hostStates = hosts.map((h) => ({
    ...h,
    usedCpu: 0,
    usedRam: 0,
    assignedTasks: [],
  }));

  const taskResults = tasks.map((task) => {
    const candidates = hostStates.filter(
      (h) => h.totalCpu - h.usedCpu >= task.cpu && h.totalRam - h.usedRam >= task.ram
    );

    if (candidates.length === 0) {
      return { ...task, assignedHost: null };
    }

    let chosen = candidates[0];
    if (policy === "best-fit") {
      // Minimize normalized remaining slack across CPU & RAM
      candidates.sort((a, b) => {
        const slackA =
          (a.totalCpu - a.usedCpu - task.cpu) / a.totalCpu +
          (a.totalRam - a.usedRam - task.ram) / a.totalRam;
        const slackB =
          (b.totalCpu - b.usedCpu - task.cpu) / b.totalCpu +
          (b.totalRam - b.usedRam - task.ram) / b.totalRam;
        return slackA - slackB;
      });
      chosen = candidates[0];
    } else if (policy === "worst-fit") {
      // Maximize normalized remaining capacity (spread load)
      candidates.sort((a, b) => {
        const freeA =
          (a.totalCpu - a.usedCpu) / a.totalCpu +
          (a.totalRam - a.usedRam) / a.totalRam;
        const freeB =
          (b.totalCpu - b.usedCpu) / b.totalCpu +
          (b.totalRam - b.usedRam) / b.totalRam;
        return freeB - freeA;
      });
      chosen = candidates[0];
    }

    chosen.usedCpu += task.cpu;
    chosen.usedRam += task.ram;
    chosen.assignedTasks.push(task.name);

    return { ...task, assignedHost: chosen.name };
  });

  return { hostStates, taskResults };
}
