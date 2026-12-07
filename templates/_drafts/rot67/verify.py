from pathlib import Path
import sys,hashlib,json
p=Path(sys.argv[1]); ledger=json.loads((p/'ASSET-PROVENANCE.json').read_text()); records=[d for a in ledger['acquired'] for d in a['derivatives']]
assert len(records)==4
for a in records: assert hashlib.sha256((p/a['path']).read_bytes()).hexdigest()==a['sha256'],a['path']
ledger['checkpoint']='R02'; (p/'ASSET-PROVENANCE.json').write_text(json.dumps(ledger,indent=2))
print('All four existing original-artwork derivatives hash-verified.')
