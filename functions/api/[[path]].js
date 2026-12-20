const TYPES = new Set(['profile','education','project','certification','experience','skill','activity','writeup','gallery','gallery-category']);
const json = (data, status=200, headers={}) => new Response(JSON.stringify(data), {
  status, headers: {'content-type':'application/json; charset=utf-8', 'cache-control':'no-store', ...headers}
});
const now = () => new Date().toISOString();
const id = () => crypto.randomUUID();
const b64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const unb64 = (value) => Uint8Array.from(atob(value.replace(/-/g,'+').replace(/_/g,'/')), c=>c.charCodeAt(0));
const enc = new TextEncoder();
const hex = (bytes) => [...new Uint8Array(bytes)].map(x=>x.toString(16).padStart(2,'0')).join('');

async function db(env, table, {method='GET', query='', body, prefer}={}) {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.');
  const base=env.SUPABASE_URL.replace(/\/+$/,'');
  const headers={
    apikey:env.SUPABASE_SERVICE_ROLE_KEY,
    Authorization:`Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
    'Content-Type':'application/json'
  };
  if(prefer) headers.Prefer=prefer;
  const response=await fetch(`${base}/rest/v1/${table}${query ? `?${query}` : ''}`,{
    method,headers,body:body===undefined?undefined:JSON.stringify(body)
  });
  const text=await response.text();
  let result=null;
  try { result=text ? JSON.parse(text) : null; } catch { result=text; }
  if(!response.ok) {
    console.error('Supabase error:',response.status,result);
    throw new Error(`Supabase ${table} request failed (${response.status}): ${result?.message || result?.hint || 'Check Supabase table schema and API credentials.'}`);
  }
  return result;
}
async function passwordHash(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({name:'PBKDF2', salt, iterations:100000, hash:'SHA-256'}, key, 256);
  return `pbkdf2$100000$${b64(salt)}$${b64(bits)}`;
}
async function passwordVerify(password, stored) {
  try {
    const [scheme, rounds, saltText, hashText] = stored.split('$');
    if (scheme !== 'pbkdf2') return false;
    const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({name:'PBKDF2', salt:unb64(saltText), iterations:Number(rounds), hash:'SHA-256'}, key, 256);
    const a = enc.encode(b64(bits)), b = enc.encode(hashText);
    if (a.length !== b.length) return false;
    let diff=0; for(let i=0;i<a.length;i++) diff |= a[i]^b[i];
    return diff===0;
  } catch { return false; }
}
async function signToken(payload, secret) {
  const header = b64(enc.encode(JSON.stringify({alg:'HS256',typ:'JWT'})));
  const body = b64(enc.encode(JSON.stringify(payload)));
  const data = `${header}.${body}`;
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), {name:'HMAC',hash:'SHA-256'}, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(data));
  return `${data}.${b64(sig)}`;
}
async function verifyToken(token, secret) {
  try {
    const [h,p,s] = token.split('.');
    const key = await crypto.subtle.importKey('raw', enc.encode(secret), {name:'HMAC',hash:'SHA-256'}, false, ['verify']);
    const ok = await crypto.subtle.verify('HMAC', key, unb64(s), enc.encode(`${h}.${p}`));
    const payload = JSON.parse(new TextDecoder().decode(unb64(p)));
    if (!ok || payload.exp < Math.floor(Date.now()/1000) || payload.iss !== 'miyawa-portfolio') return null;
    return payload;
  } catch { return null; }
}
function cookie(request, name) {
  const value = request.headers.get('Cookie') || '';
  const part = value.split(';').map(x=>x.trim()).find(x=>x.startsWith(`${name}=`));
  return part ? decodeURIComponent(part.slice(name.length+1)) : '';
}
const sessionCookie = (token, maxAge=28800) =>
  `portfolio_session=${encodeURIComponent(token)}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${maxAge}`;

async function ensureAdmin(env) {
  if (!env.ADMIN_EMAIL || !env.ADMIN_PASSWORD) return;
  const rows=await db(env,'admins',{query:'select=id&limit=1'});
  if (!rows.length) {
    if (env.ADMIN_PASSWORD.length < 14) throw new Error('ADMIN_PASSWORD must be at least 14 characters.');
    await db(env,'admins',{method:'POST',prefer:'return=minimal',body:{
      id:id(),email:env.ADMIN_EMAIL.trim().toLowerCase(),
      password_hash:await passwordHash(env.ADMIN_PASSWORD),created_at:now(),updated_at:now()
    }});
  }
}
async function currentAdmin(request, env) {
  const token = cookie(request,'portfolio_session');
  if (!token || !env.JWT_SECRET || env.JWT_SECRET.length < 32) return null;
  const payload = await verifyToken(token, env.JWT_SECRET);
  if (!payload?.sub) return null;
  const rows=await db(env,'admins',{query:`select=id,email&id=eq.${encodeURIComponent(payload.sub)}&limit=1`});
  return rows[0] || null;
}
async function requireAdmin(request, env) { return await currentAdmin(request,env); }
function fromRow(row) {
  if (!row) return null;
  return {_id:row.id,type:row.type,title:row.title,summary:row.summary,body:row.body,
    data:row.data||{},status:row.status,publishedAt:row.published_at,createdAt:row.created_at,updatedAt:row.updated_at};
}
async function bodyJson(request) { try { return await request.json(); } catch { return null; } }
function validContent(input, partial=false) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return false;
  const allowed=['type','title','summary','body','data'];
  if (Object.keys(input).some(k=>!allowed.includes(k))) return false;
  if (!partial || 'type' in input) if (!TYPES.has(input.type)) return false;
  if (!partial || 'title' in input) if (typeof input.title!=='string' || !input.title.trim() || input.title.trim().length>140) return false;
  if ('summary' in input && (typeof input.summary!=='string' || input.summary.length>500)) return false;
  if ('body' in input && (typeof input.body!=='string' || input.body.length>1000000)) return false;
  if ('data' in input && (!input.data || typeof input.data!=='object' || Array.isArray(input.data))) return false;
  return true;
}
async function contentList(env, filters={}) {
  const params=new URLSearchParams({select:'*',order:'updated_at.desc,created_at.desc'});
  if(filters.status) params.set('status',`eq.${filters.status}`);
  if(filters.type) params.set('type',`eq.${filters.type}`);
  const rows=await db(env,'content',{query:params.toString()});
  return rows.map(fromRow);
}
async function oneContent(env, query) {
  const rows=await db(env,'content',{query:`select=*&${query}&limit=1`});
  return rows[0]||null;
}
async function signCloudinary(env) {
  if (!env.CLOUDINARY_CLOUD_NAME || !env.CLOUDINARY_API_KEY || !env.CLOUDINARY_API_SECRET)
    return json({message:'Media uploads are not configured. Add the Cloudinary secrets in Cloudflare.'},503);
  const timestamp=Math.floor(Date.now()/1000), folder='miyawa-kennedy-portfolio';
  const source=`folder=${folder}&timestamp=${timestamp}${env.CLOUDINARY_API_SECRET}`;
  const digest=await crypto.subtle.digest('SHA-1',enc.encode(source));
  return json({cloudName:env.CLOUDINARY_CLOUD_NAME,apiKey:env.CLOUDINARY_API_KEY,timestamp,folder,signature:hex(digest)});
}
async function handle(request, env) {
  const url=new URL(request.url), path=url.pathname, method=request.method;
  if (method==='OPTIONS') return new Response(null,{status:204,headers:{'access-control-allow-methods':'GET,POST,PUT,PATCH,DELETE,OPTIONS','access-control-allow-headers':'Content-Type'}});
  if (path==='/api/health' && method==='GET') return json({status:'ok',platform:'Cloudflare Pages Functions + Workers + Supabase PostgreSQL'});
  if (path==='/api/auth/login' && method==='POST') {
    await ensureAdmin(env);
    const input=await bodyJson(request);
    if (!input || typeof input.email!=='string' || typeof input.password!=='string') return json({message:'Enter a valid email and password.'},400);
    const rows=await db(env,'admins',{query:`select=id,email,password_hash&email=eq.${encodeURIComponent(input.email.trim().toLowerCase())}&limit=1`});
    const admin=rows[0];
    if (!admin || !(await passwordVerify(input.password,admin.password_hash))) return json({message:'Incorrect email or password.'},401);
    const token=await signToken({sub:admin.id,iss:'miyawa-portfolio',exp:Math.floor(Date.now()/1000)+28800},env.JWT_SECRET);
    return json({email:admin.email},200,{'set-cookie':sessionCookie(token)});
  }
  if (path==='/api/auth/logout' && method==='POST') return json({ok:true},200,{'set-cookie':sessionCookie('',0)});
  if (path==='/api/auth/me' && method==='GET') {
    const admin=await requireAdmin(request,env);
    return admin ? json({email:admin.email}) : json({message:'Authentication required.'},401);
  }
  if (path==='/api/public/content' && method==='GET') {
    const type=url.searchParams.get('type');
    return json(await contentList(env,{status:'published',...(type?{type}:{})}));
  }
  if (path.startsWith('/api/admin/')) {
    const admin=await requireAdmin(request,env);
    if (!admin) return json({message:'Please sign in again.'},401);
    if (path==='/api/admin/content' && method==='GET') return json(await contentList(env));
    if (path==='/api/admin/profile-settings' && method==='GET') {
      const row=await oneContent(env,"type=eq.profile&order=updated_at.desc");
      return json(fromRow(row));
    }
    if (path==='/api/admin/profile-settings' && method==='PUT') {
      const input=await bodyJson(request);
      if (!input || typeof input!=='object') return json({message:'Please check your profile and contact details.'},400);
      const fields=['headline','email','phone','location','linkedin','github','contactDescription'];
      const data={};
      for(const key of fields) {
        const value=input[key] ?? '';
        if(typeof value!=='string' || value.length>(key==='contactDescription'?500:key==='email'?254:key==='phone'?40:key==='location'?150:500))
          return json({message:'Please check your profile and contact details.'},400);
        if(['linkedin','github'].includes(key) && value && !/^https?:\/\/\S+$/i.test(value)) return json({message:'Enter valid social URLs.'},400);
        data[key]=value.trim();
      }
      const vis=input.visibility || {};
      data.visibility={};
      for(const key of ['email','phone','location','linkedin','github']) data.visibility[key]=typeof vis[key]==='boolean'?vis[key]:true;
      const old=await oneContent(env,'type=eq.profile&order=updated_at.desc');
      const merged={...(old?.data||{}),...data};
      const stamp=now();
      let row;
      if(old) {
        const rows=await db(env,'content',{method:'PATCH',query:`id=eq.${encodeURIComponent(old.id)}&select=*`,prefer:'return=representation',
          body:{data:merged,status:'published',published_at:old.published_at||stamp,updated_at:stamp}});
        row=rows[0];
      } else {
        const rows=await db(env,'content',{method:'POST',query:'select=*',prefer:'return=representation',
          body:{id:id(),type:'profile',title:'Miyawa Kennedy',summary:'',body:'',data:merged,status:'published',published_at:stamp,created_at:stamp,updated_at:stamp}});
        row=rows[0];
      }
      return json(fromRow(row));
    }
    if (path==='/api/admin/media/sign' && method==='POST') return await signCloudinary(env);
    if (path==='/api/admin/content' && method==='POST') {
      const input=await bodyJson(request);
      if(!validContent(input)) return json({message:'Check the required fields and try again.'},400);
      const stamp=now(), newId=id();
      const rows=await db(env,'content',{method:'POST',query:'select=*',prefer:'return=representation',
        body:{id:newId,type:input.type,title:input.title.trim(),summary:input.summary||'',body:input.body||'',data:input.data||{},status:'draft',published_at:null,created_at:stamp,updated_at:stamp}});
      return json(fromRow(rows[0]),201);
    }
    const match=path.match(/^\/api\/admin\/content\/([^/]+)(?:\/(publish|unpublish))?$/);
    if(match) {
      const itemId=decodeURIComponent(match[1]), action=match[2];
      const old=await oneContent(env,`id=eq.${encodeURIComponent(itemId)}`);
      if(!old) return json({message:'Content not found.'},404);
      if(action==='publish' && method==='POST') {
        const stamp=now();
        const rows=await db(env,'content',{method:'PATCH',query:`id=eq.${encodeURIComponent(itemId)}&select=*`,prefer:'return=representation',body:{status:'published',published_at:stamp,updated_at:stamp}});
        return json(fromRow(rows[0]));
      }
      if(action==='unpublish' && method==='POST') {
        const stamp=now();
        const rows=await db(env,'content',{method:'PATCH',query:`id=eq.${encodeURIComponent(itemId)}&select=*`,prefer:'return=representation',body:{status:'draft',published_at:null,updated_at:stamp}});
        return json(fromRow(rows[0]));
      }
      if(!action && method==='PATCH') {
        const input=await bodyJson(request);
        if(!validContent(input,true)) return json({message:'Invalid content.'},400);
        const next={type:input.type??old.type,title:input.title?.trim()??old.title,summary:input.summary??old.summary,body:input.body??old.body,data:input.data??old.data??{}};
        if(!TYPES.has(next.type)||!next.title||next.title.length>140||next.summary.length>500||next.body.length>1000000) return json({message:'Invalid content.'},400);
        const stamp=now();
        const rows=await db(env,'content',{method:'PATCH',query:`id=eq.${encodeURIComponent(itemId)}&select=*`,prefer:'return=representation',
          body:{type:next.type,title:next.title,summary:next.summary,body:next.body,data:next.data,updated_at:stamp}});
        return json(fromRow(rows[0]));
      }
      if(!action && method==='DELETE') {
        await db(env,'content',{method:'DELETE',query:`id=eq.${encodeURIComponent(itemId)}`});
        return json({ok:true});
      }
    }
  }
  return json({message:'Not found.'},404);
}
export async function onRequest(context) {
  try {
    if (!context.env.JWT_SECRET || context.env.JWT_SECRET.length<32) return json({message:'Set a JWT_SECRET of at least 32 characters in Pages environment variables.'},500);
    return await handle(context.request,context.env);
  } catch(error) {
    console.error('Pages Function error:',error);
    return json({message:error.message||'Something went wrong. Check the Pages Function logs.'},500);
  }
}
