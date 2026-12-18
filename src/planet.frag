#version 300 es
precision highp float;
uniform highp sampler2D atlasMap, reliefMap, lampsMap, vapourMap;
uniform mat3 basis;
uniform vec2 focus, viewport;
uniform float radius, drift, distanceZ, cinema;
out vec4 colour;
const float PI=3.14159265359;
float sat(float a){return clamp(a,0.,1.);}
float m2(float x){return x*x;}
float power(float x,float y){return pow(max(.0,x),y);}
vec2 texturePoint(vec3 p){
    return vec2(.5+atan(p.y,p.x)/(2.*PI),.5-asin(clamp(p.z,-1.,1.))/PI);
}
vec3 absorption(vec3 a){return 1.-exp(-a);}
void main(){
    vec2 u=(gl_FragCoord.xy-focus)/radius;
    float r2=dot(u,u),r=sqrt(r2),aa=max(.00004,.61/radius);
    if(r>1.33)discard;
    vec3 solar=normalize(mix(vec3(-.797,.60,-.365),vec3(0.,.13,-1.),cinema));
    vec2 lit=normalize(solar.xy);
    float cosine=dot(u,lit)/max(r,.001),arc=power(sat(.5+.5*cosine),4.);
    float peak=power(sat(.5+.5*cosine),57.);
    float aura=max(0.,r-1.)*(1.+cinema*2.4);
    peak=mix(peak,power(sat(.5+.5*cosine),210.),cinema);
    vec3 halo=(.21+.79*arc)*vec3(.09,.41,1.)*(.80*exp(-aura*99.)+.29*exp(-aura*25.)+.087*exp(-aura*10.));
    halo+=vec3(.76,.94,1.)*exp(-aura*310.)*(.05+.64*arc);
    halo+=(.45*exp(-aura*67.)+.31*exp(-aura*20.))*peak*vec3(1.,.72,.36);
    halo*=1.-smoothstep(.19,.32,aura);
    float opacity=sat(max(max(halo.x,halo.y),halo.z))*.65;
    float cover=1.-smoothstep(1.-aa,1.+aa,r);
    if(cover<=0.){
        colour=vec4(halo,opacity);return;
    }
    // Ray-sphere intersection uses the same camera as pin picking.
    float d=distanceZ,k=d*d-1.;
    float z=(d*r2+k*sqrt(max(0.,1.-r2)))/(r2+k);
    vec3 N=normalize(vec3(u*((d-z)/sqrt(k)),z));
    vec3 V=normalize(vec3(0.,0.,d)-N);
    float facing=sat(dot(N,V));
    vec3 P=normalize(basis*N);
    vec2 uv=texturePoint(P);
    vec2 dx=dFdx(uv),dy=dFdy(uv);
    dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
    dx*=.83;dy*=.83;
    vec3 albedo=textureGrad(atlasMap,uv,dx,dy).rgb;
    float height=textureGrad(reliefMap,uv,dx,dy).r;
    float land=smoothstep(.065,.44,height);
    float relief=(height-.615)*land;
    float sun=dot(N,solar);
    float day=smoothstep(-.21,.30,sun);
    float dusk=exp(-m2((sun+.02)*5.0));
    float diffuse=sqrt(sat(.20+.84*sun));
    float ice=smoothstep(.49,.88,albedo.g);
    float soil=dot(albedo,vec3(.31,.51,.18));
    vec3 geology=mix(vec3(.11,.165,.205),vec3(.65,.82,.87),soil);
    geology=mix(geology,albedo,.50);
    geology*=vec3(.83,.98,1.04);
    geology+=vec3(relief)*.69;
    float shelf=sat(albedo.b*2.81+albedo.g*.3);
    vec3 sea=mix(vec3(.01,.038,.097),vec3(.037,.34,.57),power(shelf,1.55));
    sea+=vec3(0.,.045,.044)*albedo.g;
    vec3 rock=mix(sea,geology,land);
    rock=mix(rock,albedo*vec3(.97,.99,1.04),ice*.94);
    // Atmospheric tint, elevation, shelf reflectance, cloud cover and projected shadow.
    vec2 vapour=uv+vec2(-drift,0.);
    float cloud=textureGrad(vapourMap,vapour,dx,dy).r;
    float shadow=textureGrad(vapourMap,vapour+vec2(-.0012,-.0014),dx,dy).r;
    float surfaceLight=dot(reflect(-solar,N),V);
    vec3 gleam=(vec3(.86,.9,1.)*power(surfaceLight,42.)*.28+vec3(.92,.71,.47)*power(surfaceLight,227.)*.45)*(1.-land*.98);
    vec3 noon=(rock*(.47+.97*diffuse)*vec3(.96,1.045,1.19)+gleam)*(1.-.48*shadow);
    noon+=vec3(.014,.058,.10)*diffuse;
    vec3 dark=mix(vec3(.007,.024,.066)+sea*vec3(.27,.28,.29),vec3(.019,.046,.099)+soil*vec3(.093,.126,.156)+relief*vec3(.076,.143,.189),land);
    dark+=ice*vec3(.064,.105,.14);
    vec3 base=mix(dark,noon,day);
    base+=dusk*vec3(.051,.061,.064)*(.39+land);
    vec3 cloudLight=mix(vec3(.145,.232,.337),vec3(.56,.741,.873)+diffuse*vec3(.61,.49,.39),day);
    cloudLight+=dusk*vec3(.19,.108,.054);
    base=mix(base,cloudLight,sat(power(cloud,1.1)*(.68+.4*day)));
    vec2 d1=dx*.82,d2=dy*.82;
    float city=textureGrad(lampsMap,uv,d1,d2).r;
    float broad=textureGrad(lampsMap,uv,d1*5.,d2*5.).r;
    float haze=textureGrad(lampsMap,uv,d1*15.,d2*15.).r;
    float electric=(1.-smoothstep(-.27,.13,sun))*(1.-.59*cloud);
    vec3 litCity=vec3(1.,.62,.251)*power(city,.79)*1.44+vec3(1.,.38,.083)*(broad*.74+haze*.45);
    litCity+=vec3(.19,.31,.29)*m2(city);
    base+=litCity*electric;
    float horizon=power(1.-facing,2.35);
    float rim=power(1.-facing,7.);
    base*=1.-horizon*.49;
    base+=vec3(.048,.24,.61)*power(1.-facing,1.82)*(.48+arc*1.2);
    base+=vec3(.035,.26,.64)*power(1.-facing,4.)*(.51+day);
    base+=vec3(.60,.83,1.)*rim*(.21+arc*.86);
    base+=vec3(1.,.67,.35)*peak*(rim*.83+horizon*.47);
    base+=vec3(.6,.84,1.)*peak*power(r,12.)*.28;
    if(cinema>0.){
        float air=power(1.-facing,8.),edge=power(1.-facing,17.);
        float nightCloud=power(cloud,1.12);
        vec3 night=(dark*vec3(.68,.75,.90)+vec3(.03,.063,.094)*nightCloud)*.89;
        night+=litCity*(1.-.45*cloud)*(1.-air)*1.08;
        night+=vec3(.028,.19,.47)*power(1.-facing,3.95);
        night+=vec3(.14,.52,.99)*air+vec3(.64,.84,1.)*edge;
        night+=peak*vec3(.91,.46,.158)*(air+.15*power(1.-facing,3.));
        base=mix(base,night,cinema);
    }
    // Soft highlight roll-off preserves the warm lights of dense city clusters.
    base=min(base,vec3(.83))+absorption(max(base-.83,vec3(0.))*5.15)*.2;
    float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
    base+=grain*.009;
    colour=vec4(mix(halo,base,cover),mix(opacity,1.,cover));
}
