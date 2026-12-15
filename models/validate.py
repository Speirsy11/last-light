import bpy, pathlib, json, base64, math
root=pathlib.Path(__file__).parent.resolve()
bpy.ops.wm.open_mainfile(filepath=str(root/'Last-Light.blend'))
ds=json.loads((root/'meshes.json').read_text())
assert len(ds)==len(bpy.data.objects)
for obj in bpy.data.objects:
    assert not obj.data.validate()
    assert len(obj.data.vertices)*13==len(base64.b64decode(ds[obj.name][0]))
    assert all(math.isfinite(x) for v in obj.data.vertices for x in v.co)
print('VALID',len(ds),sum(len(o.data.vertices) for o in bpy.data.objects),'points')
