"""Create a new allowlisted source directory; never copy Git history/data/builds/secrets."""
from pathlib import Path
import hashlib
import json
import shutil

ROOT = Path(__file__).resolve().parents[1]
TARGET = ROOT / 'tmp/phase5f/deploy-source'


def files():
    allowed = [ROOT / p for p in ('.gitignore', 'backend/requirements.txt', 'scripts/start_release.py', '.python-version',
        'frontend/package.json', 'frontend/package-lock.json', 'frontend/next.config.ts', 'frontend/tsconfig.json',
        'frontend/postcss.config.mjs', 'frontend/eslint.config.mjs',
        'frontend/.env.example', 'docs/integration/phase5f-report.md', 'docs/integration/final-live-acceptance.md')]
    for folder in ('backend/app', 'scripts/feasibility/simulation'):
        allowed.extend((ROOT / folder).rglob('*.py'))
    allowed.append(ROOT / 'scripts/feasibility/checkpoint.py')
    for folder in ('frontend/app', 'frontend/components', 'frontend/hooks', 'frontend/lib', 'frontend/types', 'frontend/public'):
        allowed.extend(p for p in (ROOT / folder).rglob('*') if p.suffix in ('.ts', '.tsx', '.css', '.md'))
    return sorted({p for p in allowed if p.is_file() and '__pycache__' not in p.parts})


def main():
    if TARGET.exists():
        raise SystemExit('Target exists; preserve it and choose a new reviewed destination before regenerating.')
    manifest = {}
    for source in files():
        if source.is_symlink() or not source.resolve().is_relative_to(ROOT):
            raise SystemExit('Unsafe source path')
        relative = source.relative_to(ROOT)
        target = TARGET / relative
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(source, target)
        manifest[relative.as_posix()] = hashlib.sha256(target.read_bytes()).hexdigest()
    (TARGET / 'source-manifest.json').write_text(json.dumps(manifest, indent=2) + '\n', encoding='utf-8')
    print(f'Prepared {len(manifest)} allowlisted files in tmp/phase5f/deploy-source; no Git history, binary media, data or environment secrets.')


if __name__ == '__main__':
    main()
