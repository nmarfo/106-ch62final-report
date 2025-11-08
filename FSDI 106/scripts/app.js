// ======= CONFIG =======
const API = "https://106api-b0bnggbsgnezbzcz.westus3-01.azurewebsites.net/api/tasks";
const CURRENT_USER = "Nana"; // used to show only the current user's tasks

// ======= RENDER =======
function displayTask(task) {
  // Safeguards if API returns null/undefined fields
  const t = {
    title: task.title ?? "(No title)",
    description: task.description ?? "",
    color: task.color ?? "#007a7a",
    date: task.date ?? "",
    status: task.status ?? "New",
    budget: task.budget ?? 0
  };

  const html = `
    <div class="task" style="border-left-color:${t.color}">
      <h3>${escapeHtml(t.title)}</h3>
      <div class="task-body">
        <div><span class="meta">Description: </span>${escapeHtml(t.description)}</div>
        <div><span class="meta">Due: </span>${escapeHtml(formatDate(t.date))}</div>
        <div><span class="meta">Status: </span>${escapeHtml(t.status)}</div>
        <div><span class="meta">Budget: </span>$${Number(t.budget).toFixed(2)}</div>
      </div>
    </div>
  `;
  $(".pending-task").append(html);
}

function renderList(list) {
  $(".pending-task").empty();
  // Only show my tasks
  list.filter(t => t && t.name === CURRENT_USER).forEach(displayTask);
}

// ======= AJAX =======
function loadTasks() {
  $.ajax({
    type: "GET",
    url: API,
    dataType: "json",
    success: renderList,
    error: function (err) {
      console.error("GET error", err);
      alert("Could not load tasks from the server.");
    }
  });
}

function saveTask(task) {
  $.ajax({
    type: "POST",
    url: API,
    data: JSON.stringify(task),
    contentType: "application/json",
    success: function (created) {
      // Refresh after server confirms
      loadTasks();
      clearForm();
    },
    error: function (error) {
      console.error("POST error", error);
      alert("Task could not be saved.");
    }
  });
}

// Delete all tasks that belong to CURRENT_USER
function deleteAllMyTasks() {
  // Strategy: fetch tasks, filter by user, then send DELETE /api/tasks/{id} for each
  $.ajax({
    type: "GET",
    url: API,
    dataType: "json",
    success: function (list) {
      const mine = (list || []).filter(t => t && t.name === CURRENT_USER);
      if (!mine.length) {
        alert("You have no tasks to delete.");
        return;
      }

      // Fire off DELETEs. API often uses either _id or id — try both.
      const deletes = mine.map(t => {
        const id = t._id || t.id;
        if (!id) return $.Deferred().resolve(); // skip if no id present
        return $.ajax({
          type: "DELETE",
          url: `${API}/${id}`
        });
      });

      // When all resolve (or some fail), refresh
      $.when.apply($, deletes)
        .always(loadTasks)
        .fail(() => alert("Some tasks could not be deleted."));
    },
    error: function (err) {
      console.error("GET (for delete) error", err);
      alert("Could not retrieve tasks to delete.");
    }
  });
}

// ======= HELPERS =======
function readContent(evt) {
  evt.preventDefault();

  const title = $("#txtTitle").val().trim();
  const desc = $("#txtDescription").val().trim();
  const color = $("#selColor").val();
  const date  = $("#selDate").val();
  const status = $("#selStatus").val();
  const budget = $("#numBudget").val();

  if (!title || !desc || !date) {
    alert("Please fill Title, Description and Date.");
    return;
  }

  const taskToSave = new Task(title, desc, color, date, status, budget);
  saveTask(taskToSave);
}

function clearForm() {
  $("#taskForm")[0].reset();
  $("#selColor").val("#007a7a");
}

function formatDate(v) {
  if (!v) return "";
  try {
    const d = new Date(v);
    if (isNaN(d.getTime())) return v;
    return d.toLocaleString();
  } catch {
    return v;
  }
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"'`=\/]/g, s => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;","/":"&#x2F;","`":"&#x60;","=":"&#x3D;"
  }[s]));
}

// Optional quick health check
function testConnection() {
  $.ajax({
    type: "GET",
    url: API,
    success: function () { console.log("Server reachable"); },
    error: function (error) { console.log("Server not reachable", error); }
  });
}

// ======= INIT / EVENTS =======
function init() {
  console.log("App initialized");
  $("#taskForm").on("submit", readContent);
  $("#btnRefresh").on("click", function(){ loadTasks(); });
  $("#btnDeleteAll").on("click", function(){
    if (confirm("Delete ALL your tasks? This cannot be undone.")) {
      deleteAllMyTasks();
    }
  });

  // first load
  loadTasks();
  // testConnection(); // uncomment if you want to log server reachability
}

$(init);
