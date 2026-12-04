import React from 'react';
import { render } from 'ink';
import { App } from './App.jsx';

// Clear screen and enter clean terminal rendering
process.stdout.write('\x1b[2J\x1b[0f');

const instance = render(<App />, {
  exitOnCtrlC: false,
});

instance.waitUntilExit().then(() => {
  process.exit(0);
});
