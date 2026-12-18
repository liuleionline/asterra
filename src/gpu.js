function renderEngine(canvas){
    const gl=canvas.getContext('webgl2',{antialias:false,alpha:false,depth:false,stencil:false,preserveDrawingBuffer:false});
    if(!gl)return null;
    const T=gl.TEXTURE_2D;
    const vertexQuad='#version 300 es\nout vec2 uv; void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p;gl_Position=vec4(p*2.-1.,0.,1.);}';
    function pipeline(vert,frag){
        const p=gl.createProgram();
        for(let [type,s] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){
            const obj=gl.createShader(type);
            gl.shaderSource(obj,s);gl.compileShader(obj);
            if(!gl.getShaderParameter(obj,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(obj));
            gl.attachShader(p,obj);gl.deleteShader(obj);
        }
        gl.linkProgram(p);
        if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
        const dict=Object.create(null);
        return {p,loc:name=>dict[name]||(dict[name]=gl.getUniformLocation(p,name))};
    }
    function texture(im,wrap=false){
        let tex=gl.createTexture();
        gl.bindTexture(T,tex);
        gl.texParameteri(T,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(T,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
        gl.texParameteri(T,gl.TEXTURE_WRAP_S,gl.REPEAT);
        gl.texParameteri(T,gl.TEXTURE_WRAP_T,wrap?gl.REPEAT:gl.CLAMP_TO_EDGE);
        if(im){
            gl.texImage2D(T,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);
            gl.generateMipmap(T);
        }
        return tex;
    }
    const sky=pipeline(vertexQuad,`@@file/sky.glsl@@`),
        lights=pipeline(`@@file/stars.vert@@`,`@@file/stars.frag@@`),
        ground=pipeline(vertexQuad,`@@file/earth.glsl@@`);
    const maxTex=gl.getParameter(gl.MAX_TEXTURE_SIZE);
    const textures=[];
    function material(i){
        if(textures[i])return textures[i];
        let im=images[i];
        if(im.width>maxTex){
            let r=document.createElement('canvas');r.width=maxTex;r.height=Math.round(im.height*maxTex/im.width);
            r.getContext('2d').drawImage(im,0,0,r.width,r.height);im=r;
        }
        textures[i]=texture(im,i===4);
        return textures[i];
    }
    const stage=texture(null),fb=gl.createFramebuffer();
    gl.bindTexture(T,stage);gl.texParameteri(T,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    const stars=gl.createVertexArray();gl.bindVertexArray(stars);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    const pack=new Float32Array(astronomical.length*6);
    astronomical.forEach((s,i)=>pack.set([...s.v,s.mag,s.temp,(s.hr*67.83)%48.4],i*6));
    gl.bufferData(gl.ARRAY_BUFFER,pack,gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,24,0);
    gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,2,gl.FLOAT,false,24,16);
    gl.bindVertexArray(null);gl.blendFunc(gl.ONE,gl.ONE);
    let W=0,H=0,dpr=1;
    function size(w,h,ratio){
        W=canvas.width=Math.max(1,Math.round(w*ratio));H=canvas.height=Math.max(1,Math.round(h*ratio));dpr=ratio;
        gl.bindTexture(T,stage);
        gl.texImage2D(T,0,gl.RGBA8,W,H,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
        gl.generateMipmap(T);
        gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,T,stage,0);
        if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Sky framebuffer unavailable');
        gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,H);
    }
    let stamp='';
    function draw(pr,state,tm){
        let {sun,light,land,richness,dim}=state;
        const f=pr.f*dpr;
        const B=pr.B.flat(),C=pr.sky.flat();
        let px=clamp(Math.sqrt(pr.w*pr.h)/1230,.87,1.34)*dpr;
        let zmag=clamp((pr.f/pr.h)**.38,.94,1.62);
        const args={tm,f,bend:pr.bend,k:pr.k,px,zmag,twilight:light,landscape:land,hasLand:land>=0?1:0,boost:richness,skyDim:dim};
        function use(pipe,tex){
            gl.useProgram(pipe.p);
            const loc=pipe.loc;
            gl.uniform2f(loc('dim'),W,H);gl.uniform3fv(loc('sun'),sun);
            gl.uniformMatrix3fv(loc('uB'),false,B);gl.uniformMatrix3fv(loc('uC'),false,C);
            for(let k in args)gl.uniform1f(loc(k),args[k]);
            let i=0;
            for(let k in tex){
                gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(T,tex[k]);gl.uniform1i(loc(k),i++);
            }
        }
        gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
        use(sky,{milky:material(0)});
        gl.drawArrays(gl.TRIANGLES,0,3);
        gl.enable(gl.BLEND);gl.bindVertexArray(stars);
        use(lights,{});
        gl.drawArrays(gl.POINTS,0,astronomical.length);
        gl.bindVertexArray(null);gl.disable(gl.BLEND);
        gl.bindFramebuffer(gl.FRAMEBUFFER,null);
        gl.bindTexture(T,stage);gl.generateMipmap(T);
        use(ground,{stage,land:material(1+Math.max(0,land)),water:material(4)});
        gl.drawArrays(gl.TRIANGLES,0,3);
    }
    return {size,draw,gl,material};
}
