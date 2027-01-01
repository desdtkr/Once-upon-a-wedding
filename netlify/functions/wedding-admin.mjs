import {createHmac, timingSafeEqual, randomBytes} from 'node:crypto';
export const config={path:'/admin'};
const headers={'Cache-Control':'no-store','Content-Type':'text/html; charset=utf-8','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'same-origin','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'"};
const eq=(a,b)=>{const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y)};
const sign=(s,p)=>createHmac('sha256',p).update('wedding-admin:'+s).digest('hex');
const page=(body,status=200,extra={})=>new Response('<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>Behind the Fairytale</title><style>body{background:#140e1a;color:#eee0fa;font:18px Georgia,serif;margin:0;padding:24px}main{max-width:520px;margin:auto;border:4px double #a895b9;border-radius:12px;padding:24px;text-align:center;background:#211529}img{width:150px}input,button{box-sizing:border-box;width:100%;padding:14px;margin:12px 0;font:inherit;border-radius:6px}button{background:#65427e;color:white;border:1px solid #c6aed9}a{color:#e4c5ff}small{color:#c8b6d6}</style></head><body><main><img src="/7033575F-032F-4FE4-957C-4C2F6F4872B9.png" alt="Wedding storybook"><h1>Behind the Fairytale</h1>'+body+'</main></body></html>',{status,headers:{...headers,...extra}});
const login=(msg='',status=200)=>page('<p>Private wedding planning</p><p>'+msg+'</p><form method="post" action="/admin"><label for="password">Shared password</label><input id="password" name="password" type="password" required autocomplete="current-password" maxlength="512"><button>Unlock our fairytale</button></form>',status);
export default async function(req){
const p=process.env.WEDDING_ADMIN_PASSWORD;
if(!p)return page('<p>Private access is not configured.</p>',503);
const cookie='__Host-wedding_session';
const raw=(req.headers.get('cookie')||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(cookie+'='))?.slice(cookie.length+1)||'';
const [exp,nonce,mac]=raw.split('.');
const valid=!!(exp&&nonce&&mac&&Number(exp)>Date.now()&&eq(mac,sign(exp+'.'+nonce,p)));
if(req.method==='POST'){
const origin=req.headers.get('origin');
const site='https://afairytaleinthemaking.netlify.app';
if(origin!==site && !( (!origin||origin==='null') && req.headers.get('sec-fetch-site')==='same-origin'))return page('<p>Invalid request. Open the private portal directly in Safari and try again.</p>',403);
let form;try{form=await req.formData()}catch{return login('Invalid request.',400)}
if(form.get('logout')==='1')return new Response(null,{status:303,headers:{Location:'/admin','Set-Cookie':cookie+'=; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=0','Cache-Control':'no-store'}});
const attempt=form.get('password');if(typeof attempt!=='string'||attempt.length>512||!eq(sign(attempt,p),sign(p,p)))return login('Incorrect password.',401);
const s=(Date.now()+3600000)+'.'+randomBytes(24).toString('hex');
return new Response(null,{status:303,headers:{Location:'/admin','Set-Cookie':cookie+'='+s+'.'+sign(s,p)+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=3600','Cache-Control':'no-store'}});
}
if(req.method!=='GET')return page('<p>Method not allowed.</p>',405);
if(!valid)return login();
return page('<p>Welcome, wedding planning team.</p><p>Private login is active. Live RSVP, photo and guest book integrations are not connected to this portal yet.</p><form method="post" action="/admin"><button name="logout" value="1">Lock portal</button></form>');
}