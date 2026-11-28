/* LocalStorage data layer. This is browser-local demo storage, not a shared database. */
const Store = (() => {
  const KEY = "carepoint_hms_v1";
  const seed = {
    patients: [
      {id:"P-1001",name:"Aarav Sharma",age:28,gender:"Male",phone:"9876543210",email:"aarav@example.com",createdAt:"2026-11-20"},
      {id:"P-1002",name:"Priya Verma",age:34,gender:"Female",phone:"9876501234",email:"priya@example.com",createdAt:"2026-11-21"},
      {id:"P-1003",name:"Rohan Mehta",age:45,gender:"Male",phone:"9811122233",email:"rohan@example.com",createdAt:"2026-11-23"}
    ],
    doctors: [
      {id:"D-201",name:"Dr. Neha Kapoor",specialization:"Cardiology",phone:"9899001122",email:"neha@carepoint.demo",availability:"Available"},
      {id:"D-202",name:"Dr. Arjun Rao",specialization:"Orthopedics",phone:"9899002233",email:"arjun@carepoint.demo",availability:"Available"},
      {id:"D-203",name:"Dr. Sana Khan",specialization:"Dermatology",phone:"9899003344",email:"sana@carepoint.demo",availability:"Available"}
    ],
    appointments: [
      {id:"A-3001",patientId:"P-1001",doctorId:"D-201",date:"2026-11-29",time:"10:00",reason:"Regular check-up",status:"Scheduled"},
      {id:"A-3002",patientId:"P-1002",doctorId:"D-202",date:"2026-11-30",time:"11:30",reason:"Knee pain consultation",status:"Scheduled"},
      {id:"A-3003",patientId:"P-1003",doctorId:"D-203",date:"2026-11-27",time:"12:00",reason:"Skin consultation",status:"Completed"}
    ]
  };
  let data;
  function load() {
    try {
      const saved = localStorage.getItem(KEY);
      data = saved ? JSON.parse(saved) : structuredClone(seed);
      if (!data || !Array.isArray(data.patients) || !Array.isArray(data.doctors) || !Array.isArray(data.appointments)) throw new Error("Invalid data");
    } catch (error) {
      data = structuredClone(seed);
      save();
    }
    return data;
  }
  function save() { localStorage.setItem(KEY, JSON.stringify(data)); }
  function all(type) { return [...data[type]]; }
  function find(type,id) { return data[type].find(item => item.id === id); }
  function add(type,item) { data[type].unshift(item); save(); return item; }
  function update(type,id,changes) {
    const index = data[type].findIndex(item => item.id === id);
    if (index < 0) return false;
    data[type][index] = {...data[type][index],...changes}; save(); return true;
  }
  function remove(type,id) { data[type] = data[type].filter(item => item.id !== id); save(); }
  function nextId(type) {
    const prefix = {patients:"P",doctors:"D",appointments:"A"}[type];
    const max = data[type].reduce((n,item) => Math.max(n,Number((item.id||"").split("-")[1])||0), type==="patients"?1000:type==="doctors"?200:3000);
    return `${prefix}-${max+1}`;
  }
  function replace(next) {
    if (!next || !Array.isArray(next.patients) || !Array.isArray(next.doctors) || !Array.isArray(next.appointments)) throw new Error("Backup file format is not valid.");
    data = next; save();
  }
  load();
  return {load,save,all,find,add,update,remove,nextId,replace,exportData:()=>JSON.parse(JSON.stringify(data))};
})();