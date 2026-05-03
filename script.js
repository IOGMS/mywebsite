console.log("Script loaded");

let currentRole = "";
let currentUserEmail = "";
let db = {
    appointments: JSON.parse(localStorage.getItem("appointments")) || [],
    referrals: JSON.parse(localStorage.getItem("referrals")) || [],
    cases: JSON.parse(localStorage.getItem("cases")) || []
};
function login(){
    let email = document.getElementById("email").value;
    let password = document.getElementById("password").value;

    if(email.endsWith("@gmail.com") && password !== "" && document.getElementById("role").value !== ""){

        currentRole = document.getElementById("role").value;
        currentUserEmail = email;

        localStorage.setItem("userRole", currentRole); // 🔥 ADD

        document.getElementById("loginPage").style.display = "none";
        document.getElementById("system").classList.remove("hidden");

        applyAccess();
    }else{
        document.getElementById("error").innerText = "Complete all fields!";
    }
}
window.login = login;
  
function logout(){
    document.getElementById("system").classList.add("hidden");
    document.getElementById("loginPage").style.display = "flex";
}

function showPage(page){

    // hide all pages
    document.querySelectorAll('.page').forEach(p=>{
        p.classList.remove('active');
    });

    // show target page
    let target = document.getElementById(page);

    if(target){
        target.classList.add('active');
    } else {
        console.warn("Page not found:", page);
    }

    window.scrollTo(0,0);
}
let currentManageIndex = null;
let currentManageType = ""; // "appointment" or "referral"

function manageItem(name, index, type = "appointment"){

    currentManageIndex = index;
    currentManageType = type;

    document.getElementById("manageName").innerText = name;
    document.getElementById("manageModal").style.display = "flex";

    // Pre-fill meeting link if exists
    let data = getData(currentManageType + "s"); // appointments or referrals
    if(data[currentManageIndex] && data[currentManageIndex].meetingLink){
        document.getElementById("manageMeetingLink").value = data[currentManageIndex].meetingLink;
    } else {
        document.getElementById("manageMeetingLink").value = "";
    }
}

function closeManage(){
    document.getElementById("manageModal").style.display = "none";
}

function approveFromModal(){
    if(!confirm("Approve this " + currentManageType + "?")) return;

    let data = getData(currentManageType + "s");

    if(data[currentManageIndex]){
        data[currentManageIndex].status = "Approved";
        setData(currentManageType + "s", data);
        alert("Approved! Student notified via email.");
        if(currentManageType === "appointment") loadAppointments();
        else loadReferrals();
    }

    closeManage();
}

function rejectFromModal(){
    let reason = prompt("Reason for rejection (optional):");
    if(reason === null) return; // Cancelled

    let data = getData(currentManageType + "s");

    if(data[currentManageIndex]){
        data[currentManageIndex].status = "Rejected";
        data[currentManageIndex].reason = reason || "No reason provided";
        setData(currentManageType + "s", data);
        alert("Rejected! Student notified via email.");
        if(currentManageType === "appointment") loadAppointments();
        else loadReferrals();
    }

    closeManage();
}

function nextStatus(){
    let data = getData(currentManageType + "s");
    if(!data[currentManageIndex]) return;

    let currentStatus = data[currentManageIndex].status;
    let newStatus = currentStatus;

    if(currentManageType === "appointment"){
        if(currentStatus === "Pending") newStatus = "Approved";
        else if(currentStatus === "Approved") newStatus = "In Progress";
        else if(currentStatus === "In Progress") newStatus = "Completed";
        else if(currentStatus === "Completed") newStatus = "Closed";
    } else { // referral
        if(currentStatus === "Submitted") newStatus = "Reviewed";
        else if(currentStatus === "Reviewed") newStatus = "Scheduled";
        else if(currentStatus === "Scheduled") newStatus = "Managed";
        else if(currentStatus === "Managed") newStatus = "Closed";
    }

    if(newStatus !== currentStatus){
        data[currentManageIndex].status = newStatus;
        setData(currentManageType + "s", data);
        alert("Status updated to " + newStatus + "!");
        if(currentManageType === "appointment") loadAppointments();
        else loadReferrals();
    } else {
        alert("No further status available.");
    }
}

function nextStatusFromTable(index, type){
    currentManageIndex = index;
    currentManageType = type;
    nextStatus();
}

function sendLink(){
    let link = document.getElementById("manageMeetingLink").value.trim();
    if(!link){
        alert("Please enter a meeting link first.");
        return;
    }

    let data = getData(currentManageType + "s");
    if(data[currentManageIndex]){
        data[currentManageIndex].meetingLink = link;
        setData(currentManageType + "s", data);
        alert("Link sent to student via email: " + link);
        if(currentManageType === "appointment") loadAppointments();
        else loadReferrals();
    }
}

function generateGMeet(){
    // Simulate opening GMeet creation
    window.open("https://meet.google.com/new", "_blank");
    alert("Create your meeting in the new tab, then paste the link here.");
}
// LOAD saved appointments
function loadAppointments(){
    let data = JSON.parse(localStorage.getItem("appointments")) || [];
    let table = document.querySelector("#appointments table");

    // Clear all rows except header
    let rows = table.querySelectorAll("tr");
    for(let i = rows.length - 1; i > 0; i--){ // Keep first row (header)
        rows[i].remove();
    }

    data.forEach((app, index) => {

    let statusClass = "status-blue";

    if(app.status === "Approved") statusClass = "status-green";
    if(app.status === "Completed") statusClass = "status-orange";
    if(app.status === "Closed") statusClass = "status-green";

    // 🔥 DEFINE FIRST
    let actionButtons = "";

    if(currentRole === "Guidance" || currentRole === "Admin"){
        actionButtons = `
            <button class="manage-btn" onclick="manageItem('${app.name}', ${index}, 'appointment')">Manage</button>
            <button onclick="nextStatusFromTable(${index}, 'appointment')">Next</button>
            <button onclick="rejectAppointment(${index})" style="background:red;color:white;border:none;border-radius:5px;">Reject</button>
        `;
    } else if(currentRole === "Student"){
      if(app.status === "Approved" && app.meetingLink){
    actionButtons = `<button onclick="joinSession('${app.meetingLink}')">Join Session</button>`;
} else {
          actionButtons = `<span>${app.status}</span>`;
        }
    } else {
        actionButtons = `<span>-</span>`;
    }

    // 🔥 THEN USE
    let row = `
<tr>
    <td>${app.name}</td>
    <td>${app.date}</td>
    <td><span class="${statusClass}">${app.status}</span></td>
    <td>${actionButtons}</td>
</tr>`;

    table.innerHTML += row;
});
}

// LOAD referrals
function loadReferrals(){
    let data = JSON.parse(localStorage.getItem("referrals")) || [];
    let table = document.querySelector("#referrals table");

    // Clear all rows except header
    let rows = table.querySelectorAll("tr");
    for(let i = rows.length - 1; i > 0; i--){ // Keep first row (header)
        rows[i].remove();
    }

    data.forEach((ref, index) => {
        let statusClass = "status-blue";
        if(ref.status === "Reviewed") statusClass = "status-green";
        if(ref.status === "Scheduled") statusClass = "status-orange";
        if(ref.status === "Managed") statusClass = "status-green";

        let actionButtons = "";
        if(currentRole === "Guidance" || currentRole === "Admin"){
            actionButtons = `<button class="manage-btn" onclick="manageItem('${ref.name}', ${index}, 'referral')">Manage</button>
            <button onclick="nextStatusFromTable(${index}, 'referral')">Next</button>`;
        } else {
            actionButtons = `<span>${ref.status}</span>`;
        }

        let row = `
<tr>
    <td>${ref.name}</td>
    <td>${new Date().toLocaleDateString()}</td>
    <td><span class="${statusClass}">${ref.status}</span></td>
    <td>${actionButtons}</td>
</tr>`;

        table.innerHTML += row;
    });
}
// REJECT FUNCTION
function rejectAppointment(index){

    let data = JSON.parse(localStorage.getItem("appointments")) || [];

    if(confirm("Reject this appointment?")){

        data[index].status = "Rejected";
        data[index].reason = prompt("Reason for rejection (optional):");

        localStorage.setItem("appointments", JSON.stringify(data));

        loadAppointments();
    }
}

// LOAD + SAVE
window.addEventListener("load", function(){

    // Initialize sample data if empty
    if(!localStorage.getItem("appointments") || JSON.parse(localStorage.getItem("appointments")).length === 0){
        let sampleAppointments = [
            {name: "Michaela Belen", email: "michaela@gmail.com", service: "Academic", date: "2026-04-25", time: "10:00", meetingLink: "", status: "Pending"},
            {name: "Samantha Cantada", email: "samantha@gmail.com", service: "Emotional", date: "2026-04-25", time: "11:00", meetingLink: "", status: "Pending"},
            {name: "Michelle Panillio", email: "michelle@gmail.com", service: "Career", date: "2026-05-15", time: "14:00", meetingLink: "", status: "Approved"},
            {name: "Jude Garcia", email: "jude@gmail.com", service: "Personal", date: "2026-04-22", time: "09:00", meetingLink: "https://meet.jit.si/IOGMS-abc123", status: "Approved"}
        ];
        localStorage.setItem("appointments", JSON.stringify(sampleAppointments));
    }

    if(!localStorage.getItem("referrals") || JSON.parse(localStorage.getItem("referrals")).length === 0){
        let sampleReferrals = [
            {name: "Carlene Ocampo", note: "Needs academic support", status: "Submitted", createdBy: "", meetingLink: ""},
            {name: "Princess Cabildo", note: "Behavioral concerns", status: "Scheduled", createdBy: "", meetingLink: ""},
            {name: "Laila Cruz", note: "Emotional issues", status: "Managed", createdBy: "", meetingLink: ""}
        ];
        localStorage.setItem("referrals", JSON.stringify(sampleReferrals));
    }

    loadAppointments();
    loadReferrals();
    displayNotes();

    document.getElementById("appointmentForm").addEventListener("submit", function(e){
        e.preventDefault();

        let appointment = {
            name: document.getElementById("appName").value,
            email: document.getElementById("appEmail").value,
            service: document.getElementById("appService").value,
            date: document.getElementById("appDate").value,
            time: document.getElementById("appTime").value,
            meetingLink: "",
            status: "Pending"
        };

        let data = JSON.parse(localStorage.getItem("appointments")) || [];
        data.push(appointment);
        localStorage.setItem("appointments", JSON.stringify(data));

        document.getElementById("appMessage").innerText =
            "Appointment booked for " + appointment.name;

        document.getElementById("appointmentForm").reset();

        loadAppointments();
    });

});
function applyAccess(){

    let role = localStorage.getItem("userRole");

    const roles = {
        Student: ["dashboard","appointments","settings"],
        Faculty: ["dashboard","referrals","settings"],
        Guidance: ["dashboard","appointments","referrals","cases","reports","settings"],
        Admin: ["dashboard","appointments","referrals","cases","reports","settings"]
    };

    let allowed = roles[role] || [];

    document.querySelectorAll(".sidebar a").forEach(link=>{
        let page = link.getAttribute("data-page");

        if(allowed.includes(page)){
            link.style.display = "block";
        } else {
            link.style.display = "none"; // 🔥 THIS WAS MISSING LOGICALLY
        }
    });

    showPage("dashboard");
}
 function addCase(){
    let name = document.getElementById("caseName").value;
    let note = document.getElementById("caseNote").value;

    // VALIDATION
    if(name === "" || note === ""){
        alert("Please fill all fields!");
        return;
    }

    let caseData = {
    name: name,
    note: note,
    status: document.getElementById("caseStatus").value, // ✅ ADD
    type: document.getElementById("caseType").value,     // ✅ ADD
    priority: document.getElementById("casePriority").value // ✅ ADD
};
    let data = JSON.parse(localStorage.getItem("cases")) || [];
    data.push(caseData);

    localStorage.setItem("cases", JSON.stringify(data));

    alert("Case saved");

    // CLEAR INPUTS
    document.getElementById("caseName").value = "";
    document.getElementById("caseNote").value = "";
}
function addReferral(){
    let name = document.getElementById("refStudent").value;
    let note = document.getElementById("refNote").value;

    if(name === "" || note === ""){
        alert("Please fill all fields!");
        return;
    }

let referral = {
    name: name,
    note: note,
    status: "Submitted",
    createdBy: currentUserEmail,
    meetingLink: "" // Add for consistency
};
  
    let data = JSON.parse(localStorage.getItem("referrals")) || [];
    data.push(referral);

    localStorage.setItem("referrals", JSON.stringify(data));

    alert("Referral submitted");

    document.getElementById("refStudent").value = "";
    document.getElementById("refNote").value = "";

    loadReferrals(); // Reload table
}
  function joinSession(link){
    if(link){
        window.open(link, "_blank");
    } else {
        alert("No meeting link available");
    }
}
  function getData(key){
    return JSON.parse(localStorage.getItem(key)) || [];
}

function setData(key, data){
    localStorage.setItem(key, JSON.stringify(data));
}
  function saveProfile(){
    let name = document.getElementById("editName").value;
    localStorage.setItem("userName", name);
    alert("Profile updated");
}

function changePassword(){
    let oldPass = document.getElementById("oldPass").value;
    let newPass = document.getElementById("newPass").value;

    let stored = localStorage.getItem("password");

    if(oldPass !== stored){
        alert("Incorrect old password");
        return;
    }

    localStorage.setItem("password", newPass);
    alert("Password changed");
}
function saveSchedule(){
    let start = document.getElementById("startTime").value;
    let end = document.getElementById("endTime").value;

    localStorage.setItem("schedule", JSON.stringify({start, end}));
    alert("Schedule saved");
}
function addNotification(message){
    let notif = getData("notifications");
    notif.push({
        text: message,
        date: new Date().toLocaleString()
    });
    setData("notifications", notif);
}

function loadNotifications(){
    let list = document.getElementById("notifList");
    if(!list) return;

    let notif = getData("notifications");
    list.innerHTML = "";

    notif.forEach(n=>{
        let li = document.createElement("li");
        li.innerText = n.text + " (" + n.date + ")";
        list.appendChild(li);
    });
}
document.getElementById("darkModeToggle")?.addEventListener("change", function(){
    if(this.checked){
        document.body.style.background = "#1e1e1e";
        document.body.style.color = "#fff";
    } else {
        document.body.style.background = "";
        document.body.style.color = "";
    }
});
function exportData(){
    let allData = {
        appointments: getData("appointments"),
        notes: getData("notes"),
        notifications: getData("notifications")
    };

    let blob = new Blob([JSON.stringify(allData)], {type:"application/json"});
    let a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "backup.json";
    a.click();
}

function importData(event){
    let file = event.target.files[0];
    let reader = new FileReader();

    reader.onload = function(e){
        let data = JSON.parse(e.target.result);

        setData("appointments", data.appointments || []);
        setData("notes", data.notes || []);
        setData("notifications", data.notifications || []);

        alert("Data imported successfully");
    };

    reader.readAsText(file);
}
function addSessionNote(){
    let notes = getData("notes");

    let note = {
        date: document.getElementById("noteDate").value,
        counselor: document.getElementById("noteCounselor").value,
        summary: document.getElementById("noteSummary").value,
        action: document.getElementById("noteAction").value
    };

    notes.push(note);
    setData("notes", notes);

    alert("Note added");
    displayNotes();
}

function displayNotes(){
    let list = document.getElementById("notesList");
    if(!list) return;

    let notes = getData("notes");
    list.innerHTML = "";

    notes.forEach(n=>{
        let li = document.createElement("li");
        li.innerHTML = `
            <b>${n.date}</b> - ${n.counselor}<br>
            ${n.summary}<br>
            <i>${n.action}</i>
        `;
        list.appendChild(li);
    });
}
 function controlUI(role){

    // reset pages
    document.querySelectorAll(".main > div").forEach(div=>{
        div.classList.add("hidden");
    });

    document.getElementById("dashboard").classList.remove("hidden");

    // reset sidebar visibility
    document.querySelectorAll(".sidebar a").forEach(link=>{
        link.style.display = "none";
    });

    const roles = {
        Student: ["dashboard","appointments","settings"],
        Faculty: ["dashboard","referrals","settings"],
        Guidance: ["dashboard","appointments","referrals","cases","reports","settings"],
        Admin: ["dashboard","appointments","referrals","cases","reports","settings"]
    };

    showMenu(roles[role] || []);
}
function generateMeetingLink(index){

    const role = localStorage.getItem("userRole");
    if(role !== "Guidance" && role !== "Admin"){
        alert("Not authorized");
        return;
    }

    let data = JSON.parse(localStorage.getItem("appointments")) || [];

    // REAL FIX: stable meeting link format (not random broken)
    const meetingId = crypto.randomUUID().slice(0,8);
    const link = `https://meet.jit.si/IOGMS-${meetingId}`;

    if(data[index]){
        data[index].meetingLink = link;
        data[index].status = "Approved";

        localStorage.setItem("appointments", JSON.stringify(data));
        loadAppointments();

        alert("Video Counseling Link Created:\n" + link);
    }
}
  function hideElement(id){
    let el = document.getElementById(id);
    if(el){
        el.classList.add("hidden");
    }
}
  function showMenu(pages){
    document.querySelectorAll(".sidebar a").forEach(link=>{
        let page = link.getAttribute("data-page");

        if(pages.includes(page)){
            link.style.display = "block";
        } else {
            link.style.display = "none";
        }
    });
}
  const caseData = [
    { name: "1.Daniel Santos", status: "New Cases" },
    { name: "2.Miguel Ramos", status: "New Cases" },
    { name: "3.Carlo Mendoza", status: "New Cases" },
    { name: "4.Luis Navarro", status: "New Cases" },
    { name: "5.Kevin Torres", status: "New Cases" },
    { name: "6.Adrian Cruz", status: "New Cases" },
    { name: "7.Joshua Villanueva", status: "New Cases" },
    { name: "8.Mark Delgado", status: "New Cases" },
    { name: "9.Ethan Garcia", status: "New Cases" },
    { name: "10.Noel Bautista", status: "New Cases" },

    { name: "1.Rafael Lim", status: "Closed Cases" },
    { name: "2.Paolo Herrera", status: "Closed Cases" },
    { name: "3.Brian Castillo", status: "Closed Cases" },
    { name: "4.Jose Aquino", status: "Closed Cases" },
    { name: "5.Victor Salazar", status: "Closed Cases" },

    { name: "1.Anthony Reyes", status: "Follow Up Cases" },
    { name: "2.Patrick Gomez", status: "Follow Up Cases" },
    { name: "3.Jason Flores", status: "Follow Up Cases" },
    { name: "4.Christian Vega", status: "Follow Up Cases" },
    { name: "5.Aaron Ortiz", status: "Follow Up Cases" },
    { name: "6.Kyle Fernandez", status: "Follow Up Cases" },
    { name: "7.Dennis Ponce", status: "Follow Up Cases" },
    { name: "8.Gabriel Dominguez", status: "Follow Up Cases" },
    { name: "9.Ryan Chavez", status: "Follow Up Cases" },
    { name: "10.Leo Mercado", status: "Follow Up Cases" }
];

function openModal(items){
    const modal = document.getElementById("modal");
    const content = document.getElementById("modalContent");
    if(!modal || !content) return;

    if(Array.isArray(items)){
        if(items.length === 0){
            content.innerHTML = `<h3>Details</h3><p>No items found.</p>`;
        } else {
            content.innerHTML = `
                <h3>Details</h3>
                <ul style="padding-left:18px; text-align:left;">
                    ${items.map(item => `<li>${item}</li>`).join('')}
                </ul>
            `;
        }
    } else {
        content.innerHTML = `<h3>Details</h3><p>${items}</p>`;
    }

    modal.style.display = "flex";
}

function closeModal(){
    const modal = document.getElementById("modal");
    if(modal){
        modal.style.display = "none";
    }
}

function getCaseNames(status){
    return caseData
        .filter(c => c.status === status)
        .map(c => c.name);
}

function attachUIHandlers(){

    // LOGIN BUTTON
    const btn = document.getElementById("loginBtn");
    if (btn) {
        btn.addEventListener("click", (e) => {
            e.preventDefault();
            login();
        });
    }

    // DARK MODE (SAFE)
    const toggle = document.getElementById("darkModeToggle");
    if (toggle) {
        toggle.addEventListener("change", function () {
            if (this.checked) {
                document.body.style.background = "#1e1e1e";
                document.body.style.color = "#fff";
            } else {
                document.body.style.background = "";
                document.body.style.color = "";
            }
        });
    }
}

if (document.readyState !== "loading") {
    attachUIHandlers();
} else {
    document.addEventListener("DOMContentLoaded", attachUIHandlers);
}
