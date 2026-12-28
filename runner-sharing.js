/* Owner controls for one saved activity or the current profile photo. No bulk acceptance. */
(() => {
  'use strict';
  const version='2026-12-28';
  const terms='You keep ownership. You confirm you can share this content and allow Cadra to store, resize and display it to your audience wherever Cadra is available.';
  const origin='https://yljlzafmerojiipwbvhq.supabase.co';
  function el(tag,text,cls) {
    const n=document.createElement(tag);
    if (text!=null) n.textContent=text;
    if (cls) n.className=cls;
    return n;
  }
  function button(name,fn,primary=false) {
    const b=el('button',name,primary?'rs-btn rs-primary':'rs-btn');
    b.type='button'; b.onclick=fn; return b;
  }
  function permission(message) {
    const label=el('label',null,'rs-check'), check=el('input');
    check.type='checkbox';check.required=true;
    label.append(check,el('span',message+' '+terms));
    return {label,check};
  }
  async function read(req) {
    const {data,error}=await req;
    if(error)throw error;
    return data;
  }
  async function verify(s) {
    const who=await read(s.client.auth.getUser());
    if(who?.user?.id!==s.user.id || !(s.active||s.live)())throw Error('closed');
  }
  async function signed(s,raw,race=null) {
    const u=new URL(raw);
    const target=u.origin===origin && u.pathname.match(/^\/storage\/v1\/object\/public\/(avatars|race-photos|activity-photos)\/(.+)$/);
    if(!target)throw Error('untrusted media');
    const [,bucket,name]=target, path=decodeURIComponent(name);
    if (path.split('/').some(part=>!part || part==='.'|| part==='..') ||
        (race ? (bucket==='avatars'||!path.startsWith(s.user.id+'/'+race)) :
         (bucket!=='avatars'||path!==s.user.id+'/avatar.jpg')))throw Error('wrong media');
    const result=await read(s.client.storage.from(bucket).createSignedUrl(path,120));
    if(!result?.signedUrl || new URL(result.signedUrl).origin!==origin)throw Error('missing media');
    return result.signedUrl;
  }
  function controls(s,race=null) {
    const host=el('section',null,'rs-card');
    const id=race?.id||null, key={p_owner:s.user.id,p_race_id:id};
    const heading=el('h3',race?'Community post':'Profile photo');
    const status=el('p','Checking visibility…','rs-note');status.setAttribute('role','status');
    const ui=el('div',null,'rs-body');
    host.append(heading,status,ui);
    let generation=0, pending=false;
    const active=seq=>s.active() && seq===generation && host.isConnected;
    function unavailable(seq) {
      if(!active(seq))return;
      status.textContent='Visibility couldn’t be verified. Check again before sharing.';
      ui.replaceChildren(button('Check again',load));
    }
    async function load() {
      const seq=++generation;
      ui.replaceChildren(); status.textContent='Checking visibility…';
      try {
        await verify(s);
        if(!active(seq))return;
        const state=await read(s.client.rpc('studio_sharing',key));
        if(!active(seq))return;
        if(!state||state.owner!==s.user.id||state.race!==id||typeof state.shared!=='boolean'||
            typeof state.followers!=='boolean'||typeof state.ghost!=='boolean'||!state.revision)throw Error('bad state');
        const audience=state.followers?'Approved followers':'Signed-in Cadra runners, including non-followers';
        status.textContent=state.shared ?
          (state.ghost?'Hidden by Ghost Mode. Make private to keep it hidden when Ghost Mode ends.':audience) :
          (race?'Private run. Results and rankings still count.':'Private photo. Only you can see it.');
        if(!state.shared && state.ghost) {ui.append(el('p','Sharing is unavailable in Ghost Mode.'));return;}
        const action=state.shared?'Make private':race?'Post to Community':'Show profile photo';
        ui.append(button(state.shared?action:'Review sharing',review));
        async function review() {
          if(!active(seq) || pending)return;
          const panel=el('div',null,'rs-confirm');
          const cancel=button('Cancel',load);
          const row=el('div',null,'rs-buttons');
          let consent;
          const submit=button(action,async()=>{
            if(pending||!active(seq)||!panel.isConnected||(!state.shared&&!consent.check.checked))return;
            pending=true;cancel.disabled=submit.disabled=true;
            if(consent)consent.check.disabled=true;
            status.textContent='Saving…';
            try {
              await verify(s);
              if(!active(seq)||!panel.isConnected)return;
              const result=await read(s.client.rpc('studio_set_sharing',{...key,p_version:version,
                p_shared:!state.shared,p_review:state.shared?null:state}));
              if(result!==!state.shared)throw Error('unverified');
              if(active(seq))await load();
            }catch{unavailable(seq);}
            finally{pending=false;}
          },true);
          submit.disabled=!state.shared;
          row.append(cancel,submit);
          ui.replaceChildren(panel);
          if(state.shared){
            panel.append(el('p',race?'Hide this post and its discussion. Your saved run and race result stay in your history.':
              'Remove your photo from profiles, posts and results. Your copy stays on your account.'),row);
            cancel.focus();return;
          }
          panel.append(el('strong',audience));
          const note=el('p','Checking the current files…');
          panel.append(note,row);
          try {
            const files=el('div',null,'rs-files');
            let urls;
            if(race) {
              const item=await read(s.client.from('races').select('id,user_id,title,description,photo_urls')
                .eq('id',id).eq('user_id',s.user.id).maybeSingle());
              if(!item||item.user_id!==s.user.id||item.id!==id || item.title!==race.title ||
                 item.description!==race.description)throw Error('changed');
              urls=item.photo_urls??[];
              if(!Array.isArray(urls)||state.media?.length!==urls.length||state.media.some(v=>!v))throw Error('files changed');
              note.textContent='Run stats, saved notes and any route, including the start and finish.'+
                 (urls.length?' Includes '+urls.length+(urls.length===1?' attachment.':' attachments.'):' No attachments.')+' Files that finish uploading later can appear here too.';
            }else{
              urls=[state.photo];
              note.textContent='Your photo can appear on profiles, race results and posts. Your run privacy stays separate.';
            }
            for(const raw of urls) {
              if(!active(seq)||!panel.isConnected)return;
              const src=await signed(s,raw,id);
              if(!active(seq)||!panel.isConnected)return;
              const video=/\.(mp4|mov|m4v|webm)$/i.test(new URL(raw).pathname);
              const item=el(video?'video':'img');
              item.referrerPolicy='no-referrer';
              if(video){item.controls=true;item.playsInline=true;item.preload='metadata';}
              else item.alt=race?'Run attachment '+(files.children.length+1):'Current profile photo';
              const ready=new Promise((ok,fail)=>{
                const timer=setTimeout(()=>fail(Error('preview timed out')),12000);
                item.addEventListener(video?'loadedmetadata':'load',()=>{clearTimeout(timer);ok();},{once:true});
                item.addEventListener('error',()=>{clearTimeout(timer);fail(Error('preview failed'));},{once:true});
              });
              item.src=src;files.append(item);
              await ready;
            }
            if(!active(seq)||!panel.isConnected||!row.isConnected)return;
            if(files.children.length)panel.insertBefore(files,row);
            consent=permission('I agree to share '+(race?'this run.':'this photo.'));
            consent.check.onchange=()=>{submit.disabled=pending||!consent.check.checked;};
            panel.insertBefore(consent.label,row);
            consent.check.focus({preventScroll:true});
          }catch{if(active(seq)&&panel.isConnected)panel.replaceChildren(el('p','The item may have changed. Reopen it before sharing.'),cancel);}
        }
      }catch{unavailable(seq);}
    }
    queueMicrotask(load);
    return host;
  }
  function comment(s) {
    const {label,check}=permission('My reply will be visible to people who can see this post.');
    return {label,async authorize(){
      if(!check.checked||!label.isConnected)return false;
      await verify(s);
      if(!check.checked||!label.isConnected)return false;
      const accepted=await read(s.client.rpc('accept_content_terms',{p_version:version}));
      await verify(s);
      return accepted===true && check.checked && label.isConnected;
    }};
  }
  window.CadraSharing=Object.freeze({controls,signed,comment});
})();
