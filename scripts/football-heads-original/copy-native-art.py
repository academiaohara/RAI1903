"""Publish unchanged PNG renders of the original pickup/boot symbols from JPEXS."""
import hashlib
import json
import shutil
import sys
from pathlib import Path

SYMBOLS = {
    'speed': 164, 'slow': 163, 'jump': 160, 'lowjump': 159,
    'freeze': 156, 'iceself': 155, 'bomb': 152, 'bigball': 149,
    'bounce': 148, 'deadball': 147, 'biggoal': 146, 'smallgoal': 145,
    'smallball': 140, 'streaker': 139, 'grow': 131, 'shrink': 130,
    'legbreak': 127, 'broken': 122,
}

def publish(source: Path, target: Path) -> None:
    target.mkdir(parents=True, exist_ok=True)
    records = []
    for name, symbol in SYMBOLS.items():
        matches = list(source.glob(f'DefineSprite_{symbol}_*/1.png'))
        if len(matches) != 1:
            raise ValueError(f'Expected one original sprite for {name}: {matches}')
        output = target / 'pickups' / f'{name}.png'
        output.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(matches[0], output)
        records.append({'id': name, 'symbol': symbol, 'sha256': hashlib.sha256(output.read_bytes()).hexdigest()})
    boot = next(source.glob('DefineSprite_319_*/1.png'))
    injured = boot.with_name('2.png')
    shutil.copyfile(boot, target / 'boot.png')
    shutil.copyfile(injured, target / 'boot-injured.png')
    (target / 'native-art.json').write_text(json.dumps({'source': '3992.swf', 'pickups': records, 'bootSymbol': 319}, indent=2) + '\n', encoding='utf-8')
    print(f'Published {len(records)} original pickup icons and both original boot states')

if __name__ == '__main__':
    publish(Path(sys.argv[1]), Path(sys.argv[2]))
