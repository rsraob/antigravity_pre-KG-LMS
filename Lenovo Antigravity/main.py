import tkinter as tk
from tkinter import ttk
import permalocal_library

class PermalocalApp:
    def __init__(self, root):
        self.root = root
        self.root.title("Permalocal Designer")
        self.root.geometry("1024x768")

        # Tab Manager
        self.notebook = ttk.Notebook(root)
        self.notebook.pack(fill=tk.BOTH, expand=True)

        # Module A: Library
        self.library_frame = permalocal_library.LibraryModule(self.notebook)
        self.notebook.add(self.library_frame, text="Plant Library")

        # Stub Modules (to be implemented later)
        self.map_frame = ttk.Frame(self.notebook)
        self.notebook.add(self.map_frame, text="Map Engine")
        
        self.scheduler_frame = ttk.Frame(self.notebook)
        self.notebook.add(self.scheduler_frame, text="Scheduler")

        self.reporter_frame = ttk.Frame(self.notebook)
        self.notebook.add(self.reporter_frame, text="Reporter")

if __name__ == "__main__":
    # Initialize DB
    permalocal_library.init_db()

    root = tk.Tk()
    app = PermalocalApp(root)
    root.mainloop()
