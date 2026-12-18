/* Pack satellite measurements into scalar textures for the offline shaders. */
const sharp=require('sharp');
const fs=require('fs');
sharp.cache(false);
const info=(w,n=1)=>({raw:{width:w,height:w/2,channels:n}});
const pixels=(f,w,mono=false)=>{
    const im=sharp(f).resize(w,w/2,{kernel:'lanczos3'});
    return (mono?im.greyscale():im.removeAlpha()).raw().toBuffer();
};
const scale=x=>Math.max(0,Math.min(255,Math.round(x)));
(async()=>{
 const w=4096,darkW=6144;
 await sharp('bmarble.jpg').resize(w,w/2).webp({quality:84,effort:6,smartSubsample:true}).toFile('ocean-day.webp');
 await sharp('clouds.jpg').resize(3072,1536).greyscale().webp({quality:79,effort:6}).toFile('overcast.webp');
 const normal=await pixels('normal.tif',w),sea=await pixels('water.tif',w,true);
 const terrain=Buffer.alloc(w*w/2);
 for(let i=0;i<terrain.length;i++){
    const sx=normal[3*i]-127.7,sy=normal[3*i+1]-127.7;
    const a=Math.min(1,Math.max(0,1-(sea[i]-5)/244));
    terrain[i]=scale(a*(157+83*Math.tanh((.78*sy-1.06*sx)*.225)));
 }
 await sharp(terrain,info(w)).webp({quality:86,effort:5}).toFile('orography.webp');
 const night=await pixels('nmarble.jpg',darkW);
 const glow=Buffer.alloc(darkW*darkW/2);
 for(let i=0;i<glow.length;i++){
    const r=night[3*i],g=night[3*i+1],b=night[3*i+2];
    const raw=Math.max(0,r-.78*b-3,.66*(g-52));
    glow[i]=scale(255*Math.pow(Math.min(1,raw/142),.791));
 }
 await sharp(glow,info(darkW)).webp({quality:93,effort:5}).toFile('lights.webp');
 for(let f of ['ocean-day','orography','lights','overcast']){
     console.log(f,fs.statSync(f+'.webp').size);

 }
})().catch(e=>{console.error(e);process.exit(1)});
