import * as T from 'three';

export type WireframeMode = 'skip'|'edges'|'sparse';
type Drawing = T.LineSegments|T.Points;

function sparsePoints(geometry:T.BufferGeometry){
  const positions=geometry.getAttribute('position');
  const stride=Math.max(1,Math.ceil(positions.count/170));
  const coords:number[]=[];
  for(let i=0;i<positions.count;i+=stride)coords.push(positions.getX(i),positions.getY(i),positions.getZ(i));
  const result=new T.BufferGeometry();
  result.setAttribute('position',new T.Float32BufferAttribute(coords,3));
  return result;
}

// Points and LineSegments don't have Three's InstancedMesh shader branch. Reuse the
// source matrix buffer so animated instances retain their transforms in both modes.
function withInstanceMatrix<M extends T.PointsMaterial|T.LineBasicMaterial>(material:M):M{
  material.onBeforeCompile=shader=>{
    shader.vertexShader='attribute mat4 wireInstanceMatrix;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\ntransformed=(wireInstanceMatrix*vec4(transformed,1.)).xyz;'
    );
  };
  return material;
}

/** Preserve all original materials and visibility. Animated keepsakes retain their transforms. */
export function createWireframe(scene:T.Scene, root:T.Object3D) {
  const ink=new T.MeshBasicMaterial({color:'#080a0e',polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:2});
  const instances=new T.MeshBasicMaterial({color:'#f5be78',wireframe:true,transparent:true,opacity:.42});
  const gold=new T.LineBasicMaterial({color:'#f5be78',transparent:true,opacity:.7});
  const ivory=new T.LineBasicMaterial({color:'#f3e6cf',transparent:true,opacity:.55});
  const pointMat=new T.PointsMaterial({color:'#f3e6cf',size:.011,transparent:true,opacity:.8});
  const instancedPoints=withInstanceMatrix(pointMat.clone()),instancedEdges=withInstanceMatrix(gold.clone());
  const hiddenSurface=new T.MeshBasicMaterial({visible:false});
  const dark=new T.Color('#080a0e');
  type Source = T.Mesh|T.Line|T.Points;
  type Entry = {mesh:Source,original:T.Material|T.Material[],drawing?:Drawing};
  const entries:Entry[]=[];
  const hidden=new Map<T.Object3D,boolean>();
  let originalBackground=scene.background;
  let originalFog=scene.fog;
  let enabled=false;
  function reset() {
    for(const {mesh,original,drawing} of entries){
      mesh.material=original;
      if(drawing){
        drawing.removeFromParent();drawing.geometry.deleteAttribute('wireInstanceMatrix');drawing.geometry.dispose();
      }
    }
    for(const [obj,wasVisible] of hidden)obj.visible=wasVisible;
    hidden.clear();entries.length=0;
    scene.background=originalBackground;scene.fog=originalFog;enabled=false;
  }
  function setEnabled(value:boolean) {
    if(enabled===value)return;
    if(!value){reset();return;}
    enabled=true;originalBackground=scene.background;originalFog=scene.fog;
    scene.background=dark;scene.fog=null;
    const visit=(obj:T.Object3D,miniature:boolean,inherited?:WireframeMode)=>{
      const mode:WireframeMode|undefined=obj.userData.wireframeMode??inherited;
      const linear=obj instanceof T.Points || obj instanceof T.Line;
      if(mode==='skip' || (!mode&&(obj.userData.wireSkip || obj.userData.wireframeExclude || linear))){
        hidden.set(obj,obj.visible);obj.visible=false;return;
      }
      miniature ||= Boolean(obj.userData.keepsake);
      // Descend before adding line/point children.
      obj.children.forEach(child=>visit(child,miniature,mode));
      if(!(obj instanceof T.Mesh) && !linear)return;
      const entry:Entry={mesh:obj,original:obj.material};
      entries.push(entry);
      if(obj instanceof T.InstancedMesh && !mode){obj.material=instances;return;}
      const mat=Array.isArray(obj.material)?obj.material[0]:obj.material;
      const thinSurface=mat.transparent || mat.side===T.BackSide;
      if(!mode && (mat.transparent && mat.opacity<.5 || mat.side===T.BackSide)){
        hidden.set(obj,obj.visible);obj.visible=false;return;
      }
      if(linear && mode==='edges'){
        obj.material=obj instanceof T.Points?pointMat:gold;return;
      }
      obj.material=linear || (mode && thinSurface)?hiddenSurface:ink;
      const dots=mode==='sparse' || (!mode && miniature && entries.length%2===0);
      let geometry=dots?sparsePoints(obj.geometry):new T.EdgesGeometry(obj.geometry,32);
      const instanced=obj instanceof T.InstancedMesh;
      if(instanced){
        const g=new T.InstancedBufferGeometry();
        g.setAttribute('position',geometry.getAttribute('position'));
        g.setAttribute('wireInstanceMatrix',obj.instanceMatrix);g.instanceCount=obj.count;
        geometry.dispose();geometry=g;
      }
      entry.drawing=dots?new T.Points(geometry,instanced?instancedPoints:pointMat)
        :new T.LineSegments(geometry,instanced?instancedEdges:entries.length%4===0?ivory:gold);
      if(instanced){
        entry.drawing.frustumCulled=false;
        entry.drawing.onBeforeRender=()=>{(geometry as T.InstancedBufferGeometry).instanceCount=obj.count;};
      }
      obj.add(entry.drawing);
    };
    visit(root,false);
  }
  return {setEnabled,dispose(){
    if(enabled)reset();
    for(const m of [ink,instances,gold,ivory,pointMat,instancedPoints,instancedEdges,hiddenSurface])m.dispose();
  }};
}
