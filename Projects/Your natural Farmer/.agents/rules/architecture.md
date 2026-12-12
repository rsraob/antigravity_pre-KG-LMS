# Architecture Rule: Modular Monolith

## Principle
PermaLocal Designer follows a **Modular Monolith** architecture. Each subsystem is a standalone Python module with clearly defined boundaries.

## Modules
| Module | Responsibility | Isolation Guarantee |
|--------|---------------|---------------------|
| `permalocal_library.py` | SQLite database CRUD + Treeview UI | Must never crash due to map or scheduler errors |
| `permalocal_map_engine.py` | Tkinter Canvas, physics, snapping | If this crashes, the database MUST remain safe |
| `permalocal_ai.py` | Async OpenFarm API worker | Runs in background thread; never blocks Tkinter main loop |
| `permalocal_scheduler.py` | Gantt scheduler with dependency resolution | Pure logic; no direct DB writes outside its own table |
| `main.py` | Orchestrator — imports modules, builds tabbed UI | Catches exceptions from child modules gracefully |

## Rules
1. **No Cross-Module Imports Between Feature Modules.** `permalocal_map_engine` must NOT import `permalocal_library` directly. All data exchange flows through `main.py` via callbacks or shared data structures.
2. **Database Safety.** All SQLite operations use `try/except` with rollback. The database connection is owned by the Data Layer and passed as a reference where needed.
3. **Crash Isolation.** If the Map Engine raises an unhandled exception, `main.py` must catch it and display an error dialog — the application must NOT terminate and the database must remain consistent.
4. **Thread Safety.** The AI layer runs API calls in a background thread using `threading.Thread`. It communicates results back to the main thread via `widget.after()` callbacks.
