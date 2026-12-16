import { controls, behaviorSource } from "../behavior";
import type { Project } from "@motion-studio/core";
import { planWaapi } from "@motion-studio/engines";
import type { ExportFile } from "../types";

export type MotionSlot = {
  name: string;
  required: true;
  properties: ("x" | "y" | "opacity" | "behavior")[];
};

export function bindingFiles(project: Project, target: string) {
  if (project.depth) throw Error("Depth requires a standalone camera wrapper.");
  if (!["vanilla-css-waapi-js", "react-css-waapi-ts"].includes(target))
    throw Error("Choose Vanilla CSS WAAPI JS or React CSS WAAPI TS for a binding.");
  const slots = new Map<string, MotionSlot>();
  for (const timeline of project.timelines) {
    if (timeline.trigger.type !== "load")
      throw Error(timeline.id + " needs a load trigger for binding.");
    for (const track of timeline.tracks) {
      const { target: name, property } = track;
      if (track.stagger || !(property === "opacity" || property === "x" || property === "y"))
        throw Error(
          name +
            " · " +
            property +
            " needs standalone export. Bind independent opacity, X or Y tracks.",
        );
      if (
        track.keyframes.length < 2 ||
        track.keyframes.at(-1)!.t > 60000 ||
        track.keyframes.length > 100
      )
        throw Error(name + " needs 2–100 keys ending within 60 seconds.");
      const slot: MotionSlot = slots.get(name) ?? { name, required: true, properties: [] };
      slot.properties.push(property);
      slots.set(name, slot);
    }
  }
  const buttons = controls(project);
  for (const { id: name } of buttons) {
    const slot: MotionSlot = slots.get(name) ?? { name, required: true, properties: [] };
    slot.properties.push("behavior");
    slots.set(name, slot);
  }
  if (!slots.size || slots.size > 32) throw Error("Bind between 1 and 32 animated layers.");
  const list = [...slots.values()];
  const plan = planWaapi(project).load.animations.map(
    ({ target, property, keyframes, duration, composite }) => ({
      target,
      frames: keyframes.map(({ offset, value, easing }) => ({ offset, [property]: value, easing })),
      duration,
      composite,
    }),
  );
  const files: ExportFile[] = [
    {
      path: "attach-motion.js",
      language: "js",
      contents: `
${buttons.length ? 'import {activate} from "./behavior.js";' : ""}const slots=${JSON.stringify(list)};
const plans=${JSON.stringify(plan)};
const transform=["transform","translate","scale","rotate"];

export function attachMotion(elements){
 const seen=new Set();
 const nodes=new Map();
 for(const {name,properties} of slots){
  const el=elements && Object.hasOwn(elements,name) && elements[name];
  const fail=reason=>{throw Error(name+" · "+reason+". Pass a dedicated motion wrapper.");};
  if(!(el instanceof HTMLElement)||!el.isConnected)fail("missing connected element");
  if(seen.has(el))fail("duplicate element");
  const box=el.getBoundingClientRect();
  if(!(box.width>0&&box.height>0))fail("empty bounds");
  const css=getComputedStyle(el);
  const moves=properties.some(key=>key==="x"||key==="y");
  const fades=properties.includes("opacity");
  if(moves&&(css.display==="inline"||transform.some(key=>css[key]!=="none")))fail("transform occupied or inline");
  if(fades&&css.opacity!=="1")fail("opacity already styled");
  if(typeof el.getAnimations!=="function"||typeof KeyframeEffect==="undefined")fail("Web Animations API unavailable");
  for(const animation of el.getAnimations()){
   const frames=animation.effect?.getKeyframes?.()??[];
   if(frames.some(frame=>Object.keys(frame).some(key=>(moves&&transform.includes(key))||(fades&&key==="opacity"))))fail("competing animation");
  }
  nodes.set(name,el);
  seen.add(el);
 }
 const media=matchMedia("(prefers-reduced-motion: reduce)");
 const animations=plans.map(({target,frames,duration,composite})=>{
  if(!frames.every(frame=>CSS.supports("animation-timing-function",frame.easing)))throw Error(target+" · unsupported easing");
  if(composite==="add"&&!CSS.supports("translate","1px 1px"))throw Error(target+" · translate unavailable");
  const effect=new KeyframeEffect(nodes.get(target),frames,{duration,fill:"both",composite});
  if(composite==="add"&&effect.composite!=="add")throw Error(target+" · additive animation unavailable");
  return new Animation(effect,document.timeline);
 });
 function finish(){ if(media.matches)for(const animation of animations)animation.finish(); }
 let stopControls;
 function destroy(){
 stopControls?.();
  media.removeEventListener("change",finish);
  for(const animation of animations)animation.cancel();
 }
 try{
  ${buttons.length ? "stopControls=activate(name=>nodes.get(name));" : ""}
  media.addEventListener("change",finish);
  if(media.matches)finish();
  else for(const animation of animations)animation.play();
 }catch(error){destroy();throw error;}
 return {destroy};
}`,
    },
  ];
  if (buttons.length)
    files.push({ path: "behavior.js", language: "js", contents: behaviorSource(project) });
  const react = target === "react-css-waapi-ts";
  if (react) {
    const names = list.map((s) => JSON.stringify(s.name));
    files.push(
      {
        path: "attach-motion.d.ts",
        language: "ts",
        contents: `export type Slot=${names.join("|")};
 export declare function attachMotion(elements:Record<Slot,HTMLElement|null>):{destroy():void};`,
      },
      {
        path: "use-motion.ts",
        language: "ts",
        contents: `"use client";
 import {useLayoutEffect,useRef,type RefObject} from "react";
 import {attachMotion,type Slot} from "./attach-motion.js";
 export function useMotion(refs:Record<Slot,RefObject<HTMLElement|null>>){
 ${names.map((key, i) => "const ref" + i + "=refs[" + key + "];").join("\n")}
 const active=useRef<{nodes:(HTMLElement|null)[];destroy:()=>void}|null>(null);
 useLayoutEffect(()=>{
 const nodes=[${names.map((_, i) => "ref" + i + ".current").join(",")}];
 if(active.current&&nodes.every((n,i)=>active.current?.nodes[i]===n))return;
 active.current?.destroy();
 active.current=null;
 const controller=attachMotion({${names.map((key, i) => key + ":ref" + i + ".current").join(",")}});
 active.current={nodes,destroy:controller.destroy};
 });
 useLayoutEffect(()=>()=>{active.current?.destroy();active.current=null;},[]);
 }`,
      },
    );
  }
  return { files, slots: list, main: react ? "use-motion.ts" : "attach-motion.js" };
}
