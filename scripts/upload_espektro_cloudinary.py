#!/usr/bin/env python3
"""Convert images in ./espektro (HEIC/JPG/PNG) to WebP and upload them to Cloudinary."""

from __future__ import annotations

import hashlib
import json
import mimetypes
import os
import re
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request
import uuid
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ESPEKTRO_DIR = ROOT / 'espektro'
ENV_FILE = ROOT / '.env'
CLOUDINARY_FOLDER = 'bhor-magazine/espektro'
SUPPORTED_EXTS = {'.heic', '.heif', '.jpg', '.jpeg', '.png', '.webp'}


def natural_key(path: Path) -> list[int | str]:
    return [int(part) if part.isdigit() else part.lower() for part in re.split(r'(\d+)', path.stem)]


def load_dotenv(path: Path) -> dict[str, str]:
    env = dict(os.environ)
    if not path.is_file():
        return env
    for raw_line in path.read_text(encoding='utf-8').splitlines():
        line = raw_line.strip()
        if not line or line.startswith('#') or '=' not in line:
            continue
        key, val = line.split('=', 1)
        env.setdefault(key.strip(), val.strip().strip('"').strip("'"))
    return env


def convert_to_webp(src: Path, dest: Path, tmp_dir: Path) -> None:
    ext = src.suffix.lower()
    if ext == '.webp':
        dest.write_bytes(src.read_bytes())
        return

    png_path = tmp_dir / f'{src.stem}.png'
    subprocess.run(
        ['sips', '-s', 'format', 'png', str(src), '--out', str(png_path)],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.PIPE,
    )
    subprocess.run(
        ['cwebp', '-q', '84', '-m', '6', '-quiet', str(png_path), '-o', str(dest)],
        check=True,
    )


def sign_params(params: dict[str, str], api_secret: str) -> str:
    payload = '&'.join(f'{k}={params[k]}' for k in sorted(params) if params[k] != '')
    return hashlib.sha1(f'{payload}{api_secret}'.encode('utf-8')).hexdigest()


def upload_to_cloudinary(
    file_path: Path,
    public_id: str,
    cloud_name: str,
    api_key: str,
    api_secret: str,
) -> dict[str, object]:
    timestamp = str(int(time.time()))
    signed_fields = {
        'overwrite': 'true',
        'public_id': public_id,
        'timestamp': timestamp,
    }
    signature = sign_params(signed_fields, api_secret)

    fields = {
        **signed_fields,
        'api_key': api_key,
        'signature': signature,
    }

    boundary = f'----CloudinaryBoundary{uuid.uuid4().hex}'
    body = bytearray()

    for key, value in fields.items():
        body.extend(f'--{boundary}\r\n'.encode('utf-8'))
        body.extend(f'Content-Disposition: form-data; name="{key}"\r\n\r\n'.encode('utf-8'))
        body.extend(f'{value}\r\n'.encode('utf-8'))

    mime_type = mimetypes.guess_type(file_path.name)[0] or 'image/webp'
    body.extend(f'--{boundary}\r\n'.encode('utf-8'))
    body.extend(
        f'Content-Disposition: form-data; name="file"; filename="{file_path.name}"\r\n'.encode('utf-8')
    )
    body.extend(f'Content-Type: {mime_type}\r\n\r\n'.encode('utf-8'))
    body.extend(file_path.read_bytes())
    body.extend(f'\r\n--{boundary}--\r\n'.encode('utf-8'))

    url = f'https://api.cloudinary.com/v1_1/{cloud_name}/image/upload'
    last_error: Exception | None = None
    for attempt in range(1, 4):
        req = urllib.request.Request(
            url,
            data=bytes(body),
            headers={
                'Content-Type': f'multipart/form-data; boundary={boundary}',
                'Content-Length': str(len(body)),
            },
            method='POST',
        )
        try:
            with urllib.request.urlopen(req, timeout=120) as resp:
                return json.loads(resp.read().decode('utf-8'))
        except urllib.error.HTTPError as exc:
            detail = exc.read().decode('utf-8', errors='replace')
            raise RuntimeError(f'Cloudinary upload failed for {public_id} ({exc.code}): {detail}') from exc
        except (TimeoutError, urllib.error.URLError, OSError) as exc:
            last_error = exc
            if attempt < 3:
                time.sleep(attempt * 2)
    raise RuntimeError(f'Cloudinary upload timed out for {public_id}: {last_error}') from last_error


def main() -> int:
    env = load_dotenv(ENV_FILE)
    cloud_name = env.get('NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME', '').strip()
    api_key = env.get('CLOUDINARY_API_KEY', '').strip()
    api_secret = env.get('CLOUDINARY_API_SECRET', '').strip()

    if not cloud_name or not api_key or not api_secret:
        print('Missing NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, or CLOUDINARY_API_SECRET.', file=sys.stderr)
        return 1

    if not ESPEKTRO_DIR.is_dir():
        print(f'Missing directory: {ESPEKTRO_DIR}', file=sys.stderr)
        return 1

    requested = {arg for arg in sys.argv[1:]}
    sources = sorted(
        (
            p
            for p in ESPEKTRO_DIR.iterdir()
            if p.is_file()
            and not p.name.startswith('.')
            and p.suffix.lower() in SUPPORTED_EXTS
            and (not requested or p.stem in requested or p.name in requested)
        ),
        key=natural_key,
    )
    if not sources:
        print('No supported image files found in espektro/.', file=sys.stderr)
        return 1

    results: list[dict[str, object]] = []
    with tempfile.TemporaryDirectory(prefix='espektro-webp-') as tmp:
        tmp_dir = Path(tmp)
        for src in sources:
            webp_path = tmp_dir / f'{src.stem}.webp'
            convert_to_webp(src, webp_path, tmp_dir)
            public_id = f'{CLOUDINARY_FOLDER}/{src.stem}'
            res = upload_to_cloudinary(webp_path, public_id, cloud_name, api_key, api_secret)
            print(f'Uploaded {public_id} ({res.get("bytes")} B)', file=sys.stderr, flush=True)
            results.append(
                {
                    'source': src.name,
                    'public_id': res.get('public_id'),
                    'format': res.get('format'),
                    'width': res.get('width'),
                    'height': res.get('height'),
                    'bytes': res.get('bytes'),
                    'secure_url': res.get('secure_url'),
                }
            )

    print(json.dumps(results, indent=2))
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
