import * as T from 'three';
import { seededRandom } from '../../engine/geometry';

// Project branches from a deterministically grown crown. A single atlas serves both
// forests, including side-lit needles, shaded undersides and scalloped snow loads.
function spruceAtlas() {
  const width = 320, height = 512, variants = 4;
  const canvas = document.createElement('canvas');
  canvas.width = width * variants;
  canvas.height = height;
  const c = canvas.getContext('2d')!;
  c.lineCap = 'round';
  for (let species = 0; species < variants; species++) {
    const rand = seededRandom(4317 + species * 117);
    const trunk = width * (species + .5), lean = (rand() - .5) * 11;
    const levels = 32 + species;
    const color = (light: number) => {
      const k = Math.max(0, Math.min(1.42, light));
      return `rgb(${Math.round(12 + k * 118)},${Math.round(27 + k * 125)},${Math.round(37 + k * 142)})`;
    };
    const twig = (x: number, y: number, dx: number, dy: number, w: number, light: number) => {
      c.lineWidth = w; c.strokeStyle = color(light); c.beginPath();
      c.moveTo(x,y); c.quadraticCurveTo(x+dx*.62,y+dy*.86, x+dx,y+dy); c.stroke();
    };
    // The unlit interior of a full crown is continuous, including at its tip.
    // Keep the broken, needled outer silhouette for the projected shoots below.
    const outline = new Path2D();
    for(const side of [-1,1]) {
      for(let k=0;k<=86;k++) {
        const t=side<0?k/86:1-k/86;
        const x=trunk+lean*t+side*(140-species*7)*Math.pow(1-t,.9)*(.46+rand()*.15);
        const y=457-445*t+(rand()-.5)*2.7;
        if(side<0&&k===0)outline.moveTo(x,y);else outline.lineTo(x,y);
      }
    }
    outline.closePath();
    const inner=c.createLinearGradient(trunk-70,185,trunk+80,280);
    inner.addColorStop(0,'#293f4c');inner.addColorStop(.48,'#172c36');inner.addColorStop(1,'#1d333f');
    c.fillStyle=inner;c.fill(outline);
    twig(trunk,503,lean,-494,3,.12);
    for (let level = 0; level < levels; level++) {
      const t = level / (levels - 1), rootY = 439 - t * 425;
      const center = trunk + lean*t + Math.sin(t*8 + species)*2;
      const span = (140 - species*7) * Math.pow(1 - t, .76) + 1;
      const branches = Array.from({length: 12}, (_, branch) => {
        const a = branch / 12 * Math.PI*2 + level*2.35 + rand()*.24;
        return {sx: Math.cos(a), sz: Math.sin(a), len: span*(.75 + rand()*.25)};
      }).sort((a,b) => a.sz-b.sz);
      for (const {sx,sz,len} of branches) {
        const x0 = center, y0 = rootY+(rand()-.5)*(10.5-3*t);
        const low = .05 + Math.max(0, sz)*.075;
        const exposure = (.73 + .30*Math.max(0,-sx) + .18*sz)*(.86 + rand()*.23);
        const drop = len * (.14 + sz*.19);
        twig(x0,y0,sx*len,drop, Math.max(1,len*.028),low);
        // Secondary shoots grow in alternate fans. Their snowy tops are shorter
        // than the hanging sprays so the silhouette keeps its dark needles.
        for (let j = 0; j < 12; j++) {
          const u = .10 + j*.077 + rand()*.018;
          const x = x0 + sx*len*u, y = y0 + drop*u + Math.sin(u*Math.PI)*len*.065;
          const shoot = (1-u*.72) * len*(.16+rand()*.15) + 2;
          const fan = j%2 ? 1 : -1;
          const dx = shoot*(sx*.57 + fan*(.33 + .50*Math.abs(sz)));
          const dy = shoot*(.49 + rand()*.65) + (1-u)*4.6;
          twig(x,y,dx,dy,Math.max(1,shoot*.21),low+rand()*.13);
          for (let n = 0; n < 3; n++) {
            const b = n*.24, bx=x+dx*b, by=y+dy*b;
            twig(bx,by,dx*.37+(rand()-.5)*shoot*.54,dy*(.66+rand()*.32), Math.max(.8,shoot*.087),low+rand()*.25);
          }
          if (rand() < .86) {
            const frost = Math.max(.86, shoot*(.18 + .15*rand()));
            twig(x,y-frost*.45,dx*(.55+rand()*.27),dy*.38, frost*1.7, exposure*.68);
            twig(x,y-frost,dx*.66,dy*.26,frost*1.10,exposure+rand()*.15);
          }
        }
        // A bough catches a broad drift on its upper third. Leave gaps
        // between individual deposits and the final needle tuft exposed.
        const pad=Math.max(1.4,len*(.035+rand()*.043));
        for(let k=0;k<3;k++) {
          if(rand()<.23)continue;
          const f=.18+k*.20, px=x0+sx*len*f;
          const py=y0+drop*f+Math.sin(f*Math.PI)*len*.05-pad*.42;
          twig(px,py,sx*len*(.16+rand()*.05),drop*.12,pad,exposure*.84);
          twig(px,py-pad*.29,sx*len*.14,drop*.08,pad*.56,exposure*1.19);
        }
      }
    }
  }
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 2;
  return texture;
}

export function valleyFloor(x: number) {
  const a = Math.abs(x);
  return -11 + 2.9*Math.exp(-Math.pow((a-23)/10,2)) + 1.7*Math.exp(-Math.pow((a-40)/20,2));
}

export function createForests(offset: {value:number}, exterior: {value:number}) {
  const atlas = spruceAtlas();
  const material = new T.ShaderMaterial({
    uniforms: {atlas:{value:atlas}, offset, exterior},
    vertexShader: `uniform float offset, exterior;
    varying vec2 vUv; varying float vLight; varying float vDistance;
    void main(){
      vec3 anchor=instanceMatrix[3].xyz;
      anchor.z=mod(anchor.z+offset+81.,162.)-81.;
      vec2 face=cameraPosition.xz-anchor.xz;
      vec2 right=normalize(vec2(face.y,-face.x));
      float h=instanceMatrix[1][1];
      // The camera-side bank drops away into the ravine. Preserve a clear
      // silhouette of the running gear as the camera crosses the viaduct.
      float nearBank=step(0.,anchor.x*cameraPosition.x)*(1.-smoothstep(24.,47.,abs(anchor.x)));
      float shorten=exterior*nearBank;
      h=mix(h,min(h,-2.8-anchor.y),shorten);
      anchor.xz+=right*position.x*instanceMatrix[0][0]*mix(1.,.75,shorten);
      anchor.y+=(position.y+.5)*h;
      float i=float(gl_InstanceID);
      vUv=vec2((mod(i,4.)+mix(uv.x,1.-uv.x,mod(floor(i/4.),2.)))*.25,uv.y);
      vLight=.70+.32*fract(i*.618034);
      vDistance=length(cameraPosition-anchor);
      gl_Position=projectionMatrix*viewMatrix*vec4(anchor,1.);
    }`,
    fragmentShader: `uniform sampler2D atlas; uniform float exterior; varying vec2 vUv; varying float vLight; varying float vDistance;
    void main(){vec4 leaf=texture2D(atlas,vUv); if(leaf.a<.35)discard;
      vec3 pine=leaf.rgb*vLight;
      pine=mix(pine,vec3(.017,.038,.067),smoothstep(22.,145.,vDistance)*.54);
      if(exterior<.999){
        // The broad bank receives snow bounce and aerial perspective, while
        // the exposed shoots still read separately from the needles below them.
        vec3 weights=vec3(.2126,.7152,.0722);
        vec4 crown=texture2D(atlas,vUv,2.4);
        vec3 broad=mix(crown.rgb*vLight/max(.48,crown.a),vec3(.017,.038,.067),smoothstep(22.,145.,vDistance)*.54);
        float needle=dot(pine,weights), canopy=dot(broad,weights);
        float haze=smoothstep(12.,68.,vDistance);
        float bankLight=.118+mix(.26,.16,haze)*(canopy-.080);
        float branch=needle-canopy;
        float snowy=bankLight+mix(.75,.56,haze)*branch/(1.+4.2*abs(branch));
        vec3 snowBlue=vec3(.095,.144,.196);
        vec3 hue=mix(pine/max(.005,needle),snowBlue/dot(snowBlue,weights),.42+.18*haze);
        pine=mix(hue*snowy,pine,exterior);
      }
      gl_FragColor=vec4(pine,1.);
    }`,
    side:T.DoubleSide
  });
  const rand = seededRandom(9141);
  const group = new T.Group();
  group.name = 'Spruce banks and distant fir belt';
  const matrix = new T.Matrix4();
  for (const [count, near, spread] of [[172,6,22],[440,25,34],[252,1.9,13]]) {
    const geometry = new T.PlaneGeometry(1,1);
    const forest = new T.InstancedMesh(geometry,material,count);
    forest.frustumCulled = false;
    for (let i=0;i<count;i++) {
      const side = i%2 ? 1 : -1;
      const x = side*(near + rand()*spread), z = rand()*162 - 81;
      const tall = rand();
      const height = near<2 ? 2.5+3.4*tall : near<10 ? 7.9+6.3*tall : 4.9+8.6*tall;
      const width = height*(.45+.18*rand());
      matrix.makeScale(width,height,1); matrix.setPosition(x,valleyFloor(x)-.35,z);
      forest.setMatrixAt(i,matrix);
    }
    forest.instanceMatrix.needsUpdate = true;
    group.add(forest);
  }
  return {group, dispose(){atlas.dispose(); material.dispose(); group.children.forEach(tree=>(tree as T.InstancedMesh).geometry.dispose());}};
}
