"""
permalocal_library.py — Data Layer for PermaLocal Designer
==========================================================
Self-contained module providing:
  • SQLite-backed plant database (CRUD operations)
  • PlantLibraryFrame (tk.Frame) with ttk.Treeview + Add/Edit/Delete dialogs

Architecture: Modular Monolith — crash-safe, all DB ops wrapped in try/except.
"""

import sqlite3
import tkinter as tk
from tkinter import ttk, messagebox
from typing import Optional, Callable

# ---------------------------------------------------------------------------
# Database Constants
# ---------------------------------------------------------------------------

_SCHEMA_SQL = """
CREATE TABLE IF NOT EXISTS plants (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    scientific_name TEXT    NOT NULL,
    cultivar        TEXT    DEFAULT '',
    height          REAL,
    canopy_size     REAL,
    spacing_buffer  REAL    DEFAULT 0.5,
    plant_type      TEXT    DEFAULT 'TREE',
    image_path      TEXT    DEFAULT '',
    notes           TEXT    DEFAULT '',
    UNIQUE(scientific_name, cultivar, notes)
);
"""

PLANT_TYPES = ["TREE", "SHRUB", "HERB", "VINE", "GROUNDCOVER", "GRASS", "FUNGUS"]

# ---------------------------------------------------------------------------
# Database Functions
# ---------------------------------------------------------------------------


def init_db(db_path: str) -> sqlite3.Connection:
    """Create / open the database and ensure the schema exists.

    Parameters
    ----------
    db_path : str
        Filesystem path for the SQLite file, or ``":memory:"`` for an
        in-memory database.

    Returns
    -------
    sqlite3.Connection
        An open connection with ``row_factory`` set to ``sqlite3.Row``.
    """
    try:
        conn = sqlite3.connect(db_path)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA journal_mode=WAL;")
        conn.executescript(_SCHEMA_SQL)
        conn.commit()
        return conn
    except sqlite3.Error as exc:
        print(f"[permalocal_library] DB init error: {exc}")
        raise


def add_plant(conn: sqlite3.Connection, **kwargs) -> int:
    """Insert a new plant row.

    Parameters
    ----------
    conn : sqlite3.Connection
    **kwargs
        Column-name / value pairs (see schema for valid columns).

    Returns
    -------
    int
        The ``rowid`` of the newly inserted plant.

    Raises
    ------
    sqlite3.IntegrityError
        If the (scientific_name, cultivar, notes) combination already exists.
    """
    columns = list(kwargs.keys())
    placeholders = ", ".join("?" for _ in columns)
    col_str = ", ".join(columns)
    values = list(kwargs.values())

    sql = f"INSERT INTO plants ({col_str}) VALUES ({placeholders})"
    try:
        cursor = conn.execute(sql, values)
        conn.commit()
        return cursor.lastrowid
    except sqlite3.Error as exc:
        conn.rollback()
        print(f"[permalocal_library] add_plant error: {exc}")
        raise


def get_all_plants(conn: sqlite3.Connection) -> list[dict]:
    """Return every plant row as a list of dicts."""
    try:
        cursor = conn.execute("SELECT * FROM plants ORDER BY scientific_name")
        return [dict(row) for row in cursor.fetchall()]
    except sqlite3.Error as exc:
        print(f"[permalocal_library] get_all_plants error: {exc}")
        return []


def get_plant_by_id(conn: sqlite3.Connection, plant_id: int) -> dict:
    """Return a single plant dict, or an empty dict if not found."""
    try:
        cursor = conn.execute("SELECT * FROM plants WHERE id = ?", (plant_id,))
        row = cursor.fetchone()
        return dict(row) if row else {}
    except sqlite3.Error as exc:
        print(f"[permalocal_library] get_plant_by_id error: {exc}")
        return {}


def update_plant(conn: sqlite3.Connection, plant_id: int, **kwargs) -> bool:
    """Update specific fields of an existing plant.

    Returns ``True`` on success, ``False`` on failure or no-op.
    """
    if not kwargs:
        return False

    set_clause = ", ".join(f"{col} = ?" for col in kwargs)
    values = list(kwargs.values()) + [plant_id]

    sql = f"UPDATE plants SET {set_clause} WHERE id = ?"
    try:
        cursor = conn.execute(sql, values)
        conn.commit()
        return cursor.rowcount > 0
    except sqlite3.Error as exc:
        conn.rollback()
        print(f"[permalocal_library] update_plant error: {exc}")
        return False


def delete_plant(conn: sqlite3.Connection, plant_id: int) -> bool:
    """Delete a plant by ID.  Returns ``True`` if a row was removed."""
    try:
        cursor = conn.execute("DELETE FROM plants WHERE id = ?", (plant_id,))
        conn.commit()
        return cursor.rowcount > 0
    except sqlite3.Error as exc:
        conn.rollback()
        print(f"[permalocal_library] delete_plant error: {exc}")
        return False


# ---------------------------------------------------------------------------
# Tkinter Dialog — Add / Edit Plant
# ---------------------------------------------------------------------------

class _PlantDialog(tk.Toplevel):
    """Modal dialog for adding or editing a plant record."""

    _FIELD_DEFS = [
        ("scientific_name", "Scientific Name *", str),
        ("cultivar",        "Cultivar",          str),
        ("height",          "Height (m)",        float),
        ("canopy_size",     "Canopy Size (m)",   float),
        ("spacing_buffer",  "Spacing Buffer (m)", float),
        ("plant_type",      "Plant Type",        str),
        ("image_path",      "Image Path",        str),
        ("notes",           "Notes",             str),
    ]

    def __init__(self, parent: tk.Widget, title: str = "Plant",
                 plant_data: Optional[dict] = None):
        super().__init__(parent)
        self.title(title)
        self.resizable(False, False)
        self.grab_set()

        self.result: Optional[dict] = None
        self._entries: dict[str, tk.Widget] = {}

        self._build_form(plant_data or {})
        self._center_on_parent(parent)
        self.protocol("WM_DELETE_WINDOW", self._on_cancel)
        self.wait_window(self)

    # ---- layout ----------------------------------------------------------

    def _build_form(self, data: dict):
        pad = {"padx": 8, "pady": 4}
        frame = ttk.Frame(self, padding=12)
        frame.pack(fill="both", expand=True)

        for idx, (key, label, _) in enumerate(self._FIELD_DEFS):
            ttk.Label(frame, text=label, font=("Segoe UI", 10))\
                .grid(row=idx, column=0, sticky="w", **pad)

            if key == "plant_type":
                combo = ttk.Combobox(frame, values=PLANT_TYPES,
                                     state="readonly", width=28,
                                     font=("Segoe UI", 10))
                combo.set(data.get(key, "TREE"))
                combo.grid(row=idx, column=1, sticky="ew", **pad)
                self._entries[key] = combo
            elif key == "notes":
                txt = tk.Text(frame, width=30, height=3,
                              font=("Segoe UI", 10), wrap="word")
                txt.insert("1.0", str(data.get(key, "")))
                txt.grid(row=idx, column=1, sticky="ew", **pad)
                self._entries[key] = txt
            else:
                var = tk.StringVar(value=str(data.get(key, "")))
                entry = ttk.Entry(frame, textvariable=var, width=30,
                                  font=("Segoe UI", 10))
                entry.grid(row=idx, column=1, sticky="ew", **pad)
                self._entries[key] = var

        frame.columnconfigure(1, weight=1)

        # ----- buttons -----
        btn_frame = ttk.Frame(frame)
        btn_frame.grid(row=len(self._FIELD_DEFS), column=0, columnspan=2,
                       pady=(12, 0))

        ttk.Button(btn_frame, text="Save", command=self._on_save,
                   style="Accent.TButton")\
            .pack(side="left", padx=6)
        ttk.Button(btn_frame, text="Cancel", command=self._on_cancel)\
            .pack(side="left", padx=6)

    # ---- helpers ---------------------------------------------------------

    def _center_on_parent(self, parent: tk.Widget):
        self.update_idletasks()
        pw, ph = parent.winfo_width(), parent.winfo_height()
        px, py = parent.winfo_rootx(), parent.winfo_rooty()
        w, h = self.winfo_width(), self.winfo_height()
        x = px + (pw - w) // 2
        y = py + (ph - h) // 2
        self.geometry(f"+{x}+{y}")

    def _collect(self) -> dict:
        result: dict = {}
        for key, label, dtype in self._FIELD_DEFS:
            widget = self._entries[key]
            if isinstance(widget, tk.Text):
                raw = widget.get("1.0", "end-1c").strip()
            elif isinstance(widget, ttk.Combobox):
                raw = widget.get()
            else:  # StringVar
                raw = widget.get().strip()

            if dtype is float and raw:
                try:
                    result[key] = float(raw)
                except ValueError:
                    messagebox.showerror("Validation Error",
                                        f"'{label}' must be a number.",
                                        parent=self)
                    return {}
            elif dtype is float and not raw:
                result[key] = None
            else:
                result[key] = raw
        return result

    def _on_save(self):
        data = self._collect()
        if not data:
            return  # validation failed
        if not data.get("scientific_name"):
            messagebox.showerror("Validation Error",
                                 "Scientific Name is required.",
                                 parent=self)
            return
        self.result = data
        self.destroy()

    def _on_cancel(self):
        self.result = None
        self.destroy()


# ---------------------------------------------------------------------------
# Tkinter Widget — PlantLibraryFrame
# ---------------------------------------------------------------------------

class PlantLibraryFrame(tk.Frame):
    """Embeddable plant-library panel with Treeview and CRUD buttons.

    Parameters
    ----------
    parent : tk.Widget
        Parent widget.
    conn : sqlite3.Connection
        An open database connection (initialised via ``init_db``).
    """

    _COLUMNS = ("scientific_name", "cultivar", "height", "canopy_size",
                "plant_type")
    _HEADINGS = ("Scientific Name", "Cultivar", "Height (m)", "Canopy (m)",
                 "Type")
    _COL_WIDTHS = (220, 140, 90, 90, 100)

    def __init__(self, parent: tk.Widget, conn: sqlite3.Connection, **kw):
        super().__init__(parent, **kw)
        self._conn = conn
        self._autofill_callback: Optional[Callable] = None

        self._build_ui()
        self.refresh()

    # ---- public API ------------------------------------------------------

    def get_selected_plant(self) -> Optional[dict]:
        """Return the data dict for the currently-selected Treeview row,
        or ``None`` if nothing is selected."""
        sel = self._tree.selection()
        if not sel:
            return None
        plant_id = int(self._tree.item(sel[0], "values")[-1])
        return get_plant_by_id(self._conn, plant_id)

    def set_autofill_callback(self, fn: Callable):
        """Register a callback the AI Super Button can invoke."""
        self._autofill_callback = fn

    def refresh(self):
        """Reload all plant data from the database into the Treeview."""
        for item in self._tree.get_children():
            self._tree.delete(item)

        plants = get_all_plants(self._conn)
        for p in plants:
            height_str = f"{p['height']:.1f}" if p.get("height") is not None else ""
            canopy_str = f"{p['canopy_size']:.1f}" if p.get("canopy_size") is not None else ""
            self._tree.insert(
                "", "end",
                values=(
                    p["scientific_name"],
                    p.get("cultivar", ""),
                    height_str,
                    canopy_str,
                    p.get("plant_type", "TREE"),
                    p["id"],  # hidden column for lookups
                ),
            )

    # ---- UI construction -------------------------------------------------

    def _build_ui(self):
        # -- Title bar area --
        header = ttk.Frame(self)
        header.pack(fill="x", padx=8, pady=(8, 2))

        ttk.Label(header, text="🌿  Plant Library",
                  font=("Segoe UI Semibold", 14))\
            .pack(side="left")

        # -- Treeview with scrollbar --
        tree_frame = ttk.Frame(self)
        tree_frame.pack(fill="both", expand=True, padx=8, pady=4)

        columns = self._COLUMNS + ("_id",)
        self._tree = ttk.Treeview(tree_frame, columns=columns,
                                  show="headings", selectmode="browse",
                                  height=12)

        for col, heading, width in zip(self._COLUMNS, self._HEADINGS,
                                       self._COL_WIDTHS):
            self._tree.heading(col, text=heading, anchor="w")
            self._tree.column(col, width=width, minwidth=60, anchor="w")

        # Hidden ID column
        self._tree.heading("_id", text="")
        self._tree.column("_id", width=0, stretch=False, minwidth=0)

        vsb = ttk.Scrollbar(tree_frame, orient="vertical",
                            command=self._tree.yview)
        self._tree.configure(yscrollcommand=vsb.set)

        self._tree.pack(side="left", fill="both", expand=True)
        vsb.pack(side="right", fill="y")

        # -- Tag for alternating row colours --
        self._tree.tag_configure("oddrow", background="#f5f5f5")

        # -- Button bar --
        btn_bar = ttk.Frame(self)
        btn_bar.pack(fill="x", padx=8, pady=(2, 8))

        ttk.Button(btn_bar, text="➕ Add Plant",
                   command=self._on_add)\
            .pack(side="left", padx=(0, 6))
        ttk.Button(btn_bar, text="✏️ Edit Plant",
                   command=self._on_edit)\
            .pack(side="left", padx=6)
        ttk.Button(btn_bar, text="🗑️ Delete Plant",
                   command=self._on_delete)\
            .pack(side="left", padx=6)

    # ---- button callbacks ------------------------------------------------

    def _on_add(self):
        dlg = _PlantDialog(self, title="Add New Plant")
        if dlg.result:
            try:
                add_plant(self._conn, **dlg.result)
                self.refresh()
            except sqlite3.IntegrityError:
                messagebox.showerror(
                    "Duplicate Entry",
                    "A plant with that Scientific Name, Cultivar, and Notes "
                    "combination already exists.",
                    parent=self,
                )

    def _on_edit(self):
        plant = self.get_selected_plant()
        if not plant:
            messagebox.showinfo("No Selection",
                                "Please select a plant to edit.",
                                parent=self)
            return

        dlg = _PlantDialog(self, title="Edit Plant", plant_data=plant)
        if dlg.result:
            try:
                update_plant(self._conn, plant["id"], **dlg.result)
                self.refresh()
            except sqlite3.IntegrityError:
                messagebox.showerror(
                    "Duplicate Entry",
                    "A plant with that Scientific Name, Cultivar, and Notes "
                    "combination already exists.",
                    parent=self,
                )

    def _on_delete(self):
        plant = self.get_selected_plant()
        if not plant:
            messagebox.showinfo("No Selection",
                                "Please select a plant to delete.",
                                parent=self)
            return

        confirm = messagebox.askyesno(
            "Confirm Delete",
            f"Delete '{plant['scientific_name']}'?",
            parent=self,
        )
        if confirm:
            delete_plant(self._conn, plant["id"])
            self.refresh()


# ---------------------------------------------------------------------------
# Test Block
# ---------------------------------------------------------------------------

if __name__ == "__main__":
    print("=" * 60)
    print("  permalocal_library — self-test")
    print("=" * 60)

    # 1. Initialise in-memory database
    conn = init_db(":memory:")
    assert conn is not None, "init_db returned None"
    print("[PASS] init_db created in-memory database")

    # 2. Add 3 sample plants
    id1 = add_plant(conn,
                    scientific_name="Mangifera indica",
                    cultivar="Alphonso",
                    height=12.0,
                    canopy_size=10.0,
                    spacing_buffer=1.0,
                    plant_type="TREE",
                    notes="King of mangoes")
    assert isinstance(id1, int) and id1 > 0
    print(f"[PASS] add_plant #1 → id={id1}")

    id2 = add_plant(conn,
                    scientific_name="Moringa oleifera",
                    cultivar="PKM-1",
                    height=8.0,
                    canopy_size=4.0,
                    spacing_buffer=0.5,
                    plant_type="TREE",
                    notes="Drumstick tree")
    assert isinstance(id2, int) and id2 > 0
    print(f"[PASS] add_plant #2 → id={id2}")

    id3 = add_plant(conn,
                    scientific_name="Cymbopogon citratus",
                    cultivar="",
                    height=1.2,
                    canopy_size=0.6,
                    spacing_buffer=0.3,
                    plant_type="GRASS",
                    notes="Lemongrass")
    assert isinstance(id3, int) and id3 > 0
    print(f"[PASS] add_plant #3 → id={id3}")

    # 3. get_all_plants
    all_plants = get_all_plants(conn)
    assert len(all_plants) == 3, f"Expected 3 plants, got {len(all_plants)}"
    print(f"[PASS] get_all_plants returned {len(all_plants)} plants")
    for p in all_plants:
        print(f"       • {p['scientific_name']} ({p['plant_type']})")

    # 4. get_plant_by_id
    fetched = get_plant_by_id(conn, id1)
    assert fetched["scientific_name"] == "Mangifera indica"
    assert fetched["cultivar"] == "Alphonso"
    print(f"[PASS] get_plant_by_id({id1}) → {fetched['scientific_name']}")

    # 5. get_plant_by_id for non-existent ID returns empty dict
    missing = get_plant_by_id(conn, 9999)
    assert missing == {}, f"Expected empty dict, got {missing}"
    print("[PASS] get_plant_by_id(9999) → empty dict")

    # 6. update_plant — change height of Moringa
    ok = update_plant(conn, id2, height=10.5, cultivar="PKM-2")
    assert ok is True
    updated = get_plant_by_id(conn, id2)
    assert updated["height"] == 10.5
    assert updated["cultivar"] == "PKM-2"
    print(f"[PASS] update_plant({id2}) height→10.5, cultivar→PKM-2")

    # 7. update_plant with no kwargs returns False
    noop = update_plant(conn, id2)
    assert noop is False
    print("[PASS] update_plant with no kwargs → False")

    # 8. delete_plant
    deleted = delete_plant(conn, id3)
    assert deleted is True
    remaining = get_all_plants(conn)
    assert len(remaining) == 2, f"Expected 2 plants, got {len(remaining)}"
    print(f"[PASS] delete_plant({id3}) → {len(remaining)} plants remain")

    # 9. delete_plant for non-existent row returns False
    del_missing = delete_plant(conn, 9999)
    assert del_missing is False
    print("[PASS] delete_plant(9999) → False")

    # 10. Duplicate insert raises IntegrityError
    dup_raised = False
    try:
        add_plant(conn,
                  scientific_name="Mangifera indica",
                  cultivar="Alphonso",
                  notes="King of mangoes")
    except sqlite3.IntegrityError:
        dup_raised = True
    assert dup_raised, "Expected IntegrityError on duplicate insert"
    print("[PASS] Duplicate insert correctly raises IntegrityError")

    conn.close()

    print()
    print("All tests passed for permalocal_library")
    print("=" * 60)
