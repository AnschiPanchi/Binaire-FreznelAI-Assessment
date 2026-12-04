# System Task & Sensor Viewer (Terminal UI)

A `btop`-inspired terminal system monitor and task manager built with **Node.js**, **JavaScript (ESM + JSX)**, **ReactJS (Ink)**, and **Firebase Authentication**, structured around **OOP principles** and efficient data structures.

## Library Separation

Per the assessment guidelines, distinct libraries handle each core concern:
- **Terminal UI**: `react` + `ink` (ReactJS terminal renderer with responsive resize handling)
- **System Tasks & Metrics**: `systeminformation` (CPU, memory, disks, network stats, and process table)
- **Hardware Sensors**: Dedicated `SensorService` using native OS interfaces (Windows WMI/CIM via PowerShell & Linux `/sys/class/thermal`, `/sys/class/power_supply`)
- **Authentication**: `firebase` (`firebase/app` & `firebase/auth`) for Email/Password Sign-Up and Sign-In

## Architecture & OOP Design

- `src/utils/RingBuffer.js` — Fixed-capacity circular buffer (`O(1)` push) for CPU, GPU, and Network time-series graphs.
- `src/utils/Formatters.js` — Braille graph renderer (`2x4` sub-pixel resolution), progress bar generator, and unit formatters.
- `src/services/BasePoller.js` — Base class defining the polling contract and snapshot caching.
- `src/services/SystemTaskService.js` — Extends `BasePoller`; caches static hardware metadata, collects system/process metrics, and handles process termination (`taskkill /F` on Windows, `SIGTERM`/`SIGKILL` on POSIX).
- `src/services/SensorService.js` — Extends `BasePoller`; throttled native sensor collector for temperatures and battery status.
- `src/services/FirebaseAuthService.js` — Encapsulates Firebase Sign-Up, Sign-In, and Sign-Out.
- `src/services/SystemMonitorFacade.js` — Facade coordinating pollers, `RingBuffer` histories, process filtering, sorting, and DFS process tree construction.

## Setup & Running

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure Firebase:
   - Create a project in [Firebase Console](https://console.firebase.google.com/) and enable **Email/Password** under **Authentication → Sign-in method**.
   - Copy `.env.example` to `.env` and fill in your Firebase Web App credentials:
     ```bash
     cp .env.example .env
     ```
3. Run the application in your terminal:
   ```bash
   npm start
   ```

## Keyboard Controls

### Auth Screen
- `↑` / `↓` / `Tab`: Move between fields
- `←` / `→` (on mode selector): Switch between **Sign Up** and **Sign In**
- `Enter`: Submit
- `Esc`: Quit

### System Monitor Dashboard
- `↑` / `↓` / `PgUp` / `PgDn`: Navigate process list
- `i` / `Enter`: Toggle selected process info drawer
- `f` / `/`: Filter processes by PID, name, command, or user (`Enter` or `Esc` to finish typing)
- `←` / `→` (or `<` / `>`): Cycle sort column (`cpu`, `mem`, `pid`, `program`, `threads`)
- `c`: Toggle `per-core` CPU %
- `r`: Toggle `reverse` sort order
- `e`: Toggle `tree` process hierarchy view
- `s`: Toggle `services` only
- `t` / `Delete`: Terminate selected process (`y`/`Enter` to terminate, `f` to force-kill process tree, `n`/`Esc` to cancel)
- `+` / `-`: Adjust refresh interval (`500ms` – `10000ms`)
- `n` / `b`: Cycle network interface
- `a` / `y` / `z`: Toggle network `auto`, `sync`, `zero`
- `m` / `Esc`: Open Main Menu (presets, speed, Firebase Sign Out, Quit)
- `q` / `Ctrl+C`: Quit
