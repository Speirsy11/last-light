"""Export edited meshes from Last-Light.blend. Run in Blender or with bpy."""
import base64, bpy, json, struct, math
from pathlib import Path
root=Path(__file__).resolve().parent
source=root/'Last-Light.blend'
if Path(bpy.data.filepath).resolve()!=source:
    if bpy.data.is_dirty:
        raise RuntimeError('Save your current Blender project before opening the library.')
    bpy.ops.wm.open_mainfile(filepath=str(source))
required=json.loads((root/'meshes.json').read_text())
out={}
for key in required:
    obj=bpy.data.objects[key]
    geo=obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
    mesh=geo.to_mesh()
    try:
        mesh.calc_loop_triangles()
        if len(mesh.vertices)>=65536:raise ValueError(key+' exceeds the 16-bit vertex limit')
        colors=mesh.color_attributes['Pigment'];attr=mesh.attributes['Surface']
        vertices=bytearray();triangles=bytearray()
        for v in mesh.vertices:
            x,z,y=v.co;nx,nz,ny=v.normal
            rgb=[round(255*math.sqrt(min(1,max(0,f)))) for f in colors.data[v.index].color[:3]]
            vertices.extend(struct.pack('<3h3b4B',*[round(f*4096) for f in (x,y,-z)],*[round(f*127) for f in (nx,ny,-nz)],*rgb,attr.data[v.index].value))
        for tri in mesh.loop_triangles:triangles.extend(struct.pack('<3H',*tri.vertices))
        out[key]=[base64.b64encode(buf).decode() for buf in [vertices,triangles]]
    finally:geo.to_mesh_clear()
(root/'meshes.json').write_text(json.dumps(out,separators=(',',':')))
print('Exported',len(out),'models')
