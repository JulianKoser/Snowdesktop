// Mesh coordinates are millimetre-like illustration units. Positive Z faces the visitor.
const silver='#bdc6cf', black='#23272c', glass='#1a354b', ivory='#eee9d8', white='#f5f4f1';
const tau=Math.PI*2;
function meshTools() {
  const faces=[];
  function connect(a,b,color) {
    for(let i=0;i<a.length;i++) {
      const j=(i+1)%a.length;
      faces.push({points:[a[i],a[j],b[j],b[i]],color});
    }
  }
  // A bevelled rounded rectangle, swept along its local Z axis.
  function solid(x,y,z,w,h,d,color,r=2,tilt=0) {
    const cos=Math.cos(tilt),sin=Math.sin(tilt);
    const bevel=Math.min(1.7,d/4,w/12,h/12);
    function ring(depth,inset) {
      const hw=w/2-inset,hh=h/2-inset,rad=Math.max(.05,Math.min(r-inset,hw,hh));
      const pts=[];
      for(let corner=0;corner<4;corner++){
        const cx=corner===0||corner===3?hw-rad:-hw+rad,cy=corner<2?hh-rad:-hh+rad;
        for(let step=0;step<=4;step++){
          const a=(corner+step/4)*Math.PI/2,px=cx+rad*Math.cos(a),py=cy+rad*Math.sin(a);
          pts.push([x+px,y+py*cos-depth*sin,z+py*sin+depth*cos]);
        }
      }
      return pts;
    }
    const rings=[ring(-d/2,bevel),ring(-d/2+bevel,0),ring(d/2-bevel,0),ring(d/2,bevel)];
    faces.push({points:rings[0].slice().reverse(),color});
    for(let i=0;i<3;i++)connect(rings[i],rings[i+1],color);
    faces.push({points:rings[3],color});
  }
  // A horizontal slab with a shaped footprint and a visible top.
  const slab=(x,y,z,w,h,d,color,r=3)=>solid(x,y,z,w,d,h,color,r,-Math.PI/2);
  function oval(x,y,z,w,h,d,color) {
    let last;
    for(let row=0;row<=12;row++){
      const lat=-Math.PI/2+Math.PI*row/12;
      const ring=Array.from({length:28},(_,i)=>{const a=tau*i/28;return [x+w/2*Math.cos(lat)*Math.cos(a),y+h/2*Math.sin(lat),z+d/2*Math.cos(lat)*Math.sin(a)]});
      if(last)connect(ring,last,color);
      last=ring;
    }
  }
  return {solid,slab,oval,faces};
}
function construct(id) {
  const {solid,slab,oval,faces}=meshTools();
  function ports(xs,y,z) {for(const x of xs)solid(x,y,z,11,5,2,black,2);}
  function laptop(w,depth,body,keys,clamshell=false) {
    const r=clamshell?20:5;
    slab(0,-34,0,w,clamshell?12:6,depth,body,r);
    if(clamshell)slab(0,-28,0,w-8,3,depth-7,ivory,r);
    const deck=clamshell?-25:-30;
    for(let j=0;j<4;j++)for(let i=0;i<12;i++)slab((i-5.5)*w*.066,deck,-depth*.29+j*5.6,w*.055,1.4,4.6,keys,1);
    slab(0,deck,depth*.23,w*.28,1,depth*.25,clamshell?'#d6d6c7':'#aeb8c2',3);
    solid(0,7,-depth*.47,w,84,clamshell?8:4,body,r);
    solid(0,8,-depth*.47+(clamshell?4.5:2.6),w-10,73,2,clamshell?ivory:black,r/2);
    solid(0,9,-depth*.47+(clamshell?6:4),w-18,62,1.5,'#477ca1',3);
  }
  function screenDevice(w,h,d,body,edge,home,notch) {
    solid(0,0,0,w,h,d,body,8);
    solid(0,0,d/2+.5,w-2,h-2,1.5,edge,7);
    solid(0,0,d/2+1.5,w-7,h-(home?22:8),1.5,'#33779a',notch?7:2);
    if(home)oval(0,-h/2+6,d/2+2.4,6,6,1.3,'#787e84');
    if(notch)solid(0,h/2-5,d/2+2.5,w*.43,4,1.5,black,2);
  }
  function player(w,h,body,screen,wheel) {
    solid(0,0,0,w,h,11,body,6);
    solid(0,h*.22,6,w*.77,h*.30,2,'#424b4f',3);
    solid(0,h*.22,7.4,w*.69,h*.24,1.5,screen,1);
    oval(0,-h*.2,6,wheel,wheel,3,ivory);
    oval(0,-h*.2,7.7,wheel*.37,wheel*.37,2,body);
  }
  switch(id) {
    case 'famicom':
      slab(0,-7,0,134,19,90,'#883036',8);slab(0,4,0,129,13,86,ivory,7);
      slab(0,13,-10,85,6,25,'#802829');slab(0,16,-10,70,2,5,black);
      slab(0,14,10,29,7,12,'#9c3937');for(const x of [-58,58])slab(x,11,0,15,8,58,'#922f32',4);break;
    case 'mega-drive':
      slab(0,-2,0,145,24,96,black,12);slab(9,11,-3,85,6,78,'#333439',38);
      slab(9,15,-6,56,2,7,'#101215');slab(-44,13,19,17,4,9,'#777e87');ports([-24,22],-4,49);break;
    case 'playstation':
      slab(0,0,0,133,27,97,'#b8bcc3',6);slab(0,15,-5,80,3,80,'#aeb2ba',40);
      for(const x of [-50,50])slab(x,15,27,14,3,14,'#9aa0a9',7);
      ports([-31,31],-4,49);break;
    case 'nintendo-64':
      slab(0,-4,0,137,24,90,'#373a42',16);oval(0,8,-4,124,26,74,'#42454b');
      slab(0,20,-10,62,5,10,'#17191b');ports([-48,-17,17,48],-5,44);break;
    case 'dreamcast':
      slab(0,0,0,118,34,111,'#e6e4df',9);slab(0,18,-4,77,5,77,'#eeece7',38);
      slab(0,21,-4,13,1,13,'#e58a4d',7);ports([-41,-14,14,41],-2,56);break;
    case 'xbox':
      slab(0,0,0,148,38,103,'#202424',6);
      for(let i=-5;i<=5;i++){for(const sign of [-1,1])slab(i*11,20,sign*i*8,26,3,19,'#353c39',3);}
      slab(0,23,0,38,3,36,'#80ac36',18);ports([-52,-32,32,52],-7,52);break;
    case 'playstation-5':
      solid(0,0,0,38,135,66,'#242b3b',9);
      for(const x of [-23,23]){solid(x,3,0,7,144,77,white,4);solid(x*.82,2,0,2,126,69,'#476981',1);}
      solid(17,-28,13,17,60,54,'#ecece8',8);solid(18,-29,41,2,44,2,black,1);
      slab(0,-70,0,64,5,61,black,28);break;
    case 'macintosh-plus':
      solid(0,0,0,89,113,78,'#d8ceb7',5);solid(0,17,40,71,55,5,'#ada48e',7);
      solid(0,18,43,60,44,4,'#54675b',7);solid(15,-26,40,36,3,2,black,1);
      solid(-30,-27,40,6,7,2,'#8d9d61');for(let i=0;i<9;i++)solid(-30+i*7,29,-40,3,24,2,'#a69d87');break;
    case 'imac-g3':
      oval(0,0,-6,125,103,105,'#3e9fad');solid(0,0,28,119,94,30,'#cddfdc',18);
      solid(0,7,45,94,63,4,'#526f78',10);solid(0,-33,45,45,4,2,'#667878',2);
      slab(0,-49,0,69,6,62,'#afc4c2',13);break;
    case 'ibook': laptop(133,95,'#5caac0','#ced5cc',true);break;
    case 'macbook-pro': laptop(148,101,'#c8ccd0','#b0b4ba');break;
    case 'macbook-air': laptop(141,94,'#dbdfe1','#43474a');break;
    case 'macbook-air-m1': laptop(137,90,'#929ba5','#262a30');break;
    case 'g4-cube':
      solid(0,0,0,90,101,90,'#c9dce0',6);solid(0,7,2,82,75,88,silver,4);
      slab(0,52,0,80,3,77,'#b1b9bf',4);slab(0,54,-2,49,2,5,black);
      for(const x of [-35,35])solid(x,-42,46,5,15,1,'#e1ecee');break;
    case 'ipod-mini': player(63,109,'#87ad92','#afbdac',44);break;
    case 'ipod-nano': player(48,103,'#e3e3df','#7695a8',34);break;
    case 'ipad': screenDevice(97,132,10,silver,black,true,false);break;
    case 'iphone-4': screenDevice(57,110,9,silver,black,true,false);solid(0,0,-5,55,108,2,black,7);oval(18,45,-7,6,6,2,'#425766');break;
    case 'iphone-5': screenDevice(55,120,7,'#666e76',black,true,false);
      for(const y of [-51,51])solid(0,y,-4,52,14,1.5,black,3);oval(18,51,-5,6,6,2,'#536875');break;
    case 'iphone-x': screenDevice(60,123,7,silver,black,false,true);solid(0,0,-4,56,119,2,'#aaaeb0',7);
      solid(19,45,-6,9,19,3,black,4);for(const y of [41,49])oval(19,y,-8,4,4,1,'#526579');break;
    case 'apple-watch':
      for(const y of [-39,39])solid(0,y,-5,30,45,5,'#8fadc2',7);
      for(let i=0;i<4;i++)oval(0,-38-i*5,-1,3,3,1,'#586a78');
      solid(0,0,0,50,58,16,silver,12);solid(0,0,8,47,54,4,black,11);oval(27,10,0,7,10,9,silver);
      solid(0,6,11,2,13,1,white);solid(5,0,11,11,2,1,'#e2a96e');break;
    case 'airpods':
      solid(0,-26,0,77,53,34,white,17);solid(0,-16,17,70,1.5,1,'#aeb3b7',1);
      for(const side of [-1,1]){solid(side*24,23,2,9,42,10,white,4);oval(side*23,45,2,24,18,22,white);oval(side*26,46,12,8,5,3,black);}break;
    case 'airtag':
      oval(0,0,0,91,91,23,white);oval(0,0,6,77,77,16,silver);oval(0,0,13,43,43,3,'#abb5bf');break;
    case 'vision-pro':
      solid(0,8,16,126,58,29,'#a7afb7',24);solid(0,9,32,121,52,10,'#36445e',23);
      for(const x of [-57,57])solid(x,7,-15,12,25,62,'#d6d3ce',6);
      solid(0,6,-45,111,29,10,'#c4beb9',13);
      for(let i=-5;i<=5;i++)solid(i*8,5,-51,3,23,2,'#a99f98',1);
      oval(42,38,15,14,6,13,silver);break;
    default: throw new Error('Missing museum model: '+id);
  }
  return faces;
}

function prepareFaces(id) {
  return construct(id).map(face=>{
    const [first,second]=face.points, last=face.points.at(-1);
    const a=second.map((v,i)=>v-first[i]), b=last.map((v,i)=>v-first[i]);
    const n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
    const length=Math.hypot(...n)||1;
    const normal=n.map(v=>v/length);
    const rgb=face.color.match(/[0-9a-f]{2}/gi).map(byte=>parseInt(byte,16)/255);
    return {...face,normal,rgb};
  });
}

function webGLRenderer(canvas,faces) {
  const gl=canvas.getContext('webgl',{alpha:true,antialias:true});
  if(!gl)return null;
  const program=gl.createProgram();
  function shader(type,source) {
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error('Museum shader compilation failed.');
    gl.attachShader(program,shader);gl.deleteShader(shader);
  }
  shader(gl.VERTEX_SHADER,`
    attribute vec3 position, normal, color;
    uniform vec2 yaw;
    varying vec3 paint;
    vec3 rotate(vec3 p) {
      float z=p.z*yaw.x-p.x*yaw.y;
      return vec3(p.x*yaw.x+p.z*yaw.y,p.y*0.94-z*0.342,p.y*0.342+z*0.94);
    }
    void main() {
      vec3 pos=rotate(position);
      vec3 n=rotate(normal);
      float light=0.72+0.34*max(0.0,dot(n,vec3(-0.36,0.74,0.57)));
      paint=color*light+vec3(0.035)*pow(max(0.0,n.z),6.0);
      gl_Position=vec4(pos.x/156.0,pos.y/104.0,-pos.z/180.0,1.0-pos.z/850.0);
    }`);
  shader(gl.FRAGMENT_SHADER,'precision mediump float; varying vec3 paint; void main(){ gl_FragColor=vec4(paint,1.0); }');
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Museum shader linking failed.');
  gl.useProgram(program);
  const vertices=[];
  for(const {points,normal,rgb} of faces) {
    for(let i=1;i<points.length-1;i++)for(const point of [points[0],points[i],points[i+1]])vertices.push(...point,...normal,...rgb);
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
  ['position','normal','color'].forEach((name,index)=>{
    const location=gl.getAttribLocation(program,name);
    gl.enableVertexAttribArray(location);gl.vertexAttribPointer(location,3,gl.FLOAT,false,36,index*12);
  });
  const yaw=gl.getUniformLocation(program,'yaw');
  gl.enable(gl.DEPTH_TEST);
  return angle=>{
    const a=angle*Math.PI/180;
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform2f(yaw,Math.cos(a),Math.sin(a));gl.drawArrays(gl.TRIANGLES,0,vertices.length/9);
  };
}

// Use the same geometry when hardware acceleration is unavailable.
function canvasRenderer(canvas, faces) {
  const ctx=canvas.getContext('2d');
  const width=canvas.width, height=canvas.height;
  const image=ctx.createImageData(width,height);
  const depthBuffer=new Float32Array(width*height);
  const edge=(a,b,x,y)=>(b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]);
  function triangle(a,b,c,color) {
    const area=edge(a,b,c[0],c[1]);
    if(Math.abs(area)<.001)return;
    const left=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0])));
    const right=Math.min(width-1,Math.ceil(Math.max(a[0],b[0],c[0])));
    const top=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1])));
    const bottom=Math.min(height-1,Math.ceil(Math.max(a[1],b[1],c[1])));
    for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
      const u=edge(b,c,x+.5,y+.5)/area,v=edge(c,a,x+.5,y+.5)/area,w=1-u-v;
      if(u<0||v<0||w<0)continue;
      const index=y*width+x,depth=a[2]*u+b[2]*v+c[2]*w;
      if(depth<=depthBuffer[index])continue;
      depthBuffer[index]=depth;
      for(let k=0;k<3;k++)image.data[index*4+k]=color[k];
      image.data[index*4+3]=255;
    }
  }
  return angle=>{
    const a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const rotate=([x,y,z])=>{const depth=z*c-x*s;return [x*c+z*s,y*.94-depth*.342,y*.342+depth*.94]};
    image.data.fill(0);depthBuffer.fill(-Infinity);
    for(const {points,normal,rgb} of faces){
      const n=rotate(normal);
      const light=.72+.34*Math.max(0,-.36*n[0]+.74*n[1]+.57*n[2]);
      const color=rgb.map(v=>Math.round(255*v*light));
      const projected=points.map(point=>{
        const [x,y,z]=rotate(point),perspective=1/(1-z/850),scale=height/208*perspective;
        return [width/2+x*scale,height/2-y*scale,z*perspective];
      });
      for(let i=1;i<projected.length-1;i++)triangle(projected[0],projected[i],projected[i+1],color);
    }
    ctx.putImageData(image,0,0);
  };
}

export function createExhibitRenderer(canvas,id) {
  const faces=prepareFaces(id);
  let render;
  try { render=webGLRenderer(canvas,faces); } catch { /* Fall back to software drawing. */ }
  if(!render){const replacement=canvas.cloneNode(false);canvas.replaceWith(replacement);return canvasRenderer(replacement,faces);}
  let angle=0;
  canvas.addEventListener('webglcontextlost',event=>event.preventDefault());
  canvas.addEventListener('webglcontextrestored',()=>{render=webGLRenderer(canvas,faces);render(angle);});
  return value=>{angle=value;render(value);};
}
