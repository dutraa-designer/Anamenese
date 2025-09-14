// Simple Consent App — no dependencies
(function(){
  const $ = sel => document.querySelector(sel);
  const $$ = sel => Array.from(document.querySelectorAll(sel));

  const DB_KEY = "daga:anamnese:v1";

  const state = {
    paciente: { nombre:"", edad:"", dni:"", fecha:todayISO(), celular:"", email:"" },
    observaciones:"",
    tratamientosActivos:true,
    lineas: [{region:"", volumen:"", plan:""}],
    consentimiento: { botox:false, ah:false, plla:false, acepto:false },
    firmas: { pro:null, pac:null },
    firmantes: { proNombre:"Dra. Fernanda Daga", proMatricula:"", pacNombre:"", pacParentesco:"" }
  };

  function todayISO(){ return new Date().toISOString().slice(0,10); }

  function loadAll(){
    try { const raw = localStorage.getItem(DB_KEY); return raw? JSON.parse(raw): []; }
    catch(e){ return []; }
  }
  function saveAll(arr){ localStorage.setItem(DB_KEY, JSON.stringify(arr)); }

  // UI refs
  const viewForm = $("#view-form");
  const viewDash = $("#view-dashboard");
  $("#tab-form").onclick = ()=>{ showForm(); };
  $("#tab-dashboard").onclick = ()=>{ showDash(); };

  function showForm(){ viewForm.classList.remove("hidden"); viewDash.classList.add("hidden"); $("#tab-form").classList.add("secondary"); $("#tab-dashboard").classList.remove("secondary"); renderAll(); }
  function showDash(){ viewDash.classList.remove("hidden"); viewForm.classList.add("hidden"); $("#tab-dashboard").classList.add("secondary"); $("#tab-form").classList.remove("secondary"); renderDashboard(); jfBind(); }
  showForm();

  // Form fields bindings
  function bindInputs(){
    $("#p-nombre").value = state.paciente.nombre;
    $("#p-edad").value = state.paciente.edad;
    $("#p-dni").value = state.paciente.dni;
    $("#p-fecha").value = state.paciente.fecha;
    $("#p-celular").value = state.paciente.celular;
    $("#p-email").value = state.paciente.email;
    $("#obs").value = state.observaciones;
    $("#chk-plan").checked = state.tratamientosActivos;
    $("#cons-botox").checked = state.consentimiento.botox;
    $("#cons-ah").checked = state.consentimiento.ah;
    $("#cons-plla").checked = state.consentimiento.plla;
    $("#cons-acepto").checked = state.consentimiento.acepto;
    $("#pro-nombre").value = state.firmantes.proNombre;
    $("#pro-matricula").value = state.firmantes.proMatricula;
    $("#pac-nombre").value = state.firmantes.pacNombre;
    $("#pac-parentesco").value = state.firmantes.pacParentesco;
  }

  function fromInputs(){
    state.paciente.nombre = $("#p-nombre").value.trim();
    state.paciente.edad = $("#p-edad").value.trim();
    state.paciente.dni = $("#p-dni").value.trim();
    state.paciente.fecha = $("#p-fecha").value;
    state.paciente.celular = $("#p-celular").value.trim();
    state.paciente.email = $("#p-email").value.trim();
    state.observaciones = $("#obs").value;
    state.tratamientosActivos = $("#chk-plan").checked;
    state.consentimiento.botox = $("#cons-botox").checked;
    state.consentimiento.ah = $("#cons-ah").checked;
    state.consentimiento.plla = $("#cons-plla").checked;
    state.consentimiento.acepto = $("#cons-acepto").checked;
    state.firmantes.proNombre = $("#pro-nombre").value;
    state.firmantes.proMatricula = $("#pro-matricula").value;
    state.firmantes.pacNombre = $("#pac-nombre").value;
    state.firmantes.pacParentesco = $("#pac-parentesco").value;
  }

  // Table rows
  const rowsTbody = $("#tbl-rows");
  function renderRows(){
    rowsTbody.innerHTML = "";
    state.lineas.forEach((l,i)=>{
      const tr = document.createElement("tr");
      tr.innerHTML = `<td><input type="text" data-i="${i}" data-k="region" value="${escapeHtml(l.region)}" /></td>
                      <td><input type="text" data-i="${i}" data-k="volumen" value="${escapeHtml(l.volumen)}" /></td>
                      <td><input type="text" data-i="${i}" data-k="plan" value="${escapeHtml(l.plan)}" /></td>`;
      rowsTbody.appendChild(tr);
    });
  }
  rowsTbody.addEventListener("input", e=>{
    const t = e.target;
    if (t && t.dataset && t.dataset.k){
      const i = Number(t.dataset.i), k = t.dataset.k;
      state.lineas[i][k] = t.value;
      validate();
    }
  });
  $("#add-row").onclick = ()=>{ state.lineas.push({region:"", volumen:"", plan:""}); renderRows(); };
  $("#remove-row").onclick = ()=>{ if (state.lineas.length>1) { state.lineas.pop(); renderRows(); } };

  // Toggle plan
  $("#chk-plan").onchange = ()=>{
    fromInputs();
    $("#plan-wrapper").style.display = $("#chk-plan").checked ? "block" : "none";
  };

  // Consent toggles show/hide blocks
  $("#cons-botox").onchange = ()=>{ fromInputs(); $("#block-botox").style.display = $("#cons-botox").checked? "block":"none"; validate(); };
  $("#cons-ah").onchange = ()=>{ fromInputs(); $("#block-ah").style.display = $("#cons-ah").checked? "block":"none"; validate(); };
  $("#cons-plla").onchange = ()=>{ fromInputs(); $("#block-plla").style.display = $("#cons-plla").checked? "block":"none"; validate(); };
  $("#cons-acepto").onchange = ()=>{ fromInputs(); validate(); };

  // Signatures
  function makeSigner(canvasId, saveBtnId, clearBtnId, saveTo){
    const canvas = $(canvasId);
    // adjust resolution
    function fitCanvas(){ const r = window.devicePixelRatio || 1; canvas.width = canvas.clientWidth * r; canvas.height = canvas.clientHeight * r; ctx.scale(r,r); redraw(); }
    const ctx = canvas.getContext("2d");
    ctx.lineWidth = 2; ctx.lineCap = "round"; ctx.strokeStyle = "#111";
    let drawing = false; let last = null; let points = [];

    function redraw(){
      ctx.clearRect(0,0,canvas.width, canvas.height);
      ctx.save(); ctx.scale(window.devicePixelRatio||1, window.devicePixelRatio||1); ctx.restore();
      ctx.beginPath();
      for (let i=0;i<points.length;i++){
        const p = points[i];
        if (p.move) ctx.moveTo(p.x,p.y); else ctx.lineTo(p.x,p.y);
      }
      ctx.stroke();
    }
    function pos(ev){
      const rect = canvas.getBoundingClientRect();
      const x = (ev.touches? ev.touches[0].clientX: ev.clientX) - rect.left;
      const y = (ev.touches? ev.touches[0].clientY: ev.clientY) - rect.top;
      return {x,y};
    }
    canvas.addEventListener("pointerdown", e=>{ drawing=true; const p=pos(e); points.push({x:p.x,y:p.y, move:true}); last=p; redraw(); });
    canvas.addEventListener("pointermove", e=>{ if(!drawing) return; const p=pos(e); points.push({x:p.x,y:p.y, move:false}); redraw(); });
    window.addEventListener("pointerup", ()=>{ drawing=false; });

    window.addEventListener("resize", fitCanvas);
    setTimeout(fitCanvas, 50);

    $(saveBtnId).onclick = ()=>{
      const dataUrl = canvas.toDataURL("image/png");
      state.firmas[saveTo] = dataUrl;
      validate();
      alert("Firma guardada.");
    };
    $(clearBtnId).onclick = ()=>{ points=[]; redraw(); state.firmas[saveTo]=null; validate(); };
  }

  makeSigner("#sig-pro", "#sig-pro-save", "#sig-pro-clear", "pro");
  makeSigner("#sig-pac", "#sig-pac-save", "#sig-pac-clear", "pac");

  // Tabs inside consent card
  $$(".tabbtn").forEach(btn=>{
    btn.onclick = ()=>{
      $$(".tabbtn").forEach(b=>b.classList.remove("active"));
      btn.classList.add("active");
      const id = btn.dataset.tab;
      $$(".tabcontent").forEach(c => c.classList.add("hidden"));
      $("#"+id).classList.remove("hidden");
      if (id==="t-resumen") renderResume();
    };
  });

  // Buttons
  $("#btn-clear").onclick = ()=>{
    if (!confirm("¿Limpiar todos los campos?")) return;
    Object.assign(state, {
      paciente: { nombre:"", edad:"", dni:"", fecha:todayISO(), celular:"", email:"" },
      observaciones:"", tratamientosActivos:true, lineas:[{region:"",volumen:"",plan:""}],
      consentimiento:{botox:false, ah:false, plla:false, acepto:false},
      firmas:{pro:null, pac:null},
      firmantes:{ proNombre:"Dra. Fernanda Daga", proMatricula:"", pacNombre:"", pacParentesco:"" }
    });
    renderAll();
  };

  $("#btn-export").onclick = ()=>{
    fromInputs();
    const payload = { ...state, timestamp:new Date().toISOString(), userAgent:navigator.userAgent };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {type:"application/json"});
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
    a.download = `consent_${state.paciente.dni || "sdni"}_${Date.now()}.json`; a.click();
  };

  $("#btn-print").onclick = ()=>{ window.print(); };
  $("#btn-jotform").onclick = ()=>{ sendToJotform(); };

  $("#btn-save-local").onclick = ()=>{
    fromInputs();
    const records = loadAll();
    const rec = { id:`${state.paciente.dni||"s/dni"}-${Date.now()}`, ...state, timestamp:new Date().toISOString(), userAgent:navigator.userAgent };
    records.unshift(rec); saveAll(records);
    alert("Formulario guardado en este dispositivo.");
    renderDashboard();
  };

  // Resume
  function renderResume(){
    fromInputs();
    const el = $("#resume-block");
    const selected = [
      state.consentimiento.botox && "Toxina Botulínica",
      state.consentimiento.ah && "Ácido Hialurónico",
      state.consentimiento.plla && "Ácido Poli-L-Láctico"
    ].filter(Boolean);

    let lineas = "";
    if (state.tratamientosActivos){
      lineas = `<table><thead><tr><th>Región tratada</th><th>Volumen</th><th>Plan</th></tr></thead><tbody>${
        state.lineas.map(l=>`<tr><td>${escapeHtml(l.region||"—")}</td><td>${escapeHtml(l.volumen||"—")}</td><td>${escapeHtml(l.plan||"—")}</td></tr>`).join("")
      }</tbody></table>`;
    }

    el.innerHTML = `
      <div class="row" style="gap:12px">
        <div class="card">
          <div class="grid-6">
            <div><div class="muted">Paciente</div><div><b>${escapeHtml(state.paciente.nombre||"—")}</b></div></div>
            <div><div class="muted">DNI</div><div>${escapeHtml(state.paciente.dni||"—")}</div></div>
            <div><div class="muted">Edad</div><div>${escapeHtml(state.paciente.edad||"—")}</div></div>
            <div><div class="muted">Celular</div><div>${escapeHtml(state.paciente.celular||"—")}</div></div>
            <div><div class="muted">Email</div><div>${escapeHtml(state.paciente.email||"—")}</div></div>
            <div><div class="muted">Fecha</div><div>${escapeHtml(state.paciente.fecha||"—")}</div></div>
          </div>
        </div>
        <div class="card">
          <div class="muted">Términos seleccionados</div>
          <div>${selected.length? "<ul><li>"+selected.join("</li><li>")+"</li></ul>":"—"}</div>
        </div>
        ${state.tratamientosActivos? `<div class="card">${lineas}</div>`: ""}
        ${state.observaciones? `<div class="card"><div class="muted">Observaciones</div><div>${escapeHtml(state.observaciones)}</div></div>`: ""}
        <div class="card">
          <div class="grid-6">
            <div><div class="muted">Firma — Profesional</div>${state.firmas.pro? `<img src="${state.firmas.pro}" style="max-width:100%;border:1px solid #ddd;border-radius:8px" />`:"(no registrada)"}</div>
            <div><div class="muted">Profesional</div>${escapeHtml(state.firmantes.proNombre||"—")} ${state.firmantes.proMatricula? "· Matrícula "+escapeHtml(state.firmantes.proMatricula):""}</div>
            <div><div class="muted">Firma — Paciente/Responsable</div>${state.firmas.pac? `<img src="${state.firmas.pac}" style="max-width:100%;border:1px solid #ddd;border-radius:8px" />`:"(no registrada)"}</div>
            <div><div class="muted">Paciente/Responsable</div>${escapeHtml(state.firmantes.pacNombre||"—")} ${state.firmantes.pacParentesco? "· "+escapeHtml(state.firmantes.pacParentesco):""}</div>
          </div>
          <div class="muted" style="margin-top:6px;font-size:.8rem">*Para respaldo legal, conserve el PDF con fecha/hora y el JSON exportado.</div>
        </div>
      </div>
    `;
  }

  // Validate to enable print
  function validate(){
    fromInputs();
    const ok = Boolean(state.paciente.nombre && state.paciente.fecha && state.paciente.dni && state.consentimiento.acepto && state.firmas.pro && state.firmas.pac);
    $("#btn-print").disabled = !ok;
    $("#btn-jotform").disabled = !(ok && jfReady());
  }

  // Dashboard
  function renderDashboard(){
    const qn = $("#q-nombre").value.toLowerCase().trim();
    const qdni = $("#q-dni").value.trim();
    const qt = $("#q-trat").value.toLowerCase().trim();
    const rows = $("#db-rows");
    const all = loadAll();
    const filtered = all.filter(r=>(!qn || (r.paciente?.nombre||"").toLowerCase().includes(qn)) && (!qdni || (r.paciente?.dni||"").includes(qdni)) && (!qt || JSON.stringify(r.lineas).toLowerCase().includes(qt)));
    rows.innerHTML = "";
    filtered.forEach(r=>{
      const tr = document.createElement("tr");
      const trat = (r.lineas||[]).map(x=>x.region).filter(Boolean).join(", ");
      tr.innerHTML = `<td>${escapeHtml(r.paciente?.fecha||"—")}</td><td>${escapeHtml(r.paciente?.nombre||"—")}</td><td>${escapeHtml(r.paciente?.dni||"—")}</td><td>${escapeHtml(r.paciente?.celular||"—")}</td><td>${escapeHtml(trat)}</td>
      <td>
        <button class="btn secondary" data-open="${r.id}">Abrir</button>
        <button class="btn ghost" data-exp="${r.id}">Exportar</button>
      </td>`;
      rows.appendChild(tr);
    });
    rows.onclick = (e)=>{
      const t = e.target;
      if (t.dataset.open){
        const rec = loadAll().find(x=>x.id===t.dataset.open);
        if(rec){ Object.assign(state, rec); showForm(); renderAll(); window.scrollTo({top:0, behavior:"smooth"}); }
      } else if (t.dataset.exp){
        const rec = loadAll().find(x=>x.id===t.dataset.exp);
        if(rec){ const blob = new Blob([JSON.stringify(rec,null,2)], {type:"application/json"}); const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download=`consent_${rec.paciente?.dni||"sdni"}.json`; a.click(); }
      }
    };
  }
  $("#q-nombre").oninput = renderDashboard;
  $("#q-dni").oninput = renderDashboard;
  $("#q-trat").oninput = renderDashboard;

  // Render functions
  function renderAll(){
    bindInputs();
    renderRows();
    $("#plan-wrapper").style.display = state.tratamientosActivos ? "block":"none";
    $("#block-botox").style.display = state.consentimiento.botox? "block":"none";
    $("#block-ah").style.display = state.consentimiento.ah? "block":"none";
    $("#block-plla").style.display = state.consentimiento.plla? "block":"none";
    validate();
  }

  // Helper
  function escapeHtml(s){ return String(s).replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',\"'\":'&#39;'}[m])); }

  
  // -------- JOTFORM INTEGRATION --------
  const JF_KEY = "daga:jotform:cfg:v1";
  function jfLoad(){
    try { const raw = localStorage.getItem(JF_KEY); return raw? JSON.parse(raw): {}; } catch(e){ return {}; }
  }
  function jfSave(cfg){ localStorage.setItem(JF_KEY, JSON.stringify(cfg)); }

  // Bind config UI
  function jfBind(){
    const c = jfLoad();
    $("#jf-key").value = c.key || "";
    $("#jf-form").value = c.form || "";
    $("#jf-fld-nombre").value = c.f_nombre || "";
    $("#jf-fld-dni").value = c.f_dni || "";
    $("#jf-fld-email").value = c.f_email || "";
    $("#jf-fld-celular").value = c.f_celular || "";
    $("#jf-fld-fecha").value = c.f_fecha || "";
    $("#jf-fld-obs").value = c.f_obs || "";
    $("#jf-fld-terms").value = c.f_terms || "";
    $("#jf-fld-fpro").value = c.f_fpro || "";
    $("#jf-fld-fpac").value = c.f_fpac || "";
    $("#jf-fld-trat").value = c.f_trat || "";
  }
  function jfReadInputs(){
    return {
      key: $("#jf-key").value.trim(),
      form: $("#jf-form").value.trim(),
      f_nombre: $("#jf-fld-nombre").value.trim(),
      f_dni: $("#jf-fld-dni").value.trim(),
      f_email: $("#jf-fld-email").value.trim(),
      f_celular: $("#jf-fld-celular").value.trim(),
      f_fecha: $("#jf-fld-fecha").value.trim(),
      f_obs: $("#jf-fld-obs").value.trim(),
      f_terms: $("#jf-fld-terms").value.trim(),
      f_fpro: $("#jf-fld-fpro").value.trim(),
      f_fpac: $("#jf-fld-fpac").value.trim(),
      f_trat: $("#jf-fld-trat").value.trim(),
    };
  }
  $("#jf-save").onclick = ()=>{ const cfg = jfReadInputs(); jfSave(cfg); alert("Configuración guardada."); validate(); };
  function jfReady(){ const c = jfLoad(); return Boolean(c.key && c.form); }

  async function sendToJotform(){
    fromInputs();
    const cfg = jfLoad();
    if (!cfg.key || !cfg.form){ alert("Configure API Key y Form ID en el Dashboard."); return; }
    // Build payload: Jotform createSubmission expects submission[fieldId]=value (x-www-form-urlencoded)
    const selected = [
      state.consentimiento.botox && "Toxina Botulínica",
      state.consentimiento.ah && "Ácido Hialurónico",
      state.consentimiento.plla && "Ácido Poli-L-Láctico"
    ].filter(Boolean).join(", ");
    const tratTable = state.lineas.map(l=>`${l.region||''} | ${l.volumen||''} | ${l.plan||''}`).join("\\n");

    const pairs = [];
    function add(id, val){ if(id){ pairs.push(`submission[${encodeURIComponent(id)}]=${encodeURIComponent(val)}`); } }
    add(cfg.f_nombre, state.paciente.nombre);
    add(cfg.f_dni, state.paciente.dni);
    add(cfg.f_email, state.paciente.email);
    add(cfg.f_celular, state.paciente.celular);
    add(cfg.f_fecha, state.paciente.fecha);
    add(cfg.f_obs, state.observaciones || "");
    add(cfg.f_terms, selected || "");
    add(cfg.f_fpro, state.firmas.pro ? `[base64 png]\\n${state.firmas.pro}` : "");
    add(cfg.f_fpac, state.firmas.pac ? `[base64 png]\\n${state.firmas.pac}` : "");
    add(cfg.f_trat, tratTable);

    const body = pairs.join("&");
    const url = `https://api.jotform.com/form/${encodeURIComponent(cfg.form)}/submissions?apiKey=${encodeURIComponent(cfg.key)}`;

    try{
      const resp = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
        body
      });
      const data = await resp.json();
      if (resp.ok && data?.responseCode==200){
        alert("Enviado a Jotform correctamente. ID: " + (data?.content?.submissionID || ""));
      } else {
        console.error("Jotform error", data);
        alert("Error al enviar a Jotform. Revise los IDs de campos y permisos del API Key.");
      }
    } catch(err){
      console.error(err);
      alert("No se pudo conectar con Jotform.");
    }
  }

  // PWA
  if ('serviceWorker' in navigator){
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(()=>{}));
  }
  // Set manifest dynamically (already linked)
  // Init date
  $("#p-fecha").value = state.paciente.fecha;

  // Resume on tab click initially
  renderAll();
})();