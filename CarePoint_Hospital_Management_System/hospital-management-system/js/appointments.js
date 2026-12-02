const Appointments = {
  page:1,
  sortKey:"dateTime",
  sortDirection:1,
  render(){
    const session=getDemoSession(),admin=session?.role==="admin";
    const query=(document.getElementById("appointmentSearch")?.value||"").toLowerCase();
    const dateFilter=document.getElementById("appointmentFilter")?.value||"all";
    let doctorFilter=document.getElementById("appointmentDoctorFilter")?.value||"all";
    const statusFilter=document.getElementById("appointmentStatusFilter")?.value||"all";
    const doctorSelect=document.getElementById("appointmentDoctorFilter");
    const selectedDoctor=doctorSelect.value;
    const availableDoctors=Store.all("doctors").filter(d=>session?.role!=="doctor"||d.id===session.doctorId);
    doctorSelect.innerHTML=`<option value="all">All doctors</option>${availableDoctors.map(d=>`<option value="${escapeHTML(d.id)}">${escapeHTML(d.name)} · ${escapeHTML(d.specialization)}</option>`).join("")}`;
    doctorSelect.value=selectedDoctor==="all"||availableDoctors.some(d=>d.id===selectedDoctor)?selectedDoctor:"all";
    doctorFilter=doctorSelect.value;

    const rows=sortRows(visibleAppointments().filter(a=>{
      const p=Store.find("patients",a.patientId),d=Store.find("doctors",a.doctorId);
      const text=[a.id,p?.name,d?.name,a.reason].join(" ").toLowerCase();
      const dateMatch=dateFilter==="all"||(dateFilter==="upcoming"&&isFutureSlot(a))||(dateFilter==="past"&&!isFutureSlot(a));
      return text.includes(query)&&dateMatch&&(doctorFilter==="all"||a.doctorId===doctorFilter)&&(statusFilter==="all"||a.status===statusFilter);
    }),this.sortKey,this.sortDirection);
    document.getElementById("appointmentCount").textContent=`${rows.length} appointment${rows.length===1?"":"s"}`;
    this.page=Math.max(1,Math.min(this.page,Math.max(1,Math.ceil(rows.length/10))));
    const pageRows=rows.slice((this.page-1)*10,this.page*10);
    document.getElementById("appointmentsTable").innerHTML=rows.length
      ?`<table class="data-table appointments-table"><thead><tr><th scope="col"><button class="sort-button" data-sort-table="appointments" data-sort-key="id">APPOINTMENT</button></th><th scope="col"><button class="sort-button" data-sort-table="appointments" data-sort-key="patientName">PATIENT</button></th><th scope="col"><button class="sort-button" data-sort-table="appointments" data-sort-key="doctorName">DOCTOR</button></th><th scope="col"><button class="sort-button" data-sort-table="appointments" data-sort-key="dateTime">DATE & TIME</button></th><th scope="col"><button class="sort-button" data-sort-table="appointments" data-sort-key="status">STATUS</button></th><th scope="col">ACTIONS</th></tr></thead><tbody>${pageRows.map(a=>{
          const p=Store.find("patients",a.patientId),d=Store.find("doctors",a.doctorId);
          return `<tr>
            <td><span class="id-tag">${escapeHTML(a.id)}</span></td>
            <td><button class="person-view" data-view-patient="${escapeHTML(p?.id||"")}">${escapeHTML(p?.name||"Deleted patient")}</button></td>
            <td><button class="person-view" data-view-doctor="${escapeHTML(d?.id||"")}">${escapeHTML(d?.name||"Deleted doctor")}</button></td>
            <td>${formatDate(a.date)} · ${formatTime(a.time)}</td>
            <td>${canChangeAppointmentStatus(a.id)?`<div class="status-control">${statusPill(a.status,a.date)}<select class="status-select" data-appointment-status="${escapeHTML(a.id)}" aria-label="Change status for ${escapeHTML(a.id)}"><option ${a.status==="Scheduled"?"selected":""}>Scheduled</option><option ${a.status==="Completed"?"selected":""}>Completed</option><option ${a.status==="Cancelled"?"selected":""}>Cancelled</option></select></div>`:statusPill(a.status,a.date)}</td>
            <td><div class="action-group">
              ${admin?`<button class="table-action" data-edit-appointment="${escapeHTML(a.id)}" aria-label="Edit appointment ${escapeHTML(a.id)}" title="Edit">✎</button>
              <button class="table-action" data-delete-appointment="${escapeHTML(a.id)}" aria-label="Delete appointment ${escapeHTML(a.id)}" title="Delete">×</button>`:""}
              <button class="table-action" data-print-appointment="${escapeHTML(a.id)}" aria-label="Print slip for appointment ${escapeHTML(a.id)}" title="Print slip">▣</button>
            </div></td>
          </tr>`;
        }).join("")}</tbody></table>${paginationMarkup("appointments",this.page,rows.length)}`
      :emptyState("▣",query||doctorFilter!=="all"||statusFilter!=="all"||dateFilter!=="all"?"No appointments found":"No appointments yet",query||doctorFilter!=="all"||statusFilter!=="all"||dateFilter!=="all"?"No appointments match these filters.":"Book your first appointment to see it here.",admin&&!query&&doctorFilter==="all"&&statusFilter==="all"&&dateFilter==="all"?"Book appointment":"",admin&&!query&&doctorFilter==="all"&&statusFilter==="all"&&dateFilter==="all"?"new-appointment":"");
  },
  toggleSort(key){this.sortDirection=this.sortKey===key?-this.sortDirection:1;this.sortKey=key;this.page=1;this.render();},
  setPage(page){this.page=page;this.render();},
  /* Validate time and doctor availability before saving an appointment. */
  open(id=null,prefill={}){
    if(!requireAdminPermission())return;
    const appointment=id?Store.find("appointments",id):null;
    const patients=Store.all("patients"),doctors=Store.all("doctors");
    if(!patients.length||!doctors.length){toast("Add at least one patient and one doctor before booking.",true);return;}
    const doctorOptions=doctors.filter(d=>d.availability==="Available"||d.id===appointment?.doctorId||d.id===prefill.doctorId);
    const nextSlot=new Date();nextSlot.setHours(nextSlot.getHours()+1,0,0,0);
    const suggestedDate=`${nextSlot.getFullYear()}-${String(nextSlot.getMonth()+1).padStart(2,"0")}-${String(nextSlot.getDate()).padStart(2,"0")}`;
    const suggestedTime=`${String(nextSlot.getHours()).padStart(2,"0")}:00`;
    openModal({type:"appointments",title:appointment?"Edit appointment":"Book new appointment",eyebrow:"APPOINTMENT DETAILS",saveLabel:appointment?"Save changes":"Book appointment",fields:[
      {name:"patientId",label:"Select patient",type:"select",required:true,value:appointment?.patientId||prefill.patientId,options:patients.map(p=>({value:p.id,label:`${p.name} (${p.id})`}))},
      {name:"doctorId",label:"Select doctor",type:"select",required:true,value:appointment?.doctorId||prefill.doctorId,options:doctorOptions.map(d=>({value:d.id,label:`${d.name} · ${d.specialization}`}))},
      {name:"date",label:"Appointment date",type:"date",required:true,min:appointment?undefined:todayISO(),value:appointment?.date||suggestedDate},
      {name:"time",label:"Appointment time",type:"time",required:true,value:appointment?.time||suggestedTime},
      {name:"reason",label:"Visit reason",type:"textarea",required:true,full:true,value:appointment?.reason||"",placeholder:"Brief reason for the visit"},
      {name:"status",label:"Status",type:"select",required:true,full:true,value:appointment?.status||"Scheduled",options:["Scheduled","Completed","Cancelled"]}
    ],onSave(values){
      if(!requireAdminPermission())return;
      const isPastSlot=values.date<todayISO()||(values.date===todayISO()&&values.time<=new Date().toTimeString().slice(0,5));
      if(isPastSlot&&(!appointment||values.status==="Scheduled"))throw formError("Choose a date and time in the future for a new or scheduled appointment.","date");
      if(!appointment||values.status==="Scheduled"){
        const scheduleError=doctorScheduleCheck(Store.find("doctors",values.doctorId),values.date,values.time);
        if(scheduleError)throw formError(scheduleError.message,scheduleError.field);
      }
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
    if(!canChangeAppointmentStatus(id)){denyPermission();this.render();return;}
    if(status==="Scheduled"){
      const isPastSlot=appointment.date<todayISO()||(appointment.date===todayISO()&&appointment.time<=new Date().toTimeString().slice(0,5));
      if(isPastSlot){toast("A past appointment cannot be marked as Scheduled.",true);this.render();return;}
      const scheduleError=doctorScheduleCheck(Store.find("doctors",appointment.doctorId),appointment.date,appointment.time);
      if(scheduleError){toast(scheduleError.message,true);this.render();return;}
      const conflict=Store.all("appointments").some(a=>a.id!==id&&a.doctorId===appointment.doctorId&&a.date===appointment.date&&a.time===appointment.time);
      if(conflict){toast("This doctor already has another appointment at that date and time.",true);this.render();return;}
    }
    Store.update("appointments",id,{status});refreshAll();toast(`Appointment marked ${status.toLowerCase()}.`);
  },
  delete(id){
    if(!requireAdminPermission())return;
    const appointment=Store.find("appointments",id);if(!appointment)return;
    if(!confirm(`Permanently delete appointment ${appointment.id}?`))return;
    Store.remove("appointments",id);refreshAll();toast("Appointment deleted.");
  },
  printSlip(id){
    const appointment=Store.find("appointments",id);if(!appointment)return;
    const patient=Store.find("patients",appointment.patientId),doctor=Store.find("doctors",appointment.doctorId);
    document.getElementById("printSlip").innerHTML=`<div class="print-slip-brand">✚ CarePoint</div><p class="eyebrow">APPOINTMENT SLIP</p><h1>CarePoint Hospital</h1><p class="print-slip-subtitle">Please keep this slip for your visit.</p><dl class="print-slip-facts"><div><dt>Appointment ID</dt><dd>${escapeHTML(appointment.id)}</dd></div><div><dt>Patient</dt><dd>${escapeHTML(patient?.name||"Unknown patient")}</dd></div><div><dt>Doctor</dt><dd>${escapeHTML(doctor?.name||"Unknown doctor")}</dd></div><div><dt>Date</dt><dd>${escapeHTML(formatDate(appointment.date))}</dd></div><div><dt>Time</dt><dd>${escapeHTML(formatTime(appointment.time))}</dd></div><div><dt>Status</dt><dd>${escapeHTML(appointment.status)}</dd></div></dl>`;
    window.print();
  }
};
