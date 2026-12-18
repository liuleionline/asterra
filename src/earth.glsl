#version 300 es
precision highp float;
precision highp sampler2D;
uniform vec2 dim;
uniform mat3 uB;
uniform float f,k,tm,twilight,landscape,hasLand,skyDim;
uniform sampler2D stage,land,water;
uniform float bend;
float stretch(float x){
    if(bend<=0.)return 1.;
    float ct=uB[1].z,st=uB[2].z,K=k*k,B0=1.-K/(ct*ct);
    float Q=max(.04,1.-K*x*x),s=Q/(1.+sqrt(max(0.,1.-B0*Q)));
    return 1.+bend*((.785+st/(k+ct))/(.785+(st/ct)*s)-1.);
}
in vec2 uv;
out vec4 frag;
const float pi=3.141592653589793;
float sat(float x){return clamp(x,0.,1.);}
float G(float x){return exp(-x*x);}
float hash(vec2 p){
    vec3 v=fract(p.xyx*.1031);v+=dot(v,v.yzx+33.33);
    return fract((v.x+v.y)*v.z);
}
vec3 viewDir(vec2 st){
    vec2 p=(st-.5)*dim/f;
    p.y=.785+(p.y-.785)/stretch(p.x);
    float r=dot(p,p),z=(sqrt(1.+(1.-k*k)*r)-k*r)/(1.+r);
    return uB*vec3(p*(z+k),z);
}
vec2 uvAt(vec3 dir){
    vec3 v=transpose(uB)*dir;
    vec2 p=v.xy/(v.z+k);p.y=.785+(p.y-.785)*stretch(p.x);return .5+f*p/dim;
}
vec4 ridge(vec3 ray,float lod){
    float y=1.-asin(clamp(ray.z,0.,1.))/(pi*.1);
    float x=atan(ray.x,ray.y)/(pi*2.);
    vec4 c=textureLod(land,vec2(x,y),lod);
    c.a*=hasLand;
    c.rgb*=vec3(.91,1.02,1.06)+twilight*.23;
    return c;
}
vec3 normal(vec2 p){
    // Unwrap the water sample across the azimuth seam before selecting mip levels.
    vec2 dx=dFdx(p),dy=dFdy(p);
    dx.x-=round(dx.x);dy.x-=round(dy.x);
    return (textureGrad(water,p,dx,dy).xyz-.502)*7.72;
}
vec3 lake(vec3 dir){
    float d=-dir.z+.006;
    vec2 p=vec2(atan(dir.x,dir.y)*4./pi,.286/(d+.015));
    float t=tm;
    vec2 forward=normalize(dir.xy);
    vec2 right=vec2(-forward.y,forward.x);
    vec3 a=normal(p*vec2(1.,1.29)+vec2(-.005,.011)*t);
    vec3 b=normal(p*vec2(2.,2.87)+vec2(.023,-.014)*t+a.z*.0024);
    vec3 c=normal(p*vec2(4.,5.07)+vec2(.021,.063)*t);
    vec3 e=normal(p*vec2(8.,11.23)+vec2(-.059,.021)*t);
    // A distant band of capillary waves remains visible almost to the shore.
    vec3 bank=normal(vec2(p.x*3.-.053*t,d*36.4+.034*t));
    vec3 ripples=.68*a+.56*b+.51*c+.32*e+bank*(1.-smoothstep(.015,.14,d));
    float kx=.004+.050*smoothstep(.00,.102,d);
    vec2 def=kx*vec2(ripples.x*.48,ripples.y);
    vec3 mirror=normalize(vec3(dir.xy+right*def.x,max(.0001,-dir.z+def.y+.014*a.z)));
    vec2 refl=uvAt(mirror);
    vec3 waterSky=textureLod(stage,clamp(refl,vec2(.0),vec2(1.)),1.95).rgb;
    float lod=clamp(log2(1650./f)+.92,.03,3.);
    vec4 landColor=ridge(mirror,lod);
    vec3 view=mix(waterSky,landColor.rgb,landColor.a);
    vec3 deep=vec3(.004,.019,.037)+twilight*vec3(.017,.043,.079);
    float darkWater=clamp(.82-2.27*d,.16,.85);
    vec3 color=deep+view*vec3(.70,.86,.96)*darkWater;
    color+=vec3(.063,.129,.163)*pow(sat(.32+.21*ripples.z+.216*ripples.y),4.)*min(1.,16.*d)*(.64+twilight);
    color+=landColor.rgb*max(0.,landColor.r-.38)*vec3(1.,.57,.24)*.96;
    vec4 town=ridge(normalize(vec3(dir.xy+right*def.x,.005+.003*bank.y)),1.54);
    float power=max(.0,(town.r*.8+town.g*.36-town.b*.7)-.041);
    color+=power*vec3(1.,.61,.257)*exp(-d*19.)*sat(.69+bank.x*.36+ripples.y*.44)*.88;
    color*=.73+.29*smoothstep(-.7,1.2,ripples.z);
    return color;
}
void main(){
    vec3 dir=viewDir(uv),color=textureLod(stage,uv,0.).rgb;
    if(dir.z>=0.){
        if(dir.z<.315&&hasLand>.5){
            float lod=clamp(log2(1540./f),.0,3.);
            vec4 r=ridge(dir,lod);
            color=mix(color,r.rgb*vec3(1.07,1.,1.-.42*smoothstep(.13,.78,r.r)),r.a);
        }
    }else if(hasLand<.5){
        color=vec3(.007,.021,.04);
    }else if(landscape<1.5)color=lake(dir);
    else{
        float d=-dir.z+.001;
        vec2 p=dir.xy*(.19/d);
        vec3 heat=normal(p*vec2(1.01,1.52));
        vec3 grain=normal(p*vec2(4.7,4.6));
        float plateau=sat(.46+.14*heat.z+.09*grain.x+.19*grain.y);
        color=vec3(.011,.019,.031)+vec3(.063,.049,.032)*plateau*exp(-d*7.3);
        color+=vec3(.113,.091,.085)*exp(-d*22.)*twilight;
    }
    vec2 screen=uv-.5;
    float vignette=1.-.27*dot(screen,screen)-.53*pow(dot(screen,screen),2.);
    color*=vignette;
    color+=(hash(gl_FragCoord.xy)-.5)*.007;
    frag=vec4(color*skyDim,1.);
}
