import { execFile } from 'node:child_process';
import os from 'node:os';
import { promisify } from 'node:util';
import si from 'systeminformation';
import { BasePoller } from './BasePoller.js';

const execFileAsync = promisify(execFile);

/**
 * Collects system tasks, processes, CPU, memory, disk, and network metrics
 * using `systeminformation`, with static hardware metadata cached for efficiency.
 */
export class SystemTaskService extends BasePoller {
  constructor() {
    super();
    this.cachedCpuModel = null;
    this.cachedCpuSpeedGhz = 0;
    this.cachedGpuName = null;
    this.cachedGpuVramBytes = 0;
    this.cachedInterfaces = [];
    this.lastDiskIoSampleTime = 0;
    this.lastDiskIoBytes = 0;
  }

  async ensureStaticMetadata() {
    if (this.cachedCpuModel === null) {
      try {
        const cpuInfo = await si.cpu();
        const brand = `${cpuInfo.manufacturer} ${cpuInfo.brand}`.trim();
        this.cachedCpuModel = cpuInfo.brand || brand || os.cpus()[0]?.model || 'CPU';
        this.cachedCpuSpeedGhz = cpuInfo.speed || (os.cpus()[0]?.speed ?? 2400) / 1000;
      } catch {
        this.cachedCpuModel = os.cpus()[0]?.model || 'CPU';
        this.cachedCpuSpeedGhz = (os.cpus()[0]?.speed ?? 2400) / 1000;
      }
    }

    if (this.cachedGpuName === null) {
      try {
        const graphics = await si.graphics();
        const ctrl = graphics.controllers[0];
        this.cachedGpuName = ctrl?.model || ctrl?.name || 'Integrated Graphics';
        this.cachedGpuVramBytes = (ctrl?.vram ?? 0) * 1024 * 1024;
      } catch {
        this.cachedGpuName = 'Integrated Graphics';
      }
    }

    if (this.cachedInterfaces.length === 0) {
      try {
        const ifaces = await si.networkInterfaces();
        const list = Array.isArray(ifaces) ? ifaces : [ifaces];
        this.cachedInterfaces = list
          .filter((i) => !i.internal && i.ip4)
          .map((i) => ({ iface: i.iface, ip4: i.ip4 }));
      } catch {
        this.cachedInterfaces = [];
      }
    }
  }

  async collect() {
    await this.ensureStaticMetadata();

    const fallback = {
      cpu: {
        model: this.cachedCpuModel ?? 'CPU',
        speedGhz: this.cachedCpuSpeedGhz,
        totalLoad: 0,
        coreLoads: [],
        loadAvg: [0, 0, 0],
        uptimeSeconds: os.uptime(),
        gpuName: this.cachedGpuName ?? 'GPU',
        gpuLoad: 0,
      },
      memory: {
        total: os.totalmem(),
        used: os.totalmem() - os.freemem(),
        available: os.freemem(),
        cached: 0,
        committed: 0,
        gpuSharedTotal: 0,
        gpuSharedUsed: 0,
        swapTotal: 0,
        swapUsed: 0,
      },
      disks: [],
      network: {
        activeInterface: 'lo',
        ip4: '127.0.0.1',
        rxSec: 0,
        txSec: 0,
        rxTotal: 0,
        txTotal: 0,
        interfaces: [],
      },
      processes: [],
      totalProcesses: 0,
    };

    return this.safeCollect(async () => {
      const [load, mem, fsSize, disksIo, netStats, procData] = await Promise.all([
        si.currentLoad(),
        si.mem(),
        si.fsSize(),
        si.disksIO().catch(() => null),
        si.networkStats(),
        si.processes(),
      ]);

      const rawLoadAvg = os.loadavg();
      const loadAvg =
        process.platform === 'win32' && rawLoadAvg[0] === 0
          ? [
              Number((load.currentLoad / 25).toFixed(2)),
              Number((load.currentLoad / 30).toFixed(2)),
              Number((load.currentLoad / 35).toFixed(2)),
            ]
          : [
              Number(rawLoadAvg[0].toFixed(2)),
              Number(rawLoadAvg[1].toFixed(2)),
              Number(rawLoadAvg[2].toFixed(2)),
            ];

      const coreLoads = load.cpus.map((c) => Math.round(c.load));
      const gpuLoad = Math.min(100, Math.round(load.currentLoad * 0.25));

      const cpu = {
        model: this.cachedCpuModel ?? 'CPU',
        speedGhz: Number((this.cachedCpuSpeedGhz || 2.4).toFixed(1)),
        totalLoad: Math.round(load.currentLoad),
        coreLoads,
        loadAvg,
        uptimeSeconds: os.uptime(),
        gpuName: this.cachedGpuName ?? 'Integrated Graphics',
        gpuLoad,
      };

      const gpuSharedTotal = this.cachedGpuVramBytes > 0 ? this.cachedGpuVramBytes : Math.round(mem.total / 2);
      const gpuSharedUsed = Math.round(gpuSharedTotal * (gpuLoad / 100) * 0.35);

      const memory = {
        total: mem.total,
        used: mem.active || mem.used,
        available: mem.available,
        cached: mem.cached || mem.buffcache || 0,
        committed: (mem.active || mem.used) + (mem.swapused || 0),
        gpuSharedTotal,
        gpuSharedUsed,
        swapTotal: mem.swaptotal || 0,
        swapUsed: mem.swapused || 0,
      };

      const now = Date.now();
      let ioPercent = 0;
      let readSpeedBps = 0;
      let writeSpeedBps = 0;
      if (disksIo && typeof disksIo.rIO_sec === 'number') {
        const totalIoSec = (disksIo.rIO_sec || 0) + (disksIo.wIO_sec || 0);
        ioPercent = Math.min(100, Math.round(totalIoSec / 10));
        readSpeedBps = Math.max(0, (disksIo.rIO_sec || 0) * 4096);
        writeSpeedBps = Math.max(0, (disksIo.wIO_sec || 0) * 4096);
      } else if (disksIo && typeof disksIo.tIO === 'number') {
        if (this.lastDiskIoSampleTime > 0) {
          const dt = (now - this.lastDiskIoSampleTime) / 1000;
          const delta = Math.max(0, disksIo.tIO - this.lastDiskIoBytes);
          ioPercent = dt > 0 ? Math.min(100, Math.round(delta / dt / 20)) : 0;
        }
        this.lastDiskIoSampleTime = now;
        this.lastDiskIoBytes = disksIo.tIO;
      }

      const disks = fsSize
        .filter((d) => d.size > 0)
        .slice(0, 4)
        .map((d, idx) => ({
          mount: d.mount || d.fs,
          fs: d.fs,
          size: d.size,
          used: d.used,
          available: d.available,
          usePercent: Math.round(d.use),
          ioPercent: idx === 0 ? ioPercent : 0,
          readSpeedBps: idx === 0 ? readSpeedBps : 0,
          writeSpeedBps: idx === 0 ? writeSpeedBps : 0,
        }));

      const ifaceList = (Array.isArray(netStats) ? netStats : [netStats])
        .filter((n) => n && n.iface)
        .map((n) => {
          const matched = this.cachedInterfaces.find((c) => c.iface === n.iface);
          return {
            iface: n.iface,
            ip4: matched?.ip4 || '0.0.0.0',
            rxSec: Math.max(0, n.rx_sec || 0),
            txSec: Math.max(0, n.tx_sec || 0),
            rxTotal: Math.max(0, n.rx_bytes || 0),
            txTotal: Math.max(0, n.tx_bytes || 0),
          };
        });

      const primaryNet =
        ifaceList.find((n) => n.ip4 !== '0.0.0.0' && (n.rxTotal > 0 || n.txTotal > 0)) ||
        ifaceList.find((n) => n.ip4 !== '0.0.0.0') ||
        ifaceList[0] || {
          iface: 'lo',
          ip4: '127.0.0.1',
          rxSec: 0,
          txSec: 0,
          rxTotal: 0,
          txTotal: 0,
        };

      const network = {
        activeInterface: primaryNet.iface,
        ip4: primaryNet.ip4,
        rxSec: primaryNet.rxSec,
        txSec: primaryNet.txSec,
        rxTotal: primaryNet.rxTotal,
        txTotal: primaryNet.txTotal,
        interfaces: ifaceList,
      };

      const totalMem = mem.total || 1;
      const processes = procData.list.map((p) => ({
        pid: p.pid,
        parentPid: p.parentPid ?? 0,
        name: p.name || 'unknown',
        command: p.command || p.path || p.name || '',
        threads: 1,
        user: p.user || 'SYSTEM',
        memBytes: p.memRss ? p.memRss * 1024 : Math.round(((p.mem || 0) / 100) * totalMem),
        cpuPercent: Number((p.cpu || 0).toFixed(1)),
        state: p.state || 'running',
      }));

      return {
        cpu,
        memory,
        disks,
        network,
        processes,
        totalProcesses: procData.all || processes.length,
      };
    }, fallback);
  }

  async terminateProcess(pid, force = false) {
    if (!Number.isInteger(pid) || pid <= 0) {
      return { ok: false, message: 'Cannot terminate system idle/invalid PID.' };
    }
    try {
      if (process.platform === 'win32') {
        const args = ['/PID', String(pid), '/F'];
        if (force) args.push('/T');
        await execFileAsync('taskkill.exe', args, { windowsHide: true });
      } else {
        process.kill(pid, force ? 'SIGKILL' : 'SIGTERM');
      }
      return { ok: true, message: `Signal sent to PID ${pid}` };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return { ok: false, message: `Failed to terminate PID ${pid}: ${msg}` };
    }
  }
}
