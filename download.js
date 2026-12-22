self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
  if(event.request.method!=='POST'||event.request.url!==new URL('save-mp4',self.registration.scope).href)return;
  event.respondWith(streamFile(event));
});
async function streamFile(event){
  try{
    const form=await event.request.formData();
    const url=new URL(form.get('media')),file=form.get('file');
    if(url.protocol!=='https:'||url.port||url.username||url.password||
       !/(^|\.)(tiktokcdn(-us|-eu)?\.com|tiktokv\.(com|us)|tiktok\.com|byteoversea\.com|ibytedtos\.com|tikwm\.com)$/.test(url.hostname)||
       !/^TikTok-[a-zA-Z0-9_-]{1,64}\.mp4$/.test(file))throw Error();
    const source=await fetch(url,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:event.request.signal});
    if(source.status!==200||!source.body||! /^(video\/mp4|application\/octet-stream)(;|$)/i.test(source.headers.get('content-type')))throw Error();
    const headers=new Headers({'Content-Disposition':'attachment; filename="'+file+'"','Content-Type':'video/mp4','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
    const size=source.headers.get('content-length');
    if(size&&/^\d+$/.test(size))headers.set('Content-Length',size);
    return new Response(source.body,{headers});
  }catch{
    const client=event.clientId&&await self.clients.get(event.clientId);
    if(client)client.postMessage('manual-save');
    return new Response(null,{status:204});
  }
}
