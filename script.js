const STORAGE_KEY = "studyflow_tasks_v1";
const taskList = document.getElementById("taskList");
const dialog = document.getElementById("taskDialog");
const taskForm = document.getElementById("taskForm");
const searchInput = document.getElementById("searchInput");
const subjectFilter = document.getElementById("subjectFilter");
let tasks = loadTasks();
let currentFilter = "all";
let editingId = null;

function loadTasks() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch { return []; }
}
function saveTasks() { localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks)); }
function makeId() { return window.crypto && crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()); }
function formatDate(value) {
  if (!value) return "No due date";
  return new Date(value + "T00:00:00").toLocaleDateString(undefined, {day:"numeric",month:"short",year:"numeric"});
}
function updateStats() {
  const completed = tasks.filter(task => task.completed).length;
  document.getElementById("totalStat").textContent = tasks.length;
  document.getElementById("activeStat").textContent = tasks.length - completed;
  document.getElementById("completedStat").textContent = completed;
  document.getElementById("allCount").textContent = tasks.length;
}
function renderTasks() {
  updateStats();
  const search = searchInput.value.trim().toLowerCase();
  const subject = subjectFilter.value;
  const visible = tasks.filter(task => {
    const matchesFilter = currentFilter === "all" || (currentFilter === "completed" ? task.completed : !task.completed);
    const matchesSearch = (task.title + " " + (task.description || "")).toLowerCase().includes(search);
    return matchesFilter && matchesSearch && (subject === "all" || task.subject === subject);
  });
  taskList.innerHTML = "";
  if (!visible.length) {
    const empty = document.createElement("div"); empty.className = "empty-state";
    const heading = document.createElement("strong"); heading.textContent = tasks.length ? "No matching tasks" : "Your task list is clear!";
    const message = document.createElement("span"); message.textContent = tasks.length ? "Try another search or filter." : "Add your first task and make a plan for today.";
    empty.append(heading, message); taskList.append(empty); return;
  }
  visible.sort((a,b) => (a.completed-b.completed) || (a.due||"").localeCompare(b.due||""));
  visible.forEach(task => {
    const card = document.createElement("article"); card.className = "task-card" + (task.completed ? " done" : "");
    const check = document.createElement("input"); check.type = "checkbox"; check.className = "task-check"; check.checked = task.completed;
    check.setAttribute("aria-label", "Mark " + task.title + " as " + (task.completed ? "in progress" : "completed"));
    check.addEventListener("change", () => toggleTask(task.id));
    const main = document.createElement("div"); main.className = "task-main";
    const title = document.createElement("p"); title.className = "task-title"; title.textContent = task.title;
    const description = document.createElement("p"); description.className = "task-description"; description.textContent = task.description || "No description added";
    const meta = document.createElement("div"); meta.className = "task-meta";
    const tag = document.createElement("span"); tag.className = "tag"; tag.textContent = task.subject;
    const due = document.createElement("span"); due.className = "due"; due.textContent = "Due " + formatDate(task.due);
    meta.append(tag,due); main.append(title,description,meta);
    const edit = document.createElement("button"); edit.className = "delete-btn"; edit.type = "button"; edit.textContent = "✎"; edit.title = "Edit task"; edit.setAttribute("aria-label","Edit "+task.title); edit.addEventListener("click",()=>openEdit(task));
    const remove = document.createElement("button"); remove.className = "delete-btn"; remove.type = "button"; remove.textContent = "×"; remove.title = "Delete task"; remove.setAttribute("aria-label","Delete "+task.title); remove.addEventListener("click",()=>deleteTask(task.id));
    card.append(check,main,edit,remove); taskList.append(card);
  });
}
function toggleTask(id) { tasks = tasks.map(task => task.id === id ? {...task,completed:!task.completed} : task); saveTasks(); renderTasks(); }
function deleteTask(id) {
  const task = tasks.find(item=>item.id===id);
  if (!task || !window.confirm('Delete "'+task.title+'"?')) return;
  tasks = tasks.filter(item=>item.id!==id); saveTasks(); renderTasks();
}
function openEdit(task) {
  editingId = task.id; document.getElementById("dialogTitle").textContent = "Edit task";
  document.getElementById("taskTitle").value = task.title;
  document.getElementById("taskSubject").value = task.subject;
  document.getElementById("taskDue").value = task.due;
  document.getElementById("taskDescription").value = task.description || "";
  dialog.showModal();
}
function openNewTask() {
  editingId = null; taskForm.reset(); document.getElementById("dialogTitle").textContent = "Add a task";
  document.getElementById("taskDue").value = new Date().toISOString().slice(0,10); dialog.showModal();
}
document.getElementById("openFormBtn").addEventListener("click",openNewTask);
document.getElementById("closeDialog").addEventListener("click",()=>dialog.close());
document.getElementById("cancelDialog").addEventListener("click",()=>dialog.close());
taskForm.addEventListener("submit",event=>{
  event.preventDefault();
  const title = document.getElementById("taskTitle").value.trim();
  const due = document.getElementById("taskDue").value;
  if (!title || !due) return;
  const data = {title,due,subject:document.getElementById("taskSubject").value,description:document.getElementById("taskDescription").value.trim()};
  if (editingId) tasks = tasks.map(task=>task.id===editingId?{...task,...data}:task);
  else tasks.unshift({id:makeId(),...data,completed:false,createdAt:new Date().toISOString()});
  saveTasks(); renderTasks(); dialog.close(); taskForm.reset();
});
document.querySelectorAll(".nav-link").forEach(button=>button.addEventListener("click",()=>{
  currentFilter=button.dataset.filter;
  document.querySelectorAll(".nav-link").forEach(item=>item.classList.toggle("active",item===button));
  renderTasks();
}));
searchInput.addEventListener("input",renderTasks);
subjectFilter.addEventListener("change",renderTasks);
document.getElementById("todayLabel").textContent = new Date().toLocaleDateString(undefined,{weekday:"long",day:"numeric",month:"long",year:"numeric"});
renderTasks();