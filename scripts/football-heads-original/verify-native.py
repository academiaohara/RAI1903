"""Read-only conservation checks against the user-supplied original SWF.

Never executes Flash. Reuses the existing ABC class/method reader from
artifacts/original-football/inspect-hooks.py, embedded here for reproducibility.
Usage: python scripts/football-heads-original/verify-native.py --original <3992.swf>
"""
import argparse
import hashlib
import json
from pathlib import Path
import struct
import zlib

class ABC:
    def __init__(self, data):
        self.data = data
        self.p = 4
        self.ints = [0] + [self.u30() for _ in range(max(0, self.u30() - 1))]
        self.uints = [0] + [self.u30() for _ in range(max(0, self.u30() - 1))]
        self.doubles = [0.0]
        for _ in range(max(0, self.u30() - 1)):
            self.doubles.append(struct.unpack_from('<d', data, self.p)[0]); self.p += 8
        self.strings = ['']
        for _ in range(max(0, self.u30() - 1)):
            n = self.u30(); self.strings.append(data[self.p:self.p+n].decode('utf8', 'replace')); self.p += n
        self.ns = [None]
        for _ in range(max(0, self.u30() - 1)):
            self.ns.append({'kind': self.u8(), 'name': self.strings[self.u30()]})
        self.nssets = [None]
        for _ in range(max(0, self.u30() - 1)):
            self.nssets.append([self.u30() for _ in range(self.u30())])
        self.names = [None]
        for _ in range(max(0, self.u30() - 1)):
            kind = self.u8()
            if kind in (0x07, 0x0d):
                ns, name = self.u30(), self.u30()
                self.names.append({'name': self.strings[name], 'namespace': self.ns[ns]})
            elif kind in (0x0f, 0x10): self.names.append({'name': self.strings[self.u30()], 'runtimeNs': True})
            elif kind in (0x11, 0x12): self.names.append({'name': '*runtime'})
            elif kind in (0x09, 0x0e):
                name, nsset = self.u30(), self.u30()
                self.names.append({'name': self.strings[name], 'namespaces': [self.ns[i] for i in self.nssets[nsset]]})
            elif kind in (0x1b, 0x1c): self.u30(); self.names.append({'name': '*late'})
            elif kind == 0x1d:
                base = self.u30(); args = [self.u30() for _ in range(self.u30())]
                self.names.append({'name': self.label(base), 'args': args})
            else: raise ValueError(f'unknown multiname {kind:02x} at {self.p}')
        self.methods = []
        for _ in range(self.u30()):
            count = self.u30(); returns = self.u30(); params = [self.u30() for _ in range(count)]
            name, flags = self.u30(), self.u8()
            if flags & 8:
                for _ in range(self.u30()): self.u30(); self.u8()
            param_names = [self.strings[self.u30()] for _ in range(count)] if flags & 0x80 else []
            self.methods.append({'name': self.strings[name], 'returns': self.label(returns), 'params': [self.label(x) for x in params], 'paramNames': param_names, 'flags': flags})
        for _ in range(self.u30()):
            self.u30(); n = self.u30()
            for _ in range(n): self.u30(); self.u30()
        self.instances = []
        for _ in range(self.u30()):
            name, parent, flags = self.u30(), self.u30(), self.u8()
            if flags & 8: self.u30()
            interfaces = [self.u30() for _ in range(self.u30())]
            init = self.u30()
            self.instances.append({'name': self.label(name), 'qualified': self.names[name], 'parent': self.label(parent), 'flags': flags, 'interfaces': [self.label(x) for x in interfaces], 'init': init, 'traits': self.traits()})
        for instance in self.instances:
            instance['cinit'] = self.u30(); instance['staticTraits'] = self.traits()
        self.scripts = []
        for _ in range(self.u30()): self.scripts.append({'init': self.u30(), 'traits': self.traits()})
        self.bodies = []
        for _ in range(self.u30()):
            method = self.u30(); maxstack = self.u30(); locals_count = self.u30(); initial_scope = self.u30(); max_scope = self.u30()
            n = self.u30(); code = data[self.p:self.p+n]; self.p += n
            exceptions = [[self.u30() for _ in range(5)] for _ in range(self.u30())]
            traits = self.traits()
            self.bodies.append({'method': method, 'codeLength': n, 'codeHex': code.hex(), 'maxStack': maxstack, 'locals': locals_count, 'initialScope': initial_scope, 'maxScope': max_scope, 'exceptions': exceptions})
        assert self.p == len(data), (self.p, len(data))
    def u8(self):
        n = self.data[self.p]; self.p += 1; return n
    def u30(self):
        result = 0; shift = 0
        while True:
            b = self.u8(); result |= (b & 127) << shift
            if not b & 128 or shift >= 28: return result
            shift += 7
    def label(self, n): return self.names[n]['name'] if n else '*'
    def traits(self):
        result = []
        for _ in range(self.u30()):
            name = self.u30(); kind = self.u8(); k = kind & 15
            item = {'name': self.label(name), 'qualified': self.names[name], 'kind': k}
            if k in (0, 6):
                item['slot'] = self.u30(); item['type'] = self.label(self.u30()); value = self.u30()
                if value: item['valueIndex'] = value; item['valueKind'] = self.u8()
            elif k in (1, 2, 3):
                item['dispId'] = self.u30(); method = self.u30(); item['method'] = method; item['signature'] = self.methods[method]
            elif k in (4, 5): item['slot'] = self.u30(); item['index'] = self.u30()
            else: raise ValueError(f'unknown trait {k}')
            if kind & 64:
                item['metadata'] = [self.u30() for _ in range(self.u30())]
            result.append(item)
        return result


def swf(path):
    raw = path.read_bytes()
    assert raw[:3] in (b"FWS", b"CWS"), "Only uncompressed/zlib SWFs are supported"
    data = raw[:8] + (zlib.decompress(raw[8:]) if raw[:3] == b"CWS" else raw[8:])
    assert len(data) == struct.unpack_from("<I", data, 4)[0], "SWF length must match its header"
    bit = 64
    def bits(count):
        nonlocal bit
        value = 0
        for _ in range(count):
            value = value * 2 + ((data[bit // 8] >> (7 - bit % 8)) & 1)
            bit += 1
        return value
    width = bits(5)
    rect = []
    for _ in range(4):
        value = bits(width)
        rect.append(value - (1 << width) if value & (1 << (width - 1)) else value)
    position = (bit + 7) // 8
    frame_rate, frames = struct.unpack_from("<HH", data, position)
    position += 4
    records = []
    while position < len(data):
        start = position
        packed = struct.unpack_from("<H", data, position)[0]
        position += 2
        code, size = packed >> 6, packed & 63
        if size == 63:
            size = struct.unpack_from("<I", data, position)[0]
            position += 4
        assert position + size <= len(data), "A tag cannot exceed the SWF length"
        payload = data[position:position + size]
        position += size
        records.append({"code": code, "payload": payload, "encoded": data[start:position]})
        if code == 0:
            assert not any(data[position:]), "Unexpected data after the End tag"
            break
    return {
        "raw": raw, "tags": records, "version": raw[3], "fps": frame_rate / 256,
        "frames": frames, "width": (rect[1] - rect[0]) / 20, "height": (rect[3] - rect[2]) / 20,
    }


def abc_from_tag(tag):
    payload = tag["payload"]
    assert tag["code"] == 82
    return ABC(payload[payload.index(b"\0", 4) + 1:])


def qualified(instance):
    namespace = instance["qualified"].get("namespace", {}).get("name", "")
    return namespace + "::" + instance["name"]


def physics_methods(abc):
    bodies = {body["method"]: body for body in abc.bodies}
    classes, methods = set(), {}
    for instance in abc.instances:
        name = qualified(instance)
        if not name.startswith("Box2D.") and not name.startswith("Box2D::"):
            continue
        classes.add(name)
        indexes = [("constructor", instance["init"]), ("static-initializer", instance["cinit"])]
        for scope, traits in [("instance", instance["traits"]), ("static", instance["staticTraits"])]:
            indexes += [(f'{scope}/{trait["kind"]}/{trait["name"]}', trait["method"]) for trait in traits if "method" in trait]
        for label, method in indexes:
            key = name + "/" + label
            assert key not in methods, "Qualified method labels must be unique"
            if method in bodies:
                body = bodies[method]
                methods[key] = {
                    "signature": abc.methods[method],
                    **{field: body[field] for field in ["codeHex", "maxStack", "locals", "initialScope", "maxScope", "exceptions"]},
                }
    return classes, methods


def verify(original, patched):
    source, output = swf(original), swf(patched)
    assert source["fps"] == output["fps"] == 30, "The native 30fps timing must be preserved"
    assert source["version"] == output["version"] == 9, "The original Flash9 format must be preserved"
    assert source["width"] == output["width"] == 800
    assert output["height"] == 480, "The playable stage is cropped to 800x480"
    assert source["frames"] == output["frames"], "Root timeline frame count must be preserved"
    assert len(source["tags"]) == len(output["tags"]), "Native tags may not be inserted/deleted"
    changed = [index for index, pair in enumerate(zip(source["tags"], output["tags"])) if pair[0]["encoded"] != pair[1]["encoded"]]
    assert len(changed) == 1, f"Only the main ActionScript tag may change: {changed}"
    index = changed[0]
    assert source["tags"][index]["code"] == output["tags"][index]["code"] == 82
    before, after = abc_from_tag(source["tags"][index]), abc_from_tag(output["tags"][index])
    pools = ["ints", "uints", "doubles", "strings", "ns", "nssets", "names"]
    for name in pools:
        old, new = getattr(before, name), getattr(after, name)
        assert len(new) >= len(old) and new[:len(old)] == old, f"Original {name} constant-pool indexes/values must be preserved"
    before_classes, before_methods = physics_methods(before)
    after_classes, after_methods = physics_methods(after)
    assert before_classes and before_classes == after_classes, "All native Box2D classes must remain"
    before_layouts = {qualified(instance): instance for instance in before.instances if qualified(instance) in before_classes}
    after_layouts = {qualified(instance): instance for instance in after.instances if qualified(instance) in after_classes}
    assert before_layouts == after_layouts, "Native Box2D inheritance, interfaces, fields, slots and method declarations must remain identical"
    assert before_methods == after_methods, "All native Box2D bytecode, signatures, exceptions and stack/local limits must remain identical"
    main = next(instance for instance in after.instances if instance["name"] == "MainTimeline")
    callbacks = ["raiStart", "raiInput", "raiPause", "raiAudio", "raiDispose"]
    public = {trait["name"] for trait in main["traits"] if "method" in trait and trait["qualified"].get("namespace") == {"kind": 22, "name": ""}}
    assert set(callbacks).issubset(public), "All bridge callbacks must be public AS3 methods"
    assert {"raiCallback", "addCallback", "ready", "update", "finish"}.issubset(set(after.strings)), "The compiled bridge must contain its registration/callback protocol"
    return {
        "sourceSha256": hashlib.sha256(source["raw"]).hexdigest(),
        "outputSha256": hashlib.sha256(output["raw"]).hexdigest(),
        "stage": {"width": output["width"], "height": output["height"], "fps": output["fps"]},
        "swfVersion": output["version"], "rootFrames": output["frames"],
        "totalTags": len(output["tags"]), "changedTagIndex": index,
        "unchangedVisualAudioTimelineTags": len(output["tags"]) - 1,
        "constantPoolsPreserved": pools,
        "identicalBox2DClasses": len(before_classes), "identicalBox2DMethodBodies": len(before_methods),
        "publicBridgeCallbacks": callbacks,
        "limitation": "Static binary conservation does not prove browser rendering or end-to-end bridge gameplay.",
    }


def main():
    root = Path(__file__).resolve().parents[2]
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--original", type=Path, default=Path.home() / "Downloads" / "3992.swf")
    parser.add_argument("--patched", type=Path, default=root / "public/juegos/football-heads/original/rai-football.swf")
    parser.add_argument("--json-output", type=Path)
    args = parser.parse_args()
    report = verify(args.original, args.patched)
    rendered = json.dumps(report, indent=2, ensure_ascii=False)
    if args.json_output:
        args.json_output.parent.mkdir(parents=True, exist_ok=True)
        args.json_output.write_text(rendered + "\n", encoding="utf-8")
    print(rendered)


if __name__ == "__main__":
    main()
