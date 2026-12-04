/**
 * Formatting and terminal graph rendering utilities matching btop visual style.
 */
export class Formatters {
  static BRAILLE_BASE = 0x2800;
  static LEFT_DOTS = [0x40, 0x04, 0x02, 0x01];
  static RIGHT_DOTS = [0x80, 0x20, 0x10, 0x08];

  static formatBytes(bytes, decimals = 2) {
    if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
    const k = 1024;
    const units = ['B', 'KiB', 'MiB', 'GiB', 'TiB'];
    const i = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), units.length - 1);
    const val = bytes / Math.pow(k, i);
    const d = val >= 100 ? 0 : val >= 10 ? 1 : decimals;
    return `${val.toFixed(d)} ${units[i]}`;
  }

  static formatCompactMem(bytes) {
    if (!Number.isFinite(bytes) || bytes <= 0) return '0B';
    const k = 1024;
    const units = ['B', 'K', 'M', 'G', 'T'];
    const i = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), units.length - 1);
    const val = bytes / Math.pow(k, i);
    return `${val >= 100 ? Math.round(val) : val.toFixed(0)}${units[i]}`;
  }

  static formatRate(bytesPerSec) {
    if (!Number.isFinite(bytesPerSec) || bytesPerSec <= 0) return '0 Byte/s';
    if (bytesPerSec < 1024) return `${Math.round(bytesPerSec)} Byte/s`;
    const k = 1024;
    const units = ['Byte/s', 'KiB/s', 'MiB/s', 'GiB/s'];
    const i = Math.min(Math.floor(Math.log(bytesPerSec) / Math.log(k)), units.length - 1);
    const val = bytesPerSec / Math.pow(k, i);
    return `${val.toFixed(val >= 100 ? 0 : 1)} ${units[i]}`;
  }

  static formatBitsRate(bytesPerSec) {
    const bits = Math.max(0, bytesPerSec * 8);
    if (bits < 1000) return `${Math.round(bits)} bitps`;
    const units = ['bitps', 'Kbps', 'Mbps', 'Gbps'];
    const i = Math.min(Math.floor(Math.log(bits) / Math.log(1000)), units.length - 1);
    const val = bits / Math.pow(1000, i);
    return `${val.toFixed(val >= 100 ? 0 : 1)} ${units[i]}`;
  }

  static formatUptime(seconds) {
    const s = Math.max(0, Math.floor(seconds));
    const hrs = Math.floor(s / 3600);
    const mins = Math.floor((s % 3600) / 60);
    const secs = s % 60;
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  }

  static formatTime(date) {
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
  }

  static clamp(val, min = 0, max = 100) {
    return Math.max(min, Math.min(max, val));
  }

  static makeBar(percent, width) {
    const safeWidth = Math.max(1, width);
    const clamped = Formatters.clamp(percent, 0, 100);
    const filledCount = Math.round((clamped / 100) * safeWidth);
    const emptyCount = Math.max(0, safeWidth - filledCount);
    return {
      filled: '■'.repeat(filledCount),
      empty: '░'.repeat(emptyCount),
    };
  }

  static renderBrailleGraph(values, width, height, maxVal = 100, invert = false) {
    const w = Math.max(1, width);
    const h = Math.max(1, height);
    const needed = w * 2;
    const series =
      values.length >= needed
        ? values.slice(values.length - needed)
        : [...new Array(needed - values.length).fill(0), ...values];

    const totalVerticalDots = h * 4;
    const rows = [];

    for (let row = 0; row < h; row++) {
      let line = '';
      const rowBottomDot = invert ? row * 4 : (h - 1 - row) * 4;

      for (let col = 0; col < w; col++) {
        const leftVal = Formatters.clamp(series[col * 2] ?? 0, 0, maxVal);
        const rightVal = Formatters.clamp(series[col * 2 + 1] ?? 0, 0, maxVal);

        const leftDots = Math.round((leftVal / (maxVal || 1)) * totalVerticalDots);
        const rightDots = Math.round((rightVal / (maxVal || 1)) * totalVerticalDots);

        let code = Formatters.BRAILLE_BASE;

        for (let d = 0; d < 4; d++) {
          const dotLevel = invert ? rowBottomDot + (3 - d) : rowBottomDot + d;
          if (leftDots > dotLevel) {
            code |= Formatters.LEFT_DOTS[d];
          }
          if (rightDots > dotLevel) {
            code |= Formatters.RIGHT_DOTS[d];
          }
        }
        line += String.fromCharCode(code);
      }
      rows.push(line);
    }

    return rows;
  }

  static getLoadColor(percent) {
    if (percent >= 80) return '#ff4d4f';
    if (percent >= 55) return '#fadb14';
    if (percent >= 30) return '#a0d911';
    return '#52c41a';
  }

  static getTempColor(tempC) {
    if (tempC === null) return '#8c8c8c';
    if (tempC >= 80) return '#ff4d4f';
    if (tempC >= 65) return '#fa8c16';
    if (tempC >= 50) return '#fadb14';
    return '#69c0ff';
  }
}
