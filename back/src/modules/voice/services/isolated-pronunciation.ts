/** Remove a spurious voiced lead-in before an initial voiceless fricative.
 * Kokoro may emit a short schwa before a one-word input. Do not trim
 * normal vowel-initial words, phrases, or unclear acoustic boundaries. */
export function correctIsolatedFricative(wav: Buffer): Buffer {
  // Kokoro RawAudio: mono, IEEE float32, 24kHz, canonical WAV header.
  if (wav.length < 44 || wav.toString('ascii',0,4) !== 'RIFF' ||
      wav.toString('ascii',12,16) !== 'fmt ' || wav.readUInt32LE(16) !== 16 ||
      wav.readUInt16LE(20) !== 3 || wav.readUInt16LE(22) !== 1 ||
      wav.readUInt32LE(24) !== 24000 || wav.readUInt16LE(34) !== 32 ||
      wav.toString('ascii',36,40) !== 'data' ||
      wav.readUInt32LE(40) !== wav.length-44 || (wav.length-44)%4) return wav;
  const n=(wav.length-44)/4, step=240, frames: {rms:number; rough:number}[]=[];
  let peak=0;
  for(let i=0;i+step<=n;i+=step){
    let energy=0,diff=0,prev=wav.readFloatLE(44+i*4);
    for(let j=0;j<step;j++){
      const v=wav.readFloatLE(44+(i+j)*4);
      energy+=v*v;
      if(j)diff+=(v-prev)**2;
      prev=v;
    }
    const rms=Math.sqrt(energy/step),rough=Math.sqrt(diff/Math.max(energy,1e-20));
    if(!Number.isFinite(rms)||!Number.isFinite(rough))return wav;
    frames.push({rms,rough});peak=Math.max(peak,rms);
  }
  if(peak<.001)return wav;
  const voiced=(i:number)=>!!frames[i]&&frames[i].rms>peak*.09&&frames[i].rough<.38;
  const fricative=(i:number)=>!!frames[i]&&frames[i].rms>peak*.025&&frames[i].rough>.75;
  const first=frames.findIndex(x=>x.rms>peak*.035);
  if(first<0||first>100)return wav;
  // Require 40?220ms voiced activity before a distinct sustained consonant,
  // and a real vowel after it. Reject already-correct consonant-first audio.
  for(let i=first+4;i<=Math.min(first+25,frames.length-10);i++){
    const prefix=frames.slice(first,i);
    if(prefix.filter((_,j)=>fricative(first+j)).length>=2)break;
    if(prefix.filter((_,j)=>voiced(first+j)).length<4)continue;
    if(!fricative(i)||[i,i+1,i+2,i+3].filter(fricative).length<3)continue;
    let end=i;
    while(end<frames.length&&end-i<35&&!([end,end+1,end+2].every(voiced)))end++;
    if(end-i<3||end-i>=35||![end,end+1,end+2].every(voiced))continue;
    // Preserve the transition into the consonant, with a short fade only
    // over the boundary. Retain all remaining samples, including final /t/.
    let boundary=i;
    while(boundary>first&&frames[boundary-1].rough>.55)boundary--;
    const start=Math.max(0,boundary*step-48);
    const lead=480, fade=48;
    const out=Buffer.alloc(44+(lead+n-start)*4);
    wav.copy(out,0,0,44);
    wav.copy(out,44+lead*4,44+start*4);
    for(let j=0;j<fade;j++){
      const offset=44+(lead+j)*4;
      out.writeFloatLE(out.readFloatLE(offset)*j/fade,offset);
    }
    out.writeUInt32LE(out.length-8,4);
    out.writeUInt32LE(out.length-44,40);
    return out;
  }
  return wav;
}
