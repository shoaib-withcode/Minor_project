const Doctors = {
  render() {
    const query=(document.getElementById("doctorSearch")?.value||"").toLowerCase();
    const rows=Store.all("doctors").filter(d=>[d.id,d.name,d.specialization,d.phone].join(" ").toLowerCase().includes(query));
    document.getElementById("doctorCount").textContent=`${rows.length} doctor${rows.length===1?"":"s"}`;
    document.getElementById("doctorsTable").innerHTML=rows.length?`<table class="data-table"><thead><tr><th>DOCTOR</th><th>SPECIALIZATION</th><th>PHONE</th><th>EMAIL</th><th>ACTIONS</th></tr></thead><tbody>${rows.map(d=>`<tr><td><div class="person-cell"><span class="person-dot">${initials(d.name)}</span><span><b>${escapeHTML(d.name)}</b><small>${d.id}</small></span></div></td><td>${escapeHTML(d.specialization)}</td><td>${escapeHTML(d.phone||"—")}</td><td>${escapeHTML(d.email||"—")}</td><td><div class="action-group"><button class="table-action" data-edit-doctor="${d.id}">Edit</button><button class="table-action" data-delete-doctor="${d.id}">Delete</button></div></td></tr>`).join("")}</tbody></table>`:emptyState("⚕","No doctors found","Add a doctor or try a different search.");
  },
  open(id=null){
    const d=id?Store.find("doctors",id):null;
    openModal({type:"doctors",id,title:d?"Edit doctor":"Add new doctor",eyebrow:"DOCTOR DETAILS",fields:[
      {name:"name",label:"Doctor name",required:true,full:true,value:d?.name||"",placeholder:"e.g. Dr. Neha Kapoor"},
      {name:"specialization",label:"Specialization",required:true,value:d?.specialization||"",placeholder:"e.g. Cardiology"},
      {name:"phone",label:"Phone number",required:true,value:d?.phone||"",placeholder:"10-digit phone number"},
      {name:"email",label:"Email address",type:"email",value:d?.email||"",placeholder:"doctor@example.com"},
      {name:"availability",label:"Availability",type:"select",value:d?.availability||"Available",options:["Available","On leave"],full:true}
    ],onSave(values){
      if(!/^\d{10}$/.test(values.phone))throw new Error("Enter a valid 10-digit phone number.");
      if(values.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email))throw new Error("Enter a valid email address.");
      if(d)Store.update("doctors",id,values);else Store.add("doctors",{id:Store.nextId("doctors"),...values});
      refreshAll();toast(d?"Doctor updated successfully.":"Doctor added successfully.");
    }});
  },
  delete(id){
    const d=Store.find("doctors",id);if(!d)return;
    const linked=Store.all("appointments").filter(a=>a.doctorId===id&&a.status!=="Cancelled");
    if(linked.length){toast("This doctor has linked appointments. Cancel or reassign them first.",true);return;}
    if(!confirm(`Delete ${d.name} from the doctor directory?`))return;
    Store.remove("doctors",id);refreshAll();toast("Doctor deleted.");
  }
};