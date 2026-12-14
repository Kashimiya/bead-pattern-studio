(() => {
  "use strict";
  const data = window.BEAD_CATALOG;
  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, label) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (label !== undefined) n.textContent = label;
    return n;
  };
  if (!Array.isArray(data)) {
    $("grid").textContent = "未找到作品目录。请把作品库完整解压后再打开首页。";
    return;
  }
  const themes = new Map([
    ["小动物", ["#faeddb", "#c5a77c64"]], ["想成为怪兽", ["#dfefe7", "#87ac9a65"]],
    ["Kobaryo 换装", ["#ece8f7", "#b4a1cf65"]], ["双人钥匙扣", ["#e6edf6", "#9aaac16b"]],
    ["邪剑", ["#f5e6e2", "#c9a29a66"]], ["音乐人头像", ["#f7e7ef", "#c39daf63"]],
    ["音乐插件", ["#f5ecd4", "#bcad7a69"]]
  ]);
  const byId = new Map(data.map(r => [r.id, r]));
  const hasHistory = data.some(r => !r.current);
  if (!hasHistory) document.querySelector(".tabs").hidden = true;
  const seriesList = [...new Set(data.map(r => r.series))].sort((a,b) => a.localeCompare(b,"zh-CN"));
  const sizes = [...new Set(data.map(r => r.n))].sort((a,b) => a - b);
  const number = new Intl.NumberFormat("zh-CN");
  const normalize = s => String(s || "").normalize("NFKC").toLowerCase().replace(/[×＊*]/g,"x").replace(/[\s\p{P}]/gu,"");
  const keywords = new Map(data.map(r => {
    const label = [r.title,r.series,...r.tags,r.id,r.n+"x"+r.n,r.n+"格",r.qty+"粒",r.colors.length+"色","v"+r.version,"第"+r.version+"版"];
    const hay = label.join(" ").toLowerCase();
    if (hay.includes("kobaryo")) label.push("koba","kobayro");
    if (hay.includes("doroc")) label.push("doro");
    if (r.id.startsWith("miku-kaiju-") && !r.id.includes("monster")) label.push("初音未来","miku","Hatsune Miku");
    if (r.id.startsWith("joe-fight")) label.push("JoeFight","DJ Myosuke");
    if (r.id.startsWith("sausage-fattener")) label.push("大香肠","Dada Life","Sausage Fattener","饱和器");
    return [r.id, normalize(label.join(" "))];
  }));
  function option(select, value, text) {
    const item = el("option", "", text);
    item.value = value;
    select.append(item);
  }
  seriesList.forEach(s => option($("series"),s,s));
  sizes.forEach(n => option($("size"),String(n),n+"×"+n+" 格"));
  const getInitial = () => {
    const params = new URLSearchParams(location.hash.slice(1));
    const requested = byId.get(params.get("art"));
    return {
      scope: hasHistory && (params.get("scope") === "history" || (!params.has("scope") && requested && !requested.current)) ? "history" : "current",
      q: params.get("q") || "",
      series: seriesList.includes(params.get("series")) ? params.get("series") : "",
      size: sizes.includes(Number(params.get("size"))) ? params.get("size") : "",
      sort: ["name","beads","colors"].includes(params.get("sort")) ? params.get("sort") : "recent",
      art: requested ? requested.id : ""
    };
  };
  let state = getInitial();
  let dialogInHistory = false;
  function save(push = false) {
    const params = new URLSearchParams();
    if (state.scope !== "current") params.set("scope",state.scope);
    for (const k of ["q","series","size","art"]) if (state[k]) params.set(k,state[k]);
    if (state.sort !== "recent") params.set("sort",state.sort);
    const url = new URL(location.href);
    url.hash = params.toString();
    if (url.href !== location.href) history[push ? "pushState" : "replaceState"](null,"",url.href);
  }
  function applyTheme(n, r) {
    const [bg,dots] = themes.get(r.series) || ["#e9eee5","#a3b49b66"];
    n.style.setProperty("--tile",bg);
    n.style.setProperty("--dot",dots);
  }
  function sprite(r, lazy = true) {
    const img = el("img","pixel");
    img.width = r.width; img.height = r.height;
    img.loading = lazy ? "lazy" : "eager";
    img.alt = r.title+"拼豆成品";
    img.src = r.thumb;
    return img;
  }
  function downloadLink(anchor,r) {
    anchor.href = r.chart;
    anchor.dataset.downloadId = r.id;
    const filename = r.title.replace(/[<>:"/\\|?*\u0000-\u001f]/g,"").trim();
    anchor.download = filename+"-"+r.n+"x"+r.n+"-v"+r.version+".png";
    anchor.setAttribute("aria-label","下载"+r.title+" "+r.n+"×"+r.n+" 高清图纸");
  }
  // An HTTP(S) download uses the PNG directly. For a double-clicked local
  // page, make a same-origin Blob from the selected chart's exact PNG bytes.
  const localFiles = new Map();
  function localPNG(r) {
    if (localFiles.has(r.id)) return localFiles.get(r.id);
    const loading = new Promise((resolve,reject) => {
      const source = document.createElement("script");
      source.src = r.offline;
      source.onload = () => {
        try {
          if (!source.beadPNG) throw new Error("没有图纸数据");
          const bytes = Uint8Array.from(atob(source.beadPNG), c => c.charCodeAt(0));
          const url = URL.createObjectURL(new Blob([bytes], {type:"image/png"}));
          setTimeout(() => { localFiles.delete(r.id); URL.revokeObjectURL(url); }, 90000);
          resolve(url);
        } catch (error) { reject(error); }
        finally { source.beadPNG = ""; source.remove(); }
      };
      source.onerror = () => { source.remove(); reject(new Error("没有找到离线图纸")); };
      document.head.append(source);
    }).catch(error => { localFiles.delete(r.id); throw error; });
    localFiles.set(r.id,loading);
    return loading;
  }
  if (location.protocol === "file:") {
    document.addEventListener("click", async event => {
      const anchor = event.target.closest("a[data-download-id]");
      if (!anchor) return;
      event.preventDefault();
      const r = byId.get(anchor.dataset.downloadId);
      if (!r || anchor.getAttribute("aria-busy") === "true") return;
      anchor.setAttribute("aria-busy","true");
      const name = anchor.download;
      try {
        const href = await localPNG(r), link = document.createElement("a");
        link.href = href; link.download = name;
        document.body.append(link); link.click(); link.remove();
      } catch {
        if (state.art !== r.id) openArt(r.id);
        $("download-error").hidden = false;
        $("original").focus();
      } finally { anchor.removeAttribute("aria-busy"); }
    });
  }
  function statusLabel(r) {
    if (r.published && r.feedback === "unreviewed") return "已发布";
    if (r.feedback === "example") return "工坊示例";
    if (r.feedback === "saved") return r.current ? "已暂存" : "曾暂存的版本";
    if (r.current) return r.feedback === "accepted" ? "已确认" : "待确认";
    if (r.feedback === "not-selected") return "未选用";
    return r.feedback === "accepted" ? "曾确认的版本" : "历史版本";
  }
  function openArt(id) {
    if (!byId.has(id)) return;
    state.art=id; dialogInHistory=true; save(true); showArt();
  }
  function closeArt() {
    if (!state.art) return;
    if (dialogInHistory) {
      dialogInHistory=false; history.back();
    } else {
      state.art=""; save(); showArt();
    }
  }
  function showArt() {
    const modal=$("detail"), r=byId.get(state.art);
    if (!r) { if (modal.open) modal.close(); return; }
    $("detail-title").textContent=r.title;
    $("detail-series").textContent=r.series;
    $("detail-state").textContent=[statusLabel(r),"第 "+r.version+" 版",r.date].filter(Boolean).join("　·　");
    const art=$("detail-art");
    art.replaceChildren(sprite(r,false)); applyTheme(art,r);
    const numbers=$("detail-numbers"); numbers.replaceChildren();
    for (const [label,value] of [["格数",r.n+"×"+r.n],["MARD 色数",r.colors.length],["用豆总数",number.format(r.qty)+" 粒"]]) {
      const pair=el("div"); pair.append(el("dt","",label),el("dd","",value)); numbers.append(pair);
    }
    const list=$("materials"); list.replaceChildren();
    for (const [code,hex,qty] of r.colors) {
      const swatch=el("i"); swatch.style.setProperty("--swatch",hex); swatch.setAttribute("aria-hidden","true");
      const li=el("li"); li.append(swatch,el("span","",code),el("span","quantity",number.format(qty)+" 粒")); list.append(li);
    }
    downloadLink($("download"),r); $("original").href=r.chart; $("download-error").hidden=true;
    const prior = r.current && r.feedback === "unreviewed" && byId.get(r.approved_fallback);
    const priorLink = $("prior-download");
    priorLink.hidden = !prior || prior.feedback !== "accepted";
    if (!priorLink.hidden) {
      downloadLink(priorLink,prior);
      priorLink.textContent = "下载已确认的第 "+prior.version+" 版";
      priorLink.setAttribute("aria-label",priorLink.textContent+" · "+prior.title+" "+prior.n+"×"+prior.n);
    }
    if (!modal.open) modal.showModal();
  }
  function card(r) {
    const article=el("article","card");
    const art=el("button","art-button"); art.type="button"; art.setAttribute("aria-label","查看"+r.title+"详情");
    applyTheme(art,r); art.append(sprite(r)); art.addEventListener("click",()=>openArt(r.id));
    if (r.current && r.feedback !== "accepted" && !r.published) art.append(el("span","status",statusLabel(r)));
    const content=el("div","card-content");
    const series=el("span","eyebrow",r.series+(r.current ? "" : "　·　V"+r.version));
    const header=el("h3"), title=el("button","card-title",r.title); title.type="button"; title.addEventListener("click",()=>openArt(r.id)); header.append(title);
    const meta=el("p","meta",r.n+"×"+r.n+" · "+r.colors.length+"\u00a0色 · "+number.format(r.qty)+"\u00a0粒");
    const footer=el("div","card-footer"), colors=el("div","swatches"); colors.setAttribute("aria-hidden","true");
    for (const [,hex] of r.colors.slice(0,5)) { const dot=el("i"); dot.style.setProperty("--swatch",hex); colors.append(dot); }
    const link=el("a","download","下载图纸"); downloadLink(link,r);
    footer.append(colors,link); content.append(series,header,meta,footer); article.append(art,content);
    return article;
  }
  const recent = (a,b) => (b.date || "").localeCompare(a.date || "") || (Number(b.feedback === "accepted")-Number(a.feedback === "accepted")) || b.order-a.order;
  function render() {
    const isCurrent=state.scope === "current";
    const tokens = state.q.trim().split(/\s+/).map(normalize).filter(Boolean);
    const matches = data.filter(r=>(!state.series || r.series===state.series) && (!state.size || String(r.n)===state.size) && tokens.every(t=>keywords.get(r.id).includes(t)));
    const items = matches.filter(r=>r.current===isCurrent).sort((a,b)=>{
      if (state.sort==="beads") return a.qty-b.qty || recent(a,b);
      if (state.sort==="colors") return a.colors.length-b.colors.length || recent(a,b);
      if (state.sort==="name") return a.title.localeCompare(b.title,"zh-CN",{numeric:true}) || b.version-a.version;
      return recent(a,b);
    });
    $("current-tab").setAttribute("aria-pressed",String(isCurrent)); $("history-tab").setAttribute("aria-pressed",String(!isCurrent));
    $("result-title").textContent = isCurrent ? (state.series || "全部作品") : "历史版本";
    $("result-count").textContent = items.length + (isCurrent ? " 款" : " 张");
    $("grid").replaceChildren(...items.map(card));
    $("empty").hidden=items.length>0;
    const other=matches.filter(r=>r.current!==isCurrent).length, switchButton=$("empty-scope");
    switchButton.hidden=!other;
    switchButton.textContent=(isCurrent ? "查看匹配的历史版本" : "查看匹配的当前作品")+"（"+other+"）";
    $("reset").hidden=!(state.q || state.series || state.size || state.sort!=="recent");
  }
  function restore() {
    state=getInitial(); syncControls(); render(); showArt();
  }
  function syncControls() {
    $("query").value=state.q; $("series").value=state.series; $("size").value=state.size; $("sort").value=state.sort;
  }
  function scope(value) {
    if (state.scope===value) return;
    state.scope=value; state.art=""; save(true); render(); showArt();
  }
  function reset() { Object.assign(state,{q:"",series:"",size:"",sort:"recent"}); syncControls(); save(); render(); }
  $("query").addEventListener("input",e=>{state.q=e.target.value; save(); render();});
  $("search-form").addEventListener("submit",e=>{e.preventDefault(); $("works").focus();});
  for (const k of ["series","size","sort"]) $(k).addEventListener("change",e=>{state[k]=e.target.value; save(); render();});
  $("current-tab").addEventListener("click",()=>scope("current"));
  $("history-tab").addEventListener("click",()=>scope("history"));
  $("empty-scope").addEventListener("click",()=>scope(state.scope==="current"?"history":"current"));
  $("reset").addEventListener("click",reset); $("empty-reset").addEventListener("click",reset);
  $("close").addEventListener("click",closeArt);
  $("detail").addEventListener("cancel",e=>{e.preventDefault();closeArt();});
  $("detail").addEventListener("click",e=>{if(e.target===$("detail")) closeArt();});
  window.addEventListener("popstate",restore);
  window.addEventListener("hashchange",restore);
  document.addEventListener("keydown",e=>{
    if (e.key==="/" && !e.ctrlKey && !e.altKey && !e.metaKey && !$("detail").open && !["INPUT","TEXTAREA","SELECT"].includes(document.activeElement.tagName)) {
      e.preventDefault(); $("query").focus();
    }
  });
  const featured=$("featured"), current=data.filter(r=>r.current);
  const groups = new Set(current.map(r=>r.series));
  $("collection-stats").textContent=current.length+" 款作品　·　"+groups.size+" 个系列　·　MARD 221 色板";
  for (const role of ["play","fail","clear"]) {
    const prefix="djmax-thinking-"+role+"-front-40-v";
    const r=data.filter(item=>item.id.startsWith(prefix) && item.feedback==="accepted")
                .sort((a,b)=>b.version-a.version)[0];
    if (!r) continue;
    const b=el("button","feature-button"); b.type="button"; b.title=r.title; b.setAttribute("aria-label","查看"+r.title);
    b.append(sprite(r,false)); b.addEventListener("click",()=>openArt(r.id)); featured.append(b);
  }
  featured.hidden = !featured.childElementCount;
  syncControls(); render(); showArt();
})();
