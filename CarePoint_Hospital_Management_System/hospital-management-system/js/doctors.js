const doctorWeekdays=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
function doctorTodayStatus(doctor){
  const day=doctorWeekdays[(new Date().getDay()+6)%7];
  return doctor.availability==="Available"&&(doctor.workingDays||doctorWeekdays.slice(0,5)).includes(day)?"Available today":"Off today";
}
const Doctors = {
  page:1,
  sortKey:"name",
  sortDirection:1,
  render() {
    const admin=canManageRecords(),session=getDemoSession();
    const query=(document.getElementById("doctorSearch")?.value||"").toLowerCase();
    const rows=sortRows(Store.all("doctors").filter(d=>(session?.role!=="doctor"||d.id===session.doctorId)&&[d.id,d.name,d.specialization,d.phone].join(" ").toLowerCase().includes(query)),this.sortKey,this.sortDirection);
    document.getElementById("doctorCount").textContent=`${rows.length} doctor${rows.length===1?"":"s"}`;
    this.page=Math.max(1,Math.min(this.page,Math.max(1,Math.ceil(rows.length/10))));
    const pageRows=rows.slice((this.page-1)*10,this.page*10);
    /* UX fix #5: contextual empty state + #6: scope="col" on table headers */
    document.getElementById("doctorsTable").innerHTML=rows.length
      ?`<table class="data-table"><thead><tr><th scope="col"><button class="sort-button" data-sort-table="doctors" data-sort-key="name">DOCTOR</button></th><th scope="col"><button class="sort-button" data-sort-table="doctors" data-sort-key="specialization">SPECIALIZATION</button></th><th scope="col"><button class="sort-button" data-sort-table="doctors" data-sort-key="phone">PHONE</button></th><th scope="col"><button class="sort-button" data-sort-table="doctors" data-sort-key="email">EMAIL</button></th><th scope="col"><button class="sort-button" data-sort-table="doctors" data-sort-key="availability">AVAILABILITY</button></th>${admin?'<th scope="col">ACTIONS</th>':""}</tr></thead><tbody>${pageRows.map(d=>`<tr>
          <td><div class="person-cell"><span class="person-dot" aria-hidden="true">${escapeHTML(initials(d.name))}</span><span><button class="person-view" data-view-doctor="${escapeHTML(d.id)}">${escapeHTML(d.name)}</button><small>${escapeHTML(d.id)}</small></span></div></td>
          <td>${escapeHTML(d.specialization)}</td>
          <td>${escapeHTML(d.phone||"—")}</td>
          <td>${escapeHTML(d.email||"—")}</td>
          <td><div class="doctor-availability"><span class="status-pill ${d.availability==="Available"?"status-upcoming":"status-cancelled"}">${escapeHTML(d.availability)}</span><span class="status-pill ${doctorTodayStatus(d)==="Available today"?"status-completed":"status-cancelled"}">${escapeHTML(doctorTodayStatus(d))}</span></div></td>
          ${admin?`<td><div class="action-group">
            <button class="table-action" data-edit-doctor="${escapeHTML(d.id)}" aria-label="Edit ${escapeHTML(d.name)}">Edit</button>
            <button class="table-action" data-delete-doctor="${escapeHTML(d.id)}" aria-label="Delete ${escapeHTML(d.name)}">Delete</button>
          </div></td>`:""}
        </tr>`).join("")}</tbody></table>${paginationMarkup("doctors",this.page,rows.length)}`
      :emptyState("⚕",query?"No doctors found":"No doctors yet",query?"No doctors match your search.":"Add your first doctor to the directory.",admin&&!query?"Add doctor":"",admin&&!query?"new-doctor":"");
  },
  toggleSort(key){this.sortDirection=this.sortKey===key?-this.sortDirection:1;this.sortKey=key;this.page=1;this.render();},
  setPage(page){this.page=page;this.render();},
  open(id=null){
    if(!requireAdminPermission())return;
    const d=id?Store.find("doctors",id):null;
    /* UX fix #4: saveLabel matches the action */
    openModal({type:"doctors",id,title:d?"Edit doctor":"Add new doctor",eyebrow:"DOCTOR DETAILS",saveLabel:d?"Save changes":"Add doctor",fields:[
      {name:"name",label:"Doctor name",required:true,full:true,value:d?.name||"",placeholder:"e.g. Dr. Neha Kapoor"},
      {name:"specialization",label:"Specialization",required:true,value:d?.specialization||"",placeholder:"e.g. Cardiology"},
      {name:"phone",label:"Phone number",validation:"phone",value:d?.phone||"",placeholder:"10-digit phone number"},
      {name:"email",label:"Email address",type:"email",validation:"email",value:d?.email||"",placeholder:"doctor@example.com"},
      {name:"availability",label:"Availability",type:"select",value:d?.availability||"Available",options:["Available","On leave"],full:true},
      {name:"workingDays",label:"Working days",type:"checkboxes",required:true,full:true,value:d?.workingDays||["Monday","Tuesday","Wednesday","Thursday","Friday"],options:doctorWeekdays},
      {name:"startTime",label:"Start time",type:"time",required:true,value:d?.startTime||"09:00"},
      {name:"endTime",label:"End time",type:"time",required:true,value:d?.endTime||"17:00"}
    ],onSave(values){
      if(!requireAdminPermission())return;
      const name=values.name.trim();
      if(values.startTime>=values.endTime)throw formError("End time must be after start time.","endTime");
      if(!values.workingDays.length)throw formError("Select at least one working day.","workingDays");
      if(d)Store.update("doctors",id,{...values,name});else Store.add("doctors",{id:Store.nextId("doctors"),...values,name});
      refreshAll();toast(d?"Doctor updated successfully.":"Doctor added successfully.");
    }});
  },
  delete(id){
    if(!requireAdminPermission())return;
    const d=Store.find("doctors",id);if(!d)return;
    const linked=Store.all("appointments").filter(a=>a.doctorId===id);
    if(linked.length){toast(`${d.name} has ${linked.length} linked appointment(s). Delete or reassign them first.`,true);return;}
    if(!confirm(`Delete ${d.name} from the doctor directory?`))return;
    Store.remove("doctors",id);refreshAll();toast("Doctor deleted.");
  }
};
