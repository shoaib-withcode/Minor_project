let activeModalSave=null;
let modalPreviousFocus=null;
let activeModalFields=[];
const $=id=>document.getElementById(id);
function todayISO(){const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;}
function isFutureSlot(appointment){return appointment.date>todayISO()||(appointment.date===todayISO()&&appointment.time>new Date().toTimeString().slice(0,5));}
function escapeHTML(value=""){return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function initials(name=""){return name.split(/\s+/).filter(Boolean).slice(0,2).map(x=>x[0]).join("").toUpperCase();}
function formatDate(value){if(!value)return "—";return new Date(value+"T00:00:00").toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"});}
function formatTime(value){if(!value)return "—";const [h,m]=value.split(":").map(Number);return new Date(2000,0,1,h,m).toLocaleTimeString("en-IN",{hour:"numeric",minute:"2-digit"});}
function formError(message,field){const error=new Error(message);error.field=field;return error;}
function statusPill(status,date){
  const validStatus=["Scheduled","Completed","Cancelled"].includes(status)?status:(date<todayISO()?"Completed":"Scheduled");
  const cls=validStatus==="Cancelled"?"status-cancelled":validStatus==="Completed"?"status-completed":"status-upcoming";
  return `<span class="status-pill ${cls}">${escapeHTML(validStatus)}</span>`;
}
/* UX fix #5: empty-state has role="status" so screen-readers announce it */
function emptyState(icon,title,message,actionLabel="",action=""){return `<div class="empty-state" role="status"><span aria-hidden="true">${icon}</span><b>${escapeHTML(title)}</b><p>${escapeHTML(message)}</p>${actionLabel&&action?`<button class="btn btn-primary empty-action" data-action="${escapeHTML(action)}">${escapeHTML(actionLabel)}</button>`:""}</div>`;}
function toast(message,error=false){const el=document.createElement("div");el.className="toast"+(error?" error":"");el.textContent=message;$("toastRegion").append(el);setTimeout(()=>el.remove(),3200);}
function navigate(page){
  const allowed=["dashboard","patients","doctors","appointments","reports"];
  if(!allowed.includes(page))page="dashboard";
  document.querySelectorAll(".page").forEach(p=>p.classList.toggle("active",p.id===`page-${page}`));
  document.querySelectorAll(".nav-link").forEach(b=>{
    const isActive=b.dataset.page===page;
    b.classList.toggle("active",isActive);
    /* UX fix #6: update aria-current so screen-readers announce the active page */
    if(isActive)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current");
  });
  $("breadcrumbCurrent").textContent=page[0].toUpperCase()+page.slice(1);
  $("sidebar").classList.remove("open");
  $("mobileMenu").setAttribute("aria-expanded","false");
  document.title=`${page[0].toUpperCase()+page.slice(1)} — CarePoint`;
  if(location.hash!==`#${page}`)history.pushState(null,"",`#${page}`);
}
function openModal(config){
  modalPreviousFocus=document.activeElement;
  activeModalSave=config.onSave;
  activeModalFields=config.fields;
  $("modalTitle").textContent=config.title;
  $("modalEyebrow").textContent=config.eyebrow||"RECORD";
  /* UX fix #4: update Save button label so it matches the specific action, not the generic "Add record" */
  $("saveRecord").textContent=config.saveLabel||(config.title||"Save");
  $("modalFields").innerHTML=config.fields.map(f=>{
    const value=escapeHTML(f.value??"");let control="";
    const attrs=`id="field-${escapeHTML(f.name)}" name="${escapeHTML(f.name)}" aria-describedby="error-${escapeHTML(f.name)}" ${f.required?'aria-required="true"':""}`;
    if(f.type==="select"){const opts=(f.options||[]).map(o=>typeof o==="string"?{value:o,label:o}:o);control=`<select ${attrs}>${opts.map(o=>`<option value="${escapeHTML(o.value)}" ${String(o.value)===String(f.value??opts[0]?.value)?"selected":""}>${escapeHTML(o.label)}</option>`).join("")}</select>`;}
    else if(f.type==="textarea")control=`<textarea ${attrs} rows="3" placeholder="${escapeHTML(f.placeholder||"")}">${value}</textarea>`;
    else control=`<input ${attrs} type="${f.type||"text"}" value="${value}" placeholder="${escapeHTML(f.placeholder||"")}" ${f.min!==undefined?`min="${f.min}"`:""} ${f.max!==undefined?`max="${f.max}"`:""}>`;
    return `<div class="field ${f.full?"full":""}"><label for="field-${escapeHTML(f.name)}">${escapeHTML(f.label)}${f.required?' <span class="required-mark">*</span>':""}</label>${control}<small class="field-error" id="error-${escapeHTML(f.name)}" aria-live="polite"></small></div>`;
  }).join("");
  $("modalBackdrop").classList.add("open");$("modalBackdrop").setAttribute("aria-hidden","false");
  setTimeout(()=>$("modalFields").querySelector("input,select,textarea")?.focus(),50);
}
function closeModal(){
  $("modalBackdrop").classList.remove("open");
  $("modalBackdrop").setAttribute("aria-hidden","true");
  $("recordForm").reset();
  activeModalSave=null;
  activeModalFields=[];
  if(modalPreviousFocus instanceof HTMLElement)modalPreviousFocus.focus();
  modalPreviousFocus=null;
}
function clearFieldErrors(){
  $("modalFields").querySelectorAll(".field-error").forEach(el=>{el.textContent="";});
  $("modalFields").querySelectorAll("[aria-invalid='true']").forEach(el=>el.removeAttribute("aria-invalid"));
}
function setFieldError(name,message){
  const control=$(`field-${name}`),error=$(`error-${name}`);
  if(control)control.setAttribute("aria-invalid","true");
  if(error)error.textContent=message;
  if(control)control.focus();
}
/* Validate required fields and field-specific formats with inline feedback. */
function validateForm(values){
  for(const field of activeModalFields){
    const value=String(values[field.name]??"").trim();
    if(field.required&&!value){setFieldError(field.name,`${field.label} is required.`);return false;}
    if(!value)continue;
    if(field.validation==="phone"&&!/^\d{10}$/.test(value)){setFieldError(field.name,"Enter a valid 10-digit phone number.");return false;}
    if(field.validation==="email"&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)){setFieldError(field.name,"Enter a valid email address.");return false;}
    if(field.validation==="age"&&(!/^\d+$/.test(value)||Number(value)<1||Number(value)>120)){setFieldError(field.name,"Age must be a whole number from 1 to 120.");return false;}
  }
  return true;
}
function refreshAll(){Patients.render();Doctors.render();Appointments.render();renderDashboard();renderReports();}
/* Refresh status-aware Dashboard statistics and the upcoming-appointment preview. */
function renderDashboard(){
  const patients=Store.all("patients"),doctors=Store.all("doctors"),apps=Store.all("appointments"),today=todayISO();
  $("statPatients").textContent=patients.length;$("statDoctors").textContent=doctors.filter(d=>d.availability==="Available").length;$("statAppointments").textContent=apps.filter(a=>a.status==="Scheduled").length;$("statToday").textContent=apps.filter(a=>a.date===today&&a.status==="Scheduled").length;
  const next=apps.filter(a=>isFutureSlot(a)&&a.status==="Scheduled").sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)).slice(0,5);
  $("dashboardAppointments").innerHTML=next.length?`<table class="data-table"><thead><tr><th>PATIENT</th><th>DOCTOR</th><th>DATE</th><th>STATUS</th></tr></thead><tbody>${next.map(a=>{const p=Store.find("patients",a.patientId),d=Store.find("doctors",a.doctorId);return `<tr><td><div class="person-cell"><span class="person-dot">${escapeHTML(initials(p?.name||"?"))}</span><span><b>${escapeHTML(p?.name||"Unknown")}</b><small>${escapeHTML(a.id)}</small></span></div></td><td>${escapeHTML(d?.name||"Unknown")}</td><td>${formatDate(a.date)}</td><td>${statusPill(a.status,a.date)}</td></tr>`}).join("")}</tbody></table>`:emptyState("▣","No upcoming appointments","New bookings will appear here.");
}
function renderReports(){
  const apps=Store.all("appointments");
  $("reportPatients").textContent=Store.all("patients").length;
  $("reportDoctors").textContent=Store.all("doctors").length;
  $("reportUpcoming").textContent=apps.filter(a=>a.status==="Scheduled").length;
  $("reportCompleted").textContent=apps.filter(a=>a.status==="Completed").length;
  $("reportCancelled").textContent=apps.filter(a=>a.status==="Cancelled").length;
  const counts={};apps.forEach(a=>{const key=a.date.slice(0,7);counts[key]=(counts[key]||0)+1;});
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
  const reader=new FileReader();
  reader.onload=()=>{
    try{
      let data;
      try{data=JSON.parse(String(reader.result||""));}catch(error){throw new Error("This file is not valid JSON. Choose a valid CarePoint backup.");}
      Store.validateData(data);
      const current=Store.exportData();
      const hasData=current.patients.length+current.doctors.length+current.appointments.length>0;
      if(hasData&&!confirm("Importing a backup will replace the current browser records. Continue?"))return;
      Store.replace(data);refreshAll();toast("Backup imported successfully.");
    }catch(error){toast(error.message||"Could not import backup.",true);}
  };
  reader.onerror=()=>toast("Could not read the selected backup file.",true);
  reader.readAsText(file);
}
function loadSampleData(){
  const current=Store.exportData();
  if(current.patients.length+current.doctors.length+current.appointments.length>0
    &&!confirm("Loading sample data will replace all current patients, doctors, and appointments. Continue?"))return;
  Store.replace(Store.sampleData());refreshAll();toast("Sample data loaded.");
}
document.addEventListener("click",e=>{
  const nav=e.target.closest("[data-page]");if(nav){navigate(nav.dataset.page);return;}
  const go=e.target.closest("[data-go]");if(go){navigate(go.dataset.go);return;}
  const action=e.target.closest("[data-action]")?.dataset.action;
  if(action==="new-patient")Patients.open();if(action==="new-doctor")Doctors.open();if(action==="new-appointment")Appointments.open();
  if(action==="load-sample")loadSampleData();
  const editP=e.target.closest("[data-edit-patient]");if(editP)Patients.open(editP.dataset.editPatient);
  const delP=e.target.closest("[data-delete-patient]");if(delP)Patients.delete(delP.dataset.deletePatient);
  const editD=e.target.closest("[data-edit-doctor]");if(editD)Doctors.open(editD.dataset.editDoctor);
  const delD=e.target.closest("[data-delete-doctor]");if(delD)Doctors.delete(delD.dataset.deleteDoctor);
  const editA=e.target.closest("[data-edit-appointment]");if(editA)Appointments.open(editA.dataset.editAppointment);
  const delA=e.target.closest("[data-delete-appointment]");if(delA)Appointments.delete(delA.dataset.deleteAppointment);
});
$("recordForm").addEventListener("submit",e=>{
  e.preventDefault();if(!activeModalSave)return;
  clearFieldErrors();
  const values=Object.fromEntries(new FormData(e.currentTarget).entries());
  if(!validateForm(values))return;
  try{activeModalSave(values);closeModal();}
  catch(error){if(error.field)setFieldError(error.field,error.message);else toast(error.message||"Please check the entered details.",true);}
});
$("modalFields").addEventListener("input",e=>{
  if(e.target.matches("[aria-invalid='true']")){e.target.removeAttribute("aria-invalid");$(`error-${e.target.name}`).textContent="";}
});
$("modalFields").addEventListener("change",e=>{
  if(e.target.matches("[aria-invalid='true']")){e.target.removeAttribute("aria-invalid");$(`error-${e.target.name}`).textContent="";}
});
$("closeModal").addEventListener("click",closeModal);$("cancelModal").addEventListener("click",closeModal);
$("modalBackdrop").addEventListener("click",e=>{if(e.target===$("modalBackdrop"))closeModal();});
document.addEventListener("keydown",e=>{
  if(e.key==="Escape"){
    closeProfileMenu();
    if($("modalBackdrop").classList.contains("open"))closeModal();
  }
  if(e.key==="Tab"&&$("modalBackdrop").classList.contains("open")){
    const focusable=[...$("modalBackdrop").querySelectorAll("button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex='-1'])")].filter(el=>el.offsetParent!==null);
    if(!focusable.length)return;
    const first=focusable[0],last=focusable[focusable.length-1];
    if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
    else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
  }
});
$("patientSearch").addEventListener("input",Patients.render);$("doctorSearch").addEventListener("input",Doctors.render);$("appointmentSearch").addEventListener("input",Appointments.render);$("appointmentFilter").addEventListener("change",Appointments.render);$("appointmentDoctorFilter").addEventListener("change",Appointments.render);$("appointmentStatusFilter").addEventListener("change",Appointments.render);
$("appointmentsTable").addEventListener("change",e=>{
  if(e.target.matches("[data-appointment-status]"))Appointments.setStatus(e.target.dataset.appointmentStatus,e.target.value);
});
$("exportBackup").addEventListener("click",exportBackup);$("exportBackup2").addEventListener("click",exportBackup);$("downloadReport").addEventListener("click",exportCSV);
$("importBackup").addEventListener("change",e=>{if(e.target.files[0])importBackup(e.target.files[0]);e.target.value="";});
$("mobileMenu").addEventListener("click",()=>{
  const open=$("sidebar").classList.toggle("open");
  $("mobileMenu").setAttribute("aria-expanded",String(open));
});
$("todayLabel").textContent=new Date().toLocaleDateString("en-IN",{weekday:"short",day:"numeric",month:"short",year:"numeric"});

function closeProfileMenu(){
  $("profileMenu").classList.remove("open");
  $("profileMenu").setAttribute("aria-hidden","true");
  $("topProfileMenu").setAttribute("aria-expanded","false");
  $("sidebarProfileMenu").setAttribute("aria-expanded","false");
}
function toggleProfileMenu(){
  const open=!$("profileMenu").classList.contains("open");
  closeProfileMenu();
  if(open){
    $("profileMenu").classList.add("open");
    $("profileMenu").setAttribute("aria-hidden","false");
    $("topProfileMenu").setAttribute("aria-expanded","true");
  }
}
$("topProfileMenu").addEventListener("click",toggleProfileMenu);
$("sidebarProfileMenu").addEventListener("click",()=>{
  closeProfileMenu();
  toast("Clinic Admin · Workspace manager");
});
document.querySelectorAll("[data-profile-action]").forEach(button=>{
  button.addEventListener("click",()=>{
    const action=button.dataset.profileAction;
    toast(action==="profile"
      ?"Clinic Admin · Workspace manager"
      :"This demo workspace stores records only in this browser.");
    closeProfileMenu();
  });
});
document.addEventListener("click",e=>{
  if(!e.target.closest(".profile-menu-wrap")&&!e.target.closest(".profile-row"))closeProfileMenu();
});

window.addEventListener("hashchange",()=>{
  navigate(location.hash.slice(1)||"dashboard");
});
window.addEventListener("popstate",()=>{
  navigate(location.hash.slice(1)||"dashboard");
});
refreshAll();

navigate(location.hash.slice(1)||"dashboard");