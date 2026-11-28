let activeModalSave=null;
const $=id=>document.getElementById(id);
function todayISO(){const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;}
function escapeHTML(value=""){return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function initials(name=""){return name.split(/\s+/).filter(Boolean).slice(0,2).map(x=>x[0]).join("").toUpperCase();}
function formatDate(value){if(!value)return "—";return new Date(value+"T00:00:00").toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"});}
function formatTime(value){if(!value)return "—";const [h,m]=value.split(":").map(Number);return new Date(2000,0,1,h,m).toLocaleTimeString("en-IN",{hour:"numeric",minute:"2-digit"});}
function statusPill(status,date){let label=status==="Cancelled"?"Cancelled":date<todayISO()?"Completed":status==="Completed"?"Completed":"Upcoming";let cls=label==="Completed"?"status-completed":label==="Cancelled"?"status-cancelled":"status-upcoming";return `<span class="status-pill ${cls}">${label}</span>`;}
function emptyState(icon,title,message){return `<div class="empty-state"><span>${icon}</span><b>${title}</b><p>${message}</p></div>`;}
function toast(message,error=false){const el=document.createElement("div");el.className="toast"+(error?" error":"");el.textContent=message;$("toastRegion").append(el);setTimeout(()=>el.remove(),3200);}
function navigate(page){document.querySelectorAll(".page").forEach(p=>p.classList.toggle("active",p.id===`page-${page}`));document.querySelectorAll(".nav-link").forEach(b=>b.classList.toggle("active",b.dataset.page===page));$("breadcrumbCurrent").textContent=page[0].toUpperCase()+page.slice(1);$("sidebar").classList.remove("open");}
function openModal(config){
  activeModalSave=config.onSave;$("modalTitle").textContent=config.title;$("modalEyebrow").textContent=config.eyebrow||"RECORD";
  $("modalFields").innerHTML=config.fields.map(f=>{
    const value=escapeHTML(f.value??"");let control="";
    if(f.type==="select"){const opts=(f.options||[]).map(o=>typeof o==="string"?{value:o,label:o}:o);control=`<select name="${f.name}" ${f.required?"required":""}>${opts.map(o=>`<option value="${escapeHTML(o.value)}" ${String(o.value)===String(f.value??opts[0]?.value)?"selected":""}>${escapeHTML(o.label)}</option>`).join("")}</select>`;}
    else if(f.type==="textarea")control=`<textarea name="${f.name}" rows="3" placeholder="${escapeHTML(f.placeholder||"")}" ${f.required?"required":""}>${value}</textarea>`;
    else control=`<input name="${f.name}" type="${f.type||"text"}" value="${value}" placeholder="${escapeHTML(f.placeholder||"")}" ${f.required?"required":""} ${f.min!==undefined?`min="${f.min}"`:""} ${f.max!==undefined?`max="${f.max}"`:""} ${f.type==="date"&&f.min?`min="${f.min}"`:""}>`;
    return `<div class="field ${f.full?"full":""}"><label>${escapeHTML(f.label)}${f.required?' <span style="color:#d46e68">*</span>':""}</label>${control}</div>`;
  }).join("");
  $("modalBackdrop").classList.add("open");$("modalBackdrop").setAttribute("aria-hidden","false");
  setTimeout(()=>$("modalFields").querySelector("input,select,textarea")?.focus(),50);
}
function closeModal(){$("modalBackdrop").classList.remove("open");$("modalBackdrop").setAttribute("aria-hidden","true");$("recordForm").reset();activeModalSave=null;}
function refreshAll(){Patients.render();Doctors.render();Appointments.render();renderDashboard();renderReports();}
function renderDashboard(){
  const patients=Store.all("patients"),doctors=Store.all("doctors"),apps=Store.all("appointments"),today=todayISO();
  $("statPatients").textContent=patients.length;$("statDoctors").textContent=doctors.filter(d=>d.availability==="Available").length;$("statAppointments").textContent=apps.length;$("statToday").textContent=apps.filter(a=>a.date===today&&a.status!=="Cancelled").length;
  const next=apps.filter(a=>a.date>=today&&a.status!=="Cancelled").sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)).slice(0,5);
  $("dashboardAppointments").innerHTML=next.length?`<table class="data-table"><thead><tr><th>PATIENT</th><th>DOCTOR</th><th>DATE</th><th>STATUS</th></tr></thead><tbody>${next.map(a=>{const p=Store.find("patients",a.patientId),d=Store.find("doctors",a.doctorId);return `<tr><td><div class="person-cell"><span class="person-dot">${initials(p?.name||"?")}</span><span><b>${escapeHTML(p?.name||"Unknown")}</b><small>${a.id}</small></span></div></td><td>${escapeHTML(d?.name||"Unknown")}</td><td>${formatDate(a.date)}</td><td>${statusPill(a.status,a.date)}</td></tr>`}).join("")}</tbody></table>`:emptyState("▣","No upcoming appointments","New bookings will appear here.");
}
function renderReports(){
  const apps=Store.all("appointments"),today=todayISO();
  $("reportPatients").textContent=Store.all("patients").length;$("reportDoctors").textContent=Store.all("doctors").length;$("reportUpcoming").textContent=apps.filter(a=>a.date>=today&&a.status!=="Cancelled").length;$("reportPast").textContent=apps.filter(a=>a.date<today||a.status==="Completed").length;
  const counts={};apps.filter(a=>a.status!=="Cancelled").forEach(a=>{const key=a.date.slice(0,7);counts[key]=(counts[key]||0)+1;});
  const months=Object.keys(counts).sort().slice(-6);const max=Math.max(1,...months.map(m=>counts[m]));
  $("reportBars").innerHTML=months.length?months.map(m=>`<div class="bar-item"><b>${counts[m]}</b><div class="bar-track"><div class="bar-fill" style="height:${counts[m]/max*100}%"></div></div><small>${new Date(m+"-01T00:00:00").toLocaleDateString("en-IN",{month:"short",year:"2-digit"})}</small></div>`).join(""):emptyState("▤","No report data","Appointment statistics will appear here.");
}
function exportBackup(){const blob=new Blob([JSON.stringify(Store.exportData(),null,2)],{type:"application/json"});downloadBlob(blob,`carepoint-backup-${todayISO()}.json`);toast("Backup exported.");}
function downloadBlob(blob,name){const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;a.click();URL.revokeObjectURL(url);}
function exportCSV(){
  const rows=[["Appointment ID","Patient","Doctor","Date","Time","Reason","Status"],...Store.all("appointments").map(a=>[a.id,Store.find("patients",a.patientId)?.name||"",Store.find("doctors",a.doctorId)?.name||"",a.date,a.time,a.reason,a.status])];
  const csv=rows.map(r=>r.map(v=>`"${String(v??"").replace(/"/g,'""')}"`).join(",")).join("\n");downloadBlob(new Blob([csv],{type:"text/csv"}),`carepoint-report-${todayISO()}.csv`);toast("CSV report exported.");
}
function importBackup(file){
  const reader=new FileReader();reader.onload=()=>{try{const data=JSON.parse(reader.result);if(!confirm("Importing a backup will replace the current browser records. Continue?"))return;Store.replace(data);refreshAll();toast("Backup imported successfully.");}catch(e){toast(e.message||"Could not import backup.",true);}};reader.readAsText(file);
}
document.addEventListener("click",e=>{
  const nav=e.target.closest("[data-page]");if(nav){navigate(nav.dataset.page);return;}
  const go=e.target.closest("[data-go]");if(go){navigate(go.dataset.go);return;}
  const action=e.target.closest("[data-action]")?.dataset.action;
  if(action==="new-patient")Patients.open();if(action==="new-doctor")Doctors.open();if(action==="new-appointment")Appointments.open();
  const editP=e.target.closest("[data-edit-patient]");if(editP)Patients.open(editP.dataset.editPatient);
  const delP=e.target.closest("[data-delete-patient]");if(delP)Patients.delete(delP.dataset.deletePatient);
  const editD=e.target.closest("[data-edit-doctor]");if(editD)Doctors.open(editD.dataset.editDoctor);
  const delD=e.target.closest("[data-delete-doctor]");if(delD)Doctors.delete(delD.dataset.deleteDoctor);
  const cancelA=e.target.closest("[data-cancel-appointment]");if(cancelA)Appointments.cancel(cancelA.dataset.cancelAppointment);
  const delA=e.target.closest("[data-delete-appointment]");if(delA)Appointments.delete(delA.dataset.deleteAppointment);
});
$("recordForm").addEventListener("submit",e=>{e.preventDefault();if(!activeModalSave)return;const values=Object.fromEntries(new FormData(e.currentTarget).entries());try{activeModalSave(values);closeModal();}catch(err){toast(err.message||"Please check the entered details.",true);}});
$("closeModal").addEventListener("click",closeModal);$("cancelModal").addEventListener("click",closeModal);
$("modalBackdrop").addEventListener("click",e=>{if(e.target===$("modalBackdrop"))closeModal();});
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeModal();});
$("patientSearch").addEventListener("input",Patients.render);$("doctorSearch").addEventListener("input",Doctors.render);$("appointmentSearch").addEventListener("input",Appointments.render);$("appointmentFilter").addEventListener("change",Appointments.render);
$("exportBackup").addEventListener("click",exportBackup);$("exportBackup2").addEventListener("click",exportBackup);$("downloadReport").addEventListener("click",exportCSV);
$("importBackup").addEventListener("change",e=>{if(e.target.files[0])importBackup(e.target.files[0]);e.target.value="";});
$("mobileMenu").addEventListener("click",()=>$("sidebar").classList.toggle("open"));
$("todayLabel").textContent=new Date().toLocaleDateString("en-IN",{weekday:"short",day:"numeric",month:"short",year:"numeric"});
refreshAll();