import { RingBuffer } from '../utils/RingBuffer.js';
import { SensorService } from './SensorService.js';
import { SystemTaskService } from './SystemTaskService.js';

/**
 * Facade coordinating SystemTaskService, SensorService, and RingBuffer histories.
 * Also handles efficient process filtering, sorting, and tree-hierarchy construction.
 */
export class SystemMonitorFacade {
  constructor(
    taskService = new SystemTaskService(),
    sensorService = new SensorService()
  ) {
    this.taskService = taskService;
    this.sensorService = sensorService;
    this.cpuHistory = new RingBuffer(240);
    this.gpuHistory = new RingBuffer(240);
    this.netRxHistory = new RingBuffer(240);
    this.netTxHistory = new RingBuffer(240);
    this.refreshIntervalMs = 1500;
    this.selectedNetIndex = 0;
  }

  getRefreshIntervalMs() {
    return this.refreshIntervalMs;
  }

  adjustRefreshInterval(deltaMs) {
    this.refreshIntervalMs = Math.max(500, Math.min(10000, this.refreshIntervalMs + deltaMs));
    return this.refreshIntervalMs;
  }

  setSelectedNetIndex(index) {
    this.selectedNetIndex = index;
  }

  getSelectedNetIndex() {
    return this.selectedNetIndex;
  }

  async poll() {
    const taskBundle = await this.taskService.collect();
    this.sensorService.setCpuLoadHint(taskBundle.cpu.totalLoad);
    const sensors = await this.sensorService.collect();

    const interfaces = taskBundle.network.interfaces;
    const activeNet =
      interfaces.length > 0
        ? interfaces[((this.selectedNetIndex % interfaces.length) + interfaces.length) % interfaces.length]
        : null;

    const network = activeNet
      ? {
          ...taskBundle.network,
          activeInterface: activeNet.iface,
          ip4: activeNet.ip4,
          rxSec: activeNet.rxSec,
          txSec: activeNet.txSec,
          rxTotal: activeNet.rxTotal,
          txTotal: activeNet.txTotal,
        }
      : taskBundle.network;

    this.cpuHistory.push(taskBundle.cpu.totalLoad);
    this.gpuHistory.push(taskBundle.cpu.gpuLoad);
    this.netRxHistory.push(network.rxSec);
    this.netTxHistory.push(network.txSec);

    return {
      timestamp: new Date(),
      cpu: taskBundle.cpu,
      sensors,
      memory: taskBundle.memory,
      disks: taskBundle.disks,
      network,
      processes: taskBundle.processes,
      totalProcesses: taskBundle.totalProcesses,
    };
  }

  async terminateProcess(pid, force = false) {
    return this.taskService.terminateProcess(pid, force);
  }

  filterAndSortProcesses(processes, options, coreCount) {
    const q = options.query.trim().toLowerCase();

    let list = processes.filter((p) => {
      if (options.servicesOnly) {
        const userLower = p.user.toLowerCase();
        const isService =
          userLower === 'system' ||
          userLower.includes('service') ||
          userLower === 'root' ||
          p.name.toLowerCase().includes('svchost');
        if (!isService) return false;
      }
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.command.toLowerCase().includes(q) ||
        String(p.pid).includes(q) ||
        p.user.toLowerCase().includes(q)
      );
    });

    if (options.perCore && coreCount > 1) {
      list = list.map((p) => ({
        ...p,
        cpuPercent: Number((p.cpuPercent / coreCount).toFixed(1)),
      }));
    }

    const dir = options.reverse ? -1 : 1;
    list.sort((a, b) => {
      switch (options.sortBy) {
        case 'mem':
          return (b.memBytes - a.memBytes) * dir;
        case 'pid':
          return (a.pid - b.pid) * dir;
        case 'program':
          return a.name.localeCompare(b.name) * dir;
        case 'threads':
          return (b.threads - a.threads) * dir;
        case 'cpu':
        default:
          if (b.cpuPercent !== a.cpuPercent) {
            return (b.cpuPercent - a.cpuPercent) * dir;
          }
          return (b.memBytes - a.memBytes) * dir;
      }
    });

    if (options.treeView) {
      return this.buildProcessTree(list);
    }

    return list;
  }

  buildProcessTree(processes) {
    const byPid = new Map();
    const children = new Map();

    for (const p of processes) {
      byPid.set(p.pid, p);
      const arr = children.get(p.parentPid) ?? [];
      arr.push(p);
      children.set(p.parentPid, arr);
    }

    const roots = processes.filter((p) => !byPid.has(p.parentPid) || p.parentPid === p.pid);
    const result = [];
    const visited = new Set();

    const dfs = (node, depth) => {
      if (visited.has(node.pid)) return;
      visited.add(node.pid);
      result.push({ ...node, depth });
      const kids = children.get(node.pid) ?? [];
      for (const kid of kids) {
        dfs(kid, Math.min(depth + 1, 6));
      }
    };

    for (const root of roots) {
      dfs(root, 0);
    }

    return result;
  }
}
