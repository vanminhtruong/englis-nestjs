import { readFile, mkdir, writeFile, rename, stat, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { createHash, randomUUID } from 'node:crypto';

const modelId = 'onnx-community/Kokoro-82M-v1.0-ONNX';
const originalDuration = '/encoder/Gather_output_0';
const naturalDuration = '/encoder/predictor/ReduceSum_output_0';
const version = 'natural-boundaries-v1';

interface ProtoField { number: number; tag: number; raw: Buffer; value?: Buffer }
function fields(bytes: Buffer): ProtoField[] {
  const { Reader } = require('protobufjs');
  const reader = Reader.create(bytes);
  const result: ProtoField[] = [];
  while (reader.pos < reader.len) {
    const start = reader.pos;
    const tag = reader.uint32();
    const wire = tag & 7;
    let value: Buffer | undefined;
    if (wire === 2) {
      const length = reader.uint32();
      const offset = reader.pos;
      reader.pos += length;
      if (reader.pos > reader.len) throw new Error('Invalid ONNX protobuf');
      value = bytes.subarray(offset, reader.pos);
    } else {
      reader.skipType(wire);
    }
    result.push({ number: tag >>> 3, tag, raw: bytes.subarray(start, reader.pos), value });
  }
  return result;
}

function message(field: number, bytes: Uint8Array): Buffer {
  const { Writer } = require('protobufjs');
  // Avoid copying the entire graph into the writer.
  const header = Writer.create().uint32(field * 8 + 2).uint32(bytes.length).finish();
  return Buffer.concat([header, bytes]);
}
function textField(field: number, text: string): Buffer {
  return message(field, Buffer.from(text, 'utf8'));
}
function intField(field: number, n: number): Buffer {
  const { Writer } = require('protobufjs');
  return Buffer.from(Writer.create().uint32(field * 8).int64(n).finish());
}
function initializer(name: string, value: number): Buffer {
  // TensorProto: dims=[1], data_type=INT64, int64_data=[value], name.
  return message(5, Buffer.concat([intField(1,1),intField(2,7),intField(7,value),textField(8,name)]));
}
function node(op: string, inputs: string[], output: string, attr?: [string,number]): Buffer {
  const parts = [
    ...inputs.map(input=>textField(1,input)), textField(2,output),
    textField(3,'vocabmaster/'+output.replaceAll('/','_')),textField(4,op),
  ];
  if(attr) parts.push(message(5,Buffer.concat([textField(1,attr[0]),intField(3,attr[1]),intField(20,2)])));
  return message(1,Buffer.concat(parts));
}

/** Fix the phantom vowel caused by scaling the non-speech BOS/EOS frames.
 * Same learned model, tokenizer and speaker embeddings; the internal real
 * speech token durations remain scaled by the requested speed. At speed 1,
 * all durations are unchanged. No wave trimming or text injection. */
export function preserveBoundaryDurations(bytes: Buffer): Buffer {
  const model = fields(bytes);
  const graph = model.filter(f=>f.number===7&&f.value);
  if(graph.length!==1) throw new Error('Unsupported Kokoro model graph');
  const content = fields(graph[0].value!);
  const target = content.filter(f=>f.number===1&&f.value&&fields(f.value).some(n=>n.number===2&&n.value?.toString()===originalDuration));
  if(target.length!==1)throw new Error('Expected Kokoro duration node missing');
  const original = fields(target[0].value!);
  if(!original.some(f=>f.number===4&&f.value?.toString()==='Gather')||
     !graph[0].value!.includes(Buffer.from(naturalDuration)))throw new Error('Unsupported Kokoro duration predictor');
  const scaled='vm_scaled_durations', natural='vm_natural_durations';
  const renamed=message(1,Buffer.concat(original.map(f=>f.number===2&&f.value?.toString()===originalDuration?textField(2,scaled):f.raw)));
  const nodes=[
    node('Round',[naturalDuration],'vm_natural_round'),
    node('Clip',['vm_natural_round','/encoder/bert/Constant_20_output_0',''],'vm_natural_clip'),
    node('Cast',['vm_natural_clip'],'vm_natural_int',['to',7]),
    node('Gather',['vm_natural_int','/encoder/bert/Constant_10_output_0'],natural),
    node('Slice',[natural,'vm_first','vm_start','vm_axis'],'vm_bos'),
    node('Slice',[scaled,'vm_start','vm_last','vm_axis'],'vm_inner'),
    node('Slice',[natural,'vm_last','vm_end','vm_axis'],'vm_eos'),
    node('Concat',['vm_bos','vm_inner','vm_eos'],originalDuration,['axis',0]),
  ];
  const initializers=[initializer('vm_first',0),initializer('vm_start',1),
    initializer('vm_last',-1),initializer('vm_end',2147483647),initializer('vm_axis',0)];
  const newGraph = Buffer.concat([...content.flatMap(f=>f===target[0]?[renamed,...nodes]:[f.raw]),...initializers]);
  return Buffer.concat(model.map(f=>f===graph[0]?message(7,newGraph):f.raw));
}

async function correctedModelFile(source:string,directory:string):Promise<string>{
  const bytes=await readFile(source);
  const hash=createHash('sha256').update(bytes).digest('hex').slice(0,20);
  const dest=join(directory,'kokoro-'+version+'-'+hash+'.onnx');
  try{if((await stat(dest)).size>bytes.length)return dest;}catch{/* generate */}
  const output=preserveBoundaryDurations(bytes);
  await mkdir(directory,{recursive:true});
  const temp=dest+'.'+randomUUID()+'.tmp';
  try{await writeFile(temp,output);await rename(temp,dest);}
  catch(error){await unlink(temp).catch(()=>undefined);throw error;}
  return dest;
}
export interface StableKokoro {
  generate(text:string,options:{voice:string;speed:number}):Promise<{toWav():Uint8Array}>;
  release():Promise<void>;
}
export async function loadStableKokoro(directory:string):Promise<StableKokoro>{
  const {env,AutoTokenizer,StyleTextToSpeech2Model}=require('@huggingface/transformers');
  const {KokoroTTS}=require('kokoro-js');
  const ort=require('onnxruntime-node');
  const source=join(env.cacheDir,modelId,'onnx','model_quantized.onnx');
  const sessionOptions={intraOpNumThreads:4,interOpNumThreads:1,executionMode:'sequential'};
  try{await stat(source);}catch{
    const downloaded=await StyleTextToSpeech2Model.from_pretrained(modelId,{device:'cpu',dtype:'q8',session_options:sessionOptions});
    await downloaded.dispose();
  }
  const file=await correctedModelFile(source,directory);
  const tokenizer=await AutoTokenizer.from_pretrained(modelId);
  const session=await ort.InferenceSession.create(file,sessionOptions);
  const tts=new KokoroTTS(async(inputs:Record<string,{type:string;data:unknown;dims:number[]}>)=>{
    const converted=Object.fromEntries(Object.entries(inputs).map(([k,v])=>[k,new ort.Tensor(v.type,v.data,v.dims)]));
    const response=await session.run(converted);
    return {waveform:response.waveform};
  },tokenizer);
  return {generate:(text,options)=>tts.generate(text,options),release:()=>session.release()};
}
