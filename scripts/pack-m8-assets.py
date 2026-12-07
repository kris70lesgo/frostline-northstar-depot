"""Pack exported UE Viewer models and ActorX clips as self-contained GLBs."""
import argparse
import json
import re
import struct
from pathlib import Path

SPECS = {
    "hands": ("SK_Hands", "T_Palette", {
        "rifleIdle": "A_Idle", "rifleReload": "A_ReloadBase_1",
        "rifleEmpty": "A_Reload_Empty_1", "pistolIdle": "A_Pistol_Idle",
        "pistolReload": "A_Pistol_ReloadBase", "pistolEmpty": "A_Pistol_ReloadEmptry",
    }),
    "rifle": ("SK_Rifle", "T_Rifle", {"fire": "A_Rifle_Shoot", "empty": "A_Rifle_Reload_Empty_1"}),
    "pistol": ("SK_Pistol", "T_Pistol", {
        "fire": "A_Pistol_Shoot", "reload": "A_Pistol_ReloadBase_Wep",
        "empty": "A_Pistol_ReloadEmptry_wep",
    }),
    "character": ("SK_Character", "T_Palette", {
        "idle": "Idle_Rifle_Hip", "forward": "Jog_Fwd_Rifle", "back": "Jog_Bwd_Rifle",
        "left": "Jog_Lt_Rifle", "right": "Jog_Rt_Rifle",
    }),
}

def padding(data, pad=b"\0"):
    return data + pad * (-len(data) % 4)

def source_image(path):
    data = path.read_bytes()
    start = data.index(b"\x89PNG\r\n\x1a\n")
    end = start + 8
    while data[end+4:end+8] != b"IEND":
        end += 12 + struct.unpack_from(">I", data, end)[0]
    return data[start:end+12]

def actorx(path):
    data = path.read_bytes()
    offset, chunks = 0, {}
    while offset < len(data):
        tag, _, stride, count = struct.unpack_from("<20siii", data, offset)
        start = offset + 32
        offset = start + stride * count
        chunks[tag.rstrip(b"\0").decode()] = (data[start:offset], stride, count)
    names, stride, count = chunks["BONENAMES"]
    bones = [names[i*stride:i*stride+64].split(b"\0", 1)[0].decode().lower() for i in range(count)]
    info = chunks["ANIMINFO"][0]
    rate = struct.unpack_from("<f", info, 152)[0]
    frames = struct.unpack_from("<i", info, 164)[0]
    keys = chunks["ANIMKEYS"][0]
    assert rate > 0 and frames * count * 32 == len(keys), path
    config = path.with_suffix(".config")
    removed = {}
    if config.exists() and "[RemoveTracks]" in config.read_text():
        for line in config.read_text().split("[RemoveTracks]", 1)[1].splitlines():
            match = re.search(r"\.(\d+)=(\w+)", line)
            if match:
                removed[int(match[1])] = match[2]
    return bones, keys, rate, frames, removed

def static_mesh(path):
    """Read UE4 editor MeshDescription attributes from exported static mesh bulk data."""
    data = path.read_bytes()
    def count_at(offset):
        return struct.unpack_from("<I", data, offset)[0]
    vertex_count = count_at(0)
    instance_header = 4 + 4 * ((vertex_count + 31) // 32)
    instance_count = count_at(instance_header)
    start = instance_header + 4 + 4 * ((instance_count + 31) // 32)
    position_ids = struct.unpack_from("<" + "I" * instance_count, data, start)
    def attribute(name, dimensions):
        end = data.index(name + b"\0") + len(name) + 1
        count = count_at(end + 16)
        return [struct.unpack_from("<" + "f" * dimensions, data, end + 20 + i * 4 * dimensions)
                for i in range(count)]
    points = attribute(b"Position ", 3)
    normals = attribute(b"Normal", 3)
    uv = attribute(b"TextureCoordinate", 2)
    assert len(points) == vertex_count and len(normals) == len(uv) == instance_count
    assert instance_count % 3 == 0
    positions = [(points[i][0] * .01, points[i][2] * .01, points[i][1] * .01) for i in position_ids]
    normals = [(x, z, y) for x, y, z in normals]
    # Repair zero-length normals in the editor source.
    for i in range(0, instance_count, 3):
        a, b, c = positions[i:i+3]
        x, y = [b[j] - a[j] for j in range(3)], [c[j] - a[j] for j in range(3)]
        normal = (x[1]*y[2] - x[2]*y[1], x[2]*y[0] - x[0]*y[2], x[0]*y[1] - x[1]*y[0])
        length = sum(n*n for n in normal)**.5 or 1
        for vertex in range(i, i+3):
            vector = normals[vertex]
            size = sum(n*n for n in vector)**.5
            normals[vertex] = tuple(n / size for n in vector) if size > .1 else tuple(n / length for n in normal)
    return positions, normals, uv


def pack(export, source, output, mesh, texture, animations):
    path = next(export.rglob(mesh + ".gltf"))
    doc = json.loads(path.read_text())
    binary = bytearray(padding((path.parent / doc["buffers"][0]["uri"]).read_bytes()))
    nodes = {node.get("name", "").lower(): i for i, node in enumerate(doc["nodes"])}
    def view(data):
        index = len(doc["bufferViews"])
        doc["bufferViews"].append({"buffer": 0, "byteOffset": len(binary), "byteLength": len(data)})
        binary.extend(padding(data))
        return index
    def accessor(rows, kind):
        idx = len(doc["accessors"])
        item = {"bufferView": view(b"".join(struct.pack("<" + "f"*len(row), *row) for row in rows)),
                "componentType": 5126, "count": len(rows), "type": kind}
        if kind == "SCALAR":
            item.update(min=[rows[0][0]], max=[rows[-1][0]])
        doc["accessors"].append(item)
        return idx
    image = source_image(next(source.rglob(texture + ".uasset")))
    doc["images"] = [{"bufferView": view(image), "mimeType": "image/png"}]
    doc["textures"] = [{"source": 0}]
    for material in doc["materials"]:
        material["pbrMetallicRoughness"] = {
            "baseColorTexture": {"index": 0}, "metallicFactor": 0, "roughnessFactor": .8,
        }
    if mesh in ("SK_Rifle", "SK_Pistol"):
        positions, normals, uv = static_mesh(next(export.rglob(mesh + "_Mag.mesh")))
        position = accessor(positions, "VEC3")
        doc["accessors"][position].update(min=list(map(min, zip(*positions))), max=list(map(max, zip(*positions))))
        attributes = {"POSITION": position, "NORMAL": accessor(normals, "VEC3"), "TEXCOORD_0": accessor(uv, "VEC2")}
        doc["nodes"][nodes["mag"]].setdefault("children", []).append(len(doc["nodes"]))
        doc["nodes"].append({"name": "Magazine", "mesh": len(doc["meshes"])})
        doc["meshes"].append({"name": "Magazine", "primitives": [{"attributes": attributes, "material": 0}]})
    for label, name in animations.items():
        bones, keys, rate, frames, removed = actorx(next(export.rglob(name + ".psa")))
        # Skip constant channels with their source bind pose when the PSA marks them absent.
        channels, samplers = [], []
        times = accessor([(i/rate,) for i in range(frames)], "SCALAR")
        for index, bone in enumerate(bones):
            if bone not in nodes or removed.get(index) == "all":
                continue
            scale = .0001 if mesh in ("SK_Rifle", "SK_Pistol") and index else .01
            values = [struct.unpack_from("<8f", keys, (i*len(bones)+index)*32) for i in range(frames)]
            for prop, kind, get in (
                ("translation", "VEC3", lambda v: (v[0]*scale, v[2]*scale, -v[1]*scale)),
                ("rotation", "VEC4", lambda v: (-v[3], -v[5], v[4], -v[6]) if index == 0
                 else (v[3], v[5], -v[4], -v[6])),
            ):
                if removed.get(index) in ({"trans", "pos"} if prop == "translation" else {"quat", "rot"}):
                    continue
                rows = [get(value) for value in values]
                if prop == "rotation":
                    rows = [tuple(x / (sum(y*y for y in row)**.5 or 1) for x in row) for row in rows]
                static = all(row == rows[0] for row in rows[1:])
                input_id = accessor([(0,)], "SCALAR") if static else times
                channels.append({"sampler": len(samplers), "target": {"node": nodes[bone], "path": prop}})
                samplers.append({"input": input_id, "output": accessor(rows[:1] if static else rows, kind)})
        if channels:
            doc.setdefault("animations", []).append({"name": label, "channels": channels, "samplers": samplers})
    write_glb(doc, binary, output)

def pack_props(export, output):
    doc = {"asset": {"version": "2.0"}, "scene": 0, "scenes": [{"nodes": [0, 1]}],
           "nodes": [], "meshes": [], "bufferViews": [], "accessors": []}
    binary = bytearray()
    for name in ("SM_Box", "SM_Lamp"):
        positions, normals, uv = static_mesh(next(export.rglob(name + ".mesh")))
        attributes = {}
        for semantic, values, kind in (("POSITION", positions, "VEC3"),
                                       ("NORMAL", normals, "VEC3"), ("TEXCOORD_0", uv, "VEC2")):
            data = b"".join(struct.pack("<" + "f" * len(row), *row) for row in values)
            view = len(doc["bufferViews"])
            doc["bufferViews"].append({"buffer": 0, "byteOffset": len(binary), "byteLength": len(data)})
            binary.extend(padding(data))
            info = {"bufferView": view, "componentType": 5126, "count": len(values), "type": kind}
            if semantic == "POSITION":
                info.update(min=list(map(min, zip(*values))), max=list(map(max, zip(*values))))
            attributes[semantic] = len(doc["accessors"])
            doc["accessors"].append(info)
        doc["nodes"].append({"name": name, "mesh": len(doc["meshes"])})
        doc["meshes"].append({"primitives": [{"attributes": attributes}]})
    write_glb(doc, binary, output)

def write_glb(doc, binary, output):
    doc["buffers"] = [{"byteLength": len(binary)}]
    gltf = padding(json.dumps(doc, separators=(",", ":")).encode(), b" ")
    output.write_bytes(struct.pack("<4sII", b"glTF", 2, 28+len(gltf)+len(binary)) +
                       struct.pack("<I4s", len(gltf), b"JSON") + gltf +
                       struct.pack("<I4s", len(binary), b"BIN\0") + binary)

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("export", type=Path)
    parser.add_argument("source", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    for name, spec in SPECS.items():
        pack(args.export, args.source, args.output / f"{name}.glb", *spec)
    pack_props(args.export, args.output / "arena.glb")
    for asset, filename in (("T_Muzzleflash", "flash"), ("T_Tile", "T_Tile"), ("T_Tile2", "T_Tile2")):
        (args.output / f"{filename}.png").write_bytes(source_image(next(args.source.rglob(asset + ".uasset"))))
