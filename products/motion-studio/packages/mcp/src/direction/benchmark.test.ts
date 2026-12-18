import {it,expect} from "vitest"
import {writeFile} from "node:fs/promises"
import {cases} from "../../../fixtures/src/direction/cases"
import {review} from "@motion-studio/exporters/direction"
import {launch} from "@motion-studio/core/direction"
import {ProjectSchema} from "@motion-studio/core"
it("compares eight briefs to a fixed minimal entrance without fabricating visual evidence",async()=>{
 const rows=[]
 for(const {kind,source,brief,blocked} of cases){
 const start=performance.now()
 const baseline=await review(source,{...brief,style:"minimal",maxVariants:1,maxRevisions:0},0)
 const result=await review(source,brief,0)
 expect(result.ok,kind).toBe(!blocked)
 rows.push({kind,ms:Math.round(performance.now()-start),manualFixes:null,humanReview:null,baseline:baseline.ok?baseline.candidates[0]?.score:baseline.issues,result:result.ok?{choice:result.recommendation,reason:result.reason,attempts:result.candidates.map(c=>c.history)}:result.issues})
 }
 const source=ProjectSchema.parse({schemaVersion:11,project:{name:"Launch",width:1440,height:900},elements:[],timelines:[]})
 const result=await review(source,launch,0)
 if(!result.ok)throw Error("Launch failed")
 if(process.env.DIRECTION_REPORT)await writeFile(process.env.DIRECTION_REPORT,JSON.stringify({coverage:"Sampled geometry and web source generation only",rows,launch:{...result,candidates:result.candidates.map(({project:_project,...card})=>card)}},null,2)+"\n")
},30000)
