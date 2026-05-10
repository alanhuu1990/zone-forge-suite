# Complete Modbus Logger Refactoring Plan

## Critical Compatibility Requirement

**MUST MAINTAIN**: Compatibility with `P3E-Report/p3e_test_manager_dev.ps1` Option 2 (logging)

The PowerShell script calls the logger with these CLI arguments:
- `--port`, `--serial-number`, `--output-path`, `--rma-number`, `--test-type`, `--test-category`
- `--thingspeak-enabled`, `--serial` (deprecated, but script may still pass it - should be ignored gracefully)
- `--disable-extended`, `--extended-registers`, `--coils-only`, `--afe-only` (register modes)
- `--websocket-uri` (deprecated, but script may still pass it - should be ignored gracefully)

**All these CLI arguments MUST continue to work after refactoring.**

## Deprecated Features to Remove

1. **WebSocket Client** (deprecated, no longer used)
   - Legacy `--websocket-uri` argument support
   - `connect_websocket()`, `disconnect_websocket()`, `send_websocket_data()` methods
   - **Action**: Remove code, gracefully ignore `--websocket-uri` argument (no error)

2. **HiveMQ Telemetry** (replaced by Notion Sync)
   - Legacy `_init_hivemq_telemetry()` method
   - `HiveMQTelemetryPlugin` in `telemetry/hivemq.py`
   - **Action**: Remove plugin and all references

3. **ThingSpeak Telemetry** (replaced by Notion Sync)
   - `ThingSpeakTelemetryPlugin` in `telemetry/thingspeak.py`
   - `--thingspeak-enabled` CLI argument (PowerShell may still pass it)
   - Legacy ThingSpeak coordinator initialization
   - **Action**: Remove plugin and code, gracefully ignore `--thingspeak-enabled` argument (no error)

4. **Interactive Setup Mode** (never used directly)
   - `interactive_setup()` method
   - `run_legacy_flow()` function
   - **Action**: Remove completely (PowerShell provides all args)

## Current State Analysis

### ✅ Already Migrated to Modular Structure

The following components have been successfully refactored into `src/modbus_logger/`:

- **Configuration**: `config/service.py` - ConfigService for TOML persistence
- **History**: `history/repository.py` - HistoryRepository for JSON persistence  
- **Connection**: `connection/serial_manager.py`, `connection/websocket_server.py`
- **Pipeline**: `pipeline/data_acquisition.py`, `pipeline/filters.py`
- **Session**: `session/writer.py` - CSV writer and capacity accumulator
- **Telemetry**: `telemetry/router.py` + plugins (notion, bk8500, bk9206)
- **UI**: `ui/console_adapter.py` - Rich/non-rich UX abstraction
- **Orchestration**: `orchestrator.py` - SessionOrchestrator wiring services

### ❌ Still in Legacy Code (`modbus_standalone_logger.py`)

1. **Status Display** (`show_status()`) - **KEEP & MIGRATE**
   - Shows connection status, logging status, filter config
   - Displays current session info (file, serial, RMA, duration)
   - Used by `--status` CLI flag
   - **Action**: Migrate to orchestrator

2. **Display Methods** - **KEEP**
   - `_display_startup_info()` - Startup banner with session details
   - `show_banner()` - Application banner (already in ConsoleUIAdapter)
   - `list_history()` - History display (already in orchestrator)

3. **Duplicate MovingAverageFilter** - **REMOVE**
   - Class defined in legacy file (lines 124-168)
   - Already exists in `pipeline/filters.py`
   - **Action**: Remove duplicate

4. **Helper Print Methods** - **REMOVE**
   - `_print_success()`, `_print_error()`, `_print_warning()`, `_print_info()`
   - Duplicate functionality of `ConsoleUIAdapter` methods
   - **Action**: Remove, use ConsoleUIAdapter

5. **Legacy Logging Loop** - **REMOVE**
   - `run_continuous_logging()` - Different implementation pattern
   - `log_current_data()` - Complex data logging with telemetry integration
   - `read_data()` - Direct Modbus reading (replaced by pipeline)
   - **Action**: Remove, orchestrator handles this

6. **StandaloneModbusLogger Class** - **REMOVE**
   - Entire class (~1800 lines)
   - `build_legacy_logger()` function
   - `run_legacy_flow()` function
   - **Action**: Remove completely

## Migration Strategy

### Phase 1: Add Missing Features to Orchestrator

1. **Status Display**
   - Add `show_status()` method to `SessionOrchestrator`
   - Use `ConsoleUIAdapter.show_status()` (already exists but needs orchestrator integration)
   - Display connection state, logging state, filter config, current session
   - Location: `src/modbus_logger/orchestrator.py`

2. **Startup Info Display**
   - Add `_display_startup_info()` or integrate into `start_session()`
   - Use `ConsoleUIAdapter` for formatting
   - Show serial, COM port, RMA, test type, CSV file
   - Location: `src/modbus_logger/orchestrator.py` or `session/writer.py`

### Phase 2: Remove Deprecated Features

1. **Remove HiveMQ Telemetry Plugin**
   - Delete `src/modbus_logger/telemetry/hivemq.py`
   - Remove import and registration from `orchestrator.py`
   - Remove from `telemetry/__init__.py` if present

2. **Remove ThingSpeak Telemetry Plugin**
   - Delete `src/modbus_logger/telemetry/thingspeak.py`
   - Remove import and registration from `orchestrator.py`
   - Remove from `telemetry/__init__.py` if present
   - Remove ThingSpeak coordinator initialization from legacy code
   - Update `parse_arguments()` to accept `--thingspeak-enabled` but ignore it (with deprecation warning)

3. **Remove Legacy WebSocket Client Code**
   - Delete `connect_websocket()`, `disconnect_websocket()`, `send_websocket_data()` methods
   - Remove `websocket_uri`, `websocket_enabled`, `websocket_connection` attributes
   - Update `parse_arguments()` to accept `--websocket-uri` but ignore it (with deprecation warning)
   - Keep embedded WebSocket server (already migrated, but verify it's not used)

4. **Remove Interactive Setup Mode**
   - Delete `interactive_setup()` method
   - Delete `run_legacy_flow()` function
   - Remove interactive mode logic from `main()`

### Phase 3: Remove Legacy Code

1. **Remove StandaloneModbusLogger Class**
   - Delete entire class definition (lines ~171-1996)
   - Remove `build_legacy_logger()` function
   - Remove all helper methods (`_print_*`, `_init_*`, etc.)

2. **Remove Duplicate MovingAverageFilter**
   - Delete class definition (lines 124-168)
   - Ensure all imports use `modbus_logger.pipeline.filters.MovingAverageFilter`

3. **Remove Legacy Logging Methods**
   - Delete `run_continuous_logging()`
   - Delete `log_current_data()`
   - Delete `read_data()` (replaced by pipeline)

### Phase 4: Update Entry Point

1. **Simplify `modbus_standalone_logger.py`**
   - Keep only: imports, argument parsing, main entry point
   - Remove all legacy class definitions and helper functions
   - Update `main()` to use orchestrator exclusively (no interactive mode)
   - Target: ≤250 lines (per spec SC-001)

2. **Update CLI Argument Handling**
   - Ensure `--status` uses orchestrator's `show_status()`
   - Ensure all PowerShell script arguments are supported
   - Gracefully ignore `--websocket-uri` (deprecation warning)
   - Gracefully ignore `--thingspeak-enabled` (deprecation warning)
   - Remove interactive mode argument handling

### Phase 5: Verify PowerShell Compatibility

1. **Test PowerShell Script Integration**
   - Verify all CLI arguments from PowerShell script work
   - Test register mode flags (`--extended-registers`, `--coils-only`, etc.)
   - Verify `--websocket-uri` is ignored without error
   - Verify `--thingspeak-enabled` is ignored without error

2. **Test Status Command**
   - Verify `--status` displays correct information
   - Test with active session and without session
   - Verify filter configuration display

3. **Test All CLI Modes**
   - Argument-driven mode (PowerShell use case)
   - Status/list/history commands
   - Telemetry-enabled sessions (Notion, BK devices)

4. **Verify Telemetry Integration**
   - Ensure Notion Sync plugin works
   - Ensure BK8500/BK9206 plugins work
   - Verify graceful degradation when plugins fail
   - Test optional dependency handling

## Implementation Details

### Files to Modify

1. **`src/modbus_logger/orchestrator.py`**
   - Add `show_status()` method
   - Add `_display_startup_info()` helper (or integrate into `start_session()`)
   - Remove HiveMQ plugin registration
   - Remove ThingSpeak plugin registration
   - Remove WebSocket client references

2. **`src/modbus_logger/ui/console_adapter.py`**
   - Extend `show_status()` to accept orchestrator state
   - Ensure Rich fallback works correctly

3. **`src/modbus_logger/telemetry/hivemq.py`**
   - **DELETE** entire file (deprecated)

4. **`src/modbus_logger/telemetry/thingspeak.py`**
   - **DELETE** entire file (deprecated)

5. **`src/modbus_logger/telemetry/__init__.py`**
   - Remove HiveMQ plugin export if present
   - Remove ThingSpeak plugin export if present

6. **`src/modbus_standalone_logger.py`**
   - Remove `StandaloneModbusLogger` class (2000+ lines)
   - Remove `MovingAverageFilter` duplicate (45 lines)
   - Remove `build_legacy_logger()` function
   - Remove `run_legacy_flow()` function
   - Remove `interactive_setup()` method
   - Remove all `_print_*` helper methods
   - Remove WebSocket client methods
   - Remove HiveMQ initialization
   - Remove ThingSpeak coordinator initialization
   - Update `parse_arguments()` to handle `--websocket-uri` gracefully (ignore with warning)
   - Update `parse_arguments()` to handle `--thingspeak-enabled` gracefully (ignore with warning)
   - Update `main()` to use orchestrator exclusively
   - Keep only: imports, `parse_arguments()`, `run_orchestrated_flow()`, `main()`

### Key Considerations

1. **PowerShell Compatibility**: All CLI arguments from PowerShell script must continue to work
2. **Status Display**: Must show real-time connection/logging state from orchestrator
3. **Deprecated Features**: Remove cleanly but gracefully handle legacy arguments (`--websocket-uri`, `--thingspeak-enabled`)
4. **Error Handling**: Graceful degradation when optional dependencies missing
5. **Telemetry**: Ensure Notion Sync and BK plugins continue working after migration
6. **No Interactive Mode**: Remove completely since never used directly

## Success Criteria

- [ ] `modbus_standalone_logger.py` reduced to ≤250 lines
- [ ] Status command works via orchestrator
- [ ] No duplicate code (MovingAverageFilter, helper methods)
- [ ] All PowerShell script CLI arguments work correctly
- [ ] Legacy code removed (StandaloneModbusLogger class)
- [ ] Deprecated features removed (HiveMQ, ThingSpeak, WebSocket client, Interactive mode)
- [ ] Notion Sync and BK telemetry plugins work correctly
- [ ] `--websocket-uri` argument ignored gracefully (no error)
- [ ] `--thingspeak-enabled` argument ignored gracefully (no error)
- [ ] Feature parity verified for PowerShell script use case

