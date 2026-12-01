"""Consolida resultados locais por ID distinto, comparando o inventário do B1."""
import csv
from pathlib import Path

audit = Path(__file__).resolve().parent
baseline = audit.parent / 'v05-b1/mutations/table-mutations.tsv'

def load(path):
    with path.open() as file:
        rows = list(csv.DictReader(file, delimiter='\t'))
    assert len({row['id'] for row in rows}) == len(rows), path
    return {row['id']: row for row in rows}

inventory = load(baseline)
assert len(inventory) == 855
evidence = {}
paths = [audit / 'table-mutations-partial.tsv']
paths += sorted(path for path in audit.glob('lote-*/table-mutations.tsv')
                if (path.parent / 'restaurado.txt').is_file())
for path in paths:
    rows = load(path)
    for name, row in rows.items():
        expected = inventory[name]
        assert all(row[key] == expected[key] for key in ('tipo', 'descricao')), name
        old = evidence.get(name)
        if old and old[0]['resultado'] != row['resultado']:
            raise ValueError(f'Divergência entre execuções de {name}: {old[1]} e {path}')
        evidence[name] = row, path.relative_to(audit)
with (audit / 'cobertura.tsv').open('w') as file:
    writer = csv.writer(file, delimiter='\t', lineterminator='\n')
    writer.writerow(['id', 'tipo', 'resultado_local', 'fonte_local', 'resultado_autor'])
    for name, expected in inventory.items():
        result, source = evidence.get(name, ({'resultado': 'PENDENTE'}, ''))
        writer.writerow([name, expected['tipo'], result['resultado'], source, expected['resultado']])
pending = [name for name in inventory if name not in evidence]
(audit / 'pendentes.ids').write_text(''.join(name + '\n' for name in pending))
print(f'{len(evidence)} IDs locais e {len(pending)} pendentes')
