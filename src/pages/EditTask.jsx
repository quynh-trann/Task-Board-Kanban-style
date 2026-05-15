import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "../client";

export default function EditTask() {
  const { id } = useParams();
  const nav = useNavigate();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const [form, setForm] = useState({
    title: "",
    description: "",
    priority: "normal",
    due_date: "",
    status: "todo",
  });

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setError(null);

        const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
        if (sessionError) throw sessionError;
        const userId = sessionData?.session?.user?.id;
        if (!userId) throw new Error("No user session");

        const { data, error } = await supabase
          .from("tasks")
          .select("*")
          .eq("id", id)
          .eq("user_id", userId)
          .single();

        if (error) throw error;

        setForm({
          title: data.title || "",
          description: data.description || "",
          priority: data.priority || "normal",
          due_date: data.due_date ? data.due_date.slice(0, 10) : "",
          status: data.status || "todo",
        });
      } catch (e) {
        setError(e.message || "Failed to load task");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [id]);

  const onChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return setError("Title is required");

    try {
      setSaving(true);
      setError(null);

      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      const userId = sessionData?.session?.user?.id;
      if (!userId) throw new Error("No user session");

      const payload = {
        title: form.title.trim(),
        description: form.description.trim() || null,
        priority: form.priority,
        due_date: form.due_date || null,
        status: form.status,
      };

      const { data, error } = await supabase
        .from("tasks")
        .update(payload)
        .eq("id", id)
        .eq("user_id", userId)
        .select();

      if (error) throw error;
      if (!data || data.length === 0) {
        throw new Error("No row updated. Check RLS or task owner.");
      }

      nav("/");
    } catch (e) {
      setError(e.message || "Failed to update task");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="loading">Loading task...</div>;

  return (
    <div className="app-root">
      <main className="main-content">
        <form className="task-form" onSubmit={onSubmit}>
          <h2>Edit Task</h2>
          {error && <p className="error">{error}</p>}

          <input
            name="title"
            placeholder="Task title"
            value={form.title}
            onChange={onChange}
            required
          />

          <textarea
            name="description"
            placeholder="Description (optional)"
            rows={4}
            value={form.description}
            onChange={onChange}
          />

          <select name="priority" value={form.priority} onChange={onChange}>
            <option value="low">Low</option>
            <option value="normal">Normal</option>
            <option value="high">High</option>
          </select>

          <input
            type="date"
            name="due_date"
            value={form.due_date}
            onChange={onChange}
          />

          <select name="status" value={form.status} onChange={onChange}>
            <option value="todo">To Do</option>
            <option value="in_progress">In Progress</option>
            <option value="in_review">In Review</option>
            <option value="done">Done</option>
          </select>

          <div className="actions">
            <button className="btn" type="submit" disabled={saving}>
              {saving ? "Saving..." : "Save"}
            </button>
            <button className="btn ghost" type="button" onClick={() => nav("/")}>
              Cancel
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
