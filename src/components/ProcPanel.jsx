import React from 'react';
import { Box, Text } from 'ink';
import { Formatters } from '../utils/Formatters.js';

export const ProcPanel = ({
  processes,
  totalProcesses,
  selectedIndex,
  filterOptions,
  isFiltering,
  showInfo,
  width,
  height,
}) => {
  const innerWidth = Math.max(36, width - 2);
  const bodyHeight = Math.max(6, height - 2);
  const selectedProc = processes[selectedIndex];

  const infoHeight = showInfo && selectedProc ? 5 : 0;
  const visibleRows = Math.max(3, bodyHeight - 1 - infoHeight);

  let startIdx = 0;
  if (selectedIndex >= visibleRows) {
    startIdx = Math.min(
      Math.max(0, processes.length - visibleRows),
      selectedIndex - Math.floor(visibleRows / 2)
    );
  }
  const visibleProcs = processes.slice(startIdx, startIdx + visibleRows);

  const pidW = 7;
  const threadsW = innerWidth > 68 ? 5 : 0;
  const userW = innerWidth > 58 ? 8 : 0;
  const memW = 7;
  const cpuW = 6;
  const fixedW = pidW + threadsW + userW + memW + cpuW + 6;
  const flexW = Math.max(12, innerWidth - fixedW);
  const progW = Math.max(8, Math.floor(flexW * 0.42));
  const cmdW = Math.max(6, flexW - progW);

  const filterBadge = isFiltering
    ? `filter: ${filterOptions.query}_`
    : filterOptions.query
      ? `filter: ${filterOptions.query}`
      : 'filter';

  const sortLabel = `< ${filterOptions.sortBy} >`;
  const leftHeadLen = `─[4 proc]─[${filterBadge}]`.length;
  const rightHeadLen = `[per-core]─[reverse]─[tree]─[services]─[${sortLabel}]─`.length;
  const headPad = Math.max(1, innerWidth - leftHeadLen - rightHeadLen);

  const counterText = `${processes.length > 0 ? selectedIndex + 1 : 0}/${totalProcesses}`;
  const footLeftLen = '─[select]─[↓info]─[↑]─[terminate]'.length;
  const footRightLen = `[${counterText}]─`.length;
  const footPad = Math.max(1, innerWidth - footLeftLen - footRightLen);

  const fit = (str, w) => {
    if (w <= 0) return '';
    if (str.length > w) return str.slice(0, Math.max(1, w - 1)) + '…';
    return str.padEnd(w);
  };

  return (
    <Box flexDirection="column" width={width} height={height}>
      <Box width={width}>
        <Text color="#4d648d">┌─[</Text>
        <Text bold color="#a6e22e">4</Text>
        <Text bold color="#ffffff"> proc</Text>
        <Text color="#4d648d">]─[</Text>
        <Text color={isFiltering || filterOptions.query ? '#fadb14' : '#d9d9d9'}>
          {filterBadge}
        </Text>
        <Text color="#4d648d">]{'─'.repeat(headPad)}[</Text>
        <Text color={filterOptions.perCore ? '#a6e22e' : '#8c8c8c'}>per-core</Text>
        <Text color="#4d648d">]─[</Text>
        <Text color={filterOptions.reverse ? '#a6e22e' : '#8c8c8c'}>reverse</Text>
        <Text color="#4d648d">]─[</Text>
        <Text color={filterOptions.treeView ? '#a6e22e' : '#8c8c8c'}>tree</Text>
        <Text color="#4d648d">]─[</Text>
        <Text color={filterOptions.servicesOnly ? '#a6e22e' : '#8c8c8c'}>services</Text>
        <Text color="#4d648d">]─[</Text>
        <Text bold color="#69c0ff">{sortLabel}</Text>
        <Text color="#4d648d">]─┐</Text>
      </Box>

      <Box
        flexDirection="column"
        width={width}
        height={bodyHeight}
        borderStyle="single"
        borderTop={false}
        borderBottom={false}
        borderColor="#4d648d"
        paddingX={0}
      >
        {showInfo && selectedProc && (
          <Box
            flexDirection="column"
            borderStyle="single"
            borderColor="#69c0ff"
            paddingX={1}
            height={infoHeight}
          >
            <Box justifyContent="space-between">
              <Text bold color="#69c0ff">
                {selectedProc.name} (PID {selectedProc.pid}, PPID {selectedProc.parentPid})
              </Text>
              <Text color="#d9d9d9">
                User: {selectedProc.user} | State: {selectedProc.state} | Mem:{' '}
                {Formatters.formatBytes(selectedProc.memBytes)} | CPU: {selectedProc.cpuPercent.toFixed(1)}%
              </Text>
            </Box>
            <Text color="#bfbfbf" wrap="truncate">
              Cmd: {selectedProc.command || selectedProc.name}
            </Text>
          </Box>
        )}

        <Box width={innerWidth} paddingX={1}>
          <Text bold color="#ffffff">{'Pid:'.padStart(pidW)} </Text>
          <Text bold color="#ffffff">{'Program:'.padEnd(progW)} </Text>
          <Text bold color="#ffffff">{'Command:'.padEnd(cmdW)} </Text>
          {threadsW > 0 && <Text bold color="#ffffff">{'Thr:'.padStart(threadsW)} </Text>}
          {userW > 0 && <Text bold color="#ffffff">{'User:'.padEnd(userW)} </Text>}
          <Text bold color="#ffffff">{'MemB'.padStart(memW)} </Text>
          <Text bold color="#ffffff">{'Cpu%'.padStart(cpuW)}</Text>
        </Box>

        {visibleProcs.map((proc, i) => {
          const actualIdx = startIdx + i;
          const isSelected = actualIdx === selectedIndex;
          const treePrefix =
            filterOptions.treeView && proc.depth && proc.depth > 0
              ? `${' '.repeat(proc.depth - 1)}└`
              : '';
          const progText = `${treePrefix}${proc.name}`;
          const memText = Formatters.formatCompactMem(proc.memBytes);
          const cpuText = proc.cpuPercent.toFixed(1);

          const bg = isSelected ? '#7a1c24' : undefined;
          const fg = isSelected ? '#ffffff' : '#d9d9d9';
          const pidColor = isSelected ? '#ffffff' : '#8c8c8c';
          const cpuColor = isSelected
            ? '#ffffff'
            : Formatters.getLoadColor(Math.min(100, proc.cpuPercent));

          return (
            <Box key={`${proc.pid}-${actualIdx}`} width={innerWidth} paddingX={1}>
              <Text backgroundColor={bg} color={pidColor}>
                {String(proc.pid).padStart(pidW)}{' '}
              </Text>
              <Text backgroundColor={bg} bold={isSelected} color={fg}>
                {fit(progText, progW)}{' '}
              </Text>
              <Text backgroundColor={bg} color={isSelected ? '#f5f5f5' : '#8c8c8c'}>
                {fit(proc.command, cmdW)}{' '}
              </Text>
              {threadsW > 0 && (
                <Text backgroundColor={bg} color={isSelected ? '#ffffff' : '#8c8c8c'}>
                  {String(proc.threads).padStart(threadsW)}{' '}
                </Text>
              )}
              {userW > 0 && (
                <Text backgroundColor={bg} color={isSelected ? '#ffffff' : '#bfbfbf'}>
                  {fit(proc.user, userW)}{' '}
                </Text>
              )}
              <Text backgroundColor={bg} color={isSelected ? '#ffffff' : '#69c0ff'}>
                {memText.padStart(memW)}{' '}
              </Text>
              <Text backgroundColor={bg} bold color={cpuColor}>
                {cpuText.padStart(cpuW)}
              </Text>
            </Box>
          );
        })}
      </Box>

      <Box width={width}>
        <Text color="#4d648d">└─[</Text>
        <Text color="#d9d9d9">select</Text>
        <Text color="#4d648d">]─[</Text>
        <Text color="#fadb14">↓</Text>
        <Text color="#d9d9d9">info</Text>
        <Text color="#4d648d">]─[</Text>
        <Text color="#fadb14">↑</Text>
        <Text color="#4d648d">]─[</Text>
        <Text color="#ff7875">t</Text>
        <Text color="#d9d9d9">erminate</Text>
        <Text color="#4d648d">]{'─'.repeat(footPad)}[</Text>
        <Text bold color="#ffffff">{counterText}</Text>
        <Text color="#4d648d">]─┘</Text>
      </Box>
    </Box>
  );
};
