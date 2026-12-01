/* LocalStorage data layer. This is browser-local demo storage, not a shared database. */
const Store = (() => {
  const KEY = "carepoint_hms_v1";
  const appointmentStatuses = ["Scheduled", "Completed", "Cancelled"];
  const weekdays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  const defaultWorkingDays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
  let data;

  function dateOffset(days) {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  }

  /* Creates repeatable IDs and relative dates so sample data stays useful over time. */
  function sampleData() {
    const now = new Date();
    const todaySlotStatus = "23:00" > `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}` ? "Scheduled" : "Completed";
    const patients = [
      {id:"P-1001",name:"Aarav Sharma",age:28,gender:"Male",phone:"9876543210",email:"aarav@example.com",createdAt:dateOffset(-20)},
      {id:"P-1002",name:"Priya Verma",age:34,gender:"Female",phone:"9876501234",email:"priya@example.com",createdAt:dateOffset(-18)},
      {id:"P-1003",name:"Rohan Mehta",age:45,gender:"Male",phone:"9811122233",email:"rohan@example.com",createdAt:dateOffset(-15)},
      {id:"P-1004",name:"Ananya Iyer",age:22,gender:"Female",phone:"9822233344",email:"ananya@example.com",createdAt:dateOffset(-10)},
      {id:"P-1005",name:"Kabir Singh",age:51,gender:"Male",phone:"9833344455",email:"kabir@example.com",createdAt:dateOffset(-5)}
    ];
    const doctors = [
      {id:"D-201",name:"Dr. Neha Kapoor",specialization:"Cardiology",phone:"9899001122",email:"neha@carepoint.demo",availability:"Available",workingDays:weekdays,startTime:"08:00",endTime:"23:30"},
      {id:"D-202",name:"Dr. Arjun Rao",specialization:"Orthopedics",phone:"9899002233",email:"arjun@carepoint.demo",availability:"Available",workingDays:["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"],startTime:"09:00",endTime:"18:00"},
      {id:"D-203",name:"Dr. Sana Khan",specialization:"Dermatology",phone:"9899003344",email:"sana@carepoint.demo",availability:"Available",workingDays:weekdays,startTime:"08:00",endTime:"18:00"}
    ];
    const appointments = [
      {id:"A-3001",patientId:"P-1001",doctorId:"D-201",date:dateOffset(-3),time:"10:00",reason:"Regular check-up",status:"Completed"},
      {id:"A-3002",patientId:"P-1002",doctorId:"D-202",date:dateOffset(-1),time:"11:30",reason:"Knee pain consultation",status:"Completed"},
      {id:"A-3003",patientId:"P-1003",doctorId:"D-203",date:dateOffset(0),time:"08:00",reason:"Skin consultation",status:"Completed"},
      {id:"A-3004",patientId:"P-1004",doctorId:"D-201",date:dateOffset(0),time:"23:00",reason:"Heart health review",status:todaySlotStatus},
      {id:"A-3005",patientId:"P-1005",doctorId:"D-202",date:dateOffset(2),time:"09:30",reason:"Shoulder pain consultation",status:"Scheduled"},
      {id:"A-3006",patientId:"P-1001",doctorId:"D-203",date:dateOffset(5),time:"15:00",reason:"Skin follow-up",status:"Cancelled"}
    ];
    return {patients,doctors,appointments};
  }

  function normalizeDoctorSchedules(next) {
    if (!next || !Array.isArray(next.patients) || !Array.isArray(next.doctors) || !Array.isArray(next.appointments)) {
      throw new Error("Invalid saved data.");
    }
    return {
      ...next,
      doctors:next.doctors.map(doctor=>{
        const workingDays=Array.isArray(doctor.workingDays)
          ?[...new Set(doctor.workingDays.filter(day=>weekdays.includes(day)))]
          :defaultWorkingDays;
        const validHours=/^([01]\d|2[0-3]):[0-5]\d$/.test(doctor.startTime||"")
          &&/^([01]\d|2[0-3]):[0-5]\d$/.test(doctor.endTime||"")
          &&doctor.startTime<doctor.endTime;
        const startTime=validHours?doctor.startTime:"09:00";
        const endTime=validHours?doctor.endTime:"17:00";
        return {...doctor,workingDays:workingDays.length?workingDays:defaultWorkingDays,startTime,endTime};
      })
    };
  }

  function isDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) return false;
    const date = new Date(`${value}T00:00:00`);
    return !Number.isNaN(date.getTime())
      && date.getFullYear() === Number(value.slice(0, 4))
      && date.getMonth() + 1 === Number(value.slice(5, 7))
      && date.getDate() === Number(value.slice(8, 10));
  }

  function isEmail(value) {
    return !value || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }

  /* Validate imported records before they can replace the active local workspace. */
  function validateData(next) {
    if (!next || typeof next !== "object" || Array.isArray(next)
      || !Array.isArray(next.patients) || !Array.isArray(next.doctors) || !Array.isArray(next.appointments)) {
      throw new Error("Backup must contain patients, doctors, and appointments arrays.");
    }
    const validateCollection = (items, type, validate) => {
      const ids = new Set();
      items.forEach((item, index) => {
        if (!item || typeof item !== "object" || Array.isArray(item)) throw new Error(`Invalid ${type} record at row ${index + 1}.`);
        if (typeof item.id !== "string" || !/^[A-Za-z0-9_-]+$/.test(item.id) || ids.has(item.id)) {
          throw new Error(`Each ${type} must have a unique, valid ID.`);
        }
        ids.add(item.id);
        validate(item);
      });
      return ids;
    };
    const patientIds = validateCollection(next.patients, "patient", p => {
      if (typeof p.name !== "string" || !p.name.trim()) throw new Error("Each patient needs a name.");
      if (!Number.isInteger(Number(p.age)) || Number(p.age) < 1 || Number(p.age) > 120) throw new Error(`Patient ${p.name} has an invalid age.`);
      if (!["Male", "Female", "Other"].includes(p.gender)) throw new Error(`Patient ${p.name} needs a valid gender.`);
      if (!/^\d{10}$/.test(String(p.phone || ""))) throw new Error(`Patient ${p.name} needs a valid 10-digit phone number.`);
      if (!isEmail(String(p.email || ""))) throw new Error(`Patient ${p.name} has an invalid email address.`);
    });
    const doctorIds = validateCollection(next.doctors, "doctor", d => {
      if (typeof d.name !== "string" || !d.name.trim()) throw new Error("Each doctor needs a name.");
      if (typeof d.specialization !== "string" || !d.specialization.trim()) throw new Error(`Doctor ${d.name} needs a specialization.`);
      if (d.phone && !/^\d{10}$/.test(String(d.phone))) throw new Error(`Doctor ${d.name} has an invalid phone number.`);
      if (!isEmail(String(d.email || ""))) throw new Error(`Doctor ${d.name} has an invalid email address.`);
      if (d.availability && !["Available", "On leave"].includes(d.availability)) throw new Error(`Doctor ${d.name} has an invalid availability.`);
      if (!Array.isArray(d.workingDays) || !d.workingDays.length || d.workingDays.some(day=>!weekdays.includes(day))) throw new Error(`Doctor ${d.name} needs at least one valid working day.`);
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(d.startTime||"") || !/^([01]\d|2[0-3]):[0-5]\d$/.test(d.endTime||"") || d.startTime>=d.endTime) throw new Error(`Doctor ${d.name} needs valid working hours.`);
    });
    const slots = new Set();
    validateCollection(next.appointments, "appointment", a => {
      if (!patientIds.has(a.patientId) || !doctorIds.has(a.doctorId)) throw new Error(`Appointment ${a.id} refers to a missing patient or doctor.`);
      if (!isDate(a.date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(a.time || "")) throw new Error(`Appointment ${a.id} has an invalid date or time.`);
      if (typeof a.reason !== "string" || !a.reason.trim()) throw new Error(`Appointment ${a.id} needs a visit reason.`);
      if (!appointmentStatuses.includes(a.status)) throw new Error(`Appointment ${a.id} has an invalid status.`);
      if (a.status !== "Cancelled") {
        const slot = `${a.doctorId}|${a.date}|${a.time}`;
        if (slots.has(slot)) throw new Error(`More than one active appointment uses the same doctor, date, and time.`);
        slots.add(slot);
      }
    });
    return next;
  }

  function load() {
    try {
      const saved = localStorage.getItem(KEY);
      const parsed = saved ? JSON.parse(saved) : sampleData();
      data = normalizeDoctorSchedules(parsed);
      if (!data || !Array.isArray(data.patients) || !Array.isArray(data.doctors) || !Array.isArray(data.appointments)) throw new Error("Invalid data");
      if (saved && JSON.stringify(parsed)!==JSON.stringify(data)) save();
    } catch (error) {
      data = sampleData();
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
  function replace(next) { data = validateData(normalizeDoctorSchedules(next)); save(); }
  load();
  return {load,save,all,find,add,update,remove,nextId,replace,validateData,sampleData,exportData:()=>JSON.parse(JSON.stringify(data))};
})();
