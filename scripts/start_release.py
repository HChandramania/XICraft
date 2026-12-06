"""Run from repository/deployment root; one bounded process, no untrusted proxy headers."""
import os
import sys
from pathlib import Path
import uvicorn

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
os.environ['XICRAFT_PUBLIC_RELEASE'] = 'true'
port = int(os.environ.get('PORT', '8000'))
if not 1 <= port <= 65535:
    raise ValueError('PORT must be a valid TCP port')
if __name__ == '__main__':
    uvicorn.run('backend.app.api:app', host='0.0.0.0', port=port, workers=1, proxy_headers=False,
                limit_concurrency=32, backlog=64, timeout_keep_alive=5)
