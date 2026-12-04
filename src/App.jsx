import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Box, Text, useApp, useInput, useStdout } from 'ink';
import { AuthScreen } from './components/AuthScreen.jsx';
import { CpuPanel } from './components/CpuPanel.jsx';
import { MemDiskPanel } from './components/MemDiskPanel.jsx';
import { MENU_ITEMS, MenuModal, TerminateModal } from './components/Modals.jsx';
import { NetPanel } from './components/NetPanel.jsx';
import { ProcPanel } from './components/ProcPanel.jsx';
import { FirebaseAuthService } from './services/FirebaseAuthService.js';
import { SystemMonitorFacade } from './services/SystemMonitorFacade.js';

const SORT_KEYS = ['cpu', 'mem', 'pid', 'program', 'threads'];
const PRESETS = ['preset *', 'compact'];

export const App = () => {
  const { exit } = useApp();
  const { stdout } = useStdout();

  const [dimensions, setDimensions] = useState({
    width: Math.max(40, process.stdout.columns || stdout.columns || 120),
    height: Math.max(18, (process.stdout.rows || stdout.rows || 34) - 1),
  });

  useEffect(() => {
    let resizeTimer = null;
    const handleResize = () => {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        process.stdout.write('\x1b[2J\x1b[0f');
        setDimensions({
          width: Math.max(40, process.stdout.columns || stdout.columns || 120),
          height: Math.max(18, (process.stdout.rows || stdout.rows || 34) - 1),
        });
      }, 40);
    };
    process.stdout.on('resize', handleResize);
    return () => {
      if (resizeTimer) clearTimeout(resizeTimer);
      process.stdout.off('resize', handleResize);
    };
  }, [stdout]);

  const authService = useMemo(() => new FirebaseAuthService(), []);
  const monitor = useMemo(() => new SystemMonitorFacade(), []);

  const [user, setUser] = useState(null);
  const [snapshot, setSnapshot] = useState(null);
  const [refreshMs, setRefreshMs] = useState(monitor.getRefreshIntervalMs());
  const [presetIdx, setPresetIdx] = useState(0);

  const [selectedProcIdx, setSelectedProcIdx] = useState(0);
  const [isFiltering, setIsFiltering] = useState(false);
  const [showProcInfo, setShowProcInfo] = useState(false);
  const [filterOptions, setFilterOptions] = useState({
    query: '',
    sortBy: 'cpu',
    reverse: false,
    perCore: false,
    treeView: false,
    servicesOnly: false,
  });

  const [netAutoScale, setNetAutoScale] = useState(true);
  const [netSync, setNetSync] = useState(true);
  const [netZero, setNetZero] = useState(false);

  const [showMenu, setShowMenu] = useState(false);
  const [menuIdx, setMenuIdx] = useState(0);
  const [confirmTerminate, setConfirmTerminate] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((msg) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    let timer = null;

    const tick = async () => {
      const data = await monitor.poll();
      if (!active) return;
      setSnapshot(data);
      timer = setTimeout(tick, monitor.getRefreshIntervalMs());
    };

    void tick();

    return () => {
      active = false;
      if (timer) clearTimeout(timer);
    };
  }, [user, monitor, refreshMs]);

  const filteredProcs = useMemo(() => {
    if (!snapshot) return [];
    return monitor.filterAndSortProcesses(
      snapshot.processes,
      filterOptions,
      snapshot.cpu.coreLoads.length || 1
    );
  }, [snapshot, monitor, filterOptions]);

  useEffect(() => {
    if (selectedProcIdx >= filteredProcs.length) {
      setSelectedProcIdx(Math.max(0, filteredProcs.length - 1));
    }
  }, [filteredProcs.length, selectedProcIdx]);

  const selectedProc = filteredProcs[selectedProcIdx] ?? null;

  useInput(
    (input, key) => {
      if (!user) return;

      if (key.ctrl && input === 'c') {
        exit();
        return;
      }

      if (confirmTerminate && selectedProc) {
        if (input === 'y' || key.return) {
          setConfirmTerminate(false);
          void monitor.terminateProcess(selectedProc.pid, false).then(async (res) => {
            showToast(res.message);
            if (res.ok) {
              const updated = await monitor.poll();
              setSnapshot(updated);
            }
          });
        } else if (input === 'f') {
          setConfirmTerminate(false);
          void monitor.terminateProcess(selectedProc.pid, true).then(async (res) => {
            showToast(res.message);
            if (res.ok) {
              const updated = await monitor.poll();
              setSnapshot(updated);
            }
          });
        } else if (input === 'n' || key.escape) {
          setConfirmTerminate(false);
        }
        return;
      }

      if (showMenu) {
        if (key.escape || input === 'm') {
          setShowMenu(false);
          return;
        }
        if (key.upArrow) {
          setMenuIdx((i) => (i - 1 + MENU_ITEMS.length) % MENU_ITEMS.length);
          return;
        }
        if (key.downArrow) {
          setMenuIdx((i) => (i + 1) % MENU_ITEMS.length);
          return;
        }
        if (key.return) {
          const item = MENU_ITEMS[menuIdx];
          if (item.id === 'preset') {
            setPresetIdx((p) => (p + 1) % PRESETS.length);
          } else if (item.id === 'faster') {
            setRefreshMs(monitor.adjustRefreshInterval(-250));
          } else if (item.id === 'slower') {
            setRefreshMs(monitor.adjustRefreshInterval(250));
          } else if (item.id === 'signout') {
            void authService.signOutUser().then(() => {
              setShowMenu(false);
              setUser(null);
              setSnapshot(null);
            });
          } else if (item.id === 'quit') {
            exit();
          }
        }
        return;
      }

      if (isFiltering) {
        if (key.escape || key.return) {
          setIsFiltering(false);
          return;
        }
        if (key.backspace || key.delete) {
          setFilterOptions((prev) => ({ ...prev, query: prev.query.slice(0, -1) }));
          setSelectedProcIdx(0);
          return;
        }
        if (input && !key.ctrl && !key.meta) {
          setFilterOptions((prev) => ({ ...prev, query: prev.query + input }));
          setSelectedProcIdx(0);
        }
        return;
      }

      if (input === 'q') {
        exit();
        return;
      }
      if (input === 'm' || key.escape) {
        setShowMenu(true);
        return;
      }
      if (input === 'f' || input === '/') {
        setIsFiltering(true);
        return;
      }
      if (key.upArrow) {
        setSelectedProcIdx((i) => Math.max(0, i - 1));
        return;
      }
      if (key.downArrow) {
        setSelectedProcIdx((i) => Math.min(Math.max(0, filteredProcs.length - 1), i + 1));
        return;
      }
      if (key.pageUp) {
        setSelectedProcIdx((i) => Math.max(0, i - 10));
        return;
      }
      if (key.pageDown) {
        setSelectedProcIdx((i) => Math.min(Math.max(0, filteredProcs.length - 1), i + 10));
        return;
      }
      if (input === 'i' || key.return) {
        setShowProcInfo((v) => !v);
        return;
      }
      if (input === 't' || key.delete) {
        if (selectedProc) setConfirmTerminate(true);
        return;
      }
      if (input === 'c') {
        setFilterOptions((p) => ({ ...p, perCore: !p.perCore }));
        return;
      }
      if (input === 'r') {
        setFilterOptions((p) => ({ ...p, reverse: !p.reverse }));
        return;
      }
      if (input === 'e') {
        setFilterOptions((p) => ({ ...p, treeView: !p.treeView }));
        return;
      }
      if (input === 's') {
        setFilterOptions((p) => ({ ...p, servicesOnly: !p.servicesOnly }));
        setSelectedProcIdx(0);
        return;
      }
      if (key.leftArrow || input === '<') {
        setFilterOptions((p) => {
          const idx = SORT_KEYS.indexOf(p.sortBy);
          return { ...p, sortBy: SORT_KEYS[(idx - 1 + SORT_KEYS.length) % SORT_KEYS.length] };
        });
        return;
      }
      if (key.rightArrow || input === '>') {
        setFilterOptions((p) => {
          const idx = SORT_KEYS.indexOf(p.sortBy);
          return { ...p, sortBy: SORT_KEYS[(idx + 1) % SORT_KEYS.length] };
        });
        return;
      }
      if (input === '+' || input === '=') {
        setRefreshMs(monitor.adjustRefreshInterval(-250));
        return;
      }
      if (input === '-') {
        setRefreshMs(monitor.adjustRefreshInterval(250));
        return;
      }
      if (input === 'n') {
        monitor.setSelectedNetIndex(monitor.getSelectedNetIndex() + 1);
        return;
      }
      if (input === 'b') {
        monitor.setSelectedNetIndex(monitor.getSelectedNetIndex() - 1);
        return;
      }
      if (input === 'a') {
        setNetAutoScale((v) => !v);
        return;
      }
      if (input === 'z') {
        setNetZero((v) => !v);
        return;
      }
      if (input === 'y') {
        setNetSync((v) => !v);
      }
    },
    { isActive: Boolean(user) }
  );

  const { width, height } = dimensions;

  if (!user) {
    return (
      <AuthScreen
        authService={authService}
        terminalWidth={width}
        terminalHeight={height}
        onAuthenticated={(u) => setUser(u)}
        onQuit={() => exit()}
      />
    );
  }

  if (!snapshot) {
    return (
      <Box width={width} height={height} alignItems="center" justifyContent="center">
        <Text color="#52c41a">Collecting system tasks & hardware sensors...</Text>
      </Box>
    );
  }

  const isCompact = PRESETS[presetIdx] === 'compact' || width < 96;
  const cpuHeight = Math.max(9, Math.min(13, Math.floor(height * 0.34)));
  const lowerHeight = Math.max(12, height - cpuHeight - (toast ? 1 : 0));

  const leftColWidth = isCompact ? width : Math.max(38, Math.floor(width * 0.4));
  const rightColWidth = isCompact ? width : Math.max(40, width - leftColWidth);

  const memDiskHeight = Math.max(8, Math.floor(lowerHeight * 0.56));
  const netHeight = Math.max(7, lowerHeight - memDiskHeight);

  const cpuHistWidth = Math.max(20, Math.floor((width - 30) * 2));
  const netHistWidth = Math.max(20, Math.floor(leftColWidth * 1.2));

  return (
    <Box flexDirection="column" width={width} height={height}>
      {showMenu ? (
        <Box width={width} height={height} alignItems="center" justifyContent="center">
          <MenuModal
            user={user}
            presetName={PRESETS[presetIdx]}
            refreshIntervalMs={refreshMs}
            selectedOption={menuIdx}
          />
        </Box>
      ) : confirmTerminate && selectedProc ? (
        <Box width={width} height={height} alignItems="center" justifyContent="center">
          <TerminateModal process={selectedProc} />
        </Box>
      ) : (
        <>
          <CpuPanel
            cpu={snapshot.cpu}
            sensors={snapshot.sensors}
            cpuHistory={monitor.cpuHistory.toPaddedArray(cpuHistWidth, 0)}
            gpuHistory={monitor.gpuHistory.toPaddedArray(cpuHistWidth, 0)}
            timestamp={snapshot.timestamp}
            refreshIntervalMs={refreshMs}
            presetName={PRESETS[presetIdx]}
            width={width}
            height={cpuHeight}
          />

          {isCompact ? (
            <ProcPanel
              processes={filteredProcs}
              totalProcesses={snapshot.totalProcesses}
              selectedIndex={selectedProcIdx}
              filterOptions={filterOptions}
              isFiltering={isFiltering}
              showInfo={showProcInfo}
              width={width}
              height={lowerHeight}
            />
          ) : (
            <Box width={width} height={lowerHeight}>
              <Box flexDirection="column" width={leftColWidth} height={lowerHeight}>
                <MemDiskPanel
                  memory={snapshot.memory}
                  disks={snapshot.disks}
                  width={leftColWidth}
                  height={memDiskHeight}
                />
                <NetPanel
                  network={snapshot.network}
                  rxHistory={monitor.netRxHistory.toPaddedArray(netHistWidth, 0)}
                  txHistory={monitor.netTxHistory.toPaddedArray(netHistWidth, 0)}
                  netAutoScale={netAutoScale}
                  netSync={netSync}
                  netZero={netZero}
                  width={leftColWidth}
                  height={netHeight}
                />
              </Box>

              <ProcPanel
                processes={filteredProcs}
                totalProcesses={snapshot.totalProcesses}
                selectedIndex={selectedProcIdx}
                filterOptions={filterOptions}
                isFiltering={isFiltering}
                showInfo={showProcInfo}
                width={rightColWidth}
                height={lowerHeight}
              />
            </Box>
          )}

          {toast && (
            <Box width={width} paddingX={1}>
              <Text color="#fadb14">{toast}</Text>
            </Box>
          )}
        </>
      )}
    </Box>
  );
};
