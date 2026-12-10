import {getStore} from "@netlify/blobs";import {json,who,getProducts,rd} from "../lib/util.mjs";
export default async req=>{
 const email=await who(req);if(!email)return json({error:"Please login"},401);
 const st=getStore("orders"),{blobs}=await st.list({prefix:email+"/"}),own=new Set(),all=await getProducts(),ord=[];
 for(const x of blobs){const o=await st.get(x.key,{type:"json"});if(!o)continue;o.ids.forEach(i=>own.add(i));
  ord.push({id:x.key.split("/")[1],at:o.at,amount:o.amount,payment:o.payment,titles:o.ids.map(i=>all.find(p=>p.id===i)?.title||i)})}
 const mine=all.filter(p=>own.has(p.id)),id=new URL(req.url).searchParams.get("id");
 if(!id){const u=await getStore("users").get(email,{type:"json"});
  return json({user:{name:u?.name||"",email},items:mine.map(({id,title})=>({id,title})),orders:ord.sort((a,b)=>a.at<b.at?1:-1)})}
 const p=mine.find(x=>x.id===id),f=p&&rd("files/"+p.file);
 if(!f)return json({error:"Not available or file missing"},404);
 return new Response(f,{headers:{"Content-Type":"application/zip","Content-Disposition":`attachment; filename="${p.file}"`}})};
export const config={path:"/api/download"};
