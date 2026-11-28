const Patients = {
  render() {
    const query = (document.getElementById("patientSearch")?.value||"").toLowerCase();
    const rows = Store.all("patients").filter(p => [p.id,p.name,p.phone,p.email].join(" ").toLowerCase().includes(query));
    document.getElementById("patientCount").textContent = `${rows.length} patient${rows.length===1?"":"s"}`;
    document.getElementById("patientsTable").innerHTML = rows.length ? `<table class="data-table"><thead><tr><th>PATIENT</th><th>AGE / GENDER</th><th>PHONE</th><th>REGISTERED</th><th>ACTIONS</th></tr></thead><tbody>${rows.map(p=>`<tr><td><div class="person-cell"><span class="person-dot">${initials(p.name)}</span><span><b>${escapeHTML(p.name)}</b><small>${p.id}</small></span></div></td><td>${p.age} yrs · ${escapeHTML(p.gender)}</td><td>${escapeHTML(p.phone||"—")}</td><td>${formatDate(p.createdAt)}</td><td><div class="action-group"><button class="table-action" data-edit-patient="${p.id}">Edit</button><button class="table-action" data-delete-patient="${p.id}">Delete</button></div></td></tr>`).join("")}</tbody></table>` : emptyState("♙","No patients found","Add a patient or try a different search.");
  },
  open(id=null) {
    const p = id ? Store.find("patients",id) : null;
    openModal({type:"patients",id,title:p?"Edit patient":"Add new patient",eyebrow:"PATIENT DETAILS",fields:[
      {name:"name",label:"Full name",required:true,placeholder:"e.g. Aarav Sharma",full:true,value:p?.name||""},
      {name:"age",label:"Age",type:"number",required:true,min:0,max:120,value:p?.age??"",placeholder:"Age in years"},
      {name:"gender",label:"Gender",type:"select",required:true,value:p?.gender||"Male",options:["Male","Female","Other"]},
      {name:"phone",label:"Phone number",required:true,value:p?.phone||"",placeholder:"10-digit phone number"},
      {name:"email",label:"Email address",type:"email",value:p?.email||"",placeholder:"name@example.com"},
    ],onSave(values){
      if(!/^\d{10}$/.test(values.phone)) throw new Error("Enter a valid 10-digit phone number.");
      if(values.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) throw new Error("Enter a valid email address.");
      const duplicate=Store.all("patients").some(x=>x.phone===values.phone&&x.id!==id);
      if(duplicate) throw new Error("A patient with this phone number already exists.");
      if(p) Store.update("patients",id,values);
      else Store.add("patients",{id:Store.nextId("patients"),...values,createdAt:todayISO()});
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