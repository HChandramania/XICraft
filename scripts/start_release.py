"""Run from repository/deployment root; one bounded process, no untrusted proxy headers."""
import os
import sys
from pathlib import Path
from collections.abc import Mapping

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import uvicorn


def listen_port(environ: Mapping[str, str] = os.environ) -> int:
    port = int(environ.get('X_ZOHO_CATALYST_LISTEN_PORT', environ.get('PORT', '8000')))
    if not 1 <= port <= 65535:
        raise ValueError('PORT must be a valid TCP port')
    return port


if __name__ == '__main__':
    os.environ['XICRAFT_PUBLIC_RELEASE'] = 'true'
    uvicorn.run('backend.app.api:app', host='0.0.0.0', port=listen_port(), workers=1, proxy_headers=False,
                limit_concurrency=32, backlog=64, timeout_keep_alive=5)
