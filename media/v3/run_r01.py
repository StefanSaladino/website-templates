"""R01 entry point: read manifest, capture, assemble, validate. No site mutations."""
import asyncio, json, os, sys
from pathlib import Path
from capture import capture,ROOT
from assembly import assemble
from validate import validate
def main():
    manifest=json.loads(Path(__file__).with_name("shot-manifest.json").read_text())
    info=asyncio.run(capture(manifest,os.environ["ROT67_URL"],os.environ["ROT67_REVISION"]))
    target=assemble(info)
    result=validate(info,target)
    print(json.dumps(result,indent=2))
    if not result["passed"]:sys.exit(2)
if __name__=="__main__":main()
