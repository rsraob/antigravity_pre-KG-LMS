import sqlite3
import tkinter as tk
from tkinter import ttk, messagebox, filedialog
import csv
import permalocal_ai

DB_FILE = "permalocal.db"

def init_db():
    """Initialize the SQLite database with required tables."""
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()

    # Table: plants
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS plants (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            scientific_name TEXT NOT NULL,
            common_name TEXT,
            cultivar TEXT DEFAULT 'Species',
            height REAL,
            canopy_size REAL,
            spacing_buffer REAL,
            sun_req TEXT,
            image_path TEXT,
            notes TEXT,
            UNIQUE(scientific_name, cultivar, notes)
        )
    """)

    # Table: projects
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS projects (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT,
            client TEXT,
            start_date TEXT,
            gps_lat REAL,
            gps_long REAL,
            altitude REAL,
            soil_data TEXT,
            history TEXT,
            hazards TEXT
        )
    """)

    # Table: tasks
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS tasks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            project_id INTEGER,
            name TEXT,
            category TEXT,
            duration_days INTEGER,
            dependency_type TEXT,
            parent_task_id INTEGER,
            lag_days INTEGER,
            FOREIGN KEY(project_id) REFERENCES projects(id)
        )
    """)

    conn.commit()
    conn.close()

class LibraryModule(ttk.Frame):
    def __init__(self, parent):
        super().__init__(parent)
        self.style = ttk.Style()
        self.configure_styles()
        self.setup_ui()
        self.refresh_plant_list()

    def configure_styles(self):
        self.style.theme_use('clam')
        self.style.configure("Treeview.Heading", font=('Helvetica', 10, 'bold'), background="#d9d9d9")
        self.style.configure("Treeview", rowheight=25, font=('Helvetica', 10))
        self.style.configure("TButton", font=('Helvetica', 10), padding=5)
        self.style.configure("TLabel", font=('Helvetica', 10))
        self.style.configure("TLabelFrame", font=('Helvetica', 10, 'bold'))

    def setup_ui(self):
        # Top Toolbar
        toolbar = ttk.Frame(self)
        toolbar.pack(fill=tk.X, padx=10, pady=5)
        
        ttk.Button(toolbar, text="Import CSV", command=self.import_csv).pack(side=tk.LEFT, padx=5)
        ttk.Button(toolbar, text="✨ AI Auto-Fill", command=self.run_ai_autofill).pack(side=tk.LEFT, padx=5)

        # Add Plant Form (Collapsible/Frame)
        form_frame = ttk.LabelFrame(self, text="Add New Plant")
        form_frame.pack(fill=tk.X, padx=10, pady=5)

        # Grid Layout for Form
        ttk.Label(form_frame, text="Scientific Name:").grid(row=0, column=0, padx=5, pady=5, sticky=tk.W)
        self.sci_name_var = tk.StringVar()
        ttk.Entry(form_frame, textvariable=self.sci_name_var, width=25).grid(row=0, column=1, padx=5, pady=5)

        ttk.Label(form_frame, text="Common Name:").grid(row=0, column=2, padx=5, pady=5, sticky=tk.W)
        self.common_name_var = tk.StringVar()
        ttk.Entry(form_frame, textvariable=self.common_name_var, width=25).grid(row=0, column=3, padx=5, pady=5)

        ttk.Label(form_frame, text="Cultivar:").grid(row=0, column=4, padx=5, pady=5, sticky=tk.W)
        self.cultivar_var = tk.StringVar(value="Species")
        ttk.Entry(form_frame, textvariable=self.cultivar_var, width=15).grid(row=0, column=5, padx=5, pady=5)

        ttk.Label(form_frame, text="Height (m):").grid(row=1, column=0, padx=5, pady=5, sticky=tk.W)
        self.height_var = tk.DoubleVar()
        ttk.Entry(form_frame, textvariable=self.height_var, width=10).grid(row=1, column=1, padx=5, pady=5)

        ttk.Label(form_frame, text="Canopy (m):").grid(row=1, column=2, padx=5, pady=5, sticky=tk.W)
        self.canopy_var = tk.DoubleVar()
        ttk.Entry(form_frame, textvariable=self.canopy_var, width=10).grid(row=1, column=3, padx=5, pady=5)

        ttk.Button(form_frame, text="Add Plant", command=self.add_plant).grid(row=1, column=6, padx=15, pady=5)
        
        # Center: Plant List (Treeview) with Scrollbar
        list_frame = ttk.Frame(self)
        list_frame.pack(fill=tk.BOTH, expand=True, padx=10, pady=5)

        columns = ("id", "sci_name", "common", "cultivar", "height", "canopy")
        self.tree = ttk.Treeview(list_frame, columns=columns, show="headings")
        
        # Scrollbar
        vsb = ttk.Scrollbar(list_frame, orient="vertical", command=self.tree.yview)
        vsb.pack(side=tk.RIGHT, fill=tk.Y)
        self.tree.configure(yscrollcommand=vsb.set)

        self.tree.heading("id", text="ID")
        self.tree.heading("sci_name", text="Scientific Name")
        self.tree.heading("common", text="Common Name")
        self.tree.heading("cultivar", text="Cultivar")
        self.tree.heading("height", text="Height (m)")
        self.tree.heading("canopy", text="Canopy (m)")
        
        self.tree.column("id", width=40, anchor=tk.CENTER)
        self.tree.column("sci_name", width=200)
        self.tree.column("common", width=150)
        self.tree.column("cultivar", width=100)
        self.tree.column("height", width=80, anchor=tk.CENTER)
        self.tree.column("canopy", width=80, anchor=tk.CENTER)
        
        self.tree.pack(fill=tk.BOTH, expand=True)

    def import_csv(self):
        file_path = filedialog.askopenfilename(filetypes=[("CSV Files", "*.csv")])
        if not file_path:
            return
        
        try:
            conn = sqlite3.connect(DB_FILE)
            cursor = conn.cursor()
            
            with open(file_path, newline='', encoding='utf-8') as csvfile:
                reader = csv.DictReader(csvfile)
                count = 0
                for row in reader:
                    # Expecting headers similar to DB columns or map them
                    # Simple mapping for now: scientific_name is required
                    sci = row.get('scientific_name')
                    if not sci: continue
                    
                    com = row.get('common_name', '')
                    cul = row.get('cultivar', 'Species')
                    try:
                        h = float(row.get('height', 0))
                    except: h = 0.0
                    try:
                        c = float(row.get('canopy_size', 0))
                    except: c = 0.0
                    
                    try:
                        cursor.execute("""
                            INSERT INTO plants (scientific_name, common_name, cultivar, height, canopy_size)
                            VALUES (?, ?, ?, ?, ?)
                        """, (sci, com, cul, h, c))
                        count += 1
                    except sqlite3.IntegrityError:
                        continue # Skip duplicates
            
            conn.commit()
            conn.close()
            self.refresh_plant_list()
            messagebox.showinfo("Success", f"Imported {count} plants.")
            
        except Exception as e:
            messagebox.showerror("Error", f"Failed to import CSV: {e}")

    def run_ai_autofill(self):
        """Iterates through plants with missing data and tries to fill them using AI module."""
        conn = sqlite3.connect(DB_FILE)
        cursor = conn.cursor()
        
        # Find plants with 0 height or 0 canopy
        cursor.execute("SELECT id, scientific_name FROM plants WHERE height = 0 OR canopy_size = 0")
        targets = cursor.fetchall()
        
        updated_count = 0
        
        if not targets:
            messagebox.showinfo("AI Botanist", "No plants need auto-filling!")
            conn.close()
            return

        # Show progress (simple way: blocking loop)
        # Ideally threading, but keeping it simple for now
        
        for pid, sci_name in targets:
            data = permalocal_ai.search_and_fill(sci_name)
            if data:
                # Expecting data = {'height': x, 'canopy': y}
                h = data.get('height', 0)
                c = data.get('canopy', 0)
                
                if h > 0 or c > 0:
                    cursor.execute("""
                        UPDATE plants 
                        SET height = CASE WHEN height = 0 THEN ? ELSE height END,
                            canopy_size = CASE WHEN canopy_size = 0 THEN ? ELSE canopy_size END
                        WHERE id = ?
                    """, (h, c, pid))
                    updated_count += 1
        
        conn.commit()
        conn.close()
        self.refresh_plant_list()
        messagebox.showinfo("AI Botanist", f"Updated {updated_count} plants with AI data!")

    def add_plant(self):
        sci = self.sci_name_var.get()
        com = self.common_name_var.get()
        cul = self.cultivar_var.get()
        h = self.height_var.get()
        c = self.canopy_var.get()
        
        if not sci:
            messagebox.showerror("Error", "Scientific Name is required.")
            return

        conn = sqlite3.connect(DB_FILE)
        cursor = conn.cursor()
        try:
            cursor.execute("""
                INSERT INTO plants (scientific_name, common_name, cultivar, height, canopy_size)
                VALUES (?, ?, ?, ?, ?)
            """, (sci, com, cul, h, c))
            conn.commit()
            self.refresh_plant_list()
            self.clear_form()
        except sqlite3.IntegrityError:
            messagebox.showerror("Error", "Duplicate plant entry.")
        finally:
            conn.close()

    def refresh_plant_list(self):
        for i in self.tree.get_children():
            self.tree.delete(i)
        
        conn = sqlite3.connect(DB_FILE)
        cursor = conn.cursor()
        cursor.execute("SELECT id, scientific_name, common_name, cultivar, height, canopy_size FROM plants")
        for row in cursor.fetchall():
            self.tree.insert("", "end", values=row)
        conn.close()

    def clear_form(self):
        self.sci_name_var.set("")
        self.common_name_var.set("")
        self.cultivar_var.set("Species")
        self.height_var.set(0.0)
        self.canopy_var.set(0.0)

