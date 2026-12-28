#!/usr/bin/env python3
"""Regression tests for the historical Rodina reserve-team rename."""
import importlib.util
from pathlib import Path
path = Path(__file__).with_name("import_fnl_2026.py")
spec = importlib.util.spec_from_file_location("fnl_importer", path)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)
assert module.opponent_identity("Родина-М") == "rodina-third-team"
assert module.opponent_identity("Родина-3") == "rodina-third-team"
assert module.historical_opponent_name("Родина-3", "2025-04-05") == "Родина-М"
assert module.historical_opponent_name("Родина-М", "2025-07-26") == "Родина-М"
assert module.historical_opponent_name("Родина-М", "2026-03-28") == "Родина-3"
assert module.historical_opponent_name("Родина", "2025-04-05") == "Родина"
assert module.opponent_identity("Ротор-М", "2023-10-14") == "rotor-second-team"
assert module.opponent_identity("Ротор-2", "2025-05-16") == "rotor-second-team"
assert module.opponent_identity("Ротор-М", "2026-04-25") == "rotor-m-youth"
assert module.historical_opponent_name("Ротор-2", "2023-10-14") == "Ротор-М"
assert module.historical_opponent_name("Ротор-М", "2026-04-25") == "Ротор-М"
print("OK: Rodina and Rotor reserve-team historical aliases")
