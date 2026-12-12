# PERMALOCAL DESIGNER – MASTER SPECIFICATION

**Version:** 1.0
**Type:** Desktop Application (Local-First)
**Stack:** Python 3.x, Tkinter (UI), SQLite (Data), Requests (API)

## 1. PROJECT OVERVIEW

A local-first permaculture design tool that requires no login. It manages a plant library with AI auto-fill, a mapping engine with collision detection/snapping, a project scheduler, and a report generator.

**Core Philosophy:**

* **Modular:** Changes in AI or Map modules must not break the Database.
* **Local:** Data lives in `permalocal.db` on the user's laptop.
* **Offline-First:** Internet is only used for Map Tiles and AI Data fetching.

## 2. FILE STRUCTURE

The application must follow this specific modular structure:

* `main.py` (The entry point and Tab Manager)
* `permalocal_library.py` (Module A: Database & UI for Plants)
* `permalocal_ai.py` (Module B: API Connectivity)
* `permalocal_map_engine.py` (Module C: The Physics, Grid, and Drawing Logic)
* `permalocal_scheduler.py` (Module F: Task Dependency Logic)
* `permalocal_reporter.py` (Module E: PDF Generation)
* `assets/` (Folder for storing user plant images)

## 3. DATABASE SCHEMA (SQLite)

**File:** `permalocal.db`

### Table: `plants`

* `id` (PK)
* `scientific_name` (Text, Not Null)
* `common_name` (Text)
* `cultivar` (Text, Default 'Species')
* `height` (Real, Meters)
* `canopy_size` (Real, Diameter in Meters)
* `spacing_buffer` (Real, Meters) - *Extra space required around canopy.*
* `sun_req` (Text)
* `image_path` (Text)
* `notes` (Text)
* **CONSTRAINT:** `UNIQUE(scientific_name, cultivar, notes)` to allow multiple cultivars but prevent exact duplicates.

### Table: `projects`

* `id` (PK)
* `name`, `client`, `start_date`
* `gps_lat`, `gps_long`, `altitude`
* `soil_data`, `history`, `hazards`

### Table: `tasks` (Scheduler)

* `id` (PK), `project_id` (FK)
* `name`, `category`
* `duration_days` (Int)
* `dependency_type` (Text: 'PROJECT_START' or 'AFTER_TASK')
* `parent_task_id` (Int, Nullable)
* `lag_days` (Int)

---

## 4. MODULE SPECIFICATIONS

### MODULE A: The Library (`permalocal_library.py`)

* **View:** Grid/Table view of plants.
* **UI Features:**
* Form to add plants manually.
* "Project Checkbox": Toggle to include a plant in the current design.
* "Super Button" (Auto-Fill): Iterates through rows with empty `height`/`canopy` and calls Module B.


* **Image Handling:** Store file paths only. Display thumbnails in UI.

### MODULE B: The Botanist (`permalocal_ai.py`)

* **Function:** `search_and_fill(scientific_name)`
* **Source:** OpenFarm API (or similar free ecological API).
* **Logic:** Fetch Height and Spread (Canopy). Convert all units to **Meters**.
* **Error Handling:** Fail silently if offline; return `None`.

### MODULE C: The Mapper (`permalocal_map_engine.py`)

* **Canvas:** Tkinter Canvas.
* **Scale:** User defined (e.g., 10 pixels = 1 meter).
* **Features:**
1. **Grid:** Draw faint lines every X meters.
2. **Obstacles:** Ability to draw "Ponds" (Rect/Poly) and "Existing Trees" (Circle). These are static collision objects.
3. **Templates (Guilds):**
* Allow grouping plants into a "Square".
* **Constraint:** Templates must align to Cardinal Directions (North/South). Reset rotation if user tries to spin them off-axis.


4. **Collision Physics:**
* *Rule 1 (Roots):* No two center points < 0.5m.
* *Rule 2 (Canopy):* Tree-on-Tree overlap = **Banned**. Tree-on-GroundCover overlap = **Allowed**.


5. **Snapping Logic (The Magnet):**
* If a user drags a plant within threshold of another, snap to:
* `Distance = r1 + r2 + buffer1 + buffer2`.
* Force the "Kissing Canopies" placement.


6. **Controls:** Mouse drag. Keyboard arrows to nudge (Arrow=10cm, Shift+Arrow=1m).



### MODULE F: The Scheduler (`permalocal_scheduler.py`)

* **Inputs:** Task Name, Duration, Dependency (Start Date + X days OR Task A + X days).
* **Logic:** Recursive function to calculate actual calendar dates based on the Project Start Date.
* **Visual:** Treeview showing Task Name, Calculated Start Date, Calculated End Date.

### MODULE E: The Reporter (`permalocal_reporter.py`)

* **Output:** Text/PDF.
* **Sections:**
1. **Site Info:** (Lat/Long, Altitude, Soil - from Project DB).
2. **Bill of Quantities:** Scan the Map (Module C), count species/cultivars, sum them up.
3. **Implementation Schedule:** formatted output from Module F.
4. **Warnings:** List any manual overrides where overlaps occurred.



---

## 5. ALGORITHM REFERENCE

### A. Snap/Collision Math

```python
def check_placement(new, existing):
    dist = sqrt((new.x - existing.x)**2 + (new.y - existing.y)**2)
    required_dist = new.radius + existing.radius + new.buffer + existing.buffer
    
    # Root Collision (Hard Fail)
    if dist < 0.5: return FAIL
    
    # Canopy Collision (Conditional)
    if dist < required_dist:
        if new.type == 'Tree' and existing.type == 'Tree': return FAIL
        if new.type == 'GroundCover': return PASS # Layering allowed

```

### B. Dependency Date Calculation

```python
def get_start_date(task, project_start):
    if task.dependency == 'PROJECT_START':
        return project_start + task.lag
    elif task.dependency == 'AFTER_TASK':
        parent_end = get_end_date(task.parent_id)
        return parent_end + task.lag

```

## 6. IMPLEMENTATION PHASES

1. **Phase 1:** Setup SQLite DB and Library UI.
2. **Phase 2:** Implement AI Worker and "Super Button".
3. **Phase 3:** Build Map Canvas, Grid, and Obstacle drawing.
4. **Phase 4:** Add Plant Drag-and-Drop, Collision Detection, and Snapping.
5. **Phase 5:** Build Scheduler Logic.
6. **Phase 6:** Bind Report Generator to all modules.
