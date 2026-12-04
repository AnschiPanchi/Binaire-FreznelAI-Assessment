import React, { useState } from 'react';
import { Box, Text, useInput } from 'ink';

export const AuthScreen = ({
  authService,
  terminalWidth,
  terminalHeight,
  onAuthenticated,
  onQuit,
}) => {
  const [mode, setMode] = useState('signup');
  const [focus, setFocus] = useState('email');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState(null);
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(false);

  const isConfigured = authService.isConfigured();

  const fields =
    mode === 'signup'
      ? ['mode', 'email', 'password', 'confirm', 'submit']
      : ['mode', 'email', 'password', 'submit'];

  const handleSubmit = async () => {
    setError(null);
    setStatus(null);

    if (!isConfigured) {
      setError('Firebase not configured. Add FIREBASE_* variables to .env and restart.');
      return;
    }

    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (mode === 'signup' && password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    setStatus(mode === 'signup' ? 'Creating Firebase account...' : 'Signing in via Firebase...');

    const result =
      mode === 'signup'
        ? await authService.signUp(email, password)
        : await authService.signIn(email, password);

    setLoading(false);

    if (result.success && result.user) {
      onAuthenticated(result.user);
    } else {
      setStatus(null);
      setError(result.error ?? 'Authentication failed.');
    }
  };

  useInput((input, key) => {
    if (loading) return;

    if (key.escape || (key.ctrl && input === 'c')) {
      onQuit();
      return;
    }

    if (key.tab || key.downArrow) {
      const idx = fields.indexOf(focus);
      const next = fields[(idx + 1) % fields.length];
      setFocus(next);
      return;
    }

    if (key.upArrow) {
      const idx = fields.indexOf(focus);
      const prev = fields[(idx - 1 + fields.length) % fields.length];
      setFocus(prev);
      return;
    }

    if (focus === 'mode' && (key.leftArrow || key.rightArrow || input === ' ')) {
      setMode((m) => (m === 'signup' ? 'signin' : 'signup'));
      setError(null);
      return;
    }

    if (key.return) {
      if (focus === 'mode') {
        setMode((m) => (m === 'signup' ? 'signin' : 'signup'));
      } else if (
        focus === 'submit' ||
        (focus === 'confirm' && mode === 'signup') ||
        (focus === 'password' && mode === 'signin')
      ) {
        void handleSubmit();
      } else {
        const idx = fields.indexOf(focus);
        setFocus(fields[(idx + 1) % fields.length]);
      }
      return;
    }

    if (key.backspace || key.delete) {
      if (focus === 'email') setEmail((v) => v.slice(0, -1));
      else if (focus === 'password') setPassword((v) => v.slice(0, -1));
      else if (focus === 'confirm') setConfirmPassword((v) => v.slice(0, -1));
      return;
    }

    if (input && !key.ctrl && !key.meta) {
      if (focus === 'email') setEmail((v) => v + input);
      else if (focus === 'password') setPassword((v) => v + input);
      else if (focus === 'confirm') setConfirmPassword((v) => v + input);
    }
  });

  const boxWidth = Math.min(68, Math.max(44, terminalWidth - 4));

  return (
    <Box
      width={terminalWidth}
      height={terminalHeight}
      flexDirection="column"
      alignItems="center"
      justifyContent="center"
    >
      <Box
        width={boxWidth}
        flexDirection="column"
        borderStyle="single"
        borderColor="#52c41a"
        paddingX={2}
        paddingY={1}
      >
        <Box justifyContent="space-between" marginBottom={1}>
          <Text bold color="#52c41a">
            SYSTEM TASK & SENSOR VIEWER
          </Text>
          <Text color="#8c8c8c">Firebase Auth</Text>
        </Box>

        {!isConfigured && (
          <Box borderStyle="single" borderColor="#faad14" paddingX={1} marginBottom={1} flexDirection="column">
            <Text color="#faad14" bold>
              Firebase Config Missing (.env)
            </Text>
            <Text color="#d9d9d9">
              Copy .env.example to .env and set FIREBASE_API_KEY, FIREBASE_AUTH_DOMAIN, FIREBASE_PROJECT_ID.
            </Text>
          </Box>
        )}

        <Box marginBottom={1}>
          <Text color={focus === 'mode' ? '#69c0ff' : '#8c8c8c'}>
            {focus === 'mode' ? '▶ ' : '  '}
          </Text>
          <Text
            bold={mode === 'signup'}
            backgroundColor={mode === 'signup' ? '#1f3a2e' : undefined}
            color={mode === 'signup' ? '#52c41a' : '#8c8c8c'}
          >
            {' [ Sign Up ] '}
          </Text>
          <Text> </Text>
          <Text
            bold={mode === 'signin'}
            backgroundColor={mode === 'signin' ? '#1f3a2e' : undefined}
            color={mode === 'signin' ? '#52c41a' : '#8c8c8c'}
          >
            {' [ Sign In ] '}
          </Text>
          <Text color="#595959"> (←/→ to switch)</Text>
        </Box>

        <Box flexDirection="column" marginBottom={1}>
          <Text color={focus === 'email' ? '#69c0ff' : '#bfbfbf'}>
            {focus === 'email' ? '▶ ' : '  '}Email:
          </Text>
          <Box borderStyle="single" borderColor={focus === 'email' ? '#69c0ff' : '#434343'} paddingX={1}>
            <Text color="#ffffff">
              {email || (focus === 'email' ? '' : 'user@example.com')}
            </Text>
            {focus === 'email' && <Text color="#69c0ff">_</Text>}
          </Box>
        </Box>

        <Box flexDirection="column" marginBottom={1}>
          <Text color={focus === 'password' ? '#69c0ff' : '#bfbfbf'}>
            {focus === 'password' ? '▶ ' : '  '}Password:
          </Text>
          <Box borderStyle="single" borderColor={focus === 'password' ? '#69c0ff' : '#434343'} paddingX={1}>
            <Text color="#ffffff">{'*'.repeat(password.length)}</Text>
            {focus === 'password' && <Text color="#69c0ff">_</Text>}
          </Box>
        </Box>

        {mode === 'signup' && (
          <Box flexDirection="column" marginBottom={1}>
            <Text color={focus === 'confirm' ? '#69c0ff' : '#bfbfbf'}>
              {focus === 'confirm' ? '▶ ' : '  '}Confirm Password:
            </Text>
            <Box borderStyle="single" borderColor={focus === 'confirm' ? '#69c0ff' : '#434343'} paddingX={1}>
              <Text color="#ffffff">{'*'.repeat(confirmPassword.length)}</Text>
              {focus === 'confirm' && <Text color="#69c0ff">_</Text>}
            </Box>
          </Box>
        )}

        <Box marginTop={1} marginBottom={1}>
          <Text
            bold
            color={focus === 'submit' ? '#000000' : '#52c41a'}
            backgroundColor={focus === 'submit' ? '#52c41a' : undefined}
          >
            {loading
              ? ' Authenticating... '
              : mode === 'signup'
                ? ' [ Create Account & Launch ] '
                : ' [ Sign In & Launch ] '}
          </Text>
        </Box>

        {error && (
          <Text color="#ff4d4f" wrap="wrap">
            ✖ {error}
          </Text>
        )}
        {status && !error && <Text color="#69c0ff">{status}</Text>}

        <Box marginTop={1} justifyContent="space-between">
          <Text color="#595959">↑/↓/Tab: Navigate • Enter: Submit</Text>
          <Text color="#595959">Esc: Quit</Text>
        </Box>
      </Box>
    </Box>
  );
};
