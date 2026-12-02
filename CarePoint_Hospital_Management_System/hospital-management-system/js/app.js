let activeModalSave=null;
let modalPreviousFocus=null;
let activeModalFields=[];
let activeDetail=null;
let detailPreviousFocus=null;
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
function sortRows(rows,key,direction=1){
  return [...rows].sort((a,b)=>{
    const valueFor=row=>{
      if(key==="dateTime")return `${row.date||""}T${row.time||""}`;
      if(key==="patientName")return Store.find("patients",row.patientId)?.name||"";
      if(key==="doctorName")return Store.find("doctors",row.doctorId)?.name||"";
      if(key==="today")return doctorTodayStatus(row);
      return row[key]??"";
    };
    const left=valueFor(a),right=valueFor(b);
    if(key==="age")return (Number(left)-Number(right))*direction;
    return String(left).localeCompare(String(right),undefined,{numeric:true,sensitivity:"base"})*direction;
  });
}
function paginationMarkup(table,page,total){
  const pages=Math.ceil(total/10),start=total?(page-1)*10+1:0,end=Math.min(page*10,total);
  if(pages<2)return "";
  return `<nav class="pagination" aria-label="${table} pagination"><span>Showing ${start}–${end} of ${total} · Page ${page} of ${pages}</span><div><button type="button" class="pagination-button" data-pagination-table="${table}" data-page-index="${page-1}" aria-label="Previous page" ${page===1?"disabled":""}>Previous</button><button type="button" class="pagination-button" data-pagination-table="${table}" data-page-index="${page+1}" aria-label="Next page" ${page===pages?"disabled":""}>Next</button></div></nav>`;
}
function doctorScheduleCheck(doctor,date,time){
  if(!doctor||doctor.availability!=="Available")return {field:"doctorId",message:`${doctor?.name||"This doctor"} is not available for bookings.`};
  const weekdays=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
  const day=weekdays[new Date(`${date}T00:00:00`).getDay()];
  if(!(doctor.workingDays||["Monday","Tuesday","Wednesday","Thursday","Friday"]).includes(day))return {field:"date",message:`${doctor.name} does not work on ${day}. Choose another date.`};
  if(time<doctor.startTime||time>=doctor.endTime)return {field:"time",message:`${doctor.name} is available from ${formatTime(doctor.startTime)} to ${formatTime(doctor.endTime)} on ${day}.`};
  return null;
}
const DEMO_ACCOUNTS={
  admin:{password:"admin123",role:"admin",doctorId:null,name:"Admin"},
  "dr.kapoor":{password:"doctor123",role:"doctor",doctorId:"D-201",name:"Dr. Neha Kapoor"},
  viewer:{password:"viewer123",role:"viewer",doctorId:null,name:"Viewer"}
};
const DEMO_SESSION_KEY="carepoint_demo_session";
const THEME_STORAGE_KEY="carepoint_theme";
function getDemoSession(){
  try{
    const session=JSON.parse(sessionStorage.getItem(DEMO_SESSION_KEY)||"null");
    const account=session&&DEMO_ACCOUNTS[session.username];
    if(!account||session.role!==account.role||session.doctorId!==account.doctorId)return null;
    return {username:session.username,role:session.role,doctorId:session.doctorId};
  }catch(error){
    sessionStorage.removeItem(DEMO_SESSION_KEY);
    return null;
  }
}
function isDemoAuthenticated(){return getDemoSession()!==null;}
function currentRole(){return getDemoSession()?.role||null;}
function denyPermission(){toast("You don't have permission to do that.",true);return false;}
function requireAdminPermission(){return currentRole()==="admin"||denyPermission();}
function canManageRecords(){return currentRole()==="admin";}
function canChangeAppointmentStatus(id){
  const session=getDemoSession(),appointment=Store.find("appointments",id);
  return session?.role==="admin"||(session?.role==="doctor"&&appointment?.doctorId===session.doctorId);
}
function canViewPatient(id){
  const session=getDemoSession();
  return session?.role!=="doctor"||Store.all("appointments").some(a=>a.patientId===id&&a.doctorId===session.doctorId);
}
function canViewDoctor(id){
  const session=getDemoSession();
  return session?.role!=="doctor"||session.doctorId===id;
}
function visibleAppointments(){
  const session=getDemoSession(),appointments=Store.all("appointments");
  return session?.role==="doctor"?appointments.filter(a=>a.doctorId===session.doctorId):appointments;
}
function applyRolePermissions(){
  const session=getDemoSession();
  if(!session)return;
  const admin=session.role==="admin",doctor=session.role==="doctor";
  $("sidebarUserName").textContent=DEMO_ACCOUNTS[session.username].name;
  $("sidebarRoleBadge").textContent=session.role;
  $("sidebarAvatar").textContent=initials(DEMO_ACCOUNTS[session.username].name)||"CP";
  $("topProfileMenu").textContent=initials(DEMO_ACCOUNTS[session.username].name)||"CP";
  document.querySelectorAll('[data-page="patients"],[data-page="doctors"]').forEach(el=>{el.hidden=doctor;});
  document.querySelectorAll('[data-action="new-patient"],[data-action="new-doctor"],[data-action="new-appointment"],[data-action="load-sample"]').forEach(el=>{el.hidden=!admin;});
  $("detailBookAppointment").hidden=!admin;
  $("exportBackup").hidden=doctor;
  $("exportBackup2").hidden=doctor;
  $("importBackup").closest(".file-label").hidden=!admin;
}
function initialTheme(){
  const saved=localStorage.getItem(THEME_STORAGE_KEY);
  if(saved==="light"||saved==="dark")return saved;
  return window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";
}
function applyTheme(theme,persist=false){
  const selected=theme==="dark"?"dark":"light";
  document.body.dataset.theme=selected;
  const toggle=$("themeToggle");
  toggle.textContent=selected==="dark"?"Light mode":"Dark mode";
  toggle.setAttribute("aria-label",`Switch to ${selected==="dark"?"light":"dark"} theme`);
  toggle.setAttribute("aria-pressed",String(selected==="dark"));
  document.querySelector('meta[name="theme-color"]').content=selected==="dark"?"#111827":"#f5f7fb";
  if(persist)localStorage.setItem(THEME_STORAGE_KEY,selected);
}
function showLogin(){
  document.body.classList.remove("authenticated");
  $("appShell").setAttribute("aria-hidden","true");
  $("loginScreen").setAttribute("aria-hidden","false");
}
function showApp(){
  document.body.classList.add("authenticated");
  $("appShell").setAttribute("aria-hidden","false");
  $("loginScreen").setAttribute("aria-hidden","true");
  applyRolePermissions();
  refreshAll();
}
function logoutDemo(){
  sessionStorage.removeItem(DEMO_SESSION_KEY);
  closeProfileMenu();
  if($("modalBackdrop").classList.contains("open"))closeModal();
  $("loginPassword").value="";
  $("loginError").textContent="";
  showLogin();
}
function navigate(page){
  const session=getDemoSession();
  if(!session){showLogin();return;}
  const allowed=["dashboard","patients","doctors","appointments","reports"];
  if(!allowed.includes(page))page="dashboard";
  if(session.role==="doctor"&&(page==="patients"||page==="doctors")){
    denyPermission();
    page="dashboard";
  }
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
    else if(f.type==="checkboxes"){const selected=Array.isArray(f.value)?f.value:[];control=`<div class="checkbox-options" id="field-${escapeHTML(f.name)}" role="group" tabindex="-1" aria-describedby="error-${escapeHTML(f.name)}" aria-label="${escapeHTML(f.label)}">${(f.options||[]).map(option=>`<label class="checkbox-option"><input type="checkbox" name="${escapeHTML(f.name)}" value="${escapeHTML(option)}" ${selected.includes(option)?"checked":""}><span>${escapeHTML(option)}</span></label>`).join("")}</div>`;}
    else if(f.type==="textarea")control=`<textarea ${attrs} rows="3" placeholder="${escapeHTML(f.placeholder||"")}">${value}</textarea>`;
    else control=`<input ${attrs} type="${f.type||"text"}" value="${value}" placeholder="${escapeHTML(f.placeholder||"")}" ${f.min!==undefined?`min="${f.min}"`:""} ${f.max!==undefined?`max="${f.max}"`:""}>`;
    return `<div class="field ${f.full?"full":""}"><label ${f.type==="checkboxes"?"":`for="field-${escapeHTML(f.name)}"`}>${escapeHTML(f.label)}${f.required?' <span class="required-mark">*</span>':""}</label>${control}<small class="field-error" id="error-${escapeHTML(f.name)}" aria-live="polite"></small></div>`;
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
  const session=getDemoSession(),apps=visibleAppointments(),allPatients=Store.all("patients"),allDoctors=Store.all("doctors"),today=todayISO();
  const patientIds=new Set(apps.map(a=>a.patientId));
  const patients=session?.role==="doctor"?allPatients.filter(p=>patientIds.has(p.id)):allPatients;
  const doctors=session?.role==="doctor"?allDoctors.filter(d=>d.id===session.doctorId):allDoctors;
  $("statPatients").textContent=patients.length;$("statDoctors").textContent=doctors.filter(d=>d.availability==="Available").length;$("statAppointments").textContent=apps.filter(a=>a.status==="Scheduled").length;$("statToday").textContent=apps.filter(a=>a.date===today&&a.status==="Scheduled").length;
  const next=apps.filter(a=>isFutureSlot(a)&&a.status==="Scheduled").sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)).slice(0,5);
  $("dashboardAppointments").innerHTML=next.length?`<table class="data-table"><thead><tr><th>PATIENT</th><th>DOCTOR</th><th>DATE</th><th>STATUS</th></tr></thead><tbody>${next.map(a=>{const p=Store.find("patients",a.patientId),d=Store.find("doctors",a.doctorId);return `<tr><td><div class="person-cell"><span class="person-dot">${escapeHTML(initials(p?.name||"?"))}</span><span><button class="person-view" data-view-patient="${escapeHTML(p?.id||"")}">${escapeHTML(p?.name||"Unknown")}</button><small>${escapeHTML(a.id)}</small></span></div></td><td><button class="person-view" data-view-doctor="${escapeHTML(d?.id||"")}">${escapeHTML(d?.name||"Unknown")}</button></td><td>${formatDate(a.date)}</td><td>${statusPill(a.status,a.date)}</td></tr>`}).join("")}</tbody></table>`:emptyState("▣","No upcoming appointments","New bookings will appear here.");
}
function closeDetail(){
  $("detailBackdrop").classList.remove("open");
  $("detailBackdrop").setAttribute("aria-hidden","true");
  activeDetail=null;
  if(detailPreviousFocus instanceof HTMLElement)detailPreviousFocus.focus();
  detailPreviousFocus=null;
}
function openDetail(type,id){
  const record=Store.find(type==="patient"?"patients":"doctors",id);
  if(!record)return;
  if((type==="patient"&&!canViewPatient(id))||(type==="doctor"&&!canViewDoctor(id))){denyPermission();return;}
  detailPreviousFocus=document.activeElement;
  activeDetail={type,id};
  $("detailEyebrow").textContent=type==="patient"?"PATIENT DETAILS":"DOCTOR DETAILS";
  $("detailTitle").textContent=record.name;
  if(type==="patient"){
    const history=Store.all("appointments").filter(a=>a.patientId===id&&(currentRole()!=="doctor"||a.doctorId===getDemoSession().doctorId)).sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time));
    $("detailContent").innerHTML=`<dl class="detail-facts"><div><dt>Patient ID</dt><dd>${escapeHTML(record.id)}</dd></div><div><dt>Age / gender</dt><dd>${escapeHTML(record.age)} · ${escapeHTML(record.gender)}</dd></div><div><dt>Phone</dt><dd>${escapeHTML(record.phone||"—")}</dd></div><div><dt>Email</dt><dd>${escapeHTML(record.email||"—")}</dd></div></dl><section class="detail-section"><h3>Appointment history</h3>${history.length?`<div class="detail-appointment-list">${history.map(a=>{const doctor=Store.find("doctors",a.doctorId);return `<article class="detail-appointment"><div><b>${escapeHTML(a.id)}</b><small>${formatDate(a.date)} · ${formatTime(a.time)}<br>${escapeHTML(a.reason)}</small></div><button class="person-view" data-view-doctor="${escapeHTML(doctor?.id||"")}">${escapeHTML(doctor?.name||"Unknown doctor")}</button>${statusPill(a.status,a.date)}</article>`}).join("")}</div>`:emptyState("▣","No appointment history","Appointments for this patient will appear here.")}</section>`;
  }else{
    const upcoming=Store.all("appointments").filter(a=>a.doctorId===id&&a.status==="Scheduled"&&isFutureSlot(a)).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
    $("detailContent").innerHTML=`<dl class="detail-facts"><div><dt>Doctor ID</dt><dd>${escapeHTML(record.id)}</dd></div><div><dt>Specialization</dt><dd>${escapeHTML(record.specialization)}</dd></div><div><dt>Phone</dt><dd>${escapeHTML(record.phone||"—")}</dd></div><div><dt>Email</dt><dd>${escapeHTML(record.email||"—")}</dd></div><div><dt>Availability</dt><dd>${escapeHTML(record.availability||"Available")}</dd></div><div><dt>Working days</dt><dd>${escapeHTML((record.workingDays||["Monday","Tuesday","Wednesday","Thursday","Friday"]).join(", "))}</dd></div><div><dt>Working hours</dt><dd>${escapeHTML(record.startTime||"09:00")}–${escapeHTML(record.endTime||"17:00")}</dd></div></dl><section class="detail-section"><h3>Upcoming appointments</h3>${upcoming.length?`<div class="detail-appointment-list">${upcoming.map(a=>{const patient=Store.find("patients",a.patientId);return `<article class="detail-appointment"><div><b>${escapeHTML(a.id)}</b><small>${formatDate(a.date)} · ${formatTime(a.time)}</small></div><button class="person-view" data-view-patient="${escapeHTML(patient?.id||"")}">${escapeHTML(patient?.name||"Unknown patient")}</button>${statusPill(a.status,a.date)}</article>`}).join("")}</div>`:emptyState("▣","No upcoming appointments","Scheduled visits for this doctor will appear here.")}</section>`;
  }
  $("detailBackdrop").classList.add("open");
  $("detailBackdrop").setAttribute("aria-hidden","false");
  $("closeDetail").focus();
}
function reportBarSvg(title,items){
  if(!items.length)return emptyState("▤","No chart data",title);
  const max=Math.max(1,...items.map(item=>item.value)),rowHeight=36,top=16,height=top+items.length*rowHeight+8,plotX=152,plotWidth=410;
  const bars=items.map((item,index)=>{
    const y=top+index*rowHeight,width=item.value?Math.max(2,item.value/max*plotWidth):0;
    const statusClass=item.status?` chart-bar-${item.status.toLowerCase()}`:"";
    return `<text class="chart-label" x="0" y="${y+12}">${escapeHTML(item.label)}</text><rect class="chart-track" x="${plotX}" y="${y}" width="${plotWidth}" height="16" rx="5"></rect><rect class="chart-bar${statusClass}" x="${plotX}" y="${y}" width="${width}" height="16" rx="5"></rect><text class="chart-value" x="${plotX+plotWidth+10}" y="${y+12}">${item.value}</text>`;
  }).join("");
  return `<svg class="report-svg" viewBox="0 0 590 ${height}" role="img" aria-label="${escapeHTML(title)}"><title>${escapeHTML(title)}</title>${bars}</svg>`;
}
function renderReports(){
  const session=getDemoSession(),apps=visibleAppointments();
  const patientIds=new Set(apps.map(a=>a.patientId));
  const reportPatients=session?.role==="doctor"?patientIds.size:Store.all("patients").length;
  const reportDoctors=session?.role==="doctor"?(Store.find("doctors",session.doctorId)?1:0):Store.all("doctors").length;
  $("reportPatients").textContent=reportPatients;
  $("reportDoctors").textContent=reportDoctors;
  $("reportUpcoming").textContent=apps.filter(a=>a.status==="Scheduled").length;
  $("reportCompleted").textContent=apps.filter(a=>a.status==="Completed").length;
  $("reportCancelled").textContent=apps.filter(a=>a.status==="Cancelled").length;
  const statuses=["Scheduled","Completed","Cancelled"].map(status=>({label:status,status,value:apps.filter(a=>a.status===status).length}));
  const doctors=Store.all("doctors").filter(doctor=>session?.role!=="doctor"||doctor.id===session.doctorId).map(doctor=>({label:doctor.name,value:apps.filter(a=>a.doctorId===doctor.id).length}));
  const daily=[];
  for(let offset=6;offset>=0;offset--){
    const date=new Date();date.setDate(date.getDate()-offset);
    const key=`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;
    daily.push({label:date.toLocaleDateString("en-IN",{weekday:"short",day:"2-digit"}),value:apps.filter(a=>a.date===key).length});
  }
  $("reportStatusChart").innerHTML=reportBarSvg("Appointments by status",statuses);
  $("reportDoctorChart").innerHTML=doctors.length?reportBarSvg("Appointments per doctor",doctors):emptyState("⚕","No doctors yet","Add doctors to see appointment totals.");
  $("report7DayChart").innerHTML=reportBarSvg("Appointments over the last 7 days",daily);
}
function exportBackup(){
  const role=currentRole();
  if(!role||role==="doctor"){denyPermission();return;}
  const blob=new Blob([JSON.stringify(Store.exportData(),null,2)],{type:"application/json"});
  downloadBlob(blob,`carepoint-backup-${todayISO()}.json`);
  toast("Backup exported.");
}
function downloadBlob(blob,name){const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;a.click();URL.revokeObjectURL(url);}
function exportCSV(){
  const rows=[["Appointment ID","Patient","Doctor","Date","Time","Reason","Status"],...visibleAppointments().map(a=>[a.id,Store.find("patients",a.patientId)?.name||"",Store.find("doctors",a.doctorId)?.name||"",a.date,a.time,a.reason,a.status])];
  const csv=rows.map(r=>r.map(v=>`"${String(v??"").replace(/"/g,'""')}"`).join(",")).join("\n");downloadBlob(new Blob([csv],{type:"text/csv"}),`carepoint-report-${todayISO()}.csv`);toast("CSV report exported.");
}
function importBackup(file){
  if(!requireAdminPermission())return;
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
  if(!requireAdminPermission())return;
  const current=Store.exportData();
  if(current.patients.length+current.doctors.length+current.appointments.length>0
    &&!confirm("Loading sample data will replace all current patients, doctors, and appointments. Continue?"))return;
  Store.replace(Store.sampleData());refreshAll();toast("Sample data loaded.");
}
document.addEventListener("click",e=>{
  const viewPatient=e.target.closest("[data-view-patient]");if(viewPatient){openDetail("patient",viewPatient.dataset.viewPatient);return;}
  const viewDoctor=e.target.closest("[data-view-doctor]");if(viewDoctor){openDetail("doctor",viewDoctor.dataset.viewDoctor);return;}
  const nav=e.target.closest("[data-page]");if(nav){navigate(nav.dataset.page);return;}
  const go=e.target.closest("[data-go]");if(go){navigate(go.dataset.go);return;}
  const sortButton=e.target.closest("[data-sort-table]");if(sortButton){({patients:Patients,doctors:Doctors,appointments:Appointments}[sortButton.dataset.sortTable]).toggleSort(sortButton.dataset.sortKey);return;}
  const pagination=e.target.closest("[data-pagination-table]");if(pagination){({patients:Patients,doctors:Doctors,appointments:Appointments}[pagination.dataset.paginationTable]).setPage(Number(pagination.dataset.pageIndex));return;}
  const action=e.target.closest("[data-action]")?.dataset.action;
  if(action==="new-patient")Patients.open();if(action==="new-doctor")Doctors.open();if(action==="new-appointment")Appointments.open();
  if(action==="load-sample")loadSampleData();
  const editP=e.target.closest("[data-edit-patient]");if(editP)Patients.open(editP.dataset.editPatient);
  const delP=e.target.closest("[data-delete-patient]");if(delP)Patients.delete(delP.dataset.deletePatient);
  const editD=e.target.closest("[data-edit-doctor]");if(editD)Doctors.open(editD.dataset.editDoctor);
  const delD=e.target.closest("[data-delete-doctor]");if(delD)Doctors.delete(delD.dataset.deleteDoctor);
  const editA=e.target.closest("[data-edit-appointment]");if(editA)Appointments.open(editA.dataset.editAppointment);
  const delA=e.target.closest("[data-delete-appointment]");if(delA)Appointments.delete(delA.dataset.deleteAppointment);
  const printA=e.target.closest("[data-print-appointment]");if(printA)Appointments.printSlip(printA.dataset.printAppointment);
});
$("detailBackdrop").addEventListener("click",e=>{if(e.target===$("detailBackdrop"))closeDetail();});
$("closeDetail").addEventListener("click",closeDetail);
$("closeDetailFooter").addEventListener("click",closeDetail);
$("detailBookAppointment").addEventListener("click",()=>{
  if(!activeDetail)return;
  const prefill=activeDetail.type==="patient"?{patientId:activeDetail.id}:{doctorId:activeDetail.id};
  closeDetail();
  Appointments.open(null,prefill);
});
$("recordForm").addEventListener("submit",e=>{
  e.preventDefault();if(!activeModalSave)return;
  clearFieldErrors();
  const formData=new FormData(e.currentTarget),values=Object.fromEntries(formData.entries());
  activeModalFields.filter(field=>field.type==="checkboxes").forEach(field=>{values[field.name]=formData.getAll(field.name);});
  if(!validateForm(values))return;
  try{activeModalSave(values);closeModal();}
  catch(error){if(error.field)setFieldError(error.field,error.message);else toast(error.message||"Please check the entered details.",true);}
});
$("loginForm").addEventListener("submit",e=>{
  e.preventDefault();
  const username=$("loginUsername").value.trim(),password=$("loginPassword").value;
  const account=DEMO_ACCOUNTS[username];
  if(!account||password!==account.password){
    $("loginError").textContent="That username or password is not correct.";
    $("loginPassword").focus();
    return;
  }
  sessionStorage.setItem(DEMO_SESSION_KEY,JSON.stringify({
    username,
    role:account.role,
    doctorId:account.doctorId
  }));
  $("loginError").textContent="";
  showApp();
  navigate(location.hash.slice(1)||"dashboard");
});
$("loginForm").addEventListener("input",()=>$("loginError").textContent="");
$("themeToggle").addEventListener("click",()=>{
  applyTheme(document.body.dataset.theme==="dark"?"light":"dark",true);
});
function clearChangedFieldError(target){
  if(!target.name)return;
  const control=$(`field-${target.name}`),error=$(`error-${target.name}`);
  if(target.getAttribute("aria-invalid")!=="true"&&control?.getAttribute("aria-invalid")!=="true")return;
  target.removeAttribute("aria-invalid");
  control?.removeAttribute("aria-invalid");
  if(error)error.textContent="";
}
$("modalFields").addEventListener("input",e=>clearChangedFieldError(e.target));
$("modalFields").addEventListener("change",e=>clearChangedFieldError(e.target));
$("closeModal").addEventListener("click",closeModal);$("cancelModal").addEventListener("click",closeModal);
$("modalBackdrop").addEventListener("click",e=>{if(e.target===$("modalBackdrop"))closeModal();});
document.addEventListener("keydown",e=>{
  if(e.key==="Escape"){
    closeProfileMenu();
    if($("modalBackdrop").classList.contains("open"))closeModal();
    if($("detailBackdrop").classList.contains("open"))closeDetail();
  }
  if(e.key==="Tab"&&$("modalBackdrop").classList.contains("open")){
    const focusable=[...$("modalBackdrop").querySelectorAll("button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex='-1'])")].filter(el=>el.offsetParent!==null);
    if(!focusable.length)return;
    const first=focusable[0],last=focusable[focusable.length-1];
    if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
    else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
  }
});
$("patientSearch").addEventListener("input",()=>{Patients.page=1;Patients.render();});$("doctorSearch").addEventListener("input",()=>{Doctors.page=1;Doctors.render();});$("appointmentSearch").addEventListener("input",()=>{Appointments.page=1;Appointments.render();});$("appointmentFilter").addEventListener("change",()=>{Appointments.page=1;Appointments.render();});$("appointmentDoctorFilter").addEventListener("change",()=>{Appointments.page=1;Appointments.render();});$("appointmentStatusFilter").addEventListener("change",()=>{Appointments.page=1;Appointments.render();});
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
applyTheme(initialTheme());

function closeProfileMenu(){
  $("profileMenu").classList.remove("open");
  $("profileMenu").setAttribute("aria-hidden","true");
  $("topProfileMenu").setAttribute("aria-expanded","false");
  $("sidebarProfileMenuPanel").classList.remove("open");
  $("sidebarProfileMenuPanel").setAttribute("aria-hidden","true");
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
  $("sidebarProfileMenuPanel").classList.add("open");
  $("sidebarProfileMenuPanel").setAttribute("aria-hidden","false");
  $("sidebarProfileMenu").setAttribute("aria-expanded","true");
});
document.querySelectorAll("[data-profile-action]").forEach(button=>{
  button.addEventListener("click",()=>{
    const action=button.dataset.profileAction;
    if(action==="logout"){logoutDemo();return;}
    const session=getDemoSession(),account=session?DEMO_ACCOUNTS[session.username]:null;
    toast(action==="profile"
      ?`${account?.name||"Demo user"} · ${session?.role||"user"}`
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
if(isDemoAuthenticated()){showApp();navigate(location.hash.slice(1)||"dashboard");}
else showLogin();