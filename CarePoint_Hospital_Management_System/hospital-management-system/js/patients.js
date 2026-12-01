const Patients = {
  render() {
    const query = (document.getElementById("patientSearch")?.value||"").toLowerCase();
    const rows = Store.all("patients").filter(p => [p.id,p.name,p.phone,p.email].join(" ").toLowerCase().includes(query));
    document.getElementById("patientCount").textContent = `${rows.length} patient${rows.length===1?"":"s"}`;
    /* UX fix #5: contextual empty state + #6: scope="col" on headers for screen-reader column association */
    document.getElementById("patientsTable").innerHTML = rows.length
      ? `<table class="data-table"><thead><tr><th scope="col">PATIENT</th><th scope="col">AGE / GENDER</th><th scope="col">PHONE</th><th scope="col">REGISTERED</th><th scope="col">ACTIONS</th></tr></thead><tbody>${rows.map(p=>`<tr>
          <td><div class="person-cell"><span class="person-dot" aria-hidden="true">${escapeHTML(initials(p.name))}</span><span><b>${escapeHTML(p.name)}</b><small>${escapeHTML(p.id)}</small></span></div></td>
          <td>${escapeHTML(p.age)} yrs · ${escapeHTML(p.gender)}</td>
          <td>${escapeHTML(p.phone||"—")}</td>
          <td>${formatDate(p.createdAt)}</td>
          <td><div class="action-group">
            <button class="table-action" data-edit-patient="${escapeHTML(p.id)}" aria-label="Edit ${escapeHTML(p.name)}">Edit</button>
            <button class="table-action" data-delete-patient="${escapeHTML(p.id)}" aria-label="Delete ${escapeHTML(p.name)}">Delete</button>
          </div></td>
        </tr>`).join("")}</tbody></table>`
      : emptyState("♙",query?"No patients found":"No patients yet",query?"No patients match your search.":"Add your first patient to get started.",query?"":"Add patient",query?"":"new-patient");
  },
  open(id=null) {
    const p = id ? Store.find("patients",id) : null;
    /* UX fix #4: saveLabel matches the action */
    openModal({type:"patients",id,title:p?"Edit patient":"Add new patient",eyebrow:"PATIENT DETAILS",saveLabel:p?"Save changes":"Add patient",fields:[
      {name:"name",label:"Full name",required:true,placeholder:"e.g. Aarav Sharma",full:true,value:p?.name||""},
      {name:"age",label:"Age",type:"number",required:true,min:1,max:120,validation:"age",value:p?.age??"",placeholder:"Age in years"},
      {name:"gender",label:"Gender",type:"select",required:true,value:p?.gender||"Male",options:["Male","Female","Other"]},
      {name:"phone",label:"Phone number",required:true,validation:"phone",value:p?.phone||"",placeholder:"10-digit phone number"},
      {name:"email",label:"Email address",type:"email",validation:"email",value:p?.email||"",placeholder:"name@example.com"},
    ],onSave(values){
      const name=values.name.trim();
      const duplicate=Store.all("patients").some(x=>x.phone===values.phone&&x.id!==id);
      if(duplicate) throw formError("A patient with this phone number already exists.","phone");
      values.age=Number(values.age);
      if(p) Store.update("patients",id,{...values,name});
      else Store.add("patients",{id:Store.nextId("patients"),...values,name,createdAt:todayISO()});
      refreshAll(); toast(p?"Patient updated successfully.":"Patient registered successfully.");
    }});
  },
  delete(id) {
    const p=Store.find("patients",id); if(!p)return;
    const linked=Store.all("appointments").filter(a=>a.patientId===id);
    if(!confirm(`Delete ${p.name}?${linked.length?` This will also delete ${linked.length} linked appointment(s).`:""}`))return;
    linked.forEach(a=>Store.remove("appointments",a.id)); Store.remove("patients",id); refreshAll(); toast("Patient record deleted.");
  }
};
