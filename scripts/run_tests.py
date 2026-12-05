"""Run preserved feasibility and production suites without changing old tests."""
from pathlib import Path
import sys
import unittest


def main() -> int:
    root = Path(__file__).resolve().parents[1]
    sys.path.insert(0, str(root))
    # Independent discovery roots preserve the existing top-level test imports.
    suite = unittest.TestSuite()
    for directory in ("feasibility", "production"):
        suite.addTests(unittest.TestLoader().discover(str(root / "tests" / directory)))
    result = unittest.TextTestRunner(verbosity=2).run(suite)
    return 0 if result.wasSuccessful() else 1


if __name__ == "__main__":
    raise SystemExit(main())
