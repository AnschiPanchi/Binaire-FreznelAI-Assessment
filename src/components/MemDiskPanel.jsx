import React from 'react';
import { Box, Text } from 'ink';
import { Formatters } from '../utils/Formatters.js';

export const MemDiskPanel = ({ memory, disks, width, height }) => {
  const memWidth = Math.max(22, Math.floor(width * 0.56));
  const diskWidth = Math.max(18, width - memWidth);
  const memInner = Math.max(16, memWidth - 2);
  const diskInner = Math.max(14, diskWidth - 2);

  const memTotal = memory.total || 1;
  const memBarW = Math.max(4, memInner - 17);

  const usedPct = (memory.used / memTotal) * 100;
  const availPct = (memory.available / memTotal) * 100;
  const cachePct = (memory.cached / memTotal) * 100;
  const commiPct = Math.min(100, (memory.committed / memTotal) * 100);

  const gpuSharedTotal = memory.gpuSharedTotal || 1;
  const gpuUsedPct = (memory.gpuSharedUsed / gpuSharedTotal) * 100;
  const swapTotal = memory.swapTotal || 1;
  const swapUsedPct = (memory.swapUsed / swapTotal) * 100;

  const usedBar = Formatters.makeBar(usedPct, memBarW);
  const availBar = Formatters.makeBar(availPct, memBarW);
  const cacheBar = Formatters.makeBar(cachePct, memBarW);
  const commiBar = Formatters.makeBar(commiPct, memBarW);
  const gpuBar = Formatters.makeBar(gpuUsedPct, memBarW);
  const swapBar = Formatters.makeBar(swapUsedPct, memBarW);

  const primaryDisk = disks[0];
  const diskBarW = Math.max(4, diskInner - 18);

  const memHeader = '─[2 mem]';
  const memPad = Math.max(1, memInner - memHeader.length);

  const diskHeaderL = '─[disks]';
  const diskHeaderR = '[io]─';
  const diskPad = Math.max(1, diskInner - diskHeaderL.length - diskHeaderR.length);

  const bodyH = Math.max(6, height - 2);

  return (
    <Box width={width} height={height}>
      <Box flexDirection="column" width={memWidth} height={height}>
        <Box width={memWidth}>
          <Text color="#5b5b7a">┌─[</Text>
          <Text bold color="#a6e22e">2</Text>
          <Text bold color="#ffffff"> mem</Text>
          <Text color="#5b5b7a">]{'─'.repeat(memPad)}┐</Text>
        </Box>

        <Box
          flexDirection="column"
          width={memWidth}
          height={bodyH}
          borderStyle="single"
          borderTop={false}
          borderBottom={false}
          borderColor="#5b5b7a"
          paddingX={1}
        >
          <Box justifyContent="space-between">
            <Text bold color="#ffffff">Total:</Text>
            <Text bold color="#ffffff">{Formatters.formatBytes(memory.total)}</Text>
          </Box>
          <Box justifyContent="space-between">
            <Text color="#bfbfbf">Used</Text>
            <Text>
              <Text color="#ff7875">{usedBar.filled}</Text>
              <Text color="#434343">{usedBar.empty}</Text>
            </Text>
            <Text color="#d9d9d9">{Formatters.formatBytes(memory.used)}</Text>
          </Box>
          <Box justifyContent="space-between">
            <Text color="#bfbfbf">Avail</Text>
            <Text>
              <Text color="#73d13d">{availBar.filled}</Text>
              <Text color="#434343">{availBar.empty}</Text>
            </Text>
            <Text color="#d9d9d9">{Formatters.formatBytes(memory.available)}</Text>
          </Box>
          <Box justifyContent="space-between">
            <Text color="#bfbfbf">Cache</Text>
            <Text>
              <Text color="#69c0ff">{cacheBar.filled}</Text>
              <Text color="#434343">{cacheBar.empty}</Text>
            </Text>
            <Text color="#d9d9d9">{Formatters.formatBytes(memory.cached)}</Text>
          </Box>
          <Box justifyContent="space-between">
            <Text color="#bfbfbf">Commi</Text>
            <Text>
              <Text color="#fadb14">{commiBar.filled}</Text>
              <Text color="#434343">{commiBar.empty}</Text>
            </Text>
            <Text color="#d9d9d9">{Formatters.formatBytes(memory.committed)}</Text>
          </Box>

          {bodyH >= 8 && (
            <>
              <Text color="#434343">{'─'.repeat(Math.max(4, memInner - 2))}</Text>
              <Box justifyContent="space-between">
                <Text color="#8c8c8c">GPU Shared:</Text>
                <Text color="#d9d9d9">{Formatters.formatBytes(memory.gpuSharedTotal)}</Text>
              </Box>
              <Box justifyContent="space-between">
                <Text color="#bfbfbf">Used</Text>
                <Text>
                  <Text color="#69c0ff">{gpuBar.filled}</Text>
                  <Text color="#434343">{gpuBar.empty}</Text>
                </Text>
                <Text color="#d9d9d9">{Formatters.formatBytes(memory.gpuSharedUsed)}</Text>
              </Box>
            </>
          )}

          {bodyH >= 10 && (
            <>
              <Box justifyContent="space-between">
                <Text color="#8c8c8c">Page+Virt:</Text>
                <Text color="#d9d9d9">{Formatters.formatBytes(memory.swapTotal)}</Text>
              </Box>
              <Box justifyContent="space-between">
                <Text color="#bfbfbf">Used</Text>
                <Text>
                  <Text color="#b37feb">{swapBar.filled}</Text>
                  <Text color="#434343">{swapBar.empty}</Text>
                </Text>
                <Text color="#d9d9d9">{Formatters.formatBytes(memory.swapUsed)}</Text>
              </Box>
            </>
          )}
        </Box>

        <Box width={memWidth}>
          <Text color="#5b5b7a">└{'─'.repeat(memInner)}┘</Text>
        </Box>
      </Box>

      <Box flexDirection="column" width={diskWidth} height={height}>
        <Box width={diskWidth}>
          <Text color="#5b5b7a">┌─[</Text>
          <Text bold color="#ffffff">disks</Text>
          <Text color="#5b5b7a">]{'─'.repeat(diskPad)}[</Text>
          <Text color="#d9d9d9">io</Text>
          <Text color="#5b5b7a">]─┐</Text>
        </Box>

        <Box
          flexDirection="column"
          width={diskWidth}
          height={bodyH}
          borderStyle="single"
          borderTop={false}
          borderBottom={false}
          borderColor="#5b5b7a"
          paddingX={1}
        >
          {primaryDisk ? (
            <>
              <Box justifyContent="space-between">
                <Text bold color="#ffffff">{primaryDisk.mount}</Text>
                <Text color="#69c0ff">
                  ▼▲{Formatters.formatCompactMem(primaryDisk.readSpeedBps + primaryDisk.writeSpeedBps)}
                </Text>
                <Text color="#d9d9d9">{Formatters.formatBytes(primaryDisk.size, 0)}</Text>
              </Box>
              <Box justifyContent="space-between">
                <Text color="#bfbfbf">IO%</Text>
                <Text>
                  <Text color="#fadb14">
                    {Formatters.makeBar(primaryDisk.ioPercent, Math.max(4, diskInner - 7)).filled}
                  </Text>
                  <Text color="#434343">
                    {Formatters.makeBar(primaryDisk.ioPercent, Math.max(4, diskInner - 7)).empty}
                  </Text>
                </Text>
              </Box>
              <Box justifyContent="space-between">
                <Text color="#bfbfbf">Free: {100 - primaryDisk.usePercent}%</Text>
                <Text>
                  <Text color="#73d13d">
                    {Formatters.makeBar(100 - primaryDisk.usePercent, diskBarW).filled}
                  </Text>
                  <Text color="#434343">
                    {Formatters.makeBar(100 - primaryDisk.usePercent, diskBarW).empty}
                  </Text>
                </Text>
                <Text color="#d9d9d9">{Formatters.formatBytes(primaryDisk.available, 0)}</Text>
              </Box>
              <Box justifyContent="space-between">
                <Text color="#bfbfbf">Used: {primaryDisk.usePercent}%</Text>
                <Text>
                  <Text color="#ff7875">
                    {Formatters.makeBar(primaryDisk.usePercent, diskBarW).filled}
                  </Text>
                  <Text color="#434343">
                    {Formatters.makeBar(primaryDisk.usePercent, diskBarW).empty}
                  </Text>
                </Text>
                <Text color="#d9d9d9">{Formatters.formatBytes(primaryDisk.used, 0)}</Text>
              </Box>

              {disks.slice(1, 2).map((d) => (
                <Box key={d.mount} justifyContent="space-between" marginTop={1}>
                  <Text color="#8c8c8c">{d.mount}</Text>
                  <Text color="#8c8c8c">{d.usePercent}%</Text>
                  <Text color="#8c8c8c">{Formatters.formatBytes(d.size, 0)}</Text>
                </Box>
              ))}
            </>
          ) : (
            <Text color="#8c8c8c">No disks detected</Text>
          )}
        </Box>

        <Box width={diskWidth}>
          <Text color="#5b5b7a">└{'─'.repeat(diskInner)}┘</Text>
        </Box>
      </Box>
    </Box>
  );
};
