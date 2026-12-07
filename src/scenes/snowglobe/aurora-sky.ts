import * as T from 'three';
import { seededRandom } from '../../engine/geometry';

// The two coordinates of this tile are independent. Its red channel drives the curtains,
// while the green channel breaks up snow, reflected light, and the chimney plume.
export function noiseTile() {
  const n = 128, data = new Uint8Array(n * n * 4), random = seededRandom(3441);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = random() * 255;
    data[i + 1] = random() * 255;
    data[i + 2] = 140;
    data[i + 3] = 255;
  }
  const texture = new T.DataTexture(data, n, n);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.magFilter = T.LinearFilter;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

function starAtlas() {
  const canvas = document.createElement('canvas');
  canvas.width = 2048; canvas.height = 768;
  const g = canvas.getContext('2d')!, random = seededRandom(2412);
  g.fillStyle = '#000'; g.fillRect(0,0,canvas.width,canvas.height);
  for (let i = 0; i < 9600; i++) {
    const x = random() * canvas.width;
    const y = i < 6100 ? random() * canvas.height : 370 + 125 * Math.sin(x * .0061) + (random()+random()+random()-1.5)*130;
    const lum = Math.floor(60 + 183 * Math.pow(random(),2));
    g.fillStyle = 'rgb('+lum+','+Math.min(255,lum+12)+','+Math.min(255,lum+25)+')';
    const size = .34 + Math.pow(random(),5) * 1.08;
    g.fillRect(x,y,size,size);
    if(size>1.64){
      g.globalAlpha=.20;g.fillRect(x-1.5,y+.6,4.5,.5);g.fillRect(x+.6,y-1.5,.5,4.5);g.globalAlpha=1;
    }
  }
  const tex = new T.CanvasTexture(canvas);
  tex.wrapS = T.RepeatWrapping;
  return tex;
}

export function polarSky(noise:T.Texture) {
  const stars=starAtlas();
  const mat = new T.ShaderMaterial({
    side:T.BackSide, depthWrite:false, uniforms: {
      time:{value:0}, outside:{value:0}, meteor:{value:0}, noiseTex:{value:noise}, stars:{value:stars},
      emerald:{value:new T.Color('#2bb18d')}, glacier:{value:new T.Color('#41bdca')},
      champagne:{value:new T.Color('#bdc799')}, emeraldLight:{value:new T.Color('#3fd9a8')},
      blueLight:{value:new T.Color('#6ec8e8')}, goldLight:{value:new T.Color('#e9d7a0')}
    },
    vertexShader:`
      varying vec3 viewDirection;
      void main(){viewDirection=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
    fragmentShader:`
      uniform sampler2D noiseTex,stars;
      uniform float time,outside,meteor;
      uniform vec3 emerald,glacier,champagne,emeraldLight,blueLight,goldLight;
      varying vec3 viewDirection;
      float curtainNoise(float a, float band, float scale){
        return texture2D(noiseTex,vec2(a*scale,band*.337+time*.00027)).r;
      }
      vec3 curtain(float lon,float h,float layer){
        float a=lon+layer*1.76;
        float drift=time*.017;
        float wave=a+.29*sin(a*2.8+.20*sin(a*4.+drift));
        float fold=.5+.5*sin(wave*2.+layer-.3*drift);
        float foot=.080+.103*sin(wave*2.7)+.028*sin(a*6.1)+layer*.132;
        float arc=h-foot;
        float above=max(0.,arc),bend=.20*above+.31*above*above;
        float low=curtainNoise(wave+bend,layer,.044),mid=curtainNoise(wave+bend,layer+.4,.237);
        float high=curtainNoise(wave+bend,layer+1.,.55);
        float fingers=smoothstep(.05,.95,.51*low+.39*mid+.10*high);
        float width=(.041+.077*fold)*(.57+.88*fingers);
        float band=exp(-above/width)*smoothstep(-.027,.024,arc);
        float veil=pow(.19+1.19*fingers,2.)*(.32+.68*fold)*band;
        float edge=exp(-abs(arc-.012)/.030)*(.23+.77*mid);
        vec3 dye=mix(emerald,glacier,.16+.12*sin(a+layer*.9));
        if(layer>1.5)dye=mix(glacier,blueLight,.24+.17*fold);
        if(layer>.5&&layer<1.5)dye=mix(dye,champagne,.18+.40*fold);
        dye=mix(dye,mix(emeraldLight,goldLight,layer==1.? .54:.06),.14*edge);
        float amplitude=(layer<.5?1.:layer<1.5?.57:.67)*(.52+.48*smoothstep(.12,.68,low));
        return dye*(.61*veil+.15*edge)*amplitude;
      }
      void main(){
        vec3 d=normalize(viewDirection);
        float a=atan(d.x,-d.z),h=asin(clamp(d.y,-1.,1.));
        float haze=exp(-abs(h)*3.);
        vec3 sky=mix(vec3(.0012,.0030,.007),vec3(.009,.024,.036),haze);
        float drift=sin(a*2.3)*.16+.53;
        float dust=exp(-abs(h-drift)*11.)*texture2D(noiseTex,vec2(a*.035+.5,h*.1)).r;
        sky+=dust*vec3(.025,.040,.045);
        vec2 starUV=vec2(a/6.2831853+.5,.50+h/2.);
        float star=texture2D(stars,starUV).g*.83;
        sky+=vec3(.63,.77,.93)*star*star*smoothstep(-.025,.17,h);
        for(int i=0;i<3;i++)sky+=curtain(a,h,float(i))*smoothstep(-.04,.025,h);
        vec3 moon=normalize(vec3(-.55,.30,-1.));
        float dist=distance(d,moon);
        float lunar=1.-smoothstep(.0125,.0142,dist);
        float maria=texture2D(noiseTex,d.xz*3.+d.xy*2.).r;
        sky+=(1.-outside)*vec3(.71,.83,.92)*(lunar*(.83+.35*maria)+exp(-dist*94.)*.18);
        // Let the host's meteor trails stand out against the night curtains.
        gl_FragColor=vec4(sky*(1.-.22*meteor),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
  const sky=new T.Mesh(new T.SphereGeometry(148,40,18),mat);
  sky.name='Three luminous auroral curtains and Milky Way';sky.renderOrder=-20;
  sky.userData.wireframeMode='skip';
  let meteor=0;
  return {sky, setMeteorShower(on:boolean){meteor=on?1:0;},
    update(dt:number,t:number,exterior:boolean){
      mat.uniforms.time.value=t;mat.uniforms.outside.value=exterior?1:0;
      mat.uniforms.meteor.value=T.MathUtils.damp(mat.uniforms.meteor.value,meteor,2,dt);
    },dispose(){stars.dispose();}};
}
