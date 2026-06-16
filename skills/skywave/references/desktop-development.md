# Desktop Development — Professional Reference

## Electron

### Setup
```bash
npm create electron-app@latest my-app
# Or with Vite
npm create @quick-start/electron my-app -- --template react-ts
```

### Architecture
- Main process: system APIs, native menus, IPC, auto-updater
- Renderer process: web UI (React, Vue, Svelte)
- Preload script: secure bridge between main and renderer
- IPC: contextBridge + ipcRenderer/ipcMain

### Key Libraries
- electron-builder (packaging, auto-update)
- electron-updater (auto-update from GitHub/S3)
- electron-store (persistent config)
- electron-is-dev (dev/prod detection)
- electron-log (logging)
- electron-squirrel-startup (Windows installer)

### Best Practices
- Never expose Node APIs to renderer without contextBridge
- Use `contextIsolation: true`, `nodeIntegration: false`
- Sign executables for distribution
- Use ASAR for packaging
- Handle app quit gracefully (before-quit event)
- Test on all target platforms (Windows, macOS, Linux)

### Packaging
```bash
# Windows
npx electron-builder --win

# macOS
npx electron-builder --mac

# Linux
npx electron-builder --linux

# All platforms
npx electron-builder --win --mac --linux
```

### Auto-Update
```javascript
const { autoUpdater } = require('electron-updater');
autoUpdater.checkForUpdatesAndNotify();
```

---

## Tauri

### Setup
```bash
npm create tauri-app@latest my-app -- --template react-ts
```

### Architecture
- Rust backend (system APIs, file system, shell, window)
- Web frontend (any JS framework)
- Tauri Commands (Rust functions callable from JS)

### Key Features
- Small bundle size (< 5MB compared to Electron's 100MB+)
- Rust for secure, fast system operations
- Built-in updater
- System tray, menus, notifications
- Multi-window support
- File system access with scoped permissions

### Best Practices
- Use Tauri's allowlist for fine-grained permissions
- Keep Rust backend minimal for security
- Use `invoke` for Rust ↔ JS communication
- Sign binaries for macOS/Windows
- Test on all target platforms

---

## Windows Desktop (.NET)

### WinUI 3
- Modern Windows UI framework
- XAML + C# or C++/WinRT
- MVVM pattern with CommunityToolkit.Mvvm
- WinUI 3 + Windows App SDK

### WPF (.NET Framework / .NET Core)
- XAML + C#
- MVVM with CommunityToolkit.Mvvm or Prism
- Third-party controls: Telerik, DevExpress, Syncfusion
- Deployment: ClickOnce, MSIX, Squirrel

### MAUI (.NET Multi-platform App UI)
- Single project targeting Windows, macOS, Android, iOS
- XAML + C#
- MVVM pattern
- Blazor Hybrid option (web UI in desktop app)

---

## Qt (C++)

### Setup
```bash
# Qt Creator IDE
# CMake-based build
cmake -B build
cmake --build build
```

### Architecture
- QWidgets (traditional) or QML (modern, declarative)
- Signals & Slots (communication)
- Model-View pattern (data separation)
- Qt Quick (QML-based UI)
- Qt Multimedia, Qt Network, Qt SQL, Qt WebEngine

### Best Practices
- Use QML for modern UIs, QWidgets for complex controls
- Smart pointers (QScopedPointer, QSharedPointer)
- Separate UI from business logic
- Use Qt Linguist for internationalization
