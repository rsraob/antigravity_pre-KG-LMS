"""
permalocal_map_engine.py — Physics & CAD Layer for PermaLocal Designer
======================================================================
Provides a Tkinter Canvas-based map editor with:
  • Metric grid system
  • Plant placement with physics-based collision rules
  • Drag-and-drop with magnetic snapping
  • Static obstacle support (ponds, paths, existing trees)
  • Guild template placement with cardinal-direction rotation locking
  • Layout export
"""

import tkinter as tk
import math
import uuid
from typing import Optional

# ────────────────────────────────────────────
# Constants
# ────────────────────────────────────────────
PLANT_COLORS = {
    "TREE":        "#2E8B57",   # sea green
    "SHRUB":       "#E08A2C",   # warm orange
    "GROUNDCOVER": "#8B5E3C",   # earthy brown
    "HERB":        "#8A2BE2",   # blue-violet
}

OBSTACLE_COLORS = {
    "pond":          ("#4FA4D4", "#B0D8F0"),
    "path":          ("#9E9E9E", "#D6D6D6"),
    "existing_tree": ("#556B2F", "#A3C585"),
}

ROOT_COLLISION_MIN_M = 0.5          # hard-block minimum distance (meters)
SNAP_PROXIMITY_FACTOR = 1.5         # snap when within 1.5 × target_distance
GRID_COLOR = "#D8D8D8"
GRID_LABEL_COLOR = "#AAAAAA"
CANVAS_BG = "#FAFAFA"
SNAP_GUIDE_COLOR = "#FF6347"        # tomato dashed line
SNAP_GUIDE_DASH = (6, 4)


# ────────────────────────────────────────────
# Helper: 2-D vector utilities
# ────────────────────────────────────────────
def _distance(x1: float, y1: float, x2: float, y2: float) -> float:
    return math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2)


def _normalize(dx: float, dy: float) -> tuple[float, float]:
    mag = math.sqrt(dx * dx + dy * dy)
    if mag < 1e-9:
        return (1.0, 0.0)          # default direction if coincident
    return (dx / mag, dy / mag)


# ────────────────────────────────────────────
# Guild template definitions
# ────────────────────────────────────────────
def _build_three_sisters_template() -> list[tuple[dict, float, float]]:
    """Three Sisters companion-planting guild: corn, beans, squash."""
    corn = {
        "id": "template_corn",
        "scientific_name": "Zea mays",
        "common_name": "Corn",
        "canopy_size": 0.3,
        "spacing_buffer": 0.15,
        "plant_type": "HERB",
        "height": 2.5,
    }
    beans = {
        "id": "template_beans",
        "scientific_name": "Phaseolus vulgaris",
        "common_name": "Beans",
        "canopy_size": 0.2,
        "spacing_buffer": 0.10,
        "plant_type": "HERB",
        "height": 0.6,
    }
    squash = {
        "id": "template_squash",
        "scientific_name": "Cucurbita maxima",
        "common_name": "Squash",
        "canopy_size": 0.6,
        "spacing_buffer": 0.20,
        "plant_type": "GROUNDCOVER",
        "height": 0.3,
    }
    # Offsets in meters from the guild centre
    return [
        (corn,   0.0,   0.0),
        (beans,  0.5,   0.3),
        (beans, -0.5,   0.3),
        (squash, 0.0,  -0.6),
    ]


GUILD_TEMPLATES: dict[str, list[tuple[dict, float, float]]] = {
    "Three Sisters": _build_three_sisters_template(),
}


# ────────────────────────────────────────────
# Placed-plant record
# ────────────────────────────────────────────
class PlacedPlant:
    """Internal bookkeeping for a plant that lives on the canvas."""

    __slots__ = (
        "uid", "plant_dict", "x_m", "y_m",
        "canopy_r_m", "spacing_buffer_m", "plant_type",
        "canvas_ids", "label_id",
    )

    def __init__(self, plant_dict: dict, x_m: float, y_m: float):
        self.uid: str = str(uuid.uuid4())
        self.plant_dict = dict(plant_dict)          # shallow copy
        self.x_m = x_m
        self.y_m = y_m
        self.canopy_r_m: float = plant_dict.get("canopy_size", 0.5) / 2.0
        self.spacing_buffer_m: float = plant_dict.get("spacing_buffer", 0.0)
        self.plant_type: str = plant_dict.get("plant_type", "HERB").upper()
        self.canvas_ids: list[int] = []
        self.label_id: int | None = None

    # Convenience -------------------------------------------------------
    @property
    def display_name(self) -> str:
        return self.plant_dict.get("common_name",
               self.plant_dict.get("scientific_name", "?"))


# ────────────────────────────────────────────
# MapCanvas — the main widget
# ────────────────────────────────────────────
class MapCanvas(tk.Frame):
    """
    Scrollable Tkinter canvas that acts as a permaculture map editor.

    Parameters
    ----------
    parent : tk.Widget
        Parent widget.
    scale_m_per_px : float
        Meters represented by one pixel (default 0.02 → 1 px = 2 cm).
    width, height : int
        Initial visible size of the canvas in pixels.
    """

    def __init__(
        self,
        parent: tk.Widget,
        scale_m_per_px: float = 0.02,
        width: int = 800,
        height: int = 600,
    ):
        super().__init__(parent)
        self.scale = scale_m_per_px
        self._canvas_w = width
        self._canvas_h = height

        # Scrollable canvas ------------------------------------------------
        self._xscroll = tk.Scrollbar(self, orient=tk.HORIZONTAL)
        self._yscroll = tk.Scrollbar(self, orient=tk.VERTICAL)
        self.canvas = tk.Canvas(
            self,
            width=width,
            height=height,
            bg=CANVAS_BG,
            xscrollcommand=self._xscroll.set,
            yscrollcommand=self._yscroll.set,
            scrollregion=(0, 0, width * 2, height * 2),
        )
        self._xscroll.config(command=self.canvas.xview)
        self._yscroll.config(command=self.canvas.yview)

        self._yscroll.grid(row=0, column=1, sticky="ns")
        self._xscroll.grid(row=1, column=0, sticky="ew")
        self.canvas.grid(row=0, column=0, sticky="nsew")
        self.grid_rowconfigure(0, weight=1)
        self.grid_columnconfigure(0, weight=1)

        # Internal state ---------------------------------------------------
        self._plants: list[PlacedPlant] = []
        self._obstacles: list[dict] = []       # {type, x, y, w, h, ids}
        self._grid_ids: list[int] = []
        self._grid_spacing_m: float | None = None

        # Drag state -------------------------------------------------------
        self._drag_plant: PlacedPlant | None = None
        self._drag_offset_px: tuple[float, float] = (0.0, 0.0)
        self._snap_guide_id: int | None = None
        self._snap_active: bool = False

        # Bind mouse events (Canvas-level) ---------------------------------
        self.canvas.bind("<ButtonPress-1>", self._on_press)
        self.canvas.bind("<B1-Motion>", self._on_drag)
        self.canvas.bind("<ButtonRelease-1>", self._on_release)

    # ── Coordinate helpers ─────────────────────────────────────────────
    def m_to_px(self, meters: float) -> float:
        return meters / self.scale

    def px_to_m(self, pixels: float) -> float:
        return pixels * self.scale

    def world_to_canvas(self, x_m: float, y_m: float) -> tuple[float, float]:
        return (self.m_to_px(x_m), self.m_to_px(y_m))

    def canvas_to_world(self, cx: float, cy: float) -> tuple[float, float]:
        return (self.px_to_m(cx), self.px_to_m(cy))

    # ── Grid System ────────────────────────────────────────────────────
    def set_grid(self, spacing_m: float) -> None:
        """Draw a metric grid at *spacing_m* intervals."""
        # Clear old grid
        for gid in self._grid_ids:
            self.canvas.delete(gid)
        self._grid_ids.clear()
        self._grid_spacing_m = spacing_m

        spacing_px = self.m_to_px(spacing_m)
        sr = self.canvas.cget("scrollregion")
        if sr:
            parts = sr.split()
            max_x = float(parts[2])
            max_y = float(parts[3])
        else:
            max_x = float(self._canvas_w * 2)
            max_y = float(self._canvas_h * 2)

        # Vertical lines
        x = 0.0
        col = 0
        while x <= max_x:
            gid = self.canvas.create_line(
                x, 0, x, max_y, fill=GRID_COLOR, width=1, tags=("grid",)
            )
            self._grid_ids.append(gid)
            # Label at top
            label_text = f"{col * spacing_m:.1f}m"
            lid = self.canvas.create_text(
                x + 2, 4, text=label_text, anchor="nw",
                fill=GRID_LABEL_COLOR, font=("Consolas", 7), tags=("grid",)
            )
            self._grid_ids.append(lid)
            x += spacing_px
            col += 1

        # Horizontal lines
        y = 0.0
        row = 0
        while y <= max_y:
            gid = self.canvas.create_line(
                0, y, max_x, y, fill=GRID_COLOR, width=1, tags=("grid",)
            )
            self._grid_ids.append(gid)
            label_text = f"{row * spacing_m:.1f}m"
            lid = self.canvas.create_text(
                4, y + 2, text=label_text, anchor="nw",
                fill=GRID_LABEL_COLOR, font=("Consolas", 7), tags=("grid",)
            )
            self._grid_ids.append(lid)
            y += spacing_px
            row += 1

        # Make sure the grid sits behind everything
        self.canvas.tag_lower("grid")

    # ── Physics checks ─────────────────────────────────────────────────
    def _check_placement(
        self, x_m: float, y_m: float, canopy_r: float,
        plant_type: str, exclude_uid: str | None = None,
    ) -> bool:
        """
        Return True if placing a plant here is allowed.

        Rules
        -----
        1. Root collision (hard block): centre-to-centre < 0.5 m → DENY
        2. Canopy collision tree/shrub vs tree/shrub → DENY
        3. Canopy collision tree/shrub vs groundcover → ALLOW (soft pass)
        4. Obstacle overlap → DENY
        """
        for pp in self._plants:
            if pp.uid == exclude_uid:
                continue
            dist = _distance(x_m, y_m, pp.x_m, pp.y_m)

            # Rule 1 — root collision
            if dist < ROOT_COLLISION_MIN_M:
                return False

            # Canopy overlap distance
            combined_canopy = canopy_r + pp.canopy_r_m
            if dist < combined_canopy:
                # Rule 3 — soft pass for tree/shrub ↔ groundcover
                types = {plant_type.upper(), pp.plant_type.upper()}
                tree_shrub = {"TREE", "SHRUB"}
                if "GROUNDCOVER" in types and types & tree_shrub:
                    continue        # allowed
                # Rule 2 — hard block for tree/shrub vs tree/shrub (or same)
                return False

        # Rule 4 — obstacle overlap (treat plant as bounding box of its canopy)
        for obs in self._obstacles:
            if self._circle_rect_overlap(
                x_m, y_m, canopy_r,
                obs["x"], obs["y"], obs["w"], obs["h"],
            ):
                return False

        return True

    @staticmethod
    def _circle_rect_overlap(
        cx: float, cy: float, r: float,
        rx: float, ry: float, rw: float, rh: float,
    ) -> bool:
        """Return True if a circle overlaps an axis-aligned rectangle."""
        closest_x = max(rx, min(cx, rx + rw))
        closest_y = max(ry, min(cy, ry + rh))
        dx = cx - closest_x
        dy = cy - closest_y
        return (dx * dx + dy * dy) < (r * r)

    # ── Plant drawing ──────────────────────────────────────────────────
    def _draw_plant(self, pp: PlacedPlant) -> None:
        """Create canvas items for a placed plant."""
        cx, cy = self.world_to_canvas(pp.x_m, pp.y_m)
        r_px = self.m_to_px(pp.canopy_r_m)
        color = PLANT_COLORS.get(pp.plant_type, "#888888")

        # Canopy circle (filled, semi-transparent look via stipple)
        circle_id = self.canvas.create_oval(
            cx - r_px, cy - r_px, cx + r_px, cy + r_px,
            fill=color, outline=color, width=2,
            stipple="gray50",
            tags=("plant", f"plant_{pp.uid}"),
        )
        # Solid centre dot
        dot_r = max(3, r_px * 0.15)
        dot_id = self.canvas.create_oval(
            cx - dot_r, cy - dot_r, cx + dot_r, cy + dot_r,
            fill=color, outline="black", width=1,
            tags=("plant", f"plant_{pp.uid}"),
        )
        # Name label
        label_id = self.canvas.create_text(
            cx, cy + r_px + 10,
            text=pp.display_name,
            fill="#333333", font=("Segoe UI", 8),
            tags=("plant", f"plant_{pp.uid}"),
        )
        pp.canvas_ids = [circle_id, dot_id]
        pp.label_id = label_id

    def _erase_plant(self, pp: PlacedPlant) -> None:
        for cid in pp.canvas_ids:
            self.canvas.delete(cid)
        if pp.label_id is not None:
            self.canvas.delete(pp.label_id)
        pp.canvas_ids.clear()
        pp.label_id = None

    def _redraw_plant(self, pp: PlacedPlant) -> None:
        self._erase_plant(pp)
        self._draw_plant(pp)

    # ── Public: place_plant ────────────────────────────────────────────
    def place_plant(self, plant_dict: dict, x_m: float, y_m: float) -> bool:
        """
        Place a plant on the map at world coordinates (*x_m*, *y_m*).

        Returns False if the placement violates physics rules.
        """
        ptype = plant_dict.get("plant_type", "HERB").upper()
        canopy_r = plant_dict.get("canopy_size", 0.5) / 2.0

        if not self._check_placement(x_m, y_m, canopy_r, ptype):
            return False

        pp = PlacedPlant(plant_dict, x_m, y_m)
        self._plants.append(pp)
        self._draw_plant(pp)
        return True

    # ── Drag handling ──────────────────────────────────────────────────
    def _find_plant_at(self, canvas_x: float, canvas_y: float) -> PlacedPlant | None:
        """Find the topmost plant whose canopy circle contains the click."""
        wx, wy = self.canvas_to_world(canvas_x, canvas_y)
        # Search in reverse (topmost drawn last)
        for pp in reversed(self._plants):
            if _distance(wx, wy, pp.x_m, pp.y_m) <= pp.canopy_r_m:
                return pp
        return None

    def _on_press(self, event: tk.Event) -> None:
        cx = self.canvas.canvasx(event.x)
        cy = self.canvas.canvasy(event.y)
        pp = self._find_plant_at(cx, cy)
        if pp is None:
            return
        self._drag_plant = pp
        # Offset so the plant doesn't jump to cursor
        pcx, pcy = self.world_to_canvas(pp.x_m, pp.y_m)
        self._drag_offset_px = (pcx - cx, pcy - cy)

    def _on_drag(self, event: tk.Event) -> None:
        pp = self._drag_plant
        if pp is None:
            return

        cx = self.canvas.canvasx(event.x) + self._drag_offset_px[0]
        cy = self.canvas.canvasy(event.y) + self._drag_offset_px[1]
        raw_x, raw_y = self.canvas_to_world(cx, cy)

        # ── magnetic snapping ──────────────────────────────────────────
        snap_x, snap_y = raw_x, raw_y
        snap_anchor: PlacedPlant | None = None

        for other in self._plants:
            if other.uid == pp.uid:
                continue
            target_dist = (
                pp.canopy_r_m + other.canopy_r_m
                + pp.spacing_buffer_m + other.spacing_buffer_m
            )
            dist = _distance(raw_x, raw_y, other.x_m, other.y_m)
            if dist < SNAP_PROXIMITY_FACTOR * target_dist:
                dx, dy = _normalize(raw_x - other.x_m, raw_y - other.y_m)
                snap_x = other.x_m + dx * target_dist
                snap_y = other.y_m + dy * target_dist
                snap_anchor = other
                break       # snap to the nearest candidate only

        # Check physics at proposed position
        allowed = self._check_placement(
            snap_x, snap_y, pp.canopy_r_m, pp.plant_type, exclude_uid=pp.uid,
        )
        if allowed:
            pp.x_m = snap_x
            pp.y_m = snap_y
        else:
            # Fall back to raw position if snap location is also invalid
            if self._check_placement(
                raw_x, raw_y, pp.canopy_r_m, pp.plant_type, exclude_uid=pp.uid,
            ):
                pp.x_m = raw_x
                pp.y_m = raw_y
                snap_anchor = None
            # else: keep old position (don't move into illegal spot)

        self._redraw_plant(pp)

        # ── snap guide line ────────────────────────────────────────────
        self._clear_snap_guide()
        if snap_anchor is not None and allowed:
            ax, ay = self.world_to_canvas(snap_anchor.x_m, snap_anchor.y_m)
            sx, sy = self.world_to_canvas(pp.x_m, pp.y_m)
            self._snap_guide_id = self.canvas.create_line(
                ax, ay, sx, sy,
                fill=SNAP_GUIDE_COLOR, width=2, dash=SNAP_GUIDE_DASH,
                tags=("snap_guide",),
            )

    def _on_release(self, _event: tk.Event) -> None:
        self._drag_plant = None
        self._drag_offset_px = (0.0, 0.0)
        self._clear_snap_guide()

    def _clear_snap_guide(self) -> None:
        if self._snap_guide_id is not None:
            self.canvas.delete(self._snap_guide_id)
            self._snap_guide_id = None

    # ── Static Obstacles ───────────────────────────────────────────────
    def add_obstacle(
        self, obstacle_type: str, x_m: float, y_m: float,
        w_m: float, h_m: float,
    ) -> None:
        """
        Add an axis-aligned rectangular obstacle (pond, path, existing tree).
        Coordinates are top-left corner in metres.
        """
        otype = obstacle_type.lower()
        fg, bg = OBSTACLE_COLORS.get(otype, ("#888888", "#CCCCCC"))

        px, py = self.world_to_canvas(x_m, y_m)
        pw = self.m_to_px(w_m)
        ph = self.m_to_px(h_m)

        rect_id = self.canvas.create_rectangle(
            px, py, px + pw, py + ph,
            fill=bg, outline=fg, width=2,
            stipple="gray25",
            tags=("obstacle",),
        )
        # Hatch lines (diagonal, for visual texture)
        hatch_ids = []
        step = max(8, int(min(pw, ph) / 6))
        for offset in range(0, int(pw + ph), step):
            x0 = px + min(offset, pw)
            y0 = py + max(0, offset - int(pw))
            x1 = px + max(0, offset - int(ph))
            y1 = py + min(offset, ph)
            hid = self.canvas.create_line(
                x0, y0, x1, y1,
                fill=fg, width=1, tags=("obstacle",),
            )
            hatch_ids.append(hid)

        # Label
        label_id = self.canvas.create_text(
            px + pw / 2, py + ph / 2,
            text=otype.capitalize(),
            fill=fg, font=("Segoe UI", 9, "bold"),
            tags=("obstacle",),
        )

        self._obstacles.append({
            "type": otype,
            "x": x_m, "y": y_m, "w": w_m, "h": h_m,
            "ids": [rect_id, label_id] + hatch_ids,
        })
        # Keep obstacles below plants but above grid
        self.canvas.tag_raise("obstacle", "grid")
        self.canvas.tag_raise("plant", "obstacle")

    # ── Guild Templates ────────────────────────────────────────────────
    def place_guild_template(
        self,
        template_name: str,
        center_x_m: float,
        center_y_m: float,
        rotation_deg: float = 0,
    ) -> bool:
        """
        Place a guild template centred at (*center_x_m*, *center_y_m*).

        *rotation_deg* is snapped to the nearest cardinal direction
        (0, 90, 180, 270).  Returns True if ALL plants were placed
        successfully, False otherwise (partial placement may occur).
        """
        if template_name not in GUILD_TEMPLATES:
            raise ValueError(
                f"Unknown guild template '{template_name}'. "
                f"Available: {list(GUILD_TEMPLATES)}"
            )

        # Snap rotation to nearest cardinal
        snapped_rot = round(rotation_deg / 90) * 90 % 360
        angle_rad = math.radians(snapped_rot)
        cos_a = math.cos(angle_rad)
        sin_a = math.sin(angle_rad)

        template = GUILD_TEMPLATES[template_name]
        all_ok = True
        for plant_dict, dx, dy in template:
            # Rotate offset
            rx = dx * cos_a - dy * sin_a
            ry = dx * sin_a + dy * cos_a
            px = center_x_m + rx
            py = center_y_m + ry
            # Give each a unique id
            pd = dict(plant_dict)
            pd["id"] = f"{plant_dict['id']}_{uuid.uuid4().hex[:6]}"
            if not self.place_plant(pd, px, py):
                all_ok = False
        return all_ok

    # ── Layout Export ──────────────────────────────────────────────────
    def get_layout(self) -> list[dict]:
        """Return all placed plants as a list of dicts with positions."""
        result = []
        for pp in self._plants:
            entry = dict(pp.plant_dict)
            entry["x_m"] = round(pp.x_m, 4)
            entry["y_m"] = round(pp.y_m, 4)
            entry["_uid"] = pp.uid
            result.append(entry)
        return result


# ────────────────────────────────────────────────────────────────────────
# TEST BLOCK
# ────────────────────────────────────────────────────────────────────────
if __name__ == "__main__":
    # ── Unit-level logic tests (no GUI needed) ─────────────────────────
    print("Running logic tests …")

    # Distance helper
    assert abs(_distance(0, 0, 3, 4) - 5.0) < 1e-9, "distance failed"

    # Normalize helper
    nx, ny = _normalize(3, 4)
    assert abs(math.sqrt(nx**2 + ny**2) - 1.0) < 1e-9, "normalize failed"
    nx0, ny0 = _normalize(0, 0)
    assert abs(math.sqrt(nx0**2 + ny0**2) - 1.0) < 1e-9, "normalize zero failed"

    print("  ✓ Vector helpers OK")

    # ── GUI test (will open a window) ──────────────────────────────────
    root = tk.Tk()
    root.title("PermaLocal Map Engine — Test Harness")
    root.geometry("900x700")

    mc = MapCanvas(root, scale_m_per_px=0.02, width=850, height=650)
    mc.pack(fill="both", expand=True)

    # Grid at 1 m spacing
    mc.set_grid(spacing_m=1.0)
    print("  ✓ Grid drawn (1 m)")

    # Sample plants
    apple = {
        "id": "apple_01",
        "scientific_name": "Malus domestica",
        "common_name": "Apple",
        "canopy_size": 3.0,
        "spacing_buffer": 0.5,
        "plant_type": "TREE",
        "height": 5.0,
    }
    blueberry = {
        "id": "blueberry_01",
        "scientific_name": "Vaccinium corymbosum",
        "common_name": "Blueberry",
        "canopy_size": 1.2,
        "spacing_buffer": 0.3,
        "plant_type": "SHRUB",
        "height": 1.8,
    }
    clover = {
        "id": "clover_01",
        "scientific_name": "Trifolium repens",
        "common_name": "White Clover",
        "canopy_size": 0.6,
        "spacing_buffer": 0.05,
        "plant_type": "GROUNDCOVER",
        "height": 0.15,
    }

    ok1 = mc.place_plant(apple, 4.0, 4.0)
    assert ok1, "Apple placement should succeed"
    print("  ✓ Apple placed at (4, 4)")

    ok2 = mc.place_plant(blueberry, 7.5, 4.0)
    assert ok2, "Blueberry placement should succeed"
    print("  ✓ Blueberry placed at (7.5, 4)")

    # Clover overlapping apple's canopy → allowed (TREE vs GROUNDCOVER)
    ok3 = mc.place_plant(clover, 4.8, 4.0)
    assert ok3, "Clover under apple canopy should be allowed"
    print("  ✓ Clover placed under Apple canopy (soft pass)")

    # Denied placement: another tree inside apple's canopy
    oak = {
        "id": "oak_01",
        "scientific_name": "Quercus robur",
        "common_name": "Oak",
        "canopy_size": 4.0,
        "spacing_buffer": 0.5,
        "plant_type": "TREE",
        "height": 12.0,
    }
    ok4 = mc.place_plant(oak, 4.5, 4.0)
    assert not ok4, "Oak inside Apple canopy should be DENIED (tree vs tree)"
    print("  ✓ Tree-vs-tree canopy collision correctly denied")

    # Denied placement: root collision (< 0.5 m)
    herb_close = {
        "id": "herb_close",
        "scientific_name": "Mentha spicata",
        "common_name": "Spearmint",
        "canopy_size": 0.3,
        "spacing_buffer": 0.05,
        "plant_type": "HERB",
        "height": 0.4,
    }
    ok5 = mc.place_plant(herb_close, 4.3, 4.0)
    assert not ok5, "Herb at 0.3 m from apple centre should be DENIED (root collision)"
    print("  ✓ Root collision (< 0.5 m) correctly denied")

    # Obstacle
    mc.add_obstacle("pond", 10.0, 2.0, 3.0, 2.0)
    print("  ✓ Pond obstacle added at (10, 2)")

    # Plant on obstacle → denied
    ok6 = mc.place_plant(blueberry.copy() | {"id": "bb_pond"}, 11.0, 3.0)
    assert not ok6, "Plant on pond should be DENIED"
    print("  ✓ Plant-on-obstacle correctly denied")

    # Guild template
    guild_ok = mc.place_guild_template("Three Sisters", 5.0, 9.0, rotation_deg=45)
    # 45 → snaps to 0
    print(f"  ✓ Three Sisters guild placed (all OK = {guild_ok})")

    # Layout export
    layout = mc.get_layout()
    assert isinstance(layout, list)
    assert len(layout) >= 3, f"Expected ≥ 3 plants in layout, got {len(layout)}"
    print(f"  ✓ Layout export: {len(layout)} plants")
    for entry in layout:
        print(f"      {entry.get('common_name', entry.get('scientific_name'))}"
              f"  @ ({entry['x_m']}, {entry['y_m']})")

    # ── Snap demonstration (programmatic) ──────────────────────────────
    print("\n  Snap demo:")
    r1 = apple["canopy_size"] / 2
    r2 = blueberry["canopy_size"] / 2
    b1 = apple["spacing_buffer"]
    b2 = blueberry["spacing_buffer"]
    target = r1 + r2 + b1 + b2
    print(f"    target_distance(apple, blueberry) = {target:.2f} m")
    actual = _distance(4.0, 4.0, 7.5, 4.0)
    print(f"    actual distance = {actual:.2f} m")
    print(f"    within snap zone ({SNAP_PROXIMITY_FACTOR}×)? "
          f"{'YES' if actual < SNAP_PROXIMITY_FACTOR * target else 'NO'}")

    print("\n══════════════════════════════════════════════════")
    print("All tests passed for permalocal_map_engine")
    print("══════════════════════════════════════════════════")

    # Status label in the window
    tk.Label(
        root, text="✓ All tests passed — drag plants to test snapping",
        bg="#E8F5E9", fg="#2E7D32", font=("Segoe UI", 10, "bold"),
        padx=8, pady=4,
    ).pack(side="bottom", fill="x")

    root.mainloop()
