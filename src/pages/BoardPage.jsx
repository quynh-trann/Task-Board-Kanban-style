import { useEffect, useState } from "react";
import { supabase } from "../client";
import { useNavigate } from "react-router-dom";

const columns = [
    { key: "todo", label: "To Do" },
    { key: "in_progress", label: "In Progress" },
    { key: "in_review", label: "In Review" },
    { key: "done", label: "Done" },
  ];

  export default function BoardPage() {
  const nav = useNavigate();

  const [userId, setUserId] = useState(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [authError, setAuthError] = useState(null);

  const [tasks, setTasks]= useState([]);
  const [loadingTasks, setLoadingTasks] = useState(false);
  const [taskError, setTaskError] = useState(null);

  const [dragTaskId, setDragTaskId] = useState(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("all");

  const [showSplash, setShowSplash] = useState(true);
  const [isFadingOut, setIsFadingOut] = useState(false);



  useEffect(() => {
    const t1 = setTimeout(() => setIsFadingOut(true), 1200);
    const t2 = setTimeout(() => setShowSplash(false), 1700);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  useEffect(() => {
    const ensureGuestSession = async () => {
    try {
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;

      const existingUserId = sessionData?.session?.user?.id;
      if (existingUserId) {
        setUserId(existingUserId);
        return;
      }

      const { data, error } = await supabase.auth.signInAnonymously();
      if (error) throw error;

      setUserId(data?.user?.id ?? null);
      } catch (e) {
        setAuthError(e.message || "Authentication failed");
      } finally {
        setLoadingAuth(false);
      }
    };
    ensureGuestSession();
  }, []);

  const loadTasks = async (uid) => {
    try {
      setLoadingTasks(true);
      setTaskError(null);

      const {data, error} = await supabase
        .from("tasks")
        .select("*")
        .eq("user_id", uid)
        .order("created_at", {ascending: false});
      if (error) throw error;
      setTasks(data || []);
    } catch (e) {
      setTaskError(e.message || "Failed to load tasks");
    } finally {
      setLoadingTasks(false);
    }
  };

  useEffect(() => {
    if (!userId) return;
    loadTasks(userId);
  }, [userId]);



  const handleDragStart = (taskId) => {
    setDragTaskId(taskId);
  };

  const handleDragOver = (e) =>{
    e.preventDefault();
  };

  const handleDrop = async (nextStatus) => {
    if (!dragTaskId) return;

    const movedTask = tasks.find((t) => t.id === dragTaskId);
    if (!movedTask) return;
    if (movedTask.status === nextStatus) {
      setDragTaskId(null);
      return;
    }

    const prevTasks = tasks;
    const optimistic = tasks.map((t) =>
      t.id === dragTaskId ? { ...t, status: nextStatus } : t
    );
    setTasks(optimistic);

    const { error } = await supabase
      .from("tasks")
      .update({ status: nextStatus })
      .eq("id", dragTaskId)
      .eq("user_id", userId);

    if (error) {
      setTaskError(error.message || "Failed to move task");
      setTasks(prevTasks);
    }

    setDragTaskId(null);
  };

  const appReady = !loadingAuth && !loadingTasks && !authError && !taskError;
  const shouldShowSplash = showSplash;

  if (shouldShowSplash) {
    return (
      <div className={`splash ${isFadingOut ? "fade-out" : ""}`}>
        <h1>Welcome to Task Board</h1>
        <p>Plan. Move. Ship.</p>
      </div>
    );
  }

  if (authError) return <p>Auth error: {authError}</p>;
  if (taskError) return <p>Task error: {taskError}</p>;

  const toLocalDate = (ymd) => {
    if (!ymd) return null;
    const [y, m, d] = ymd.split("-").map(Number);
    return new Date(y, m - 1, d);
  };

  

  const getDueStatus = (dueDateValue) => {
    if (!dueDateValue) return "none";
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const due = toLocalDate(dueDateValue);
    due.setHours(0, 0, 0, 0);

    if (due < today) return "overdue";
    const diffDays = Math.floor((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays <= 2) return "soon";
    return "normal";
  };

  const filteredTasks = tasks.filter((task) => {
    const matchSearch = (task.title || "").toLowerCase().includes(searchTerm.toLowerCase());
    const matchPriority = priorityFilter === "all" ? true : task.priority === priorityFilter;
    return matchSearch && matchPriority;
  });

  const totalCount = tasks.length;
  const doneCount = tasks.filter((t) => t.status === "done").length;
  const overdueCount = tasks.filter((t) => getDueStatus(t.due_date) === "overdue").length;

  const handleDeleteTask = async (taskId) => {
    const ok = window.confirm("Delete this task?");
    if (!ok) return;

    const prevTasks = tasks;
    setTasks((curr) => curr.filter((t) => t.id !== taskId));

    const { error } = await supabase
        .from("tasks")
        .delete()
        .eq("id", taskId)
        .eq("user_id", userId);

    if (error) {
        setTaskError(error.message || "Failed to delete task");
        setTasks(prevTasks);
    }
   };




  return (
    <div>
      <div className="controls">
        <input
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search tasks by title..."
        />
        <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)}>
          <option value="all">All priorities</option>
          <option value="low">Low</option>
          <option value="normal">Normal</option>
          <option value="high">High</option>
        </select>
      </div>

      <div className="stats-grid">
        <div className="stat-card"><p>Total</p><h3>{totalCount}</h3></div>
        <div className="stat-card"><p>Done</p><h3>{doneCount}</h3></div>
        <div className="stat-card"><p>Overdue</p><h3>{overdueCount}</h3></div>
      </div>

      <div className="board-grid">
        {columns.map((col) => {
          const colTasks = filteredTasks.filter((t) => t.status === col.key);
          return (
            <div
              key={col.key}
              className="column"
              onDragOver={handleDragOver}
              onDrop={() => handleDrop(col.key)}
            >
              <h2>{col.label}</h2>
              {colTasks.length === 0 ? (
                <div className="empty">No Tasks Yet</div>
              ) : (
                colTasks.map((task) => (
                  <div
                    key={task.id}
                    className="task-card"
                    draggable
                    onDragStart={() => handleDragStart(task.id)}
                  >
                    <div className={`priority-badge priority-${task.priority || "normal"}`}>
                      {(task.priority || "normal").toUpperCase()}
                    </div>
                    {task.due_date && (
                        <div className={`due-badge due-${getDueStatus(task.due_date)}`}>
                            {getDueStatus(task.due_date) === "overdue"
                            ? `Overdue (${toLocalDate(task.due_date).toLocaleDateString("en-US")})`
                            : getDueStatus(task.due_date) === "soon"
                            ? `Due soon (${toLocalDate(task.due_date).toLocaleDateString("en-US")})`
                            : `Due ${toLocalDate(task.due_date).toLocaleDateString("en-US")}`}
                        </div>
                    )}

                    <p className="title">{task.title}</p>

                    {task.description && ( 
                        <p className="desc">{task.description}</p>
                    )}
                    <button
                        className="btn ghost"
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            nav(`/edit/${task.id}`);
                        }}
                    >
                        Edit
                    </button>
                
                    <button
                        className="btn danger"
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteTask(task.id);
                        }}
                        >
                        Delete
                    </button>
                  </div>
                ))
              )}
            </div>
          );
        })}
      </div>

      
    </div>
  );
}
