import React from 'react';
import { Box, Text } from 'ink';
import { Formatters } from '../utils/Formatters.js';

export const NetPanel = ({
  network,
  rxHistory,
  txHistory,
  netAutoScale,
  netSync,
  netZero,
  width,
  height,
}) => {
  const innerWidth = Math.max(24, width - 2);
  const bodyHeight = Math.max(5, height - 2);

  const statsWidth = Math.min(30, Math.max(20, Math.floor(innerWidth * 0.44)));
  const graphWidth = Math.max(8, innerWidth - statsWidth - 1);

  const rxRowsCount = Math.max(2, Math.floor(bodyHeight / 2));
  const txRowsCount = Math.max(2, bodyHeight - rxRowsCount);

  const maxRx = Math.max(10240, ...rxHistory);
  const maxTx = Math.max(10240, ...txHistory);
  const scaleMax = netSync ? Math.max(maxRx, maxTx) : 102400;
  const rxScale = netAutoScale ? maxRx : scaleMax;
  const txScale = netAutoScale ? maxTx : scaleMax;

  const rxGraph = Formatters.renderBrailleGraph(rxHistory, graphWidth, rxRowsCount, rxScale, false);
  const txGraph = Formatters.renderBrailleGraph(txHistory, graphWidth, txRowsCount, txScale, true);

  const ifaceShort = network.activeInterface.slice(0, 10);
  const leftHead = `─[3 net]─[${network.ip4}]`;
  const rightHead = `[${netSync ? 'sync' : 'ind'}]─[${netAutoScale ? 'auto' : 'fix'}]─[${netZero ? 'zero' : 'live'}]─[< ${ifaceShort} >]─`;
  const pad = Math.max(1, innerWidth - leftHead.length - rightHead.length);

  return (
    <Box flexDirection="column" width={width} height={height}>
      <Box width={width}>
        <Text color="#6b4c7a">┌─[</Text>
        <Text bold color="#a6e22e">3</Text>
        <Text bold color="#ffffff"> net</Text>
        <Text color="#6b4c7a">]─[</Text>
        <Text color="#d9d9d9">{network.ip4}</Text>
        <Text color="#6b4c7a">]{'─'.repeat(pad)}[</Text>
        <Text color={netSync ? '#ffffff' : '#8c8c8c'}>{netSync ? 'sync' : 'ind'}</Text>
        <Text color="#6b4c7a">]─[</Text>
        <Text color={netAutoScale ? '#ffffff' : '#8c8c8c'}>{netAutoScale ? 'auto' : 'fix'}</Text>
        <Text color="#6b4c7a">]─[</Text>
        <Text color={netZero ? '#ffffff' : '#8c8c8c'}>{netZero ? 'zero' : 'live'}</Text>
        <Text color="#6b4c7a">]─[</Text>
        <Text color="#69c0ff">{`< ${ifaceShort} >`}</Text>
        <Text color="#6b4c7a">]─┐</Text>
      </Box>

      <Box width={width} height={bodyHeight}>
        <Text color="#6b4c7a">│</Text>

        <Box flexDirection="column" width={graphWidth} height={bodyHeight}>
          {rxGraph.map((line, i) => (
            <Text key={`rx-${i}`} color="#b37feb">
              {i === 0 ? `${Formatters.formatCompactMem(rxScale).padEnd(4)}${line.slice(4)}` : line}
            </Text>
          ))}
          {txGraph.map((line, i) => (
            <Text key={`tx-${i}`} color="#ff7875">
              {i === txGraph.length - 1
                ? `${Formatters.formatCompactMem(txScale).padEnd(4)}${line.slice(4)}`
                : line}
            </Text>
          ))}
        </Box>

        <Text color="#434343">│</Text>

        <Box flexDirection="column" width={statsWidth} height={bodyHeight} paddingX={1} justifyContent="space-between">
          <Box flexDirection="column">
            <Box justifyContent="flex-end">
              <Text bold color="#ffffff">download</Text>
            </Box>
            <Box justifyContent="space-between">
              <Text color="#b37feb">▼ {Formatters.formatRate(network.rxSec)}</Text>
              <Text color="#8c8c8c">({Formatters.formatBitsRate(network.rxSec)})</Text>
            </Box>
            <Box justifyContent="space-between">
              <Text color="#8c8c8c">▼ Total:</Text>
              <Text bold color="#d9d9d9">{Formatters.formatBytes(network.rxTotal)}</Text>
            </Box>
          </Box>

          <Box flexDirection="column">
            <Box justifyContent="space-between">
              <Text color="#ff7875">▲ {Formatters.formatRate(network.txSec)}</Text>
              <Text color="#8c8c8c">({Formatters.formatBitsRate(network.txSec)})</Text>
            </Box>
            <Box justifyContent="space-between">
              <Text color="#8c8c8c">▲ Total:</Text>
              <Text bold color="#d9d9d9">{Formatters.formatBytes(network.txTotal)}</Text>
            </Box>
            <Box justifyContent="flex-end">
              <Text bold color="#ffffff">upload</Text>
            </Box>
          </Box>
        </Box>

        <Text color="#6b4c7a">│</Text>
      </Box>

      <Box width={width}>
        <Text color="#6b4c7a">└{'─'.repeat(innerWidth)}┘</Text>
      </Box>
    </Box>
  );
};
