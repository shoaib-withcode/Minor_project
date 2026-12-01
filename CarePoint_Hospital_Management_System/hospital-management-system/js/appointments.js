const Appointments = {
  render(){
    const query=(document.getElementById("appointmentSearch")?.value||"").toLowerCase();
    const dateFilter=document.getElementById("appointmentFilter")?.value||"all";
    let doctorFilter=document.getElementById("appointmentDoctorFilter")?.value||"all";
    const statusFilter=document.getElementById("appointmentStatusFilter")?.value||"all";
    const doctorSelect=document.getElementById("appointmentDoctorFilter");
    const selectedDoctor=doctorSelect.value;
    doctorSelect.innerHTML=`<option value="all">All doctors</option>${Store.all("doctors").map(d=>`<option value="${escapeHTML(d.id)}">${escapeHTML(d.name)} · ${escapeHTML(d.specialization)}</option>`).join("")}`;
    doctorSelect.value=selectedDoctor==="all"||Store.find("doctors",selectedDoctor)?selectedDoctor:"all";
    doctorFilter=doctorSelect.value;

    const rows=Store.all("appointments").filter(a=>{
      const p=Store.find("patients",a.patientId),d=Store.find("doctors",a.doctorId);
      const text=[a.id,p?.name,d?.name,a.reason].join(" ").toLowerCase();
      const dateMatch=dateFilter==="all"||(dateFilter==="upcoming"&&isFutureSlot(a))||(dateFilter==="past"&&!isFutureSlot(a));
      return text.includes(query)&&dateMatch&&(doctorFilter==="all"||a.doctorId===doctorFilter)&&(statusFilter==="all"||a.status===statusFilter);
    }).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
    document.getElementById("appointmentCount").textContent=`${rows.length} appointment${rows.length===1?"":"s"}`;
    document.getElementById("appointmentsTable").innerHTML=rows.length
      ?`<table class="data-table"><thead><tr><th scope="col">APPOINTMENT</th><th scope="col">PATIENT</th><th scope="col">DOCTOR</th><th scope="col">DATE & TIME</th><th scope="col">STATUS</th><th scope="col">ACTIONS</th></tr></thead><tbody>${rows.map(a=>{
          const p=Store.find("patients",a.patientId),d=Store.find("doctors",a.doctorId);
          return `<tr>
            <td><span class="id-tag">${escapeHTML(a.id)}</span></td>
            <td>${escapeHTML(p?.name||"Deleted patient")}</td>
            <td>${escapeHTML(d?.name||"Deleted doctor")}</td>
            <td>${formatDate(a.date)} · ${formatTime(a.time)}</td>
            <td><div class="status-control">${statusPill(a.status,a.date)}<select class="status-select" data-appointment-status="${escapeHTML(a.id)}" aria-label="Change status for ${escapeHTML(a.id)}"><option ${a.status==="Scheduled"?"selected":""}>Scheduled</option><option ${a.status==="Completed"?"selected":""}>Completed</option><option ${a.status==="Cancelled"?"selected":""}>Cancelled</option></select></div></td>
            <td><div class="action-group">
              <button class="table-action" data-edit-appointment="${escapeHTML(a.id)}" aria-label="Edit appointment ${escapeHTML(a.id)}">Edit</button>
              <button class="table-action" data-delete-appointment="${escapeHTML(a.id)}" aria-label="Delete appointment ${escapeHTML(a.id)}">Delete</button>
            </div></td>
          </tr>`;
        }).join("")}</tbody></table>`
      :emptyState("▣",query||doctorFilter!=="all"||statusFilter!=="all"||dateFilter!=="all"?"No appointments found":"No appointments yet",query||doctorFilter!=="all"||statusFilter!=="all"||dateFilter!=="all"?"No appointments match these filters.":"Book your first appointment to see it here.",query||doctorFilter!=="all"||statusFilter!=="all"||dateFilter!=="all"?"":"Book appointment",query||doctorFilter!=="all"||statusFilter!=="all"||dateFilter!=="all"?"":"new-appointment");
  },
  /* Validate time and doctor availability before saving an appointment. */
  open(id=null){
    const appointment=id?Store.find("appointments",id):null;
    const patients=Store.all("patients"),doctors=Store.all("doctors");
    if(!patients.length||!doctors.length){toast("Add at least one patient and one doctor before booking.",true);return;}
    const doctorOptions=doctors.filter(d=>d.availability==="Available"||d.id===appointment?.doctorId);
    const nextSlot=new Date();nextSlot.setHours(nextSlot.getHours()+1,0,0,0);
    const suggestedDate=`${nextSlot.getFullYear()}-${String(nextSlot.getMonth()+1).padStart(2,"0")}-${String(nextSlot.getDate()).padStart(2,"0")}`;
    const suggestedTime=`${String(nextSlot.getHours()).padStart(2,"0")}:00`;
    openModal({type:"appointments",title:appointment?"Edit appointment":"Book new appointment",eyebrow:"APPOINTMENT DETAILS",saveLabel:appointment?"Save changes":"Book appointment",fields:[
      {name:"patientId",label:"Select patient",type:"select",required:true,value:appointment?.patientId,options:patients.map(p=>({value:p.id,label:`${p.name} (${p.id})`}))},
      {name:"doctorId",label:"Select doctor",type:"select",required:true,value:appointment?.doctorId,options:doctorOptions.map(d=>({value:d.id,label:`${d.name} · ${d.specialization}`}))},
      {name:"date",label:"Appointment date",type:"date",required:true,min:appointment?undefined:todayISO(),value:appointment?.date||suggestedDate},
      {name:"time",label:"Appointment time",type:"time",required:true,value:appointment?.time||suggestedTime},
      {name:"reason",label:"Visit reason",type:"textarea",required:true,full:true,value:appointment?.reason||"",placeholder:"Brief reason for the visit"},
      {name:"status",label:"Status",type:"select",required:true,full:true,value:appointment?.status||"Scheduled",options:["Scheduled","Completed","Cancelled"]}
    ],onSave(values){
      const isPastSlot=values.date<todayISO()||(values.date===todayISO()&&values.time<=new Date().toTimeString().slice(0,5));
      if(isPastSlot&&(!appointment||values.status==="Scheduled"))throw formError("Choose a date and time in the future for a new or scheduled appointment.","date");
      const conflict=Store.all("appointments").some(a=>a.id!==id&&a.doctorId===values.doctorId&&a.date===values.date&&a.time===values.time);
      if(conflict)throw formError("This doctor already has an appointment at that date and time. Choose another slot.","time");
      if(appointment){
        Store.update("appointments",id,values);refreshAll();toast("Appointment updated successfully.");
      }else{
        Store.add("appointments",{id:Store.nextId("appointments"),...values});refreshAll();toast("Appointment booked successfully.");
      }
    }});
  },
  /* Apply the same scheduling constraints when an appointment's status changes. */
  setStatus(id,status){
    const appointment=Store.find("appointments",id);
    if(!appointment||!["Scheduled","Completed","Cancelled"].includes(status))return;
    if(status==="Scheduled"){
      const isPastSlot=appointment.date<todayISO()||(appointment.date===todayISO()&&appointment.time<=new Date().toTimeString().slice(0,5));
      if(isPastSlot){toast("A past appointment cannot be marked as Scheduled.",true);this.render();return;}
      const conflict=Store.all("appointments").some(a=>a.id!==id&&a.doctorId===appointment.doctorId&&a.date===appointment.date&&a.time===appointment.time);
      if(conflict){toast("This doctor already has another appointment at that date and time.",true);this.render();return;}
    }
    Store.update("appointments",id,{status});refreshAll();toast(`Appointment marked ${status.toLowerCase()}.`);
  },
  delete(id){
    const appointment=Store.find("appointments",id);if(!appointment)return;
    if(!confirm(`Permanently delete appointment ${appointment.id}?`))return;
    Store.remove("appointments",id);refreshAll();toast("Appointment deleted.");
  }
};
