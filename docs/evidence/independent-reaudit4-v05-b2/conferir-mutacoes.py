"""Roda os mutantes de encerramento em uma exportação descartável e guarda TAP bruto."""
import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys

node, checkout, output = sys.argv[1:4]
root = Path(checkout).resolve()
out = Path(output).resolve()
out.mkdir(parents=True, exist_ok=True)
groups = {
    "rem4": "tests/v05-b2-rem4-abertura-sqlite.test.mjs",
    "rem2": "tests/v05-b2-rem2-ciclo-vida.test.mjs",
}
manifest = json.loads((root / "scripts/meta-audit/mutations-b2r01a.json").read_text())
selected = {f"B2R01A-{suffix}" for suffix in sys.argv[4:]}
if selected - {entry["id"] for entry in manifest}:
    raise ValueError("Identificador inexistente")


def run_case(label, group):
    result = subprocess.run(
        [node, "--test", "--test-reporter=tap", groups[group]],
        cwd=root, capture_output=True, timeout=75, text=True,
    )
    tap = result.stdout
    (out / f"{label}-{group}.tap").write_text(tap + result.stderr)
    expected_count = 10 if group == "rem4" else 8
    assert re.search(rf"^# tests {expected_count}$", tap, re.M), label
    assert re.search(r"^# cancelled 0$", tap, re.M), label
    assert re.search(r"^# skipped 0$", tap, re.M), label
    assert "testTimeoutFailure" not in tap and "test timed out" not in tap, label
    match = re.search(r"^# fail (\d+)$", tap, re.M)
    assert match, label
    failures = int(match[1])
    assert result.returncode == int(failures > 0), label
    assert failures == len(re.findall(r"^not ok \d+ - ", tap, re.M)), label
    if group == "rem4" and failures:
        assert "ERR_ASSERTION" in tap, label
    return failures


assert all(run_case("controle", group) == 0 for group in groups)
print("ID\tfalhas rem4\tfalhas rem2\tSHA-256 restaurado", flush=True)
for entry in manifest:
    label = entry["id"]
    if selected and label not in selected:
        continue
    file = root / entry["file"]
    before = file.read_bytes()
    source, replacement = entry["from"].encode(), entry["to"].encode()
    assert before.count(source) == 1, label
    try:
        file.write_bytes(before.replace(source, replacement, 1))
        subprocess.run([node, "--check", str(file)], cwd=root, check=True)
        counts = [run_case(label, group) for group in groups]
    finally:
        file.write_bytes(before)
        assert file.read_bytes() == before
    assert counts[0] > 0, label
    print(label, *counts, hashlib.sha256(before).hexdigest(), sep="\t", flush=True)
