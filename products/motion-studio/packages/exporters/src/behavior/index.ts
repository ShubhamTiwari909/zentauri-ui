import { behaviorMachine, type Project } from "@motion-studio/core";
import { attachControl } from "@motion-studio/engines";

export const controls = (project: Project) => project.elements.filter((el) => el.behavior);
export function behaviorSource(project: Project) {
  const entries = controls(project).map((el) => [el.id, el.behavior]);
  // Only trusted runtime functions are emitted. Project values stay JSON data.
  return `const machine = ${behaviorMachine.toString()};
 const attach = ${attachControl.toString()};
 const configs=${JSON.stringify(entries)};
 export function activate(resolve){
 const hosts=configs.map(([id,config])=>[resolve(id),config]);
 const unique=new Set();
 for(const [host,config] of hosts){
 if(!(host instanceof HTMLButtonElement)||unique.has(host))throw Error("Provide a distinct native button for every behavior.");
 unique.add(host);
 attach(host,config,machine,true);
 }
 const cleanup=[];
 const destroy=()=>{for(const stop of cleanup.splice(0))stop();};
 try{for(const [host,config] of hosts)cleanup.push(attach(host,config,machine));}
 catch(error){destroy();throw error;}
 return destroy;
 }`;
}
export const declaration =
  "export declare function activate(resolve:(id:string)=>HTMLElement):()=>void;";
