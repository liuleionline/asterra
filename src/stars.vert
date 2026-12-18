#version 300 es
precision highp float;
layout(location=0)in vec4 posMag;
layout(location=1)in vec2 heat;
uniform mat3 uB,uC;
uniform vec2 dim;
uniform float f,k,tm,twilight,px,zmag;
uniform float bend;
float stretch(float x){
    if(bend<=0.)return 1.;
    float ct=uB[1].z,st=uB[2].z,K=k*k,B0=1.-K/(ct*ct);
    float Q=max(.04,1.-K*x*x),s=Q/(1.+sqrt(max(0.,1.-B0*Q)));
    return 1.+bend*((.785+st/(k+ct))/(.785+(st/ct)*s)-1.);
}
out vec3 rgb;
out float radius,disc,spike;
vec3 blackbody(float t){
    return t<5500.?mix(vec3(1.,.492,.209),vec3(1.,.928,.79),smoothstep(1750.,5600.,t)):
        mix(vec3(1.,.96,.891),vec3(.514,.733,1.),smoothstep(5450.,13300.,t));
}
void main(){
    vec3 cam=transpose(uC)*posMag.xyz;
    vec3 hor=uB*cam;
    if(cam.z+k<.04||hor.z<-.008||posMag.w>8.){
        gl_Position=vec4(0.,0.,2.,1.);gl_PointSize=1.;return;
    }
    float alt=hor.z,mag=posMag.w;
    vec2 p=cam.xy/(cam.z+k); p.y=.785+(p.y-.785)*stretch(p.x); vec2 clip=2.*f*p/dim;
    gl_Position=vec4(clip,0.,1.);
    float mass=1./max(.03,alt+.025);
    float clear=clamp(exp(-.073*(mass-1.)),.015,1.);
    float phase=heat.y+tm*(1.37+fract(heat.y*143.8)*1.87);
    float noise=.55*sin(phase)+.3*sin(phase*1.931)+.15*sin(phase*6.31);
    float variable=1.+noise*(.10+.24*(1.-alt));
    float fire=(1.-smoothstep(.38,4.51,mag));
    float d=max(.0,4.32-mag);
    float flux=.15+1.47/(1.+exp((mag-4.13)*.987))+.28*fire;
    float bright=flux*clear*variable*(1.-twilight*.91);
    disc=(.58+.153*d+.08*d*d)*px*zmag;
    disc=max(.51,disc);
    float scale=clamp(1.16-.095*mag,.57,1.17);
    radius=ceil((2.62+1.43*d+.99*d*d)*px*zmag);
    gl_PointSize=2.*radius;
    rgb=mix(blackbody(heat.x),vec3(1.,.617,.302),.39*(1.-clear))*bright;
    spike=fire*scale;
}
