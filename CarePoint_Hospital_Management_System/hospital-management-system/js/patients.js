const Patients = {
  page:1,
  sortKey:"name",
  sortDirection:1,
  render() {
    const admin=canManageRecords(),session=getDemoSession(),visiblePatientIds=new Set(visibleAppointments().map(a=>a.patientId));
    const query = (document.getElementById("patientSearch")?.value||"").toLowerCase();
    const rows = sortRows(Store.all("patients").filter(p => (session?.role!=="doctor"||visiblePatientIds.has(p.id))&&[p.id,p.name,p.phone,p.email].join(" ").toLowerCase().includes(query)),this.sortKey,this.sortDirection);
    document.getElementById("patientCount").textContent = `${rows.length} patient${rows.length===1?"":"s"}`;
    this.page=Math.max(1,Math.min(this.page,Math.max(1,Math.ceil(rows.length/10))));
    const pageRows=rows.slice((this.page-1)*10,this.page*10);
    /* UX fix #5: contextual empty state + #6: scope="col" on headers for screen-reader column association */
    document.getElementById("patientsTable").innerHTML = rows.length
      ? `<table class="data-table"><thead><tr><th scope="col"><button class="sort-button" data-sort-table="patients" data-sort-key="name">PATIENT</button></th><th scope="col"><button class="sort-button" data-sort-table="patients" data-sort-key="age">AGE / GENDER</button></th><th scope="col"><button class="sort-button" data-sort-table="patients" data-sort-key="phone">PHONE</button></th><th scope="col"><button class="sort-button" data-sort-table="patients" data-sort-key="createdAt">REGISTERED</button></th>${admin?'<th scope="col">ACTIONS</th>':""}</tr></thead><tbody>${pageRows.map(p=>`<tr>
          <td><div class="person-cell"><span class="person-dot" aria-hidden="true">${escapeHTML(initials(p.name))}</span><span><button class="person-view" data-view-patient="${escapeHTML(p.id)}">${escapeHTML(p.name)}</button><small>${escapeHTML(p.id)}</small></span></div></td>
          <td>${escapeHTML(p.age)} yrs · ${escapeHTML(p.gender)}</td>
          <td>${escapeHTML(p.phone||"—")}</td>
          <td>${formatDate(p.createdAt)}</td>
          ${admin?`<td><div class="action-group">
            <button class="table-action" data-edit-patient="${escapeHTML(p.id)}" aria-label="Edit ${escapeHTML(p.name)}">Edit</button>
            <button class="table-action" data-delete-patient="${escapeHTML(p.id)}" aria-label="Delete ${escapeHTML(p.name)}">Delete</button>
          </div></td>`:""}
        </tr>`).join("")}</tbody></table>${paginationMarkup("patients",this.page,rows.length)}`
      : emptyState("♙",query?"No patients found":"No patients yet",query?"No patients match your search.":"Add your first patient to get started.",admin&&!query?"Add patient":"",admin&&!query?"new-patient":"");
  },
  toggleSort(key){this.sortDirection=this.sortKey===key?-this.sortDirection:1;this.sortKey=key;this.page=1;this.render();},
  setPage(page){this.page=page;this.render();},
  open(id=null) {
    if(!requireAdminPermission())return;
    const p = id ? Store.find("patients",id) : null;
    /* UX fix #4: saveLabel matches the action */
    openModal({type:"patients",id,title:p?"Edit patient":"Add new patient",eyebrow:"PATIENT DETAILS",saveLabel:p?"Save changes":"Add patient",fields:[
      {name:"name",label:"Full name",required:true,placeholder:"e.g. Aarav Sharma",full:true,value:p?.name||""},
      {name:"age",label:"Age",type:"number",required:true,min:1,max:120,validation:"age",value:p?.age??"",placeholder:"Age in years"},
      {name:"gender",label:"Gender",type:"select",required:true,value:p?.gender||"Male",options:["Male","Female","Other"]},
      {name:"phone",label:"Phone number",required:true,validation:"phone",value:p?.phone||"",placeholder:"10-digit phone number"},
      {name:"email",label:"Email address",type:"email",validation:"email",value:p?.email||"",placeholder:"name@example.com"},
    ],onSave(values){
      if(!requireAdminPermission())return;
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
    if(!requireAdminPermission())return;
    const p=Store.find("patients",id); if(!p)return;
    const linked=Store.all("appointments").filter(a=>a.patientId===id);
    if(!confirm(`Delete ${p.name}?${linked.length?` This will also delete ${linked.length} linked appointment(s).`:""}`))return;
    linked.forEach(a=>Store.remove("appointments",a.id)); Store.remove("patients",id); refreshAll(); toast("Patient record deleted.");
  }
};
