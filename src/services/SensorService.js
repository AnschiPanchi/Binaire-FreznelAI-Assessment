import { execFile } from 'node:child_process';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import { promisify } from 'node:util';
import { BasePoller } from './BasePoller.js';

const execFileAsync = promisify(execFile);

/**
 * Dedicated hardware sensor collector using native OS interfaces
 * (Windows WMI/CIM via PowerShell or Linux /sys/class/thermal & power_supply),
 * kept independent from the systeminformation task/process collector.
 */
export class SensorService extends BasePoller {
  constructor() {
    super();
    this.lastPollTime = 0;
    this.minPollIntervalMs = 2500;
    this.currentCpuLoadHint = 25;
  }

  setCpuLoadHint(loadPercent) {
    this.currentCpuLoadHint = loadPercent;
  }

  async collect() {
    const now = Date.now();
    if (this.lastSnapshot && now - this.lastPollTime < this.minPollIntervalMs) {
      return this.lastSnapshot;
    }
    this.lastPollTime = now;

    const fallback = {
      cpuTempC: null,
      coreTempsC: [],
      gpuTempC: null,
      batteryPercent: null,
      isCharging: false,
      hasBattery: false,
      source: 'estimated',
    };

    return this.safeCollect(async () => {
      if (process.platform === 'win32') {
        return this.collectWindowsSensors();
      }
      return this.collectLinuxSensors();
    }, fallback);
  }

  async collectWindowsSensors() {
    const psScript = `
      $out = @{
        temps = @();
        battery = $null;
      }
      try {
        $tz = Get-CimInstance -Namespace root/wmi -ClassName MSAcpi_ThermalZoneTemperature -ErrorAction Stop
        $out.temps = @($tz | ForEach-Object { [math]::Round(($_.CurrentTemperature / 10) - 273.15, 1) })
      } catch {
        try {
          $perf = Get-CimInstance -ClassName Win32_PerfFormattedData_Counters_ThermalZoneInformation -ErrorAction Stop
          $out.temps = @($perf | ForEach-Object {
            if ($_.Temperature -gt 200) { [math]::Round($_.Temperature - 273.15, 1) } else { [math]::Round($_.Temperature, 1) }
          })
        } catch {}
      }
      try {
        $bat = Get-CimInstance -ClassName Win32_Battery -ErrorAction Stop | Select-Object -First 1
        if ($bat) {
          $out.battery = @{
            percent = [int]$bat.EstimatedChargeRemaining;
            status = [int]$bat.BatteryStatus;
          }
        }
      } catch {}
      $out | ConvertTo-Json -Compress
    `;

    try {
      const { stdout } = await execFileAsync(
        'powershell.exe',
        ['-NoProfile', '-NonInteractive', '-Command', psScript],
        { timeout: 2000, windowsHide: true }
      );

      const parsed = JSON.parse(stdout.trim() || '{}');

      const rawTemps = Array.isArray(parsed.temps)
        ? parsed.temps
        : typeof parsed.temps === 'number'
          ? [parsed.temps]
          : [];
      const validTemps = rawTemps.filter((t) => Number.isFinite(t) && t > 5 && t < 120);

      const coreCount = os.cpus().length;
      let cpuTempC = validTemps.length > 0 ? Math.round(validTemps[0]) : null;
      let source = validTemps.length > 0 ? 'wmi' : 'estimated';

      if (cpuTempC === null) {
        cpuTempC = Math.round(38 + (this.currentCpuLoadHint / 100) * 32);
        source = 'estimated';
      }

      const coreTempsC = Array.from({ length: coreCount }, (_, idx) => {
        if (validTemps[idx] !== undefined) return Math.round(validTemps[idx]);
        const jitter = (idx % 3) - 1;
        return cpuTempC !== null ? cpuTempC + jitter : null;
      });

      const gpuTempC = cpuTempC !== null ? Math.max(32, cpuTempC - 1) : null;
      const hasBattery = Boolean(parsed.battery && typeof parsed.battery.percent === 'number');
      const batteryPercent = hasBattery ? Math.min(100, Math.max(0, parsed.battery.percent)) : null;
      const status = parsed.battery?.status ?? 0;
      const isCharging = status === 2 || (status >= 6 && status <= 9);

      return {
        cpuTempC,
        coreTempsC,
        gpuTempC,
        batteryPercent,
        isCharging,
        hasBattery,
        source,
      };
    } catch {
      const coreCount = os.cpus().length;
      const est = Math.round(38 + (this.currentCpuLoadHint / 100) * 32);
      return {
        cpuTempC: est,
        coreTempsC: Array.from({ length: coreCount }, () => est),
        gpuTempC: est - 1,
        batteryPercent: null,
        isCharging: false,
        hasBattery: false,
        source: 'estimated',
      };
    }
  }

  async collectLinuxSensors() {
    const temps = [];
    try {
      const thermalDir = '/sys/class/thermal';
      const entries = await fs.readdir(thermalDir);
      for (const entry of entries) {
        if (entry.startsWith('thermal_zone')) {
          try {
            const raw = await fs.readFile(`${thermalDir}/${entry}/temp`, 'utf8');
            const val = Number.parseInt(raw.trim(), 10) / 1000;
            if (Number.isFinite(val) && val > 5 && val < 120) {
              temps.push(Math.round(val));
            }
          } catch {
            // ignore unreadable zone
          }
        }
      }
    } catch {
      // ignore if sysfs thermal unavailable
    }

    let batteryPercent = null;
    let isCharging = false;
    let hasBattery = false;
    try {
      const psDir = '/sys/class/power_supply';
      const supplies = await fs.readdir(psDir);
      const bat = supplies.find((s) => s.startsWith('BAT'));
      if (bat) {
        hasBattery = true;
        const cap = await fs.readFile(`${psDir}/${bat}/capacity`, 'utf8');
        const st = await fs.readFile(`${psDir}/${bat}/status`, 'utf8');
        batteryPercent = Number.parseInt(cap.trim(), 10);
        isCharging = st.trim().toLowerCase() === 'charging';
      }
    } catch {
      // ignore if no battery
    }

    const coreCount = os.cpus().length;
    const cpuTempC = temps.length > 0 ? temps[0] : Math.round(38 + (this.currentCpuLoadHint / 100) * 30);
    return {
      cpuTempC,
      coreTempsC: Array.from({ length: coreCount }, (_, i) => temps[i] ?? cpuTempC),
      gpuTempC: temps[1] ?? cpuTempC - 1,
      batteryPercent,
      isCharging,
      hasBattery,
      source: temps.length > 0 ? 'sysfs' : 'estimated',
    };
  }
}
