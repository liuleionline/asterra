/* 星海序曲 — 48 bars, recorded CC0 notes of the VSCO 2 Community Edition,
   plus synthesized tones, a stereo concert hall and live cues in the atlas. */
(()=>{
  'use strict';
  const encoded='@@asset/overture.mp3@@';
  let audio,master,scene,bed,loop,startTime=0,warmup,timer,token=0;
  let enabled=false,inSky=false,lastCue=-10,pendingTravel=false;
  const gain=(amount,destination)=>{
      const node=audio.createGain();
      node.gain.value=amount;node.connect(destination);return node;
  };
  const audible=()=>enabled&&!document.hidden&&audio?.state==='running';
  async function build(){
      const ctx=audio;
      master=gain(0,ctx.destination);
      scene=gain(1,master);
      bed=gain(.84,scene);
      let bytes;
      if(typeof Uint8Array.fromBase64==='function')bytes=Uint8Array.fromBase64(encoded);
      else{
          const binary=atob(encoded);bytes=new Uint8Array(binary.length);
          for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
      }
      const score=await ctx.decodeAudioData(bytes.buffer);
      if(ctx!==audio)return;
      loop=ctx.createBufferSource();
      loop.buffer=score;loop.loop=true;
      // Align the loop interval to the composed period on decoders which keep MP3 padding.
      const lead=Math.max(0,score.duration-168);
      loop.loopStart=lead>.012?Math.min(lead,1105/32000):0;
      loop.loopEnd=Math.min(score.duration,loop.loopStart+168);
      loop.connect(bed);startTime=ctx.currentTime+.032;loop.start(startTime,loop.loopStart);
  }
  function pan(p,to){
      if(!audio.createStereoPanner)return to;
      const channel=audio.createStereoPanner();
      channel.pan.value=p;channel.connect(to);return channel;
  }
  function sine(note,t,amount,attack,length,pos,ratio=1){
      const tone=audio.createOscillator(),dest=gain(0,pan(pos,scene));
      const freq=440*2**((note-69)/12)*ratio;
      tone.frequency.value=freq;tone.connect(dest);
      const v=dest.gain;v.setValueAtTime(0,t);
      v.linearRampToValueAtTime(amount,t+attack);
      v.exponentialRampToValueAtTime(.00001,t+length);
      tone.start(t);tone.stop(t+length+.018);
  }
  function journey(){
      if(!audible()||!loop)return;
      const t=audio.currentTime+.013;
      const ctx=audio;
      const samples=ctx.createBuffer(1,Math.ceil(2.68*ctx.sampleRate),ctx.sampleRate);
      const a=samples.getChannelData(0);let u=.052;
      for(let i=0;i<a.length;i++){
          u=.95*u+.05*(Math.random()*2-1);
          a[i]=u;
      }
      const mist=ctx.createBufferSource(),f=ctx.createBiquadFilter(),out=gain(0,scene);
      f.type='lowpass';f.Q.value=.13;f.frequency.value=420;
      f.frequency.setValueAtTime(290,t);f.frequency.exponentialRampToValueAtTime(3250,t+.86);f.frequency.exponentialRampToValueAtTime(255,t+2.45);
      out.gain.setValueAtTime(0,t);
      out.gain.linearRampToValueAtTime(.121,t+.66);
      out.gain.exponentialRampToValueAtTime(.0001,t+2.55);
      mist.buffer=samples;mist.connect(f);f.connect(out);
      mist.start(t);
      const root=chord()[0]-24;
      sine(root,t+.18,.049,.62,4.7,0);
      sine(root+12,t+.23,.018,.55,3.6,-.19);
  }
  function chord(){
      const degrees='DBFGDBGSBFGDBFECHFBTHBXA FEDB FCHS BFDCHBDC DBFGHBXT'.replaceAll(' ','');
      const harmony={D:[62,65,69,74],T:[62,65,69,74],B:[58,62,65,70],F:[60,65,69,72],G:[60,64,67,72],
          C:[60,64,67,72],E:[60,64,67,72],S:[60,65,67,72],H:[58,62,67,70],X:[57,62,64,69],A:[57,61,64,69]};
      let ix=Math.floor(Math.max(0,(audio.currentTime-startTime)%168)/3.5);
      return harmony[degrees[ix]]||harmony.D;
  }
  function travel(yes){
      inSky=!!yes;
      if(!inSky)pendingTravel=false;
      if(!audio||!enabled)return;
      bed?.gain.setTargetAtTime(inSky?.98:.76,audio.currentTime,.58);
      if(inSky){if(audible()&&loop)journey();else pendingTravel=true}
  }
  async function sync(){
      const id=++token;
      clearTimeout(timer);
      if(!enabled||document.hidden){
          if(master){
              master.gain.setTargetAtTime(0,audio.currentTime,.049);
              timer=setTimeout(()=>{
                  if(id===token&&audio.state==='running')audio.suspend().catch(()=>{});
              },340);
          }
          return false;
      }
      try{
          if(!audio){
              const A=window.AudioContext||window.webkitAudioContext;
              try{audio=new A({latencyHint:'playback',sampleRate:32000})}catch{audio=new A()}
          }
          const begun=audio.resume();
          if(!warmup)warmup=build();
          await Promise.all([begun,warmup]);
          if(id!==token)return audible();
          if(audible()){
              master.gain.setTargetAtTime(.64,audio.currentTime,.23);
              bed.gain.setTargetAtTime(inSky?.98:.76,audio.currentTime,.37);
              if(pendingTravel){pendingTravel=false;journey()}
              return true;
          }
          return enabled;
      }catch{
          if(id!==token)return audible();
          audio?.close().catch(()=>{});
          audio=master=scene=bed=loop=warmup=null;
          pendingTravel=false;enabled=false;return false;
      }
  }
  document.addEventListener('visibilitychange',()=>{if(enabled)sync()});
  window.StarSound={
      async setEnabled(on){enabled=!!on;if(!enabled)pendingTravel=false;return sync()},
      travel,
      accent(x=.5){
          if(!audible()||!loop||audio.currentTime-lastCue<.48)return;
          const when=audio.currentTime+.012;
          lastCue=when;
          let a=Math.min(1,Math.max(0,x)),p=(a-.5)*1.27;
          let n=chord()[Math.min(3,Math.floor(4*a))]+12;
          sine(n,when,.023,.044,3.4,p);
          sine(n,when,.011,.066,2.65,-p,2.002);
          sine(n,when+.354,.006,.073,2.6,-p);
      }
  };
})();
