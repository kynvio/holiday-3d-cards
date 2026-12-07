export function el<K extends keyof HTMLElementTagNameMap>(tag:K, cls='', text='') {
  const node=document.createElement(tag);
  node.className=cls;
  node.textContent=text;
  return node;
}

const symbols = {
  back:'M13 5l-7 7 7 7m-7-7h14',
  sound:'M4 10h4l5-4v12l-5-4H4zm12-1q3 3 0 6m2-9q6 6 0 12',
  silent:'M4 10h4l5-4v12l-5-4H4zm12-1 5 6m0-6-5 6',
  pen:'m5 18 1-5L16 3l4 4-10 10-5 1zm8-12 4 4M4 21h16',
  more:'M4 7h16M4 12h16M4 17h16', close:'m6 6 12 12m0-12L6 18',
  gift:'M3 9h18v4H3zm2 4v8h14v-8m-7-4v12m0-12C4 10 4 2 8 3q3 0 4 6 2-6 5-6c4 0 3 7-5 6z',
  passport:'M6 3h12a1 1 0 0 1 1 1v16H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm1 0v17m3-10a3 3 0 1 0 6 0a3 3 0 1 0-6 0zm1 6h4',
  camera:'M3 7h4l2-3h6l2 3h4v13H3zm5 6a4 4 0 1 0 8 0a4 4 0 1 0-8 0z',
  sliders:'M3 6h5m4 0h9M3 12h10m4 0h4M3 18h2m4 0h12M8 4v4m5 2v4m-7 2v4',
  lamp:'M7 13h10L14 5h-4l-3 8zm5 0v6m-4 1h8',
};
export function button(label:string, run:()=>void, symbol?:keyof typeof symbols, iconOnly=false) {
  const b=el('button');b.type='button';b.title=label;b.setAttribute('aria-label',label);
  if(symbol){
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');
    svg.setAttribute('stroke-width','1.6');svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-linejoin','round');svg.setAttribute('aria-hidden','true');
    const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',symbols[symbol]);svg.append(path);b.append(svg);
  }
  if(!iconOnly)b.append(document.createTextNode(label));
  b.onclick=run;
  return b;
}
export function externalLink(label:string,href:string,onClick:()=>void){
  const link=el('a','hud-cta',label);
  link.href=href;link.target='_blank';link.rel='noopener';link.onclick=onClick;
  return link;
}
export function choice(label:string,active:boolean,select:()=>void){
  const control=button(label,select);
  control.setAttribute('aria-pressed',String(active));
  return control;
}

/** Leave a selectable value in browsers that deny clipboard access. */
export async function copyText(text:string,status:HTMLElement,label:string,success:string,onSuccess:()=>void) {
  if(navigator.clipboard){
    try{
      await navigator.clipboard.writeText(text);
      status.textContent=success;onSuccess();return;
    }catch(error){
      if(!(error instanceof DOMException && ['NotAllowedError','SecurityError'].includes(error.name)))throw error;
    }
  }
  const selected=el('textarea','hud-copy-value');selected.readOnly=true;selected.value=text;
  selected.setAttribute('aria-label',label);status.replaceChildren(selected);selected.select();
}
