"""Commit run audio and its manifest together, recovering interrupted file replacements."""
import json
import os
import shutil
import tempfile


def atomic_json(path, value):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    fd, pending = tempfile.mkstemp(prefix='.json-', dir=os.path.dirname(path))
    try:
        with os.fdopen(fd, 'w', encoding='utf-8') as f:
            json.dump(value, f, ensure_ascii=False, indent=1,
                      default=lambda o: o.item() if hasattr(o, 'item') else str(o))
            f.flush()
            os.fsync(f.fileno())
        os.replace(pending, path)
    finally:
        if os.path.exists(pending):
            os.unlink(pending)


def recover(vdir):
    journal = os.path.join(vdir, '.review-transaction.json')
    if not os.path.exists(journal):
        return
    with open(journal, encoding='utf-8') as f:
        record = json.load(f)
    for dst, backup in record['previous']:
        if backup is None:
            if os.path.exists(dst):
                os.unlink(dst)
        else:
            shutil.copyfile(backup, dst)
    os.unlink(journal)
    shutil.rmtree(record['backup_dir'])


def commit_files(vdir, replacements, manifest):
    """Roll back on failure; a killed process rolls back when its run is next opened."""
    recover(vdir)
    with tempfile.TemporaryDirectory(prefix='.commit-', dir=vdir) as staging:
        mpath = os.path.join(vdir, 'manifest.json')
        staged_manifest = os.path.join(staging, 'manifest.json')
        atomic_json(staged_manifest, manifest)
        replacements = list(replacements) + [(staged_manifest, mpath)]
        backup_dir = tempfile.mkdtemp(prefix='.previous-', dir=vdir)
        previous = []
        for i, (_, dst) in enumerate(replacements):
            backup = os.path.join(backup_dir, str(i)) if os.path.exists(dst) else None
            if backup:
                shutil.copyfile(dst, backup)
            previous.append((dst, backup))
        journal = os.path.join(vdir, '.review-transaction.json')
        atomic_json(journal, {'previous': previous, 'backup_dir': backup_dir})
        try:
            for src, dst in replacements:
                os.makedirs(os.path.dirname(dst), exist_ok=True)
                os.replace(src, dst)
            os.unlink(journal)
        except BaseException:
            recover(vdir)
            raise
        shutil.rmtree(backup_dir)


class RunFiles:
    """Synthesis stays staged until a checkpoint records both audio and review state."""
    def __init__(self, vdir):
        os.makedirs(vdir, exist_ok=True)
        recover(vdir)
        self.vdir = vdir
        self.folder = tempfile.TemporaryDirectory(prefix='.making-', dir=vdir)

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        self.folder.cleanup()

    def path(self, relative):
        return os.path.join(self.folder.name, relative)

    def checkpoint(self, manifest):
        replacements = []
        for root, _, files in os.walk(self.folder.name):
            for name in files:
                src = os.path.join(root, name)
                rel = os.path.relpath(src, self.folder.name)
                if rel.startswith('takes' + os.sep):
                    dst = os.path.join(os.path.dirname(self.vdir), 'takes', os.path.basename(self.vdir), rel[6:])
                else:
                    dst = os.path.join(self.vdir, rel)
                replacements.append((src, dst))
        commit_files(self.vdir, replacements, manifest)
