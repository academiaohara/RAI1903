"""Stop the retired branding intro from resuming its former parent's timeline."""
from pathlib import Path
import sys

source = Path(sys.argv[1]).read_text(encoding='utf-8-sig')
assert source.count('MovieClip(root).play();') == 1, 'Unexpected original intro navigation'
# Ruffle advances detached AS3 clips. Their final frame must not send the match to instructions.
source = source.replace('MovieClip(root).play();', 'stop();')
Path(sys.argv[2]).write_text(source, encoding='utf-8')
