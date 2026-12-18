#version 300 es
precision highp float;
in vec3 rgb;
in float radius,disc,spike;
out vec4 frag;
void main(){
    vec2 p=(gl_PointCoord-.5)*2.*radius;
    float d=length(p)/disc;
    float core=exp(-d*d*1.08);
    float glow=exp(-d*.74)*.45+.112*exp(-d*.242);
    vec2 a=abs(p)/disc;
    float hair=(exp(-a.x*8.4-a.y*.29)+exp(-a.y*9.3-a.x*.42))*.77;
    float I=core+glow*(.48+.95*spike)+spike*hair;
    float fade=1.-smoothstep(.71,1.,length(p)/radius);
    frag=vec4(fade*(mix(rgb,vec3(max(max(rgb.r,rgb.g),rgb.b)),.31*core)*I),1.);
}
