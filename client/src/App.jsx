import {
  CheckCircle2,
  Circle,
  Clock3,
  Loader2,
  LogOut,
  Pencil,
  Plus,
  Trash2,
  X
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

const API_BASE_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");
const STORAGE_KEY = "task-manager-auth";
const STAGES = ["Todo", "In Progress", "Done"];

const stageMeta = {
  Todo: {
    icon: Circle,
    tone: "todo"
  },
  "In Progress": {
    icon: Clock3,
    tone: "progress"
  },
  Done: {
    icon: CheckCircle2,
    tone: "done"
  }
};

async function apiRequest(path, { token, body, ...options } = {}) {
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {})
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });

  if (response.status === 204) {
    return null;
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || "Request failed");
  }

  return data;
}

function readStoredAuth() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || null;
  } catch {
    return null;
  }
}

function emptyDraft() {
  return {
    title: "",
    description: "",
    stage: "Todo"
  };
}

export default function App() {
  const storedAuth = useMemo(readStoredAuth, []);
  const [token, setToken] = useState(storedAuth?.token || "");
  const [user, setUser] = useState(storedAuth?.user || null);
  const [tasks, setTasks] = useState([]);
  const [loadingTasks, setLoadingTasks] = useState(Boolean(storedAuth?.token));
  const [taskError, setTaskError] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [draft, setDraft] = useState(emptyDraft);
  const [editingTask, setEditingTask] = useState(null);
  const [savingTask, setSavingTask] = useState(false);
  const [busyTaskId, setBusyTaskId] = useState("");

  useEffect(() => {
    if (!token) {
      setLoadingTasks(false);
      return;
    }

    let ignore = false;

    async function loadTasks() {
      setLoadingTasks(true);
      setTaskError("");

      try {
        const data = await apiRequest("/api/tasks", { token });

        if (!ignore) {
          setTasks(data.tasks || []);
        }
      } catch (error) {
        if (!ignore) {
          setTaskError(error.message);

          if (error.message === "Authentication required") {
            handleLogout();
          }
        }
      } finally {
        if (!ignore) {
          setLoadingTasks(false);
        }
      }
    }

    loadTasks();

    return () => {
      ignore = true;
    };
  }, [token]);

  const groupedTasks = useMemo(() => {
    return STAGES.reduce((groups, stage) => {
      groups[stage] = tasks.filter((task) => task.stage === stage);
      return groups;
    }, {});
  }, [tasks]);

  function persistAuth(nextAuth) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextAuth));
    setToken(nextAuth.token);
    setUser(nextAuth.user);
  }

  function handleLogout() {
    localStorage.removeItem(STORAGE_KEY);
    setToken("");
    setUser(null);
    setTasks([]);
    setDraft(emptyDraft());
    setEditingTask(null);
    setAuthError("");
    setTaskError("");
  }

  async function handleAuth(mode, payload) {
    setAuthLoading(true);
    setAuthError("");

    try {
      const data = await apiRequest(`/api/auth/${mode}`, {
        method: "POST",
        body: payload
      });

      persistAuth(data);
    } catch (error) {
      setAuthError(error.message);
    } finally {
      setAuthLoading(false);
    }
  }

  function startEdit(task) {
    setEditingTask(task);
    setDraft({
      title: task.title,
      description: task.description || "",
      stage: task.stage
    });
    setTaskError("");
  }

  function resetDraft() {
    setDraft(emptyDraft());
    setEditingTask(null);
  }

  async function handleTaskSubmit(event) {
    event.preventDefault();
    setSavingTask(true);
    setTaskError("");

    try {
      const path = editingTask ? `/api/tasks/${editingTask.id}` : "/api/tasks";
      const method = editingTask ? "PUT" : "POST";
      const data = await apiRequest(path, {
        method,
        token,
        body: draft
      });

      setTasks((current) => {
        if (!editingTask) {
          return [...current, data.task];
        }

        return current.map((task) =>
          task.id === editingTask.id ? data.task : task
        );
      });
      resetDraft();
    } catch (error) {
      setTaskError(error.message);
    } finally {
      setSavingTask(false);
    }
  }

  async function handleStageChange(task, stage) {
    if (stage === task.stage) {
      return;
    }

    setBusyTaskId(task.id);
    setTaskError("");

    try {
      const data = await apiRequest(`/api/tasks/${task.id}`, {
        method: "PUT",
        token,
        body: { stage }
      });

      setTasks((current) =>
        current.map((candidate) =>
          candidate.id === task.id ? data.task : candidate
        )
      );
    } catch (error) {
      setTaskError(error.message);
    } finally {
      setBusyTaskId("");
    }
  }

  async function handleDelete(task) {
    setBusyTaskId(task.id);
    setTaskError("");

    try {
      await apiRequest(`/api/tasks/${task.id}`, {
        method: "DELETE",
        token
      });

      setTasks((current) => current.filter((candidate) => candidate.id !== task.id));

      if (editingTask?.id === task.id) {
        resetDraft();
      }
    } catch (error) {
      setTaskError(error.message);
    } finally {
      setBusyTaskId("");
    }
  }

  if (!token || !user) {
    return (
      <AuthScreen
        error={authError}
        loading={authLoading}
        onSubmit={handleAuth}
      />
    );
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">Task Manager</p>
          <h1>{user.name}</h1>
        </div>
        <button className="ghost-button" type="button" onClick={handleLogout}>
          <LogOut size={18} />
          <span>Logout</span>
        </button>
      </header>

      <section className="workspace">
        <TaskForm
          draft={draft}
          editingTask={editingTask}
          loading={savingTask}
          onCancel={resetDraft}
          onChange={setDraft}
          onSubmit={handleTaskSubmit}
        />

        <div className="board-area">
          {taskError ? (
            <div className="error-banner" role="alert">
              {taskError}
            </div>
          ) : null}

          {loadingTasks ? (
            <LoadingBoard />
          ) : (
            <div className="board" aria-label="Task board">
              {STAGES.map((stage) => (
                <StageColumn
                  key={stage}
                  busyTaskId={busyTaskId}
                  onDelete={handleDelete}
                  onEdit={startEdit}
                  onStageChange={handleStageChange}
                  stage={stage}
                  tasks={groupedTasks[stage]}
                />
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}

function AuthScreen({ error, loading, onSubmit }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: ""
  });
  const isRegister = mode === "register";

  function updateField(field, value) {
    setForm((current) => ({
      ...current,
      [field]: value
    }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    onSubmit(mode, form);
  }

  return (
    <main className="auth-shell">
      <section className="auth-panel">
        <div className="auth-header">
          <p className="eyebrow">MERN Task Manager</p>
          <h1>{isRegister ? "Create account" : "Welcome back"}</h1>
        </div>

        <div className="segmented-control" aria-label="Authentication mode">
          <button
            className={mode === "login" ? "active" : ""}
            type="button"
            onClick={() => setMode("login")}
          >
            Login
          </button>
          <button
            className={mode === "register" ? "active" : ""}
            type="button"
            onClick={() => setMode("register")}
          >
            Register
          </button>
        </div>

        {error ? (
          <div className="error-banner" role="alert">
            {error}
          </div>
        ) : null}

        <form className="stack-form" onSubmit={handleSubmit}>
          {isRegister ? (
            <label>
              <span>Name</span>
              <input
                autoComplete="name"
                onChange={(event) => updateField("name", event.target.value)}
                placeholder="Avery Stone"
                required
                type="text"
                value={form.name}
              />
            </label>
          ) : null}

          <label>
            <span>Email</span>
            <input
              autoComplete="email"
              onChange={(event) => updateField("email", event.target.value)}
              placeholder="avery@example.com"
              required
              type="email"
              value={form.email}
            />
          </label>

          <label>
            <span>Password</span>
            <input
              autoComplete={isRegister ? "new-password" : "current-password"}
              minLength={6}
              onChange={(event) => updateField("password", event.target.value)}
              placeholder="Minimum 6 characters"
              required
              type="password"
              value={form.password}
            />
          </label>

          <button className="primary-button" disabled={loading} type="submit">
            {loading ? <Loader2 className="spin" size={18} /> : null}
            <span>{isRegister ? "Create account" : "Login"}</span>
          </button>
        </form>
      </section>
    </main>
  );
}

function TaskForm({
  draft,
  editingTask,
  loading,
  onCancel,
  onChange,
  onSubmit
}) {
  function updateField(field, value) {
    onChange({
      ...draft,
      [field]: value
    });
  }

  return (
    <aside className="task-editor" aria-label="Task editor">
      <div className="section-title">
        <div>
          <p className="eyebrow">{editingTask ? "Update" : "Create"}</p>
          <h2>{editingTask ? "Edit task" : "New task"}</h2>
        </div>
        {editingTask ? (
          <button className="icon-button" type="button" onClick={onCancel} aria-label="Cancel edit">
            <X size={18} />
          </button>
        ) : null}
      </div>

      <form className="stack-form" onSubmit={onSubmit}>
        <label>
          <span>Title</span>
          <input
            maxLength={120}
            onChange={(event) => updateField("title", event.target.value)}
            placeholder="Design review"
            required
            type="text"
            value={draft.title}
          />
        </label>

        <label>
          <span>Description</span>
          <textarea
            maxLength={800}
            onChange={(event) => updateField("description", event.target.value)}
            placeholder="Notes, acceptance criteria, or next steps"
            rows={5}
            value={draft.description}
          />
        </label>

        <label>
          <span>Stage</span>
          <select
            onChange={(event) => updateField("stage", event.target.value)}
            value={draft.stage}
          >
            {STAGES.map((stage) => (
              <option key={stage} value={stage}>
                {stage}
              </option>
            ))}
          </select>
        </label>

        <button className="primary-button" disabled={loading} type="submit">
          {loading ? <Loader2 className="spin" size={18} /> : <Plus size={18} />}
          <span>{editingTask ? "Save changes" : "Add task"}</span>
        </button>
      </form>
    </aside>
  );
}

function StageColumn({ busyTaskId, onDelete, onEdit, onStageChange, stage, tasks }) {
  const Icon = stageMeta[stage].icon;

  return (
    <section className="stage-column">
      <header className={`stage-header ${stageMeta[stage].tone}`}>
        <div>
          <Icon size={18} />
          <h2>{stage}</h2>
        </div>
        <span>{tasks.length}</span>
      </header>

      <div className="task-list">
        {tasks.length ? (
          tasks.map((task) => (
            <TaskCard
              key={task.id}
              busy={busyTaskId === task.id}
              onDelete={onDelete}
              onEdit={onEdit}
              onStageChange={onStageChange}
              task={task}
            />
          ))
        ) : (
          <div className="empty-state">No tasks</div>
        )}
      </div>
    </section>
  );
}

function TaskCard({ busy, onDelete, onEdit, onStageChange, task }) {
  return (
    <article className="task-card">
      <div className="task-card-header">
        <h3>{task.title}</h3>
        <div className="task-actions">
          <button
            className="icon-button"
            disabled={busy}
            onClick={() => onEdit(task)}
            type="button"
            aria-label={`Edit ${task.title}`}
          >
            <Pencil size={16} />
          </button>
          <button
            className="icon-button danger"
            disabled={busy}
            onClick={() => onDelete(task)}
            type="button"
            aria-label={`Delete ${task.title}`}
          >
            {busy ? <Loader2 className="spin" size={16} /> : <Trash2 size={16} />}
          </button>
        </div>
      </div>

      {task.description ? <p>{task.description}</p> : null}

      <label className="compact-select">
        <span>Stage</span>
        <select
          disabled={busy}
          onChange={(event) => onStageChange(task, event.target.value)}
          value={task.stage}
        >
          {STAGES.map((stage) => (
            <option key={stage} value={stage}>
              {stage}
            </option>
          ))}
        </select>
      </label>
    </article>
  );
}

function LoadingBoard() {
  return (
    <div className="board" aria-label="Loading tasks">
      {STAGES.map((stage) => (
        <section className="stage-column" key={stage}>
          <header className={`stage-header ${stageMeta[stage].tone}`}>
            <div>
              <Loader2 className="spin" size={18} />
              <h2>{stage}</h2>
            </div>
            <span>...</span>
          </header>
          <div className="task-list">
            <div className="skeleton" />
            <div className="skeleton short" />
          </div>
        </section>
      ))}
    </div>
  );
}
