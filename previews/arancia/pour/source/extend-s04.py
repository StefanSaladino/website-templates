"""Join the 1152 px master and the native off-axis can gate for responsive playback."""
from pathlib import Path
from PIL import Image
import sys
t=Path(sys.argv[1])
blank=Image.new('RGB',(922,1152),(97,14,19))
for f in range(517):
    strip=t/'left'/f'{f}.rgb'
    left=Image.frombytes('RGB',(922,1152),strip.read_bytes()) if 82<=f<=194 else blank
    if f in (82,194):
        assert left.tobytes()==blank.tobytes(),'Review the off-axis time interval'
    with Image.open(t/'master'/f'{f:04}.png') as center:
        output=Image.new('RGB',(2074,1152))
        output.paste(left,(0,0))
        output.paste(center,(922,0))
        sys.stdout.buffer.write(output.tobytes())
