const Appointments = {
  render(){
    const query=(document.getElementById("appointmentSearch")?.value||"").toLowerCase();
    const filter=document.getElementById("appointmentFilter")?.value||"all";
    const today=todayISO();
    const rows=Store.all("appointments").filter(a=>{
      const p=Store.find("patients",a.patientId),d=Store.find("doctors",a.doctorId);
      const text=[a.id,p?.name,d?.name,a.reason].join(" ").toLowerCase();
      const statusMatch=filter==="all"||(filter==="upcoming"&&a.date>=today&&a.status!=="Cancelled")||(filter==="past"&&a.date<today);
      return text.includes(query)&&statusMatch;
    }).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
    document.getElementById("appointmentCount").textContent=`${rows.length} appointment${rows.length===1?"":"s"}`;
    document.getElementById("appointmentsTable").innerHTML=rows.length?`<table class="data-table"><thead><tr><th>APPOINTMENT</th><th>PATIENT</th><th>DOCTOR</th><th>DATE & TIME</th><th>STATUS</th><th>ACTIONS</th></tr></thead><tbody>${rows.map(a=>{const p=Store.find("patients",a.patientId),d=Store.find("doctors",a.doctorId);return `<tr><td><span class="id-tag">${a.id}</span></td><td>${escapeHTML(p?.name||"Deleted patient")}</td><td>${escapeHTML(d?.name||"Deleted doctor")}</td><td>${formatDate(a.date)} · ${formatTime(a.time)}</td><td>${statusPill(a.status,a.date)}</td><td><div class="action-group">${a.status!=="Cancelled"&&a.date>=today?`<button class="table-action" data-cancel-appointment="${a.id}">Cancel</button>`:""}<button class="table-action" data-delete-appointment="${a.id}">Delete</button></div></td></tr>`}).join("")}</tbody></table>`:emptyState("▣","No appointments found","Book an appointment or change your filters.");
  },
  open(){
    if(!Store.all("patients").length||!Store.all("doctors").some(d=>d.availability==="Available")){toast("Add at least one patient and one available doctor first.",true);return;}
    openModal({type:"appointments",title:"Book new appointment",eyebrow:"APPOINTMENT DETAILS",fields:[
      {name:"patientId",label:"Select patient",type:"select",required:true,options:Store.all("patients").map(p=>({value:p.id,label:`${p.name} (${p.id})`}))},
      {name:"doctorId",label:"Select doctor",type:"select",required:true,options:Store.all("doctors").filter(d=>d.availability==="Available").map(d=>({value:d.id,label:`${d.name} · ${d.specialization}`}))},
      {name:"date",label:"Appointment date",type:"date",required:true,min:todayISO(),value:todayISO()},
      {name:"time",label:"Appointment time",type:"time",required:true,value:"10:00"},
      {name:"reason",label:"Visit reason",type:"textarea",required:true,full:true,placeholder:"Brief reason for the visit"}
    ],onSave(values){
      if(values.date<todayISO())throw new Error("Appointment date cannot be in the past.");
      const conflict=Store.all("appointments").some(a=>a.doctorId===values.doctorId&&a.date===values.date&&a.status!=="Cancelled");
      if(conflict)throw new Error("This doctor already has an appointment on this date. Choose another doctor or date.");
      Store.add("appointments",{id:Store.nextId("appointments"),...values,status:"Scheduled"});
      refreshAll();toast("Appointment booked successfully.");
    }});
  },
  cancel(id){
    const a=Store.find("appointments",id);if(!a)return;
    if(!confirm("Cancel this appointment?"))return;
    Store.update("appointments",id,{status:"Cancelled"});refreshAll();toast("Appointment cancelled.");
  },
  delete(id){
    if(!confirm("Permanently delete this appointment record?"))return;
    Store.remove("appointments",id);refreshAll();toast("Appointment deleted.");
  }
};