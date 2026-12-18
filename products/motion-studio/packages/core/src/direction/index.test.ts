import {it,expect} from "vitest"
import {ProjectSchema} from "../schema"
import {projectDuration} from "../sample"
import {planDirection,launch,scenes,styles} from "./index"
const source=ProjectSchema.parse({schemaVersion:11,project:{name:"Launch",width:1440,height:900},elements:[],timelines:[]})
it("keeps the twelve second launch editable and never edits the input",()=>{
 expect(scenes(launch).map(s=>s.end)).toEqual([1500,5000,9500,12000])
 for(const style of Object.keys(styles) as (keyof typeof styles)[])for(const variant of ["rise","slide"] as const){
 const result=planDirection(source,{op:"directMotion",brief:{...launch,style},variant,fits:[]})
 if(!result.ok)throw Error(JSON.stringify(result.issues))
 expect(projectDuration(result.project)).toBe(12000)
 expect(result.project.timelines[0]?.tracks).toHaveLength(8)
 }
 expect(source.elements).toHaveLength(0)
})
