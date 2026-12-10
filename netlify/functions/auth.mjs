import {getStore} from "@netlify/blobs";import crypto from "crypto";import {json,sign} from "../lib/util.mjs";
const hash=(p,s)=>crypto.scryptSync(p,s,32).toString("hex");
export default async req=>{
 if(req.method!=="POST")return json({error:"POST only"},405);
 const b=await req.json().catch(()=>({})),{mode,name,email,password}=b;
 if(mode==="google"){
  const g=await(await fetch("https://oauth2.googleapis.com/tokeninfo?id_token="+encodeURIComponent(b.credential||""))).json();
  if(!process.env.GOOGLE_CLIENT_ID||g.aud!==process.env.GOOGLE_CLIENT_ID||g.email_verified!=="true")return json({error:"Google sign-in failed"},401);
  const ge=g.email.toLowerCase(),gs=getStore("users");let gu=await gs.get(ge,{type:"json"});
  if(!gu){gu={name:g.name||ge.split("@")[0]};await gs.setJSON(ge,gu)}
  return json({token:await sign(ge,1),name:gu.name})}
 const e=String(email||"").trim().toLowerCase();
 if(!/^\S+@\S+\.\S+$/.test(e)||String(password||"").length<6)return json({error:"Enter a valid email and a password of 6+ characters"},400);
 const st=getStore("users"),u=await st.get(e,{type:"json"});
 if(mode==="signup"){
  if(u)return json({error:"Account already exists. Please login."},409);
  const salt=crypto.randomBytes(16).toString("hex"),n=String(name||"").trim()||e.split("@")[0];
  await st.setJSON(e,{name:n,salt,h:hash(password,salt)});return json({token:await sign(e),name:n})}
 if(!u||!u.salt||hash(password,u.salt)!==u.h)return json({error:"Wrong email or password"},401);
 return json({token:await sign(e),name:u.name})};
export const config={path:"/api/auth"};
