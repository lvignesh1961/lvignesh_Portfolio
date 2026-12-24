// <try-a-shift></try-a-shift> shows a preview image and loads the 3D game only when someone presses play.
const base=new URL('.',import.meta.url).href;
customElements.define('try-a-shift',class extends HTMLElement{
  connectedCallback(){
    if(this.shadowRoot)return;
    const r=this.attachShadow({mode:'open'});
    r.innerHTML=`<style>
      :host{display:block}
      .box{position:relative;width:100%;aspect-ratio:16/10;border-radius:var(--shift-radius,16px);overflow:hidden;background:#e6ddcf}
      img,iframe,button{position:absolute;inset:0;width:100%;height:100%;border:0}
      img{object-fit:cover}
      button{background:none;cursor:pointer;display:grid;place-items:center;padding:16px}
      button span{background:#d93a24;color:#fff;font:600 18px/1.2 system-ui,sans-serif;padding:16px 26px;border-radius:14px;box-shadow:0 8px 26px rgba(0,0,0,.28)}
      button:hover span{background:#bf2e1a}
      button:focus-visible{outline:3px solid #2563d9;outline-offset:-5px;border-radius:inherit}
      a{display:inline-block;margin-top:10px;font:500 15px/1.4 system-ui,sans-serif;color:inherit}
      @media(max-width:700px){.box{aspect-ratio:auto;height:min(82vh,720px);height:min(82svh,720px)}img{object-position:16% 50%}}
    </style>
    <div class="box"><img src="${base}poster.webp" alt="Volunteers handing a food hamper to a family across a table in a food bank" loading="lazy"><button type="button"><span>Play the 2-minute shift</span></button></div>
    <a href="${base}index.html">Open it full page</a>`;
    r.querySelector('button').onclick=()=>{
      const f=document.createElement('iframe');f.title='Try a Shift, a playable volunteer shift';f.src=base+'index.html';
      r.querySelector('.box').replaceChildren(f);f.focus();
    };
  }
});
