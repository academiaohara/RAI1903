"""Crop the SWF stage, preserving every timeline tag and the 30 fps clock."""
import argparse
import hashlib
import json
import struct
import zlib
from pathlib import Path


def stage_bounds(payload: bytes) -> tuple[list[int], int, int]:
    bits = ''.join(f'{byte:08b}' for byte in payload[:20])
    width = int(bits[:5], 2)
    bounds = []
    for index in range(4):
        value = int(bits[5 + index * width:5 + (index + 1) * width], 2)
        bounds.append(value - (1 << width) if value & (1 << (width - 1)) else value)
    return bounds, (5 + 4 * width + 7) // 8, width


def crop_stage(data: bytes, height: int = 480) -> bytes:
    if data[:3] not in (b'CWS', b'FWS'):
        raise ValueError('Expected a zlib-compressed or uncompressed SWF')
    payload = zlib.decompress(data[8:]) if data[:3] == b'CWS' else data[8:]
    bounds, size, width = stage_bounds(payload)
    if bounds[0] != 0 or bounds[1] != 16000 or bounds[2] != 0:
        raise ValueError(f'Unexpected original pitch bounds: {bounds}')
    bounds[3] = height * 20
    if bounds[3] >= 1 << (width - 1):
        raise ValueError('Requested height does not fit the original RECT')
    bits = f'{width:05b}' + ''.join(f'{value & ((1 << width) - 1):0{width}b}' for value in bounds)
    bits += '0' * ((8 - len(bits) % 8) % 8)
    rectangle = int(bits, 2).to_bytes(len(bits) // 8, 'big')
    cropped = rectangle + payload[size:]
    # All tags, physics bytecode, images, sounds and frame-rate bytes stay exact.
    assert cropped[len(rectangle):] == payload[size:]
    assert stage_bounds(cropped)[0] == [0, 16000, 0, height * 20]
    return b'CWS' + data[3:4] + struct.pack('<I', len(cropped) + 8) + zlib.compress(cropped, 9)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    source = args.source.read_bytes()
    result = crop_stage(source)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_bytes(result)
    print(json.dumps({'width': 800, 'height': 480, 'sha256': hashlib.sha256(result).hexdigest(), 'bytes': len(result)}))
