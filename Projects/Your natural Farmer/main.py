"""
main.py — Master Orchestrator for PermaLocal Designer
=====================================================
A premium local-first desktop application for permaculture design.
Stitches together the Library, Physics/CAD, AI, and Scheduling layers.

Follows the Modular Monolith architecture: each layer is completely decoupled.
Data sharing and cross-module interactions are wired in this file via callbacks.
"""

import sqlite3
import tkinter as tk
from tkinter import ttk, messagebox
import json
import os
import datetime

# Import modular monolith modules
import permalocal_library
import permalocal_map_engine
import permalocal_scheduler
import permalocal_ai

# ────────────────────────────────────────────
# Constants & Theme Styling
# ────────────────────────────────────────────
DB_PATH = "permalocal.db"
APP_TITLE = "PermaLocal Designer"
APP_SUBTITLE = "Professional Permaculture Site Layout & Gantt Project Scheduler"

# Colors for a modern premium aesthetic
BG_MAIN = "#F8F9FA"         # Sleek off-white
BG_HEADER = "#2E5B3D"       # Soft deep forest green
TEXT_HEADER = "#FFFFFF"     # White header text
TEXT_DARK = "#2C3E50"       # Midnight slate
COLOR_ACCENT = "#27AE60"    # Emerald green
COLOR_BLUE = "#2980B9"      # Steel blue


# ────────────────────────────────────────────
# Database Seeding Helper
# ────────────────────────────────────────────
def seed_database_if_empty(conn: sqlite3.Connection):
    """Seeds beautiful initial permaculture data if database is empty."""
    # 1. Seed Plant Library
    cursor = conn.execute("SELECT COUNT(*) FROM plants")
    if cursor.fetchone()[0] == 0:
        sample_plants = [
            {
                "scientific_name": "Solanum lycopersicum",
                "cultivar": "Roma",
                "height": 1.2,
                "canopy_size": 0.8,
                "spacing_buffer": 0.3,
                "plant_type": "HERB",
                "notes": "Classic companion tomato. Needs support. Pairs perfectly with basil."
            },
            {
                "scientific_name": "Ocimum basilicum",
                "cultivar": "Genovese",
                "height": 0.5,
                "canopy_size": 0.4,
                "spacing_buffer": 0.2,
                "plant_type": "HERB",
                "notes": "Basil. Repels whiteflies, improves tomato flavor. Soft ground herb."
            },
            {
                "scientific_name": "Malus domestica",
                "cultivar": "Honeycrisp",
                "height": 4.5,
                "canopy_size": 3.5,
                "spacing_buffer": 1.0,
                "plant_type": "TREE",
                "notes": "Central canopy tree. Prefers well-drained soil and sun. Needs cross-pollinator."
            },
            {
                "scientific_name": "Vaccinium corymbosum",
                "cultivar": "Bluecrop",
                "height": 1.5,
                "canopy_size": 1.2,
                "spacing_buffer": 0.4,
                "plant_type": "SHRUB",
                "notes": "Acid-loving fruit shrub. Excellent understory candidate. High yield."
            },
            {
                "scientific_name": "Trifolium repens",
                "cultivar": "",
                "height": 0.15,
                "canopy_size": 0.6,
                "spacing_buffer": 0.1,
                "plant_type": "GROUNDCOVER",
                "notes": "White clover. Nitrogen fixer. Living mulch that tolerates heavy foot traffic."
            },
            {
                "scientific_name": "Cymbopogon citratus",
                "cultivar": "",
                "height": 1.3,
                "canopy_size": 0.8,
                "spacing_buffer": 0.3,
                "plant_type": "GRASS",
                "notes": "Lemongrass. Pungent aromatic grass. Repels pests and accumulates nutrients."
            }
        ]
        for plant in sample_plants:
            permalocal_library.add_plant(conn, **plant)
        print("[Database] Seeded default plant library.")

    # 2. Seed Scheduler
    cursor = conn.execute("SELECT COUNT(*) FROM tasks")
    if cursor.fetchone()[0] == 0:
        sample_tasks = [
            ("Observe Site & Draw Sector Map", 5, "PROJECT_START", None, 0, "Analyze wind, sun, and water flows"),
            ("Earthworks & Pond Digging", 4, "AFTER_TASK", 1, 1, "Dig swales and central retention pond"),
            ("Install Irrigation Mains", 3, "AFTER_TASK", 2, 0, "Lay main water lines and splitters"),
            ("Plant Support Guilds & Groundcovers", 4, "AFTER_TASK", 3, 2, "Seed nitrogen fixers (clover, vetch)"),
            ("Transplant Canopy Trees & Shrubs", 5, "AFTER_TASK", 4, 1, "Plant apple, pear trees, berry bushes"),
            ("Final Mulch & Drip Timer Setup", 2, "AFTER_TASK", 5, 0, "Apply thick wood chip mulch, test systems")
        ]
        for name, dur, dep, parent, lag, notes in sample_tasks:
            permalocal_scheduler.add_task(
                conn, 
                task_name=name, 
                duration_days=dur, 
                dependency_type=dep, 
                parent_task_id=parent, 
                lag_days=lag, 
                notes=notes
            )
        print("[Database] Seeded default Gantt tasks.")


# ────────────────────────────────────────────
# Main Application Class
# ────────────────────────────────────────────
class PermaLocalApp:
    def __init__(self, root: tk.Tk):
        self.root = root
        self.root.title(APP_TITLE)
        self.root.geometry("1100x820")
        self.root.minsize(1000, 700)
        
        # Configure overall style
        self.style = ttk.Style()
        self.style.theme_use("clam")
        
        # Setup clean, elegant typography and frame colors
        self.style.configure(".", font=("Segoe UI", 10), background=BG_MAIN, foreground=TEXT_DARK)
        self.style.configure("TNotebook", background=BG_MAIN, borderwidth=0)
        self.style.configure("TNotebook.Tab", font=("Segoe UI", 10, "semibold"), padding=(12, 6))
        self.style.map("TNotebook.Tab", background=[("selected", COLOR_ACCENT), ("active", "#e0e0e0")], foreground=[("selected", "white")])
        self.style.configure("Accent.TButton", font=("Segoe UI", 10, "bold"), background=COLOR_ACCENT, foreground="white")
        self.style.map("Accent.TButton", background=[("active", "#219653")])
        
        # Initialize Database
        self.conn = permalocal_library.init_db(DB_PATH)
        permalocal_scheduler.init_scheduler_db(self.conn)
        seed_database_if_empty(self.conn)
        
        # Build UI layout
        self._build_header()
        self._build_tabs()
        self._wire_intermodule_features()
        
    def _build_header(self):
        """Creates a gorgeous, premium title header block."""
        header_frame = tk.Frame(self.root, bg=BG_HEADER, height=75)
        header_frame.pack(fill="x", side="top")
        
        # Leaf emoji + Title
        title_lbl = tk.Label(
            header_frame, 
            text="🌿  PermaLocal Designer", 
            font=("Segoe UI Semibold", 18, "bold"), 
            fg=TEXT_HEADER, 
            bg=BG_HEADER,
            padx=15,
            pady=8
        )
        title_lbl.pack(anchor="w")
        
        # Subtitle
        sub_lbl = tk.Label(
            header_frame, 
            text=APP_SUBTITLE, 
            font=("Segoe UI Light", 10, "italic"), 
            fg="#B2D0B9", 
            bg=BG_HEADER,
            padx=17
        )
        sub_lbl.pack(anchor="w", pady=(0, 6))
        
    def _build_tabs(self):
        """Assembles notebook tabs containing decoupled frames."""
        self.notebook = ttk.Notebook(self.root)
        self.notebook.pack(fill="both", expand=True, padx=10, pady=10)
        
        # Tab 1: Library
        self.tab_library = ttk.Frame(self.notebook)
        self.notebook.add(self.tab_library, text=" 🌿 Plant Library ")
        
        # Instantiation with crash protection
        try:
            self.lib_frame = permalocal_library.PlantLibraryFrame(self.tab_library, self.conn)
            self.lib_frame.pack(fill="both", expand=True, padx=8, pady=8)
        except Exception as exc:
            self._handle_crash("Plant Library", exc, self.tab_library)
            
        # Tab 2: Map Canvas
        self.tab_map = ttk.Frame(self.notebook)
        self.notebook.add(self.tab_map, text=" 🗺️ CAD Map Designer ")
        
        try:
            self._build_map_tab_content()
        except Exception as exc:
            self._handle_crash("Map Designer", exc, self.tab_map)
            
        # Tab 3: Scheduler
        self.tab_schedule = ttk.Frame(self.notebook)
        self.notebook.add(self.tab_schedule, text=" 📅 Gantt Scheduler ")
        
        try:
            self.sched_frame = permalocal_scheduler.SchedulerFrame(self.tab_schedule, self.conn)
            self.sched_frame.pack(fill="both", expand=True, padx=8, pady=8)
        except Exception as exc:
            self._handle_crash("Gantt Scheduler", exc, self.tab_schedule)

    def _build_map_tab_content(self):
        """Creates the Map Canvas along with a feature-rich, beautiful layout designer toolbar."""
        # Main vertical container
        container = ttk.Frame(self.tab_map)
        container.pack(fill="both", expand=True, padx=8, pady=8)
        
        # Sleek Toolbar for placing items
        toolbar = ttk.Frame(container, padding=(6, 4), style="TFrame")
        toolbar.pack(fill="x", side="top", pady=(0, 6))
        
        # Dynamic Placement instructions
        self.instruct_lbl = ttk.Label(
            toolbar, 
            text="🌱 Select a plant in the Library tab, then click the grid below to place it.",
            font=("Segoe UI Semibold", 9),
            foreground="#2C3E50"
        )
        self.instruct_lbl.pack(side="left", padx=10)
        
        # CAD Action Buttons
        btn_layout = dict(side="right", padx=4)
        
        ttk.Button(toolbar, text="🧹 Clear Map", command=self._clear_map).pack(**btn_layout)
        ttk.Button(toolbar, text="📤 Export Layout", command=self._export_layout_json).pack(**btn_layout)
        ttk.Button(toolbar, text="Three Sisters Guild", command=self._place_three_sisters).pack(**btn_layout)
        
        # Obstacle dropdown placer
        obstacle_placer_frame = ttk.Frame(toolbar)
        obstacle_placer_frame.pack(side="right", padx=15)
        
        self.obs_var = tk.StringVar(value="Pond")
        obs_combo = ttk.Combobox(
            obstacle_placer_frame, 
            textvariable=self.obs_var, 
            values=["Pond", "Path", "Existing Tree"], 
            state="readonly", 
            width=12
        )
        obs_combo.pack(side="left", padx=4)
        
        ttk.Button(obstacle_placer_frame, text="➕ Add Obstacle", command=self._add_selected_obstacle).pack(side="left")
        
        # Instantiate Map Canvas
        self.map_engine = permalocal_map_engine.MapCanvas(container, scale_m_per_px=0.02, width=850, height=600)
        self.map_engine.pack(fill="both", expand=True)
        self.map_engine.set_grid(spacing_m=1.0)

    def _wire_intermodule_features(self):
        """Cross-wires actions and events between independent modules without tight coupling."""
        # 1. Wire the OpenFarm AI Super Button into the Library Frame button bar
        if hasattr(self, "lib_frame") and self.lib_frame:
            ai_panel = permalocal_ai.SuperButton(
                self.lib_frame, 
                conn=self.conn, 
                root=self.root, 
                on_complete=self.lib_frame.refresh
            )
            # Pack beautifully below the main library frame's treeview
            ai_panel.pack(fill="x", side="bottom", padx=8, pady=(4, 8))
            
        # 2. Hook Library Selection into Map Click Placer
        if hasattr(self, "map_engine") and hasattr(self, "lib_frame"):
            # Update the toolbar instruction text dynamically when tab changes
            self.notebook.bind("<<NotebookTabChanged>>", self._update_map_instruction)
            
            # Override/supplement click behavior on Canvas
            self.map_engine.canvas.bind("<ButtonPress-1>", self._on_map_canvas_click)

    # ────────────────────────────────────────────
    # CAD Placer Wiring & Callbacks
    # ────────────────────────────────────────────
    def _on_map_canvas_click(self, event: tk.Event):
        """Custom event binding: drags existing plants OR places a new selected library plant."""
        cx = self.map_engine.canvas.canvasx(event.x)
        cy = self.map_engine.canvas.canvasy(event.y)
        
        # 1. If clicked on an existing plant, fallback to default drag logic
        clicked_plant = self.map_engine._find_plant_at(cx, cy)
        if clicked_plant is not None:
            self.map_engine._on_press(event)
            return
            
        # 2. If clicked on empty space, try to place currently selected library plant
        selected = self.lib_frame.get_selected_plant()
        if selected:
            wx, wy = self.map_engine.canvas_to_world(cx, cy)
            
            # Place plant with physics collision checking
            placed = self.map_engine.place_plant(selected, wx, wy)
            if not placed:
                messagebox.showerror(
                    "Placement Blocked",
                    f"Unable to place '{selected.get('scientific_name')}' here!\n"
                    "Physics engine blocked placement: collision detected (Root boundary < 0.5m or Canopy overlap).",
                    parent=self.root
                )
            else:
                self.instruct_lbl.config(
                    text=f"Placed {selected.get('scientific_name')} at ({wx:.2f}m, {wy:.2f}m).",
                    foreground="#2E7D32"
                )
        else:
            messagebox.showinfo(
                "Map CAD Placer",
                "To place a plant on the map:\n1. Select a plant in the 'Plant Library' tab.\n2. Click anywhere on the map to plant it.",
                parent=self.root
            )

    def _update_map_instruction(self, event=None):
        """Updates the map toolbar text with currently selected library item."""
        if not hasattr(self, "lib_frame") or not hasattr(self, "instruct_lbl"):
            return
        
        selected = self.lib_frame.get_selected_plant()
        if selected:
            name = selected.get("cultivar") or selected.get("scientific_name")
            self.instruct_lbl.config(
                text=f"🌿 Selected to plant: {name} (Click on empty grid space to place)",
                foreground=COLOR_ACCENT
            )
        else:
            self.instruct_lbl.config(
                text="🌱 Select a plant in the Library tab, then click on the grid below to place it.",
                foreground="#2C3E50"
            )

    # ────────────────────────────────────────────
    # CAD Action Buttons
    # ────────────────────────────────────────────
    def _clear_map(self):
        if messagebox.askyesno("Clear Map", "Are you sure you want to remove all plants and obstacles from the map?", parent=self.root):
            self.map_engine.canvas.delete("plant")
            self.map_engine.canvas.delete("obstacle")
            self.map_engine.canvas.delete("snap_guide")
            self.map_engine._plants.clear()
            self.map_engine._obstacles.clear()
            self.instruct_lbl.config(text="Map cleared successfully.", foreground="#E08A2C")

    def _place_three_sisters(self):
        """Places companion Three Sisters guild template at the map's center."""
        # Map center in meters (approx 8.0, 6.0)
        cx, cy = 8.0, 6.0
        success = self.map_engine.place_guild_template("Three Sisters", cx, cy, rotation_deg=0)
        if success:
            self.instruct_lbl.config(
                text="Placed Three Sisters companion guild (Corn, Beans, Squash) at center.",
                foreground="#2E7D32"
            )
        else:
            messagebox.showwarning(
                "Partial Placement",
                "Some components of the Three Sisters guild could not be placed due to collision overlaps.",
                parent=self.root
            )

    def _add_selected_obstacle(self):
        """Adds a static landscape obstacle (Pond, Path, Tree) to the design."""
        obs_type = self.obs_var.get().lower()
        # Places at a default position towards the right side of the canvas
        if obs_type == "pond":
            self.map_engine.add_obstacle("pond", 11.0, 3.0, 3.0, 2.0)
            self.instruct_lbl.config(text="Added Pond obstacle (3.0m x 2.0m) at (11.0, 3.0)", foreground=COLOR_BLUE)
        elif obs_type == "path":
            self.map_engine.add_obstacle("path", 1.0, 5.0, 1.2, 5.0)
            self.instruct_lbl.config(text="Added Path obstacle (1.2m x 5.0m) at (1.0, 5.0)", foreground="#7F8C8D")
        elif obs_type == "existing tree":
            self.map_engine.add_obstacle("existing_tree", 13.0, 8.0, 2.0, 2.0)
            self.instruct_lbl.config(text="Added Existing Tree obstacle (2.0m x 2.0m) at (13.0, 8.0)", foreground="#27AE60")

    def _export_layout_json(self):
        """Gathers layouts from map engine and prints formatted JSON for design copying."""
        layout = self.map_engine.get_layout()
        if not layout:
            messagebox.showinfo("Export Layout", "Map is currently empty. Place some plants first!", parent=self.root)
            return
            
        # Create popup modal with exported text
        export_win = tk.Toplevel(self.root)
        export_win.title("Exported CAD Design Layout (JSON)")
        export_win.geometry("550x450")
        export_win.resizable(True, True)
        export_win.grab_set()
        
        pad = {"padx": 10, "pady": 10}
        
        ttk.Label(export_win, text="Copy the design layout JSON below for site documentation:", font=("Segoe UI Semibold", 10)).pack(anchor="w", **pad)
        
        txt_area = tk.Text(export_win, font=("Consolas", 9), wrap="none")
        txt_area.insert("1.0", json.dumps(layout, indent=2))
        txt_area.pack(fill="both", expand=True, padx=10)
        
        btn_frame = ttk.Frame(export_win)
        btn_frame.pack(fill="x", pady=8)
        ttk.Button(btn_frame, text="Close", command=export_win.destroy).pack(side="right", padx=10)

    # ────────────────────────────────────────────
    # Crash Protection Handling
    # ────────────────────────────────────────────
    def _handle_crash(self, module_name: str, exception: Exception, parent_frame: tk.Widget):
        """Gracefully isolates crashes inside a specific tab so other tabs remain fully usable."""
        print(f"[FATAL CRASH] {module_name} error encountered: {exception}")
        
        # Clear child elements
        for item in parent_frame.winfo_children():
            item.destroy()
            
        # Draw elegant warning panel
        err_box = tk.Frame(parent_frame, bg="#FDEDEC", highlightbackground="#E74C3C", highlightthickness=1, bd=0)
        err_box.pack(fill="both", expand=True, padx=20, pady=20)
        
        # Warning Icon & Details
        tk.Label(
            err_box, 
            text="⚠️  Component Load Failure", 
            font=("Segoe UI Semibold", 14, "bold"), 
            bg="#FDEDEC", 
            fg="#C0392B"
        ).pack(anchor="w", padx=20, pady=(20, 5))
        
        tk.Label(
            err_box, 
            text=f"The '{module_name}' module encountered a critical error during initialization.\nDue to PermaLocal's crash isolation architecture, the rest of the application remains safe and functional.",
            justify="left", 
            font=("Segoe UI", 10), 
            bg="#FDEDEC", 
            fg="#7B241C"
        ).pack(anchor="w", padx=20, pady=5)
        
        # Diagnostic stack trace area
        trace_area = tk.Text(err_box, font=("Consolas", 9), bg="#FADBD8", fg="#7B241C", height=10, relief="flat")
        trace_area.insert("1.0", f"Error Details:\n{str(exception)}\n\nArchitecture Guarantee:\nYour database connection remains safe and untampered.")
        trace_area.config(state="disabled")
        trace_area.pack(fill="both", expand=True, padx=20, pady=(10, 20))


# ────────────────────────────────────────────
# Application Launch
# ────────────────────────────────────────────
def main():
    root = tk.Tk()
    
    # Configure beautiful standard app window icon representation
    root.iconbitmap(default=None) # default system feathering
    
    # Launch application
    app = PermaLocalApp(root)
    root.mainloop()


if __name__ == "__main__":
    main()
