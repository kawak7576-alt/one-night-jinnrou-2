#!/usr/bin/env python3
import zipfile
import os
import shutil
import sys
import time

def collect_referenced_code(app_root: str) -> str:
    chunks = []
    src_dir = os.path.join(app_root, 'src')
    for root, _, files in os.walk(src_dir):
        for f in files:
            if f.endswith(('.ts', '.tsx', '.js', '.jsx', '.css', '.html')):
                try:
                    with open(os.path.join(root, f), 'r', encoding='utf-8', errors='ignore') as fp:
                        chunks.append(fp.read())
                except OSError:
                    pass
    for extra in ('server.ts', 'index.html'):
        p = os.path.join(app_root, extra)
        if os.path.exists(p):
            try:
                with open(p, 'r', encoding='utf-8', errors='ignore') as fp:
                    chunks.append(fp.read())
            except OSError:
                pass
    return '\n'.join(chunks)

def build_zip():
    app_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    public_dir = os.path.join(app_root, 'public')
    os.makedirs(public_dir, exist_ok=True)
    zip_path = os.path.join(public_dir, 'project.zip')
    tmp_zip_path = os.path.join(public_dir, 'project.zip.tmp')
    latest_zip = os.path.join(public_dir, 'wan-night-werewolf-latest.zip')

    exclude_dirs = {'.git', 'node_modules', 'dist', '.aistudio', '__pycache__'}
    exclude_rel_prefixes = {
        os.path.join('public', 'assets', 'aistudio'),
    }
    exclude_files = {
        'project.zip',
        'project.zip.tmp',
        'wan-night-werewolf-latest.zip',
        'wan-night-werewolf-v1.1.zip',
        'wan-night-werewolf-v1.1.1.zip',
    }

    referenced_code = collect_referenced_code(app_root)
    images_dir = os.path.join(app_root, 'src', 'assets', 'images')

    t0 = time.time()
    with zipfile.ZipFile(tmp_zip_path, 'w', zipfile.ZIP_DEFLATED) as z:
        for root, dirs, files in os.walk(app_root):
            rel_root = os.path.relpath(root, app_root)
            dirs[:] = [
                d for d in dirs
                if d not in exclude_dirs
                and os.path.join(rel_root, d).lstrip('./') not in exclude_rel_prefixes
                and not any(os.path.join(rel_root, d).lstrip('./').startswith(p + os.sep) for p in exclude_rel_prefixes)
            ]
            if any(rel_root == p or rel_root.startswith(p + os.sep) for p in exclude_rel_prefixes):
                continue

            for f in files:
                if f in exclude_files:
                    continue
                full_path = os.path.join(root, f)
                rel_path = os.path.relpath(full_path, app_root)

                # Skip unreferenced legacy image backups in src/assets/images to stay well under Cloud Run's 32 MiB response cap
                if root == images_dir and referenced_code and f not in referenced_code:
                    continue

                z.write(full_path, rel_path)

    os.replace(tmp_zip_path, zip_path)
    shutil.copyfile(zip_path, latest_zip)
    print(f"Project ZIP created in {time.time()-t0:.2f}s: {os.path.getsize(zip_path)} bytes")

if __name__ == '__main__':
    build_zip()
