#version 300 es
precision highp float;
precision highp sampler2D;
uniform vec2 dim;
uniform mat3 uB, uC;
uniform vec3 sun;
uniform float f,k,tm,twilight,boost;
uniform sampler2D milky;
uniform float bend;
float stretch(float x){
    if(bend<=0.)return 1.;
    float ct=uB[1].z,st=uB[2].z,K=k*k,B0=1.-K/(ct*ct);
    float Q=max(.04,1.-K*x*x),s=Q/(1.+sqrt(max(0.,1.-B0*Q)));
    return 1.+bend*((.785+st/(k+ct))/(.785+(st/ct)*s)-1.);
}
in vec2 uv;out vec4 frag;
const float PI=3.14159265;
const vec3 pole=vec3(-.8676661490,-.1980763734,.4559837762);
const vec3 origin=vec3(-.0548755604,-.8734370902,-.4838350155);
const vec3 east=vec3(.4941094279,-.4448296300,.7469822445);
vec3 eye(vec2 uv){
    vec2 q=(uv-.5)*dim/f;
    q.y=.785+(q.y-.785)/stretch(q.x);
    float l=dot(q,q),z=(sqrt(1.+(1.-k*k)*l)-k*l)/(1.+l);
    return vec3(q*(z+k),z);
}
float G(float x){return exp(-x*x);}
float hsh(vec2 p){
    vec3 a=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
    a+=dot(a,a.yzx+19.19);return fract((a.x+a.y)*a.z);
}
float noise(vec2 p){
    vec2 i=floor(p),t=fract(p);t=t*t*(3.-2.*t);
    return mix(mix(hsh(i),hsh(i+vec2(1,0)),t.x),mix(hsh(i+vec2(0,1)),hsh(i+vec2(1)),t.x),t.y);
}
void main(){
    vec3 ray=eye(uv),hor=uB*ray,equ=uC*ray;
    float alt=max(hor.z,0.);
    vec2 sector=normalize(hor.xy+1e-6);
    vec3 g=vec3(dot(origin,equ),dot(east,equ),dot(pole,equ));
    float lat=asin(clamp(g.z,-1.,1.)),lon=atan(g.y,g.x);
    vec2 tc=vec2(.5+lon/(2.*PI),.5-lat/(.6*PI));
    vec2 du=dFdx(tc),dv=dFdy(tc);
    du.x-=round(du.x);dv.x-=round(dv.x);
    vec3 gal=textureGrad(milky,tc,du,dv).rgb;
    // Keep faint mottling anchored to the sky at telescope magnifications.
    // This is substructure in the diffuse galaxy, separate from catalogue stars.
    float detail=smoothstep(1.24,3.4,f/dim.y);
    if(detail>.001&&gal.g>.018){
        vec2 q=tc*vec2(5120.,1536.);
        vec2 a=q*1.84,cell=floor(a);
        vec2 delta=fract(a)-.15-vec2(hsh(cell+23.),hsh(cell-1.31))*.70;
        float granule=exp(-dot(delta,delta)*36.)*pow(hsh(cell-21.3),13.);
        float fleck=noise(q*1.84)*.58+noise(q*4.23)*.42-.5;
        gal+=detail*(gal*fleck*.38+vec3(.81,.96,1.17)*(granule-.0062)*.65*smoothstep(.008,.24,gal.g));
    }
    float faint=gal.g;
    float edge=1.-smoothstep(.84,.938,abs(lat));
    // The diffuse halo is added in galactic coordinates, so it rises with the catalogue.
    float falloff=exp(-abs(lat)*4.8);
    gal=gal*vec3(1.24,1.14,1.02)+vec3(.012,.038,.071)*falloff;
    gal+=vec3(.295,.092,-.091)*pow(faint,1.23)*G(lon/.59);
    gal*=edge*boost;
    float altFog=exp(-alt*4.28),air=exp(-alt*8.9),low=exp(-alt*20.);
    vec3 night=vec3(.006,.014,.044);
    night+=vec3(.012,.039,.073)*(1.-alt);
    night+=vec3(.028,.137,.176)*altFog;
    float band=.5+.5*sin(sector.y*3.96+sector.x*2.25);
    night+=mix(vec3(.036,.143,.143),vec3(.105,.22,.215),band)*air;
    // Low airglow and distant artificial light below the dark-adapted sky.
    float ridge=dot(sector,vec2(-.862,-.507));
    float town=pow(max(.0,.5+.5*ridge),11.)*.83+pow(max(.0,.5-.5*sector.x),6.)*.38;
    town+=.58*pow(max(0.,dot(sector,vec2(.837,.547))),9.);
    night+=vec3(.51,.192,.046)*exp(-alt*8.18)*town;
    night+=vec3(.414,.193,.067)*low;
    if(alt<.49){
        vec2 p=hor.xy*5.82+vec2(.014*tm,0.);
        float n=noise(p+vec2(alt*8.,alt*2.))-.5;
        float cirrus=noise(p*1.89+vec2(alt*92.+n*2.3,alt*24.))*.78+
            noise(p*4.8+vec2(alt*219.+n*4.6,alt*62.))*.22;
        night+=vec3(.064,.111,.102)*G((alt-.139+n*.071)/.108)*(cirrus-.46);
        night+=vec3(.025,.054,.042)*G((alt-.26+n*.14)/.125)*(.31+n);
    }
    float clarity=smoothstep(-.055,.244,alt);
    night+=gal*(.21+.79*clarity);
    float dusk=pow(twilight,1.19);
    float backscatter=clamp(dot(hor,sun),0.,1.);
    vec3 blue=vec3(.03,.128,.289)+vec3(.166,.177,.186)*(1.-alt)+vec3(.18,.144,.106)*air;
    blue+=vec3(.43,.118,.064)*pow(backscatter,2.8)*exp(-alt*3.3);
    blue+=vec3(.46,.301,.103)*pow(backscatter,12.)*exp(-alt*7.5);
    vec3 color=night*(1.-dusk*.68)+blue*dusk;
    color=min(color,vec3(.73))+.27*(1.-exp(-max(vec3(0.),color-.73)/.27));
    frag=vec4(max(color,vec3(.0)),1.);
}
