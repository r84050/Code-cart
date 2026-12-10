import {getStore} from "@netlify/blobs";import crypto from "crypto";import {json,who,getProducts} from "../lib/util.mjs";
export default async req=>{
 const email=await who(req);if(!email)return json({error:"Please login"},401);
 const b=await req.json().catch(()=>({})),KID=process.env.RAZORPAY_KEY_ID,KS=process.env.RAZORPAY_KEY_SECRET;
 const A="Basic "+Buffer.from(KID+":"+KS).toString("base64");
 const PAY_READY=!!(KID&&KS);
 if(!PAY_READY&&(b.action==="create"||b.action==="verify"))return json({error:"Online payments are not set up yet. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to enable checkout."},503);
 if(b.action==="create"){
  const items=(await getProducts()).filter(p=>(b.ids||[]).includes(p.id)&&p.price>0);
  if(!items.length)return json({error:"Cart is empty"},400);
  const amount=items.reduce((a,p)=>a+p.price*100,0);
  const r=await fetch("https://api.razorpay.com/v1/orders",{method:"POST",headers:{"Content-Type":"application/json",Authorization:A},body:JSON.stringify({amount,currency:"INR",notes:{email,ids:items.map(p=>p.id).join(",")}})});
  const o=await r.json();if(!r.ok)return json({error:o.error?.description||"Razorpay error"},502);
  return json({id:o.id,amount,key:KID})}
 if(b.action==="claim"){
  const f=(await getProducts()).filter(p=>(b.ids||[]).includes(p.id)&&!p.price);
  if(f.length)await getStore("orders").setJSON(email+"/free-"+Date.now(),{ids:f.map(p=>p.id),payment:"free",amount:0,at:new Date().toISOString()});
  return json({ok:true})}
 if(b.action==="verify"){
  const exp=crypto.createHmac("sha256",KS).update(b.razorpay_order_id+"|"+b.razorpay_payment_id).digest("hex");
  if(exp!==b.razorpay_signature)return json({error:"Payment verification failed"},400);
  const o=await(await fetch("https://api.razorpay.com/v1/orders/"+b.razorpay_order_id,{headers:{Authorization:A}})).json();
  if(o.notes?.email!==email)return json({error:"Order does not match your account"},403);
  await getStore("orders").setJSON(email+"/"+o.id,{ids:o.notes.ids.split(","),payment:b.razorpay_payment_id,amount:o.amount,at:new Date().toISOString()});
  return json({ok:true})}
 return json({error:"Bad request"},400)};
export const config={path:"/api/checkout"};
