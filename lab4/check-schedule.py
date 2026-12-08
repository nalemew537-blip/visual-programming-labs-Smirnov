import json
import sqlite3
import time
from pathlib import Path

root = Path(__file__).resolve().parent
workflow_id = "lab4workflow0006"
deadline = time.monotonic() + 150
while time.monotonic() < deadline:
    with sqlite3.connect(f"file:{root / 'state/database.sqlite'}?mode=ro", uri=True) as db:
        row = db.execute(
            'SELECT id, mode, status, startedAt, stoppedAt FROM execution_entity '
            'WHERE workflowId=? AND mode=? AND status=? ORDER BY id DESC LIMIT 1',
            (workflow_id, "trigger", "success"),
        ).fetchone()
    if row:
        evidence = dict(zip(("executionId", "mode", "status", "startedAt", "stoppedAt"), row))
        evidence["workflowId"] = workflow_id
        print(json.dumps(evidence, indent=2))
        (root / "evidence/scheduled-execution.json").write_text(json.dumps(evidence, indent=2) + "\n")
        break
    time.sleep(3)
else:
    raise SystemExit("No successful scheduled execution within 150 seconds")
