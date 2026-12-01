import { ServiceUnavailableException } from '@nestjs/common';
import { spawn } from 'node:child_process';
import { join } from 'node:path';

export function isMp3(audio:Buffer):boolean {
  return audio.length>44 && (audio.subarray(0,3).toString()==='ID3' || (audio[0]===255 && (audio[1]&224)===224));
}

export function generateMultilingual(voice:string,text:string,speed:number):Promise<Buffer> {
  return new Promise((resolve,reject)=>{
    const root=join(__dirname,'../../../../');
    const child=spawn('python',['-X','utf8',join(root,'scripts','multilingual-speech.py')],{
      windowsHide:true,stdio:['pipe','pipe','pipe'],
      env:{...process.env,PYTHONPATH:join(root,'database','.speech-model-cache','edge-runtime')},
    });
    const chunks:Buffer[]=[];let bytes=0;
    const fail=()=>reject(new ServiceUnavailableException('Multilingual voice temporarily unavailable'));
    const timer=setTimeout(()=>{child.kill();fail()},22000);
    child.stdout.on('data',(chunk:Buffer)=>{bytes+=chunk.length;if(bytes>8*1024*1024){child.kill();fail()}else chunks.push(chunk)});
    child.stderr.resume();
    child.stdin.on('error',fail);
    child.on('error',()=>{clearTimeout(timer);fail()});
    child.on('close',code=>{clearTimeout(timer);const audio=Buffer.concat(chunks);if(code===0&&isMp3(audio))resolve(audio);else fail()});
    child.stdin.end(JSON.stringify({voice,text,speed}),'utf8');
  });
}
