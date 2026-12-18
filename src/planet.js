/* The globe, its picking rays and labels share one finite-distance perspective. */
const flightMaps=['@@asset/ocean-day.webp@@','@@asset/orography.webp@@','@@asset/lights.webp@@','@@asset/overcast.webp@@'].map(src=>{let im=new Image();im.src=src;return im});
const earthReady=Promise.all(flightMaps.map(im=>im.decode()));
const eyeDistance=4.85,tangent=sqrt(eyeDistance*eyeDistance-1);
function localFrame(lambda,phi){
    const sl=sin(lambda),cl=cos(lambda),sp=sin(phi),cp=cos(phi);
    return [[-sl,cl,0],[-sp*cl,-sp*sl,cp],[cp*cl,cp*sl,sp]];
}
function siteProjection(p,globe){
    const [east,north,front]=globe.B,
    v=p.normal??(p.normal=vec(p.lon*D,p.lat*D)),z=dot(front,v);
    if(z<1/eyeDistance)return null;
    let k=globe.R*tangent/(eyeDistance-z);
    return {x:globe.x+k*dot(east,v),y:globe.y-k*dot(north,v),z};
}
function earthRay(x,y,g){
    let a=(x-g.x)/g.R,b=(g.y-y)/g.R,rr=a*a+b*b;
    if(rr>1)return null;
    let k=tangent*tangent,z=(rr*eyeDistance+k*sqrt(1-rr))/(rr+k);
    const local=[a*(eyeDistance-z)/tangent,b*(eyeDistance-z)/tangent,z],v=rot(tr(g.B),local);
    const north=atan2(v[2],hypot(v[0],v[1]))*DEG;
    return {lat:north,lon:abs(north)>89.999999?0:atan2(v[1],v[0])*DEG};
}
function earthRenderer(canvas){
    let gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,depth:false,stencil:false,antialias:false,powerPreference:'low-power'});
    if(!gl)return;
    const program=gl.createProgram();
    const shaders=[
    [gl.VERTEX_SHADER,'#version 300 es\nvoid main(){vec2 v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,0.,1.);}'],
    [gl.FRAGMENT_SHADER,`@@file/planet.frag@@`]];
    for(let [type,source] of shaders){
        const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
        if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
        gl.attachShader(program,shader);gl.deleteShader(shader);
    }
    gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const L=k=>gl.getUniformLocation(program,k);
    const loc=Object.fromEntries(['radius','basis','focus','drift','distanceZ','cinema'].map(s=>[s,L(s)]));
    function send(name,data,n){
        const tex=gl.createTexture();
        gl.activeTexture(gl.TEXTURE0+n);gl.bindTexture(gl.TEXTURE_2D,tex);
        const cap=min(gl.getParameter(gl.MAX_TEXTURE_SIZE),navigator.deviceMemory<4?3072:8192);
        let upload=data;
        if(data.naturalWidth>cap){
            upload=document.createElement('canvas');upload.width=cap;upload.height=cap>>1;
            upload.getContext('2d').drawImage(data,0,0,upload.width,upload.height);
        }
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
        gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
        gl.texImage2D(gl.TEXTURE_2D,0,n?gl.R8:gl.RGBA8,n?gl.RED:gl.RGBA,gl.UNSIGNED_BYTE,upload);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.generateMipmap(gl.TEXTURE_2D);
        gl.uniform1i(L(name),n);
    }
    ['atlasMap','reliefMap','lampsMap','vapourMap'].forEach((name,i)=>send(name,flightMaps[i],i));
    if(gl.getError()!==gl.NO_ERROR)throw Error('Earth texture upload failed');
    gl.uniform1f(loc.distanceZ,eyeDistance);
    gl.clearColor(0,0,0,0);
    let px;
    function size(){
        px=min(2,max(1.22,devicePixelRatio||1),sqrt(4100000/(W*H)));
        canvas.width=Math.round(W*px);canvas.height=Math.round(H*px);
        gl.viewport(0,0,canvas.width,canvas.height);
    }
    function draw(g){
        const r=g.R*px,x=g.x*px,y=canvas.height-g.y*px;
        gl.disable(gl.SCISSOR_TEST);gl.clear(gl.COLOR_BUFFER_BIT);
        gl.enable(gl.SCISSOR_TEST);
        const b=Math.ceil(r*1.33);
        gl.scissor(Math.floor(x)-b,Math.floor(y)-b,b*2+2,b*2+2);
        gl.uniformMatrix3fv(loc.basis,false,g.B.flat());
        gl.uniform2f(loc.focus,x,y);gl.uniform1f(loc.radius,r);gl.uniform1f(loc.drift,g.age*.000057);gl.uniform1f(loc.cinema,g.film||0);
        gl.drawArrays(gl.TRIANGLES,0,3);
    }
    return {gl,draw,size};
}
function softEarth(canvas){
    // Offline software renderer for machines on which WebGL is disabled.
    const ctx=canvas.getContext('2d'),tmp=document.createElement('canvas'),st=tmp.getContext('2d');
    const width=3072,ht=width/2;
    function pixels(image,rgb){
        let cv=document.createElement('canvas');cv.width=width;cv.height=ht;
        const dc=cv.getContext('2d',{willReadFrequently:true});
        dc.drawImage(image,0,0,width,ht);
        const raw=dc.getImageData(0,0,width,ht).data;
        cv.width=cv.height=1;
        if(rgb)return raw;
        const channel=new Uint8Array(width*ht);
        for(let i=0;i<channel.length;i++)channel[i]=raw[4*i];
        return channel;
    }
    const [albedo,terrain,lightMap,clouds]=flightMaps.map((im,i)=>pixels(im,i===0));
    function size(){fitCanvas(canvas,W,H,min(ratio,1.4))}
    function draw(g,fast=false){
        const cinema=g.film||0;
        let full=g.R,px=min(fast?.81:1.44,(fast?490:1120)/min(2*full,max(W,H)),(fast?710:1510)/max(1,min(W,H)));
        const x0=max(0,g.x-full*1.21),y0=max(0,g.y-full*1.21),ww=Math.ceil((min(W,g.x+full*1.21)-x0)*px),hh=Math.ceil((min(H,g.y+full*1.21)-y0)*px);
        if(ww<1||hh<1)return;
        tmp.width=ww;tmp.height=hh;
        const out=st.createImageData(ww,hh),d=out.data;
        const k=tangent*tangent,dx=(x0-g.x)/full,dy=(g.y-y0)/full,scale=1/(px*full),drift=(g.age*.000057*width)|0;
        let [[xx,xy,xz],[yx,yy,yz],[zx,zy,zz]]=g.B;
        for(let j=0;j<hh;j++){
            let b=dy-(j+.5)*scale;
            for(let i=0;i<ww;i++){
                let a=dx+(i+.5)*scale,rr=a*a+b*b;
                if(rr>1.43)continue;
                const p=(j*ww+i)*4,r=sqrt(rr),h=mix(-.797*a+.60*b,b,cinema)/max(.001,r),m=clamp(.5+.5*h,0,1),arc=m**4,peak=m**57;
                if(rr>1){
                    const halo=(.22+.78*arc)*(1.08*exp(-(r-1)*80*(1+cinema*2.4))+.26*exp(-(r-1)*19*(1+cinema*2.4)))*(1-smooth(1.11,1.20,r));
                    d[p]=46+90*peak;d[p+1]=144+70*peak;d[p+2]=255;d[p+3]=halo*255;continue;
                }
                const z=(rr*eyeDistance+k*sqrt(1-rr))/(rr+k),s=(eyeDistance-z)/tangent,x=a*s,y=b*s;
                const U=(.5+atan2(x*xy+y*yy+z*zy,x*xx+y*yx+z*zx)/TAU)*width,
                    V=(.5-asin(clamp(x*xz+y*yz+z*zz,-1,1))/PI)*ht;
                const offs=clamp(V|0,0,ht-1)*width,ix=(U|0)%width,c=offs+ix,t=terrain[c]/255;
                let land=smooth(.065,.44,t),bump=(t-.615)*land;
                const n=(albedo[c*4]*.3+albedo[c*4+1]*.52+albedo[c*4+2]*.18)/255,
                    ice=smooth(.49,.88,albedo[c*4+1]/255),sea=clamp(albedo[c*4+2]/94,0,1);
                const sun=mix((-.797*x+.60*y-.365*z)*.94,.13*y-z,cinema),day=smooth(-.21,.30,sun),L=sqrt(max(0,.20+.84*sun)),
                    cloud=clouds[offs+mod(ix-drift,width)]/255,lit=lightMap[c]/255;
                const F=clamp((eyeDistance*z-1)/sqrt(eyeDistance*eyeDistance+1-2*eyeDistance*z),0,1),
                    cityGlow=(1-smooth(-.27,.13,sun))*(1-.59*cloud)*(lit**.74+.12*(lightMap[c+1]||0)/255+.11*(lightMap[c-1]||0)/255);
                const rim=(1-F)**6,edge=(1-F)**2.2,grain=1-.31*edge,rock=(n+bump*.8)*(.40+1.15*L);
                let red=mix(mix(2+sea*3,6+n*22+bump*19,land),mix(4,rock*219,land)+9*L,day)+ice*19;
                let green=mix(mix(8+sea*15,11+n*32+bump*35,land),mix(14+sea*62,rock*250,land)+21*L,day)+ice*25;
                let blue=mix(mix(19+sea*32,25+n*38+bump*45,land),mix(37+sea*107,rock*266,land)+30*L,day)+ice*41;
                const l=cloud**1.1*(.71+.29*day),sunset=exp(-(((sun+.02)*5)**2))*21;
                red=mix(red,35+day*(109+143*L),l)+cityGlow*418+sunset;
                green=mix(green,59+day*(129+116*L),l)+cityGlow*237+sunset;
                blue=mix(blue,86+day*(135+90*L),l)+cityGlow*103+sunset;
                let R0=red*grain+edge*(9+126*peak)+rim*(26+165*arc),
                    G0=green*grain+edge*(47+84*arc+90*peak)+rim*(46+169*arc),
                    B0=blue*grain+edge*(138+128*arc)+rim*(129+172*arc);
                if(cinema>0){
                    const air=(1-F)**8,limb=air*air,far=(1-F)**4,glow=lit**.79*(1-.45*cloud)*(1-air);
                    R0=mix(R0,3+n*13+cloud*7+glow*495+8*far+36*air+171*limb+peak**3*220*air,cinema);
                    G0=mix(G0,8+n*21+cloud*17+glow*295+46*far+136*air+222*limb+peak**3*131*air,cinema);
                    B0=mix(B0,19+n*28+cloud*23+glow*122+124*far+246*air+252*limb,cinema);
                }
                d[p]=R0;d[p+1]=G0;d[p+2]=B0;
                d[p+3]=255;
            }
        }
        st.putImageData(out,0,0);ctx.clearRect(0,0,W,H);ctx.drawImage(tmp,x0,y0,ww/px,hh/px);
    }
    return {draw,size,soft:true};
}
