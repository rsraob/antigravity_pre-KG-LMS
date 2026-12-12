"""
permalocal_scheduler.py — Temporal Layer for PermaLocal Designer

A self-contained scheduling module providing:
  • SQLite-backed task CRUD operations
  • Recursive start-date calculation with memoisation & circular-dependency detection
  • Pretty-printed schedule tables
  • Tkinter SchedulerFrame widget (Treeview + dialogs)
  • Canvas-based Gantt chart with coloured bars, timeline labels, and dependency arrows

Architecture: Modular Monolith — this file has zero internal imports from other
project modules and can be tested / used in complete isolation.
"""

import sqlite3
import datetime
import tkinter as tk
from tkinter import ttk, messagebox, simpledialog
import colorsys

# ---------------------------------------------------------------------------
# 1.  DATABASE LAYER
# ---------------------------------------------------------------------------

def init_scheduler_db(conn: sqlite3.Connection) -> None:
    """Create the tasks table if it does not already exist."""
    conn.execute("""
        CREATE TABLE IF NOT EXISTS tasks (
            id              INTEGER PRIMARY KEY AUTOINCREMENT,
            task_name       TEXT    NOT NULL,
            duration_days   INTEGER NOT NULL DEFAULT 1,
            dependency_type TEXT    NOT NULL DEFAULT 'PROJECT_START',
            parent_task_id  INTEGER,
            lag_days        INTEGER DEFAULT 0,
            notes           TEXT    DEFAULT '',
            FOREIGN KEY (parent_task_id) REFERENCES tasks(id)
        );
    """)
    conn.commit()


def add_task(
    conn: sqlite3.Connection,
    task_name: str,
    duration_days: int,
    dependency_type: str = "PROJECT_START",
    parent_task_id: int | None = None,
    lag_days: int = 0,
    notes: str = "",
) -> int:
    """Insert a new task and return its auto-generated ID."""
    cur = conn.execute(
        """
        INSERT INTO tasks (task_name, duration_days, dependency_type, parent_task_id, lag_days, notes)
        VALUES (?, ?, ?, ?, ?, ?)
        """,
        (task_name, duration_days, dependency_type, parent_task_id, lag_days, notes),
    )
    conn.commit()
    return cur.lastrowid


def _row_to_dict(row: sqlite3.Row | tuple, columns: list[str] | None = None) -> dict:
    """Convert a database row to a dictionary."""
    if isinstance(row, sqlite3.Row):
        return dict(row)
    if columns:
        return dict(zip(columns, row))
    col_names = ["id", "task_name", "duration_days", "dependency_type",
                 "parent_task_id", "lag_days", "notes"]
    return dict(zip(col_names, row))


def get_task(conn: sqlite3.Connection, task_id: int) -> dict | None:
    """Fetch a single task by ID.  Returns None when not found."""
    conn.row_factory = sqlite3.Row
    row = conn.execute("SELECT * FROM tasks WHERE id = ?", (task_id,)).fetchone()
    conn.row_factory = None
    if row is None:
        return None
    return dict(row)


def get_all_tasks(conn: sqlite3.Connection) -> list[dict]:
    """Return every task in the database as a list of dicts."""
    conn.row_factory = sqlite3.Row
    rows = conn.execute("SELECT * FROM tasks ORDER BY id").fetchall()
    conn.row_factory = None
    return [dict(r) for r in rows]


def delete_task(conn: sqlite3.Connection, task_id: int) -> bool:
    """Delete a task.  Orphaned children are re-parented to PROJECT_START."""
    task = get_task(conn, task_id)
    if task is None:
        return False
    # Re-parent any children that depended on this task
    conn.execute(
        """
        UPDATE tasks
        SET dependency_type = 'PROJECT_START',
            parent_task_id  = NULL,
            lag_days        = 0
        WHERE parent_task_id = ?
        """,
        (task_id,),
    )
    conn.execute("DELETE FROM tasks WHERE id = ?", (task_id,))
    conn.commit()
    return True


# ---------------------------------------------------------------------------
# 2.  SCHEDULING ENGINE
# ---------------------------------------------------------------------------

class CircularDependencyError(Exception):
    """Raised when a circular chain of task dependencies is detected."""


def calculate_start_date(
    task_id: int,
    project_start: datetime.date,
    conn: sqlite3.Connection,
    cache: dict | None = None,
    _visiting: set | None = None,
) -> datetime.date:
    """Recursively compute the start date of *task_id*.

    Parameters
    ----------
    task_id : int
        The task whose start date we want.
    project_start : datetime.date
        The project's overall start date.
    conn : sqlite3.Connection
        Active database connection.
    cache : dict, optional
        Memoisation dictionary (task_id → date).  Shared across the
        recursion tree for performance.
    _visiting : set, optional
        Internal bookkeeping set used to detect circular dependencies.

    Returns
    -------
    datetime.date

    Raises
    ------
    CircularDependencyError
        If the dependency chain loops back on itself.
    ValueError
        If a required parent task does not exist.
    """
    if cache is None:
        cache = {}
    if _visiting is None:
        _visiting = set()

    # Already computed — return cached result
    if task_id in cache:
        return cache[task_id]

    # Circular-dependency guard
    if task_id in _visiting:
        raise CircularDependencyError(
            f"Circular dependency detected involving task ID {task_id}"
        )
    _visiting.add(task_id)

    task = get_task(conn, task_id)
    if task is None:
        raise ValueError(f"Task with ID {task_id} does not exist.")

    if task["dependency_type"] == "PROJECT_START":
        start = project_start + datetime.timedelta(days=task["lag_days"])
    elif task["dependency_type"] == "AFTER_TASK":
        parent_id = task["parent_task_id"]
        if parent_id is None:
            raise ValueError(
                f"Task {task_id} has dependency_type='AFTER_TASK' but no parent_task_id."
            )
        parent = get_task(conn, parent_id)
        if parent is None:
            raise ValueError(
                f"Parent task {parent_id} referenced by task {task_id} does not exist."
            )
        parent_start = calculate_start_date(
            parent_id, project_start, conn, cache, _visiting
        )
        start = parent_start + datetime.timedelta(
            days=parent["duration_days"] + task["lag_days"]
        )
    else:
        raise ValueError(
            f"Unknown dependency_type '{task['dependency_type']}' for task {task_id}."
        )

    _visiting.discard(task_id)
    cache[task_id] = start
    return start


def get_schedule(
    conn: sqlite3.Connection,
    project_start_str: str,
) -> list[dict]:
    """Build a full schedule sorted chronologically.

    Parameters
    ----------
    conn : sqlite3.Connection
    project_start_str : str
        ISO-format date string, e.g. ``"2025-06-01"``.

    Returns
    -------
    list[dict]
        Each dict contains: task_id, task_name, start_date, end_date,
        duration_days, dependency_type, parent_task_id, lag_days, notes.
    """
    project_start = datetime.date.fromisoformat(project_start_str)
    tasks = get_all_tasks(conn)
    cache: dict[int, datetime.date] = {}
    schedule: list[dict] = []

    for t in tasks:
        try:
            start = calculate_start_date(t["id"], project_start, conn, cache)
        except (CircularDependencyError, ValueError) as exc:
            # Include the error in the schedule entry so the UI can surface it
            schedule.append({
                "task_id": t["id"],
                "task_name": t["task_name"],
                "start_date": "ERROR",
                "end_date": "ERROR",
                "duration_days": t["duration_days"],
                "dependency_type": t["dependency_type"],
                "parent_task_id": t["parent_task_id"],
                "lag_days": t["lag_days"],
                "notes": f"[ERROR] {exc}",
            })
            continue

        end = start + datetime.timedelta(days=t["duration_days"] - 1)
        schedule.append({
            "task_id": t["id"],
            "task_name": t["task_name"],
            "start_date": start.isoformat(),
            "end_date": end.isoformat(),
            "duration_days": t["duration_days"],
            "dependency_type": t["dependency_type"],
            "parent_task_id": t["parent_task_id"],
            "lag_days": t["lag_days"],
            "notes": t["notes"],
        })

    schedule.sort(key=lambda s: s["start_date"])
    return schedule


def print_schedule(schedule: list[dict]) -> None:
    """Pretty-print the schedule as a formatted table to stdout."""
    if not schedule:
        print("  (no tasks)")
        return

    headers = ["ID", "Task Name", "Duration", "Depends On", "Lag",
               "Start Date", "End Date", "Notes"]
    rows: list[list[str]] = []
    for s in schedule:
        dep_str = s["dependency_type"]
        if s["dependency_type"] == "AFTER_TASK" and s.get("parent_task_id"):
            dep_str = f"After #{s['parent_task_id']}"
        rows.append([
            str(s["task_id"]),
            s["task_name"],
            str(s["duration_days"]),
            dep_str,
            str(s.get("lag_days", 0)),
            str(s["start_date"]),
            str(s["end_date"]),
            s.get("notes", "")[:40],
        ])

    # Compute column widths
    col_widths = [len(h) for h in headers]
    for row in rows:
        for i, cell in enumerate(row):
            col_widths[i] = max(col_widths[i], len(cell))

    def _fmt(cells: list[str]) -> str:
        return " | ".join(c.ljust(col_widths[i]) for i, c in enumerate(cells))

    separator = "-+-".join("-" * w for w in col_widths)
    print(f"  {_fmt(headers)}")
    print(f"  {separator}")
    for row in rows:
        print(f"  {_fmt(row)}")


# ---------------------------------------------------------------------------
# 3.  TKINTER UI — Add-Task Dialog
# ---------------------------------------------------------------------------

class AddTaskDialog(tk.Toplevel):
    """Modal dialog for adding a new task."""

    def __init__(self, parent: tk.Widget, conn: sqlite3.Connection):
        super().__init__(parent)
        self.conn = conn
        self.result: int | None = None   # will hold the new task ID

        self.title("Add New Task")
        self.resizable(False, False)
        self.grab_set()

        pad = dict(padx=8, pady=4)

        # --- Task Name ---
        tk.Label(self, text="Task Name:").grid(row=0, column=0, sticky="e", **pad)
        self.name_var = tk.StringVar()
        tk.Entry(self, textvariable=self.name_var, width=30).grid(
            row=0, column=1, **pad
        )

        # --- Duration ---
        tk.Label(self, text="Duration (days):").grid(row=1, column=0, sticky="e", **pad)
        self.dur_var = tk.StringVar(value="1")
        tk.Entry(self, textvariable=self.dur_var, width=10).grid(
            row=1, column=1, sticky="w", **pad
        )

        # --- Dependency Type ---
        tk.Label(self, text="Dependency Type:").grid(row=2, column=0, sticky="e", **pad)
        self.dep_var = tk.StringVar(value="PROJECT_START")
        dep_combo = ttk.Combobox(
            self,
            textvariable=self.dep_var,
            values=["PROJECT_START", "AFTER_TASK"],
            state="readonly",
            width=18,
        )
        dep_combo.grid(row=2, column=1, sticky="w", **pad)

        # --- Parent Task ---
        tk.Label(self, text="Parent Task:").grid(row=3, column=0, sticky="e", **pad)
        self.tasks_map: dict[str, int] = {}   # display string → task id
        existing = get_all_tasks(conn)
        display_list = ["(none)"]
        for t in existing:
            label = f"#{t['id']}  {t['task_name']}"
            display_list.append(label)
            self.tasks_map[label] = t["id"]

        self.parent_var = tk.StringVar(value="(none)")
        parent_combo = ttk.Combobox(
            self,
            textvariable=self.parent_var,
            values=display_list,
            state="readonly",
            width=28,
        )
        parent_combo.grid(row=3, column=1, sticky="w", **pad)

        # --- Lag Days ---
        tk.Label(self, text="Lag (days):").grid(row=4, column=0, sticky="e", **pad)
        self.lag_var = tk.StringVar(value="0")
        tk.Entry(self, textvariable=self.lag_var, width=10).grid(
            row=4, column=1, sticky="w", **pad
        )

        # --- Notes ---
        tk.Label(self, text="Notes:").grid(row=5, column=0, sticky="ne", **pad)
        self.notes_text = tk.Text(self, width=30, height=3)
        self.notes_text.grid(row=5, column=1, **pad)

        # --- Buttons ---
        btn_frame = tk.Frame(self)
        btn_frame.grid(row=6, column=0, columnspan=2, pady=10)
        tk.Button(btn_frame, text="Add", width=10, command=self._on_add).pack(
            side="left", padx=5
        )
        tk.Button(btn_frame, text="Cancel", width=10, command=self.destroy).pack(
            side="left", padx=5
        )

        self.protocol("WM_DELETE_WINDOW", self.destroy)

    def _on_add(self) -> None:
        name = self.name_var.get().strip()
        if not name:
            messagebox.showwarning("Validation", "Task name is required.", parent=self)
            return
        try:
            duration = int(self.dur_var.get())
            if duration < 1:
                raise ValueError
        except ValueError:
            messagebox.showwarning(
                "Validation", "Duration must be a positive integer.", parent=self
            )
            return
        try:
            lag = int(self.lag_var.get())
        except ValueError:
            messagebox.showwarning(
                "Validation", "Lag must be an integer.", parent=self
            )
            return

        dep_type = self.dep_var.get()
        parent_id: int | None = None
        if dep_type == "AFTER_TASK":
            parent_label = self.parent_var.get()
            parent_id = self.tasks_map.get(parent_label)
            if parent_id is None:
                messagebox.showwarning(
                    "Validation",
                    "Select a parent task when using AFTER_TASK dependency.",
                    parent=self,
                )
                return

        notes = self.notes_text.get("1.0", "end").strip()
        self.result = add_task(
            self.conn, name, duration, dep_type, parent_id, lag, notes
        )
        self.destroy()


# ---------------------------------------------------------------------------
# 4.  TKINTER UI — Gantt Chart Canvas
# ---------------------------------------------------------------------------

def _generate_colors(n: int) -> list[str]:
    """Return *n* visually distinct hex colour strings."""
    colors: list[str] = []
    for i in range(n):
        hue = i / max(n, 1)
        r, g, b = colorsys.hls_to_rgb(hue, 0.55, 0.65)
        colors.append(f"#{int(r*255):02x}{int(g*255):02x}{int(b*255):02x}")
    return colors


class GanttCanvas(tk.Frame):
    """A simple Canvas-based Gantt chart widget."""

    BAR_HEIGHT = 24
    ROW_SPACING = 8
    LEFT_MARGIN = 170
    TOP_MARGIN = 40
    PIXELS_PER_DAY = 18
    BOTTOM_MARGIN = 30

    def __init__(self, parent: tk.Widget, **kwargs):
        super().__init__(parent, **kwargs)
        self.canvas = tk.Canvas(self, bg="white", highlightthickness=0)
        self.h_scroll = tk.Scrollbar(self, orient="horizontal", command=self.canvas.xview)
        self.v_scroll = tk.Scrollbar(self, orient="vertical", command=self.canvas.yview)
        self.canvas.configure(
            xscrollcommand=self.h_scroll.set,
            yscrollcommand=self.v_scroll.set,
        )
        self.canvas.grid(row=0, column=0, sticky="nsew")
        self.v_scroll.grid(row=0, column=1, sticky="ns")
        self.h_scroll.grid(row=1, column=0, sticky="ew")
        self.grid_rowconfigure(0, weight=1)
        self.grid_columnconfigure(0, weight=1)

    def draw(self, schedule: list[dict], project_start_str: str) -> None:
        """Render the Gantt chart from a schedule list."""
        self.canvas.delete("all")
        if not schedule:
            self.canvas.create_text(
                200, 60, text="No tasks to display.", font=("Segoe UI", 11)
            )
            return

        project_start = datetime.date.fromisoformat(project_start_str)

        # Filter out error entries
        valid = [s for s in schedule if s["start_date"] != "ERROR"]
        if not valid:
            self.canvas.create_text(
                200, 60,
                text="All tasks have errors — cannot draw chart.",
                font=("Segoe UI", 11),
            )
            return

        # Determine timeline span
        all_starts = [datetime.date.fromisoformat(s["start_date"]) for s in valid]
        all_ends = [datetime.date.fromisoformat(s["end_date"]) for s in valid]
        min_date = min(all_starts + [project_start])
        max_date = max(all_ends)
        total_days = (max_date - min_date).days + 2  # small padding

        lm = self.LEFT_MARGIN
        tm = self.TOP_MARGIN
        ppd = self.PIXELS_PER_DAY
        bh = self.BAR_HEIGHT
        rs = self.ROW_SPACING

        chart_width = lm + total_days * ppd + 40
        chart_height = tm + len(valid) * (bh + rs) + self.BOTTOM_MARGIN

        self.canvas.configure(scrollregion=(0, 0, chart_width, chart_height))

        # --- Draw timeline axis ---
        # Tick every N days where N adapts to total span
        if total_days <= 30:
            tick_step = 1
        elif total_days <= 90:
            tick_step = 7
        else:
            tick_step = 14

        for d in range(0, total_days + 1, tick_step):
            x = lm + d * ppd
            date_label = (min_date + datetime.timedelta(days=d)).strftime("%m/%d")
            self.canvas.create_line(x, tm - 5, x, chart_height - self.BOTTOM_MARGIN,
                                    fill="#e0e0e0", dash=(2, 4))
            self.canvas.create_text(x, tm - 15, text=date_label,
                                    font=("Segoe UI", 7), angle=45, anchor="e")

        # Header line
        self.canvas.create_line(lm, tm, chart_width, tm, fill="#aaa")

        # --- Assign colours ---
        colors = _generate_colors(len(valid))

        # Build lookup for bar positions (task_id → (cx_start, cy_mid))
        bar_positions: dict[int, tuple[int, int]] = {}

        for idx, entry in enumerate(valid):
            y = tm + idx * (bh + rs) + rs // 2
            start_d = datetime.date.fromisoformat(entry["start_date"])
            end_d = datetime.date.fromisoformat(entry["end_date"])
            x1 = lm + (start_d - min_date).days * ppd
            x2 = lm + ((end_d - min_date).days + 1) * ppd
            color = colors[idx]

            # Task label on the left
            self.canvas.create_text(
                lm - 8, y + bh // 2,
                text=f"#{entry['task_id']}  {entry['task_name'][:18]}",
                anchor="e",
                font=("Segoe UI", 8),
            )

            # Bar
            self.canvas.create_rectangle(
                x1, y, x2, y + bh,
                fill=color, outline="#333", width=1,
            )

            # Duration label inside bar
            bar_text = f"{entry['duration_days']}d"
            if (x2 - x1) > 30:
                self.canvas.create_text(
                    (x1 + x2) // 2, y + bh // 2,
                    text=bar_text,
                    font=("Segoe UI", 7, "bold"),
                    fill="white",
                )

            bar_positions[entry["task_id"]] = (x1, y + bh // 2)

        # --- Dependency arrows ---
        for idx, entry in enumerate(valid):
            if entry["dependency_type"] == "AFTER_TASK" and entry.get("parent_task_id"):
                parent_id = entry["parent_task_id"]
                child_id = entry["task_id"]
                if parent_id in bar_positions and child_id in bar_positions:
                    # Arrow from end of parent bar to start of child bar
                    parent_entry = next(
                        (v for v in valid if v["task_id"] == parent_id), None
                    )
                    if parent_entry and parent_entry["end_date"] != "ERROR":
                        p_end = datetime.date.fromisoformat(parent_entry["end_date"])
                        px = lm + ((p_end - min_date).days + 1) * ppd
                        py = bar_positions[parent_id][1]
                        cx, cy = bar_positions[child_id]
                        # Draw an L-shaped connector with arrowhead
                        mid_x = px + 6
                        self.canvas.create_line(
                            px, py, mid_x, py,
                            fill="#555", width=1.5,
                        )
                        self.canvas.create_line(
                            mid_x, py, mid_x, cy,
                            fill="#555", width=1.5,
                        )
                        self.canvas.create_line(
                            mid_x, cy, cx, cy,
                            fill="#555", width=1.5,
                            arrow="last", arrowshape=(8, 10, 4),
                        )

        # --- Chart title ---
        self.canvas.create_text(
            lm + (total_days * ppd) // 2, 12,
            text="Project Gantt Chart",
            font=("Segoe UI", 11, "bold"),
            fill="#333",
        )


# ---------------------------------------------------------------------------
# 5.  TKINTER UI — SchedulerFrame
# ---------------------------------------------------------------------------

class SchedulerFrame(tk.Frame):
    """Main scheduling widget — embeds Treeview, controls, and Gantt chart."""

    def __init__(self, parent: tk.Widget, conn: sqlite3.Connection, **kwargs):
        super().__init__(parent, **kwargs)
        self.conn = conn
        init_scheduler_db(conn)

        # ---- Top controls ----
        ctrl = tk.Frame(self)
        ctrl.pack(fill="x", padx=6, pady=4)

        tk.Label(ctrl, text="Project Start Date:").pack(side="left")
        self.start_var = tk.StringVar(value=datetime.date.today().isoformat())
        tk.Entry(ctrl, textvariable=self.start_var, width=12).pack(
            side="left", padx=4
        )

        tk.Button(ctrl, text="Calculate Schedule", command=self._calculate).pack(
            side="left", padx=6
        )
        tk.Button(ctrl, text="Add Task", command=self._add_task).pack(
            side="left", padx=4
        )
        tk.Button(ctrl, text="Delete Task", command=self._delete_task).pack(
            side="left", padx=4
        )

        # ---- Treeview ----
        columns = ("task_name", "duration", "depends_on", "lag",
                    "start_date", "end_date")
        tree_frame = tk.Frame(self)
        tree_frame.pack(fill="both", expand=True, padx=6, pady=(2, 0))

        self.tree = ttk.Treeview(
            tree_frame, columns=columns, show="headings", height=10
        )
        self.tree.heading("task_name", text="Task Name")
        self.tree.heading("duration", text="Duration")
        self.tree.heading("depends_on", text="Depends On")
        self.tree.heading("lag", text="Lag")
        self.tree.heading("start_date", text="Start Date")
        self.tree.heading("end_date", text="End Date")

        self.tree.column("task_name", width=180)
        self.tree.column("duration", width=70, anchor="center")
        self.tree.column("depends_on", width=130)
        self.tree.column("lag", width=50, anchor="center")
        self.tree.column("start_date", width=100, anchor="center")
        self.tree.column("end_date", width=100, anchor="center")

        vsb = ttk.Scrollbar(tree_frame, orient="vertical", command=self.tree.yview)
        self.tree.configure(yscrollcommand=vsb.set)
        self.tree.pack(side="left", fill="both", expand=True)
        vsb.pack(side="right", fill="y")

        # ---- Gantt chart ----
        self.gantt = GanttCanvas(self, height=220)
        self.gantt.pack(fill="both", expand=True, padx=6, pady=6)

        # Initial load
        self.refresh()

    # -- public API --

    def refresh(self) -> None:
        """Reload tasks from the database and update the Treeview."""
        for item in self.tree.get_children():
            self.tree.delete(item)

        tasks = get_all_tasks(self.conn)
        for t in tasks:
            dep_str = t["dependency_type"]
            if t["dependency_type"] == "AFTER_TASK" and t["parent_task_id"]:
                dep_str = f"After #{t['parent_task_id']}"
            self.tree.insert(
                "", "end",
                iid=str(t["id"]),
                values=(
                    t["task_name"],
                    t["duration_days"],
                    dep_str,
                    t["lag_days"],
                    "",   # start_date — filled on Calculate
                    "",   # end_date
                ),
            )

    # -- private handlers --

    def _add_task(self) -> None:
        dlg = AddTaskDialog(self, self.conn)
        self.wait_window(dlg)
        if dlg.result is not None:
            self.refresh()

    def _delete_task(self) -> None:
        sel = self.tree.selection()
        if not sel:
            messagebox.showinfo("Delete", "Select a task first.")
            return
        task_id = int(sel[0])
        task = get_task(self.conn, task_id)
        if task and messagebox.askyesno(
            "Confirm Delete",
            f"Delete task #{task_id} '{task['task_name']}'?\n"
            "Children will be re-parented to PROJECT_START.",
        ):
            delete_task(self.conn, task_id)
            self.refresh()

    def _calculate(self) -> None:
        start_str = self.start_var.get().strip()
        try:
            datetime.date.fromisoformat(start_str)
        except ValueError:
            messagebox.showerror(
                "Invalid Date",
                "Enter a valid date in YYYY-MM-DD format.",
            )
            return

        schedule = get_schedule(self.conn, start_str)

        # Update Treeview with computed dates
        for item in self.tree.get_children():
            self.tree.delete(item)

        for s in schedule:
            dep_str = s["dependency_type"]
            if s["dependency_type"] == "AFTER_TASK" and s.get("parent_task_id"):
                dep_str = f"After #{s['parent_task_id']}"
            self.tree.insert(
                "", "end",
                iid=str(s["task_id"]),
                values=(
                    s["task_name"],
                    s["duration_days"],
                    dep_str,
                    s.get("lag_days", 0),
                    s["start_date"],
                    s["end_date"],
                ),
            )

        # Redraw Gantt
        self.gantt.draw(schedule, start_str)


# ---------------------------------------------------------------------------
# 6.  TEST BLOCK
# ---------------------------------------------------------------------------

if __name__ == "__main__":
    # ---- In-memory database tests ----
    conn = sqlite3.connect(":memory:")
    init_scheduler_db(conn)

    # 5 sample tasks with mixed dependencies
    t1 = add_task(conn, "Prepare Soil Beds", 7,
                  notes="Deep mulch, compost layering")
    t2 = add_task(conn, "Plant Nitrogen Fixers", 3,
                  dependency_type="AFTER_TASK", parent_task_id=t1, lag_days=2,
                  notes="Clover, vetch, beans")
    t3 = add_task(conn, "Install Irrigation", 5,
                  dependency_type="PROJECT_START", lag_days=1,
                  notes="Drip lines on timer")
    t4 = add_task(conn, "Transplant Perennials", 4,
                  dependency_type="AFTER_TASK", parent_task_id=t2, lag_days=1,
                  notes="Fruit trees, berry bushes")
    t5 = add_task(conn, "Mulch & Document", 2,
                  dependency_type="AFTER_TASK", parent_task_id=t4, lag_days=0,
                  notes="Wood-chip mulch, photo log")

    # Verify task retrieval
    assert get_task(conn, t1) is not None, "get_task failed"
    assert len(get_all_tasks(conn)) == 5, "get_all_tasks count mismatch"

    # Calculate schedule from 2025-06-01
    print("\n╔══════════════════════════════════════════════════════════╗")
    print("║       PermaLocal Scheduler — Schedule Output           ║")
    print("╚══════════════════════════════════════════════════════════╝\n")

    schedule = get_schedule(conn, "2025-06-01")
    print_schedule(schedule)

    # Basic assertions on computed dates
    lookup = {s["task_id"]: s for s in schedule}
    assert lookup[t1]["start_date"] == "2025-06-01"
    assert lookup[t1]["end_date"] == "2025-06-07"
    # t2 starts after t1 (7d) + lag 2 → day 9 → June 10
    assert lookup[t2]["start_date"] == "2025-06-10"
    assert lookup[t2]["end_date"] == "2025-06-12"
    # t3 starts at project start + 1 lag → June 2
    assert lookup[t3]["start_date"] == "2025-06-02"
    # t4 after t2 (ends June 12) + lag 1 → June 14
    assert lookup[t4]["start_date"] == "2025-06-14"
    # t5 after t4 (ends June 17) + lag 0 → June 18
    assert lookup[t5]["start_date"] == "2025-06-18"

    # Test circular dependency detection
    conn2 = sqlite3.connect(":memory:")
    init_scheduler_db(conn2)
    ca = add_task(conn2, "A", 1, dependency_type="AFTER_TASK", parent_task_id=None)
    cb = add_task(conn2, "B", 1, dependency_type="AFTER_TASK", parent_task_id=ca)
    # Manually create a cycle: A depends on B, B depends on A
    conn2.execute("UPDATE tasks SET parent_task_id = ? WHERE id = ?", (cb, ca))
    conn2.commit()
    try:
        calculate_start_date(ca, datetime.date(2025, 1, 1), conn2)
        assert False, "Should have raised CircularDependencyError"
    except CircularDependencyError:
        pass  # expected

    # Test delete with orphan handling
    delete_task(conn, t2)
    t4_after = get_task(conn, t4)
    assert t4_after["dependency_type"] == "PROJECT_START", \
        "Orphaned child not re-parented"
    assert t4_after["parent_task_id"] is None

    print("\n  ✓ All tests passed for permalocal_scheduler\n")
    conn.close()
    conn2.close()
