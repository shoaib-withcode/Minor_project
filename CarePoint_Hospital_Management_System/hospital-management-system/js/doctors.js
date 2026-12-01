const Doctors = {
  render() {
    const query=(document.getElementById("doctorSearch")?.value||"").toLowerCase();
    const rows=Store.all("doctors").filter(d=>[d.id,d.name,d.specialization,d.phone].join(" ").toLowerCase().includes(query));
    document.getElementById("doctorCount").textContent=`${rows.length} doctor${rows.length===1?"":"s"}`;
    /* UX fix #5: contextual empty state + #6: scope="col" on table headers */
    document.getElementById("doctorsTable").innerHTML=rows.length
      ?`<table class="data-table"><thead><tr><th scope="col">DOCTOR</th><th scope="col">SPECIALIZATION</th><th scope="col">PHONE</th><th scope="col">EMAIL</th><th scope="col">AVAILABILITY</th><th scope="col">ACTIONS</th></tr></thead><tbody>${rows.map(d=>`<tr>
          <td><div class="person-cell"><span class="person-dot" aria-hidden="true">${escapeHTML(initials(d.name))}</span><span><b>${escapeHTML(d.name)}</b><small>${escapeHTML(d.id)}</small></span></div></td>
          <td>${escapeHTML(d.specialization)}</td>
          <td>${escapeHTML(d.phone||"—")}</td>
          <td>${escapeHTML(d.email||"—")}</td>
          <td><span class="status-pill ${d.availability==="Available"?"status-upcoming":"status-cancelled"}">${escapeHTML(d.availability)}</span></td>
          <td><div class="action-group">
            <button class="table-action" data-edit-doctor="${escapeHTML(d.id)}" aria-label="Edit ${escapeHTML(d.name)}">Edit</button>
            <button class="table-action" data-delete-doctor="${escapeHTML(d.id)}" aria-label="Delete ${escapeHTML(d.name)}">Delete</button>
          </div></td>
        </tr>`).join("")}</tbody></table>`
      :emptyState("⚕",query?"No doctors found":"No doctors yet",query?"No doctors match your search.":"Add your first doctor to the directory.",query?"":"Add doctor",query?"":"new-doctor");
  },
  open(id=null){
    const d=id?Store.find("doctors",id):null;
    /* UX fix #4: saveLabel matches the action */
    openModal({type:"doctors",id,title:d?"Edit doctor":"Add new doctor",eyebrow:"DOCTOR DETAILS",saveLabel:d?"Save changes":"Add doctor",fields:[
      {name:"name",label:"Doctor name",required:true,full:true,value:d?.name||"",placeholder:"e.g. Dr. Neha Kapoor"},
      {name:"specialization",label:"Specialization",required:true,value:d?.specialization||"",placeholder:"e.g. Cardiology"},
      {name:"phone",label:"Phone number",validation:"phone",value:d?.phone||"",placeholder:"10-digit phone number"},
      {name:"email",label:"Email address",type:"email",validation:"email",value:d?.email||"",placeholder:"doctor@example.com"},
      {name:"availability",label:"Availability",type:"select",value:d?.availability||"Available",options:["Available","On leave"],full:true}
    ],onSave(values){
      const name=values.name.trim();
      if(d)Store.update("doctors",id,{...values,name});else Store.add("doctors",{id:Store.nextId("doctors"),...values,name});
      refreshAll();toast(d?"Doctor updated successfully.":"Doctor added successfully.");
    }});
  },
  delete(id){
    const d=Store.find("doctors",id);if(!d)return;
    const linked=Store.all("appointments").filter(a=>a.doctorId===id);
    if(linked.length){toast(`${d.name} has ${linked.length} linked appointment(s). Delete or reassign them first.`,true);return;}
    if(!confirm(`Delete ${d.name} from the doctor directory?`))return;
    Store.remove("doctors",id);refreshAll();toast("Doctor deleted.");
  }
};
