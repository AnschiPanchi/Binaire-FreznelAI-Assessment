import React from 'react';
import { Box, Text } from 'ink';
import { Formatters } from '../utils/Formatters.js';

export const CpuPanel = ({
  cpu,
  sensors,
  cpuHistory,
  gpuHistory,
  timestamp,
  refreshIntervalMs,
  presetName,
  width,
  height,
}) => {
  const innerWidth = Math.max(20, width - 2);
  const statsWidth = Math.min(34, Math.max(24, Math.floor(innerWidth * 0.28)));
  const graphWidth = Math.max(10, innerWidth - statsWidth - 1);
  const bodyHeight = Math.max(7, height - 2);

  const cpuGraphRows = Math.max(3, Math.floor((bodyHeight - 2) * 0.65));
  const gpuGraphRows = Math.max(2, bodyHeight - 2 - cpuGraphRows);

  const cpuRows = Formatters.renderBrailleGraph(cpuHistory, graphWidth, cpuGraphRows, 100, false);
  const gpuRows = Formatters.renderBrailleGraph(gpuHistory, graphWidth, gpuGraphRows, 100, true);

  const timeStr = Formatters.formatTime(timestamp);
  const batText =
    sensors.hasBattery && sensors.batteryPercent !== null
      ? `BAT${sensors.isCharging ? '▲' : '▼'} ${sensors.batteryPercent}%`
      : 'AC 100%';

  const leftHeader = `─[1 cpu]─[menu]─[${presetName}]`;
  const midHeader = `[${timeStr}]`;
  const rightHeader = `[${batText}]─[${refreshIntervalMs}ms + -]─`;
  const totalFixed = leftHeader.length + midHeader.length + rightHeader.length;
  const remaining = Math.max(2, innerWidth - totalFixed);
  const leftPad = Math.max(1, Math.floor(remaining / 2));
  const rightPad = Math.max(1, remaining - leftPad);

  const maxCoreRows = Math.max(2, bodyHeight - 5);
  const visibleCores = cpu.coreLoads.slice(0, maxCoreRows);
  const barWidth = Math.max(4, statsWidth - 18);

  const cpuBar = Formatters.makeBar(cpu.totalLoad, barWidth);
  const gpuBar = Formatters.makeBar(cpu.gpuLoad, barWidth);

  const dividerLabel = 'cpu ▲▼ gpu';
  const divLeft = Math.max(1, Math.floor((graphWidth - dividerLabel.length) / 2));
  const divRight = Math.max(1, graphWidth - dividerLabel.length - divLeft);

  return (
    <Box flexDirection="column" width={width} height={height}>
      <Box width={width}>
        <Text color="#5c6b57">┌</Text>
        <Text color="#5c6b57">─[</Text>
        <Text bold color="#a6e22e">1</Text>
        <Text bold color="#ffffff"> cpu</Text>
        <Text color="#5c6b57">]─[</Text>
        <Text color="#fadb14">m</Text>
        <Text color="#d9d9d9">enu</Text>
        <Text color="#5c6b57">]─[</Text>
        <Text color="#d9d9d9">{presetName}</Text>
        <Text color="#5c6b57">]</Text>
        <Text color="#5c6b57">{'─'.repeat(leftPad)}</Text>
        <Text color="#5c6b57">[</Text>
        <Text bold color="#ffffff">{timeStr}</Text>
        <Text color="#5c6b57">]</Text>
        <Text color="#5c6b57">{'─'.repeat(rightPad)}</Text>
        <Text color="#5c6b57">[</Text>
        <Text bold color="#52c41a">{batText}</Text>
        <Text color="#5c6b57">]─[</Text>
        <Text color="#d9d9d9">{refreshIntervalMs}ms </Text>
        <Text color="#fadb14">+ -</Text>
        <Text color="#5c6b57">]─┐</Text>
      </Box>

      <Box width={width} height={bodyHeight}>
        <Text color="#5c6b57">│</Text>

        <Box flexDirection="column" width={graphWidth} height={bodyHeight}>
          {cpuRows.map((line, i) => {
            const color = i === 0 ? '#ff7875' : i === 1 ? '#fadb14' : '#73d13d';
            return (
              <Text key={`cpu-g-${i}`} color={color}>
                {line}
              </Text>
            );
          })}

          <Box width={graphWidth}>
            <Text color="#434343">{'─'.repeat(divLeft)}</Text>
            <Text color="#a6e22e">cpu </Text>
            <Text color="#73d13d">▲</Text>
            <Text color="#69c0ff">▼</Text>
            <Text color="#69c0ff"> gpu</Text>
            <Text color="#434343">{'─'.repeat(divRight)}</Text>
          </Box>

          {gpuRows.map((line, i) => (
            <Text key={`gpu-g-${i}`} color={i === 0 ? '#73d13d' : '#69c0ff'}>
              {line}
            </Text>
          ))}

          <Box width={graphWidth} justifyContent="space-between">
            <Text color="#595959">up {Formatters.formatUptime(cpu.uptimeSeconds)}</Text>
            <Text color="#595959">
              {sensors.source === 'estimated' ? 'thermal: est' : `thermal: ${sensors.source}`}
            </Text>
          </Box>
        </Box>

        <Box
          flexDirection="column"
          width={statsWidth}
          height={bodyHeight}
          borderStyle="single"
          borderColor="#434343"
          paddingX={1}
        >
          <Box justifyContent="space-between">
            <Text bold color="#ffffff">
              {cpu.model.slice(0, Math.max(8, statsWidth - 12))}
            </Text>
            <Text color="#69c0ff">{cpu.speedGhz.toFixed(1)} GHz</Text>
          </Box>

          <Box justifyContent="space-between">
            <Text bold color="#ffffff">CPU</Text>
            <Text color={Formatters.getLoadColor(cpu.totalLoad)}>
              {String(cpu.totalLoad).padStart(3)}%
            </Text>
            <Text>
              <Text color={Formatters.getLoadColor(cpu.totalLoad)}>{cpuBar.filled}</Text>
              <Text color="#434343">{cpuBar.empty}</Text>
            </Text>
            <Text color={Formatters.getTempColor(sensors.cpuTempC)}>
              {sensors.cpuTempC !== null ? `${sensors.cpuTempC}°C` : '--°C'}
            </Text>
          </Box>

          {visibleCores.map((load, idx) => {
            const cBar = Formatters.makeBar(load, barWidth);
            const cTemp = sensors.coreTempsC[idx] ?? sensors.cpuTempC;
            return (
              <Box key={`core-${idx}`} justifyContent="space-between">
                <Text color="#bfbfbf">{`C${idx}`.padEnd(3)}</Text>
                <Text color={Formatters.getLoadColor(load)}>{String(load).padStart(3)}%</Text>
                <Text>
                  <Text color={Formatters.getLoadColor(load)}>{cBar.filled}</Text>
                  <Text color="#434343">{cBar.empty}</Text>
                </Text>
                <Text color={Formatters.getTempColor(cTemp)}>
                  {cTemp !== null ? `${cTemp}°C` : '--°C'}
                </Text>
              </Box>
            );
          })}

          <Box justifyContent="space-between">
            <Text color="#8c8c8c">Load AVG:</Text>
            <Text color="#d9d9d9">
              {cpu.loadAvg.map((v) => v.toFixed(2)).join('  ')}
            </Text>
          </Box>

          <Box justifyContent="space-between">
            <Text bold color="#ffffff">GPU</Text>
            <Text color={Formatters.getLoadColor(cpu.gpuLoad)}>
              {String(cpu.gpuLoad).padStart(3)}%
            </Text>
            <Text>
              <Text color="#69c0ff">{gpuBar.filled}</Text>
              <Text color="#434343">{gpuBar.empty}</Text>
            </Text>
            <Text color={Formatters.getTempColor(sensors.gpuTempC)}>
              {sensors.gpuTempC !== null ? `${sensors.gpuTempC}°C` : '--°C'}
            </Text>
          </Box>

          <Text color="#8c8c8c" wrap="truncate">
            {cpu.gpuName.slice(0, statsWidth - 4)}
          </Text>
        </Box>

        <Text color="#5c6b57">│</Text>
      </Box>

      <Box width={width}>
        <Text color="#5c6b57">└{'─'.repeat(innerWidth)}┘</Text>
      </Box>
    </Box>
  );
};
