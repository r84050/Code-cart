import {getStore} from "@netlify/blobs";import crypto from "crypto";import fs from "fs";import path from "path";
// AUTH_SECRET env var is used when set. Until then, a random fallback secret is generated once and kept in Netlify Blobs.
let _sec;
const SEC=()=>_sec||(_sec=(async()=>{if(process.env.AUTH_SECRET)return process.env.AUTH_SECRET;
 const st=getStore("config");let v=await st.get("auth-secret");
 if(!v){v=crypto.randomBytes(32).toString("hex");await st.set("auth-secret",v,{onlyIfNew:true}).catch(()=>{});v=(await st.get("auth-secret"))||v}
 return v})().catch(e=>{_sec=null;throw e}));
const mac=async b=>crypto.createHmac("sha256",await SEC()).update(b).digest("base64url");
export const rd=f=>{for(const b of [process.cwd(),process.env.LAMBDA_TASK_ROOT||"."]){try{return fs.readFileSync(path.join(b,f))}catch{}}};
export const products=()=>JSON.parse(rd("products.json"));
export const json=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{"Content-Type":"application/json"}});
export const sign=async(email,g=0)=>{const b=Buffer.from(JSON.stringify({email,g,exp:Date.now()+7*864e5})).toString("base64url");return b+"."+await mac(b)};
const parse=async req=>{const [b,s]=(req.headers.get("authorization")||"").slice(7).split(".");if(!b||!s)return null;const ok=await mac(b);
 if(s.length!==ok.length||!crypto.timingSafeEqual(Buffer.from(s),Buffer.from(ok)))return null;
 const d=JSON.parse(Buffer.from(b,"base64url"));return d.exp>Date.now()?d:null};
export const who=async req=>(await parse(req))?.email||null;
export const admin=async req=>{const d=await parse(req);return !!d&&d.email===(process.env.ADMIN_EMAIL||"").trim().toLowerCase()&&(!!d.g||!process.env.GOOGLE_CLIENT_ID)};
export const getProducts=async()=>products();
