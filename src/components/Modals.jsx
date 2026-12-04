import React from 'react';
import { Box, Text } from 'ink';

export const MENU_ITEMS = [
  { id: 'preset', label: 'Cycle Layout Preset (default / compact)' },
  { id: 'faster', label: 'Decrease Refresh Interval (-250ms)' },
  { id: 'slower', label: 'Increase Refresh Interval (+250ms)' },
  { id: 'signout', label: 'Sign Out of Firebase' },
  { id: 'quit', label: 'Quit Application' },
];

export const MenuModal = ({ user, presetName, refreshIntervalMs, selectedOption }) => {
  return (
    <Box
      flexDirection="column"
      borderStyle="double"
      borderColor="#52c41a"
      paddingX={2}
      paddingY={1}
      width={54}
      backgroundColor="#141414"
    >
      <Box justifyContent="space-between" marginBottom={1}>
        <Text bold color="#52c41a">
          MAIN MENU
        </Text>
        <Text color="#8c8c8c">Esc/m: Close</Text>
      </Box>

      <Text color="#bfbfbf">
        Signed in: <Text color="#69c0ff">{user?.email ?? 'Guest'}</Text>
      </Text>
      <Text color="#bfbfbf">
        Preset: <Text color="#fadb14">{presetName}</Text> | Interval:{' '}
        <Text color="#fadb14">{refreshIntervalMs}ms</Text>
      </Text>

      <Box flexDirection="column" marginTop={1} marginBottom={1}>
        {MENU_ITEMS.map((item, idx) => {
          const active = idx === selectedOption;
          return (
            <Text
              key={item.id}
              bold={active}
              color={active ? '#000000' : '#d9d9d9'}
              backgroundColor={active ? '#52c41a' : undefined}
            >
              {active ? ' ▶ ' : '   '}
              {item.label}
            </Text>
          );
        })}
      </Box>

      <Text color="#8c8c8c">
        Keys: ↑/↓ Navigate • Enter Select • f Filter • r Reverse • c Per-core • e Tree • s Services • +/- Speed
      </Text>
    </Box>
  );
};

export const TerminateModal = ({ process }) => {
  return (
    <Box
      flexDirection="column"
      borderStyle="double"
      borderColor="#ff4d4f"
      paddingX={2}
      paddingY={1}
      width={52}
      backgroundColor="#141414"
    >
      <Text bold color="#ff4d4f">
        TERMINATE PROCESS
      </Text>
      <Box marginTop={1}>
        <Text color="#ffffff">
          Send termination signal to{' '}
          <Text bold color="#fadb14">
            {process.name}
          </Text>{' '}
          (PID {process.pid})?
        </Text>
      </Box>
      <Box marginTop={1} justifyContent="space-between">
        <Text color="#73d13d">[y / Enter] Terminate</Text>
        <Text color="#ff7875">[f] Force Kill</Text>
        <Text color="#8c8c8c">[n / Esc] Cancel</Text>
      </Box>
    </Box>
  );
};
