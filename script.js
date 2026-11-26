const STORE = "medisphere_web_demo_v1";
const SLOTS = ["09:00","10:00","11:00","12:00","14:00","15:00","16:00"];
let db = loadDB();
let currentUser = null;
let currentPage = "dashboard";
let toastTimer;

function loadDB(){
  try{
    const saved = JSON.parse(localStorage.getItem(STORE));
    if(saved && Array.isArray(saved.users) && Array.isArray(saved.doctors) && Array.isArray(saved.appointments)) return saved;
  }catch(e){}
  const initial = {
    users:[{id:1,name:"Admin",email:"admin@gmail.com",password:"admin123",role:"admin"}],
    doctors:[
      {id:1,name:"Dr. Sharma",specialization:"Cardiology"},
      {id:2,name:"Dr. Mehta",specialization:"Neurology"}
    ],
    appointments:[],
    nextUserId:2,nextDoctorId:3,nextAppointmentId:1
  };
  localStorage.setItem(STORE,JSON.stringify(initial));
  return initial;
}
function saveDB(){localStorage.setItem(STORE,JSON.stringify(db))}
function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function notify(message){
  const el=document.getElementById("toast");el.textContent=message;el.classList.add("show");
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),2600);
}
function initials(name){return (name||"?").split(/\s+/).map(x=>x[0]).slice(0,2).join("").toUpperCase()}
function userById(id){return db.users.find(u=>u.id===id)}
function doctorById(id){return db.doctors.find(d=>d.id===id)}
function isActive(a){return a.status==="Booked"}
function activeAtDoctor(doctorId,date,time){return db.appointments.some(a=>isActive(a)&&a.doctorId===doctorId&&a.date===date&&a.time===time)}
function patientBusy(patientId,date,time){return db.appointments.some(a=>isActive(a)&&a.patientId===patientId&&a.date===date&&a.time===time)}
function freeSlots(doctorId,date,patientId=0){return SLOTS.filter(t=>!activeAtDoctor(doctorId,date,t)&&(!patientId||!patientBusy(patientId,date,t)))}
function countBooked(doctorId,date){return db.appointments.filter(a=>isActive(a)&&a.doctorId===doctorId&&a.date===date).length}
function validDate(d){if(!/^\d{2}-\d{2}-\d{4}$/.test(d))return false;const [day,month,year]=d.split("-").map(Number);const dt=new Date(year,month-1,day);return dt.getFullYear()===year&&dt.getMonth()===month-1&&dt.getDate()===day}
function dateParts(d){return d.split("-")}
function dateLabel(d){const [day,month,year]=dateParts(d);return `${day}/${month}/${year}`}
function sortedAppointments(list){return [...list].sort((a,b)=>{const da=dateParts(a.date).reverse().join("-"),dbb=dateParts(b.date).reverse().join("-");return da.localeCompare(dbb)||a.time.localeCompare(b.time)})}
function addAppointment(patientId,doctorId,date,time){
  if(db.appointments.length>=50){notify("Appointment list is full in this demo.");return false}
  if(activeAtDoctor(doctorId,date,time)){notify("That doctor's slot is already booked.");return false}
  if(patientBusy(patientId,date,time)){notify("You already have an appointment at that time.");return false}
  db.appointments.push({id:db.nextAppointmentId++,patientId,doctorId,date,time,status:"Booked"});
  saveDB();return true;
}
const navItems=[
  {id:"dashboard",label:"Dashboard",icon:"⌂",roles:["admin","patient"]},
  {id:"doctors",label:"Doctors",icon:"✚",roles:["admin","patient"]},
  {id:"appointments",label:"Appointments",icon:"▦",roles:["admin","patient"]},
  {id:"booking",label:"Book appointment",icon:"＋",roles:["patient"]},
  {id:"smart",label:"Smart booking",icon:"✧",roles:["patient"]},
  {id:"reports",label:"Reports",icon:"▤",roles:["admin"]},
  {id:"system",label:"System check",icon:"✓",roles:["admin"]}
];
function showAuth(tab="login"){
  document.getElementById("authView").classList.remove("hidden");document.getElementById("appView").classList.add("hidden");
  document.querySelectorAll("[data-auth-tab]").forEach(b=>b.classList.toggle("active",b.dataset.authTab===tab));
  document.getElementById("loginForm").classList.toggle("hidden",tab!=="login");
  document.getElementById("registerForm").classList.toggle("hidden",tab!=="register");
}
function enterApp(user){
  currentUser=user;document.getElementById("authView").classList.add("hidden");document.getElementById("appView").classList.remove("hidden");
  document.getElementById("profileName").textContent=user.name;document.getElementById("profileRole").textContent=user.role==="admin"?"Administrator":"Patient";
  document.getElementById("avatar").textContent=initials(user.name);
  renderNav();go("dashboard");
}
function renderNav(){
  document.getElementById("nav").innerHTML=navItems.filter(n=>n.roles.includes(currentUser.role)).map(n=>`<button class="nav-btn ${currentPage===n.id?"active":""}" data-page="${n.id}"><span class="nav-icon">${n.icon}</span>${n.label}</button>`).join("");
  document.querySelectorAll("[data-page]").forEach(b=>b.addEventListener("click",()=>go(b.dataset.page)));
}
function go(page){currentPage=page;renderNav();const titles={dashboard:["OVERVIEW","Dashboard"],doctors:["DIRECTORY","Doctors"],appointments:["SCHEDULE","Appointments"],booking:["PATIENT SERVICES","Book appointment"],smart:["SMART SCHEDULING","Smart booking"],reports:["ANALYTICS","Reports"],system:["SYSTEM TOOLS","System check"]};document.getElementById("pageEyebrow").textContent=titles[page][0];document.getElementById("pageTitle").textContent=titles[page][1];renderPage()}
function pageHead(title,desc,action=""){return `<div class="page-head"><div><div class="eyebrow">MEDISPHERE WORKSPACE</div><h3>${title}</h3><p>${desc}</p></div>${action}</div>`}
function stat(label,value,icon,note){return `<div class="stat-card"><div class="stat-top"><span>${label}</span><span class="stat-icon">${icon}</span></div><div class="stat-number">${value}</div><div class="stat-note">${note}</div></div>`}
function appointmentRow(a){
  const d=doctorById(a.doctorId),p=userById(a.patientId);
  const [day,month]=dateParts(a.date);
  return `<div class="appointment-row"><div class="date-box"><span>${day}</span><span>${month}</span></div><div class="appt-info"><b>${esc(d?.name||"Unknown doctor")}</b><small>${currentUser.role==="admin"?`Patient: ${esc(p?.name||"Unknown")} · `:""}${esc(a.date)} · ${esc(a.time)}</small></div><span class="tag ${isActive(a)?"":"cancelled"}">${a.status}</span></div>`;
}
function renderDashboard(){
  const admin=currentUser.role==="admin";
  const myAppts=admin?db.appointments:db.appointments.filter(a=>a.patientId===currentUser.id);
  const upcoming=sortedAppointments(myAppts.filter(isActive)).slice(0,5);
  const booked=db.appointments.filter(isActive).length,cancelled=db.appointments.filter(a=>!isActive(a)).length;
  const stats=admin?
    stat("Registered patients",db.users.filter(u=>u.role==="patient").length,"♙","Patient accounts")+stat("Total doctors",db.doctors.length,"✚","In the directory")+stat("Appointments booked",booked,"▦","Currently active")+stat("Appointments cancelled",cancelled,"↶","Cancelled records"):
    stat("My appointments",myAppts.length,"▦","All appointment records")+stat("Upcoming visits",myAppts.filter(isActive).length,"◷","Currently booked")+stat("Available doctors",db.doctors.length,"✚","In the directory")+stat("Cancelled",myAppts.filter(a=>!isActive(a)).length,"↶","Past cancellations");
  document.getElementById("content").innerHTML=`
    <div class="welcome"><div><div class="eyebrow">GOOD TO SEE YOU</div><h3>${admin?"Welcome back, Admin":"Hello, "+esc(currentUser.name.split(" ")[0])}</h3><p>${admin?"Here is an overview of your hospital appointment system.":"Manage your appointments and find the right specialist."}</p></div><div class="date-chip">◷ &nbsp; ${new Date().toLocaleDateString("en-IN",{weekday:"short",day:"numeric",month:"short",year:"numeric"})}</div></div>
    <div class="stats">${stats}</div>
    <div class="dashboard-grid">
      <div class="panel"><div class="panel-head"><h3>${admin?"Recent appointments":"My appointments"}</h3><span class="subtle">${upcoming.length} shown</span></div>${upcoming.length?upcoming.map(appointmentRow).join(""):`<div class="empty">No booked appointments to display yet.</div>`}</div>
      <div class="panel"><div class="panel-head"><h3>Quick overview</h3><span class="subtle">System snapshot</span></div>
        <div class="appointment-row"><div class="stat-icon">✚</div><div class="appt-info"><b>${db.doctors.length} doctors listed</b><small>Available in the doctor directory</small></div></div>
        <div class="appointment-row"><div class="stat-icon">◉</div><div class="appt-info"><b>${booked} active appointments</b><small>Across all registered patients</small></div></div>
        <div class="appointment-row"><div class="stat-icon">✓</div><div class="appt-info"><b>Seven daily time slots</b><small>09:00–16:00, with a lunch break</small></div></div>
        <div class="notice" style="margin:14px 0 0">This is a local academic demo. Information is stored in this browser only.</div>
      </div>
    </div>`;
}
function renderDoctors(){
  const admin=currentUser.role==="admin";
  document.getElementById("content").innerHTML=pageHead("Doctor directory","Browse doctors and their specializations.",admin?`<button class="primary-btn" id="showAddDoctor">＋ Add doctor</button>`:"")+
  (admin?`<div id="addDoctorPanel" class="panel form-panel hidden" style="margin-bottom:17px"><div class="panel-head"><h3>Add a doctor</h3><span class="subtle">Admin access</span></div><form id="doctorForm" class="form-grid"><div class="field"><label>Doctor name</label><input id="doctorName" maxlength="49" required placeholder="Dr. Name"></div><div class="field"><label>Specialization</label><input id="doctorSpec" maxlength="49" required placeholder="e.g. Cardiology"></div><div class="field full-row"><div class="form-actions"><button class="primary-btn" type="submit">Save doctor</button><button type="button" class="secondary-btn" id="closeAddDoctor">Cancel</button></div></div></form></div>`:"")+
  `<div class="panel"><div class="panel-head"><h3>Our specialists</h3><span class="subtle">${db.doctors.length} listed</span></div><div class="two-col">${db.doctors.length?db.doctors.map(d=>`<div class="doctor-card"><div class="doctor-avatar">${initials(d.name)}</div><div><b>${esc(d.name)}</b><small>${esc(d.specialization)}</small></div><span class="tag">Doctor</span></div>`).join(""):`<div class="empty">No doctors have been added yet.</div>`}</div></div>`;
  const show=document.getElementById("showAddDoctor");if(show)show.onclick=()=>document.getElementById("addDoctorPanel").classList.toggle("hidden");
  const close=document.getElementById("closeAddDoctor");if(close)close.onclick=()=>document.getElementById("addDoctorPanel").classList.add("hidden");
  const form=document.getElementById("doctorForm");if(form)form.onsubmit=e=>{e.preventDefault();if(db.doctors.length>=50)return notify("Doctor list is full.");db.doctors.push({id:db.nextDoctorId++,name:document.getElementById("doctorName").value.trim(),specialization:document.getElementById("doctorSpec").value.trim()});saveDB();notify("Doctor added successfully.");renderDoctors()};
}
function renderAppointments(){
  const admin=currentUser.role==="admin";
  const list=sortedAppointments(admin?db.appointments:db.appointments.filter(a=>a.patientId===currentUser.id));
  document.getElementById("content").innerHTML=pageHead(admin?"All appointments":"My appointments",admin?"Review appointment records across the system.":"View your bookings and cancel an active appointment.")+
  `<div class="table-panel"><div class="table-tools"><h3>Appointment records</h3><input class="search" id="appointmentSearch" placeholder="Search records…"></div><div class="table-wrap"><table><thead><tr><th>ID</th>${admin?"<th>PATIENT</th>":""}<th>DOCTOR</th><th>DATE</th><th>TIME</th><th>STATUS</th>${admin?"":"<th>ACTION</th>"}</tr></thead><tbody id="appointmentRows"></tbody></table></div></div>`;
  const body=document.getElementById("appointmentRows");
  function fill(q=""){
    const filtered=list.filter(a=>{const d=doctorById(a.doctorId),p=userById(a.patientId);return [a.id,a.date,a.time,a.status,d?.name,p?.name].join(" ").toLowerCase().includes(q.toLowerCase())});
    body.innerHTML=filtered.length?filtered.map(a=>{const d=doctorById(a.doctorId),p=userById(a.patientId);return `<tr><td><b>#${a.id}</b></td>${admin?`<td>${esc(p?.name||"Unknown")}</td>`:""}<td>${esc(d?.name||"Unknown")}</td><td>${esc(a.date)}</td><td>${esc(a.time)}</td><td><span class="tag ${isActive(a)?"":"cancelled"}">${a.status}</span></td>${admin?"":`<td>${isActive(a)?`<button class="small-btn danger" data-cancel="${a.id}">Cancel</button>`:"—"}</td>`}</tr>`}).join(""):`<tr><td colspan="${admin?6:7}" class="table-empty">No matching appointments found.</td></tr>`;
    document.querySelectorAll("[data-cancel]").forEach(b=>b.onclick=()=>cancelAppointment(Number(b.dataset.cancel)));
  }
  fill();document.getElementById("appointmentSearch").oninput=e=>fill(e.target.value);
}
function cancelAppointment(id){
  const a=db.appointments.find(x=>x.id===id&&x.patientId===currentUser.id);
  if(!a||!isActive(a))return notify("This appointment cannot be cancelled.");
  a.status="Cancelled";saveDB();notify("Appointment cancelled. Its slot is available again.");renderAppointments();
}
function renderBooking(smart=false){
  if(db.doctors.length===0){document.getElementById("content").innerHTML=pageHead(smart?"Smart booking":"Book appointment","Choose a date to find an available appointment.")+`<div class="notice warn">No doctors have been added yet. Please check back later.</div>`;return}
  const formTitle=smart?"Smart appointment booking":"Book an appointment";
  document.getElementById("content").innerHTML=pageHead(formTitle,smart?"The system selects the earliest available doctor and slot.":"Choose a doctor and one of their available time slots.")+
  `<div class="notice">${smart?"Smart booking checks all doctors, prioritises the earliest free time, then uses the doctor's daily appointment count as a tie-breaker.":"Each doctor can have one appointment per time slot. You cannot book two appointments at the same time."}</div>
  <div class="panel form-panel"><form id="bookingForm" class="form-grid">
  ${smart?"":`<div class="field full-row"><label>Select doctor</label><select id="bookingDoctor" required>${db.doctors.map(d=>`<option value="${d.id}">${esc(d.name)} — ${esc(d.specialization)}</option>`).join("")}</select></div>`}
  <div class="field"><label>Appointment date (DD-MM-YYYY)</label><input id="bookingDate" placeholder="25-11-2026" pattern="\\d{2}-\\d{2}-\\d{4}" required></div>
  ${smart?"":`<div class="field"><label>Available time slot</label><select id="bookingTime" required>${SLOTS.map(t=>`<option value="${t}">${t}</option>`).join("")}</select></div>`}
  <div class="field full-row"><div id="slotFeedback" class="subtle">Select a date to check slot availability.</div></div>
  <div class="field full-row"><div class="form-actions"><button class="primary-btn" type="submit">${smart?"Find and book best slot":"Confirm appointment"}</button><button class="secondary-btn" type="button" id="checkSlots">Check availability</button></div></div>
  </form></div>`;
  const dateInput=document.getElementById("bookingDate"),feedback=document.getElementById("slotFeedback");
  function check(){
    const date=dateInput.value.trim();if(!validDate(date)){feedback.textContent="Enter a valid date in DD-MM-YYYY format.";return}
    if(smart){
      const choices=db.doctors.map((d,i)=>({d,i,free:freeSlots(d.id,date,currentUser.id)})).filter(x=>x.free.length);
      feedback.textContent=choices.length?choices.map(x=>`${x.d.name}: next free ${x.free[0]} · ${countBooked(x.d.id,date)} booked today`).join("  |  "):"No doctor has a free slot on this date.";
    }else{
      const d=doctorById(Number(document.getElementById("bookingDoctor").value));const free=freeSlots(d.id,date,currentUser.id);
      const timeSelect=document.getElementById("bookingTime");
      timeSelect.innerHTML=SLOTS.map(t=>`<option value="${t}" ${free.includes(t)?"":"disabled"}>${t} ${free.includes(t)?"— free":"— unavailable"}</option>`).join("");
      feedback.textContent=`${free.length} of ${SLOTS.length} slots available for ${d.name}.`;
    }
  }
  document.getElementById("checkSlots").onclick=check;
  document.getElementById("bookingDoctor")?.addEventListener("change",check);
  dateInput.addEventListener("change",check);
  document.getElementById("bookingForm").onsubmit=e=>{
    e.preventDefault();const date=dateInput.value.trim();if(!validDate(date))return notify("Please enter a valid date.");
    if(smart){
      let best=null;
      db.doctors.forEach((d,i)=>{const free=freeSlots(d.id,date,currentUser.id);if(!free.length)return;const slot=SLOTS.indexOf(free[0]),load=countBooked(d.id,date);if(!best||slot<best.slot||(slot===best.slot&&load<best.load))best={doctor:d,slot,load}});
      if(!best)return notify("No doctor has a free slot on this date.");
      const time=SLOTS[best.slot];if(addAppointment(currentUser.id,best.doctor.id,date,time)){notify(`Smart booking: ${best.doctor.name} at ${time}.`);go("appointments")}
    }else{
      const doctorId=Number(document.getElementById("bookingDoctor").value),time=document.getElementById("bookingTime").value;
      if(!freeSlots(doctorId,date,currentUser.id).includes(time))return notify("That slot is no longer available. Check again.");
      if(addAppointment(currentUser.id,doctorId,date,time)){notify("Appointment booked successfully.");go("appointments")}
    }
  };
}
function renderReports(){
  const patients=db.users.filter(u=>u.role==="patient").length,booked=db.appointments.filter(isActive).length,cancelled=db.appointments.filter(a=>!isActive(a)).length;
  document.getElementById("content").innerHTML=pageHead("System reports","A summary of registered users and appointment activity.")+
  `<div class="stats">${stat("Registered patients",patients,"♙","Patient accounts")}${stat("Doctors",db.doctors.length,"✚","In the directory")}${stat("Appointments booked",booked,"▦","Active records")}${stat("Appointments cancelled",cancelled,"↶","Cancelled records")}</div>
  <div class="table-panel"><div class="table-tools"><h3>Doctor-wise appointment summary</h3><span class="subtle">All recorded appointments</span></div><div class="table-wrap"><table><thead><tr><th>DOCTOR</th><th>SPECIALIZATION</th><th>BOOKED</th><th>CANCELLED</th></tr></thead><tbody>${db.doctors.length?db.doctors.map(d=>`<tr><td><b>${esc(d.name)}</b></td><td>${esc(d.specialization)}</td><td>${db.appointments.filter(a=>a.doctorId===d.id&&isActive(a)).length}</td><td>${db.appointments.filter(a=>a.doctorId===d.id&&!isActive(a)).length}</td></tr>`).join(""):`<tr><td colspan="4" class="table-empty">No doctors to report.</td></tr>`}</tbody></table></div></div>`;
}
function renderSystem(){
  const problems=[];const emails=new Set();
  db.users.forEach(u=>{if(emails.has(u.email.toLowerCase()))problems.push(`Duplicate email found: ${u.email}`);emails.add(u.email.toLowerCase())});
  db.appointments.forEach(a=>{
    if(!userById(a.patientId)||userById(a.patientId).role!=="patient")problems.push(`Appointment ${a.id}: patient reference is invalid.`);
    if(!doctorById(a.doctorId))problems.push(`Appointment ${a.id}: doctor reference is invalid.`);
    if(!SLOTS.includes(a.time))problems.push(`Appointment ${a.id}: time slot is invalid.`);
  });
  const active=db.appointments.filter(isActive);
  for(let i=0;i<active.length;i++)for(let j=i+1;j<active.length;j++)if(active[i].doctorId===active[j].doctorId&&active[i].date===active[j].date&&active[i].time===active[j].time)problems.push(`Appointments ${active[i].id} and ${active[j].id} use the same doctor slot.`);
  document.getElementById("content").innerHTML=pageHead("System check","Basic data-consistency checks for this browser demonstration.")+
  `<div class="notice warn">This is a simplified browser-side check inspired by the C application's consistency checks. It is not a security audit or production health check.</div>
  <div class="panel form-panel"><div class="panel-head"><h3>Data consistency</h3><span class="tag ${problems.length?"cancelled":""}">${problems.length?"Issues found":"Passed"}</span></div>
  <p class="muted">${problems.length?`${problems.length} issue(s) detected.`:`No consistency issues detected in ${db.appointments.length} appointment record(s).`}</p>
  ${problems.length?`<ul class="algorithm">${problems.map(p=>`<li>${esc(p)}</li>`).join("")}</ul>`:`<div class="notice">✓ User emails, patient references, doctor references, time slots and active doctor-slot combinations passed the checks.</div>`}
  <button class="secondary-btn" id="rerunCheck">Run check again</button></div>`;
  document.getElementById("rerunCheck").onclick=renderSystem;
}
function renderPage(){
  if(currentPage==="dashboard")renderDashboard();
  else if(currentPage==="doctors")renderDoctors();
  else if(currentPage==="appointments")renderAppointments();
  else if(currentPage==="booking")renderBooking(false);
  else if(currentPage==="smart")renderBooking(true);
  else if(currentPage==="reports")renderReports();
  else if(currentPage==="system")renderSystem();
}
document.querySelectorAll("[data-auth-tab]").forEach(b=>b.addEventListener("click",()=>showAuth(b.dataset.authTab)));
document.getElementById("loginForm").onsubmit=e=>{
  e.preventDefault();const email=document.getElementById("loginEmail").value.trim().toLowerCase(),password=document.getElementById("loginPassword").value;
  const user=db.users.find(u=>u.email.toLowerCase()===email&&u.password===password);
  if(!user)return notify("Email or password is incorrect.");enterApp(user);
};
document.getElementById("registerForm").onsubmit=e=>{
  e.preventDefault();const name=document.getElementById("registerName").value.trim(),email=document.getElementById("registerEmail").value.trim().toLowerCase(),password=document.getElementById("registerPassword").value;
  if(db.users.some(u=>u.email.toLowerCase()===email))return notify("This email is already registered.");
  if(db.users.length>=50)return notify("User list is full in this demo.");
  const user={id:db.nextUserId++,name,email,password,role:"patient"};db.users.push(user);saveDB();notify("Registration successful. You are signed in.");enterApp(user);
};
document.getElementById("logoutBtn").onclick=()=>{currentUser=null;showAuth("login")};
showAuth("login");
