# Testing Rule: Self-Verifying Modules

## Principle
Every Python module must be independently testable without requiring the full application stack.

## Rules

1. **`if __name__ == "__main__":` Block Required.**
   Every `.py` file in the project (except `main.py`) MUST include a `if __name__ == "__main__":` block at the bottom that exercises the module's core functionality.

2. **No Feature Code in `__main__` Blocks.**
   The `if __name__ == "__main__":` block is for **testing and demonstration only**. It must not contain feature logic that the application depends on at runtime.

3. **Test Block Contents.**
   Each test block should:
   - Initialize the module's dependencies (e.g., create an in-memory SQLite DB).
   - Call the module's public API functions.
   - Print results or assertions to stdout.
   - Clean up any temporary resources.

4. **Example Pattern:**
   ```python
   if __name__ == "__main__":
       # Self-test for this module
       import tempfile
       db_path = ":memory:"
       # ... run tests ...
       print("All tests passed for <module_name>")
   ```
