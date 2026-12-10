'use strict';
// Dual overlapping variable-delay heads. The delay slope determines pitch ratio.
// The two Hann-weighted heads are half a cycle apart; their weights sum to one.
// This is a lightweight real-time granular effect, not a studio phase vocoder.
class NightPitch extends AudioWorkletProcessor {
 static get parameterDescriptors(){return [{name:'semitones',defaultValue:0,minValue:-12,maxValue:12,automationRate:'k-rate'}];}
 constructor(){super();this.size=2**Math.ceil(Math.log2(sampleRate*.2+8));this.mask=this.size-1;this.span=Math.max(128,Math.round(sampleRate*.055));this.rings=[new Float32Array(this.size),new Float32Array(this.size)];this.write=0;this.phase=0;this.mix=0;this.port.onmessage=e=>{if(e.data==='reset'){for(const r of this.rings)r.fill(0);this.write=0;this.phase=0;this.mix=0;}};}
 read(r,delay){const at=this.write-delay;const lo=Math.floor(at),f=at-lo;return r[lo&this.mask]*(1-f)+r[(lo+1)&this.mask]*f;}
 process(inputs,outputs,params){const input=inputs[0],out=outputs[0];if(!out||!out.length)return true;const st=params.semitones[0]||0,ratio=Math.pow(2,st/12),step=(1-ratio)/this.span;const target=Math.abs(st)>.001?1:0;for(let i=0;i<out[0].length;i++){const p=this.phase,q=(p+.5)%1,w=.5-.5*Math.cos(2*Math.PI*p);this.mix+=Math.max(-.005,Math.min(.005,target-this.mix));for(let c=0;c<out.length;c++){const r=this.rings[c]||this.rings[0];const sample=input[c]?.[i]??input[0]?.[i]??0;r[this.write]=sample;const shifted=w*this.read(r,2+p*this.span)+(1-w)*this.read(r,2+q*this.span);out[c][i]=sample*(1-this.mix)+shifted*this.mix;}this.write=(this.write+1)&this.mask;this.phase=(p+step+1)%1;}return true;}
}
registerProcessor('night-pitch',NightPitch);
