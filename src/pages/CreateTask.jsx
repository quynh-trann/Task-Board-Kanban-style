import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from "../client.js";


export default function CreateTask() {
  const [form, setForm] = useState({ title:'', content:'', description:'', priority:'normal', due_date:'' });
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const nav = useNavigate();

  const handleChange = e => setForm({...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return setError("Title is required");

    setSaving(true);
    setError(null);

    try {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      if (!session?.user?.id) throw new Error("No user session");

      const payload = {
        title: form.title.trim(),
        description: form.description.trim() || null,
        priority: form.priority,
        due_date: form.due_date || null,
        status: "todo",
        user_id: session.user.id,
      };

      const { error: insertError } = await supabase.from("tasks").insert(payload);
      if (insertError) throw insertError;

      nav("/");
    } catch (e) {
      setError(e.message || "Failed to create task");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="app-root">
      <main class="main-content">
      <form className="task-form" onSubmit={submit}>
        <h2>Create Task</h2>
        {error && <p className="error">{error}</p>}

        <input
          name="title"
          placeholder="Task title"
          value={form.title}
          onChange={handleChange}
          required
        />

        <textarea
          name="description"
          placeholder="Description (optional)"
          rows={4}
          value={form.description}
          onChange={handleChange}
        />

        <select name="priority" value={form.priority} onChange={handleChange}>
          <option value="low">Low</option>
          <option value="normal">Normal</option>
          <option value="high">High</option>
        </select>

        <input
          type="date"
          name="due_date"
          value={form.due_date}
          onChange={handleChange}
        />

        <div style={{ display: "flex", gap: 8 }}>
          <button type="submit" disabled={saving}>
            {saving ? "Creating..." : "Create"}
          </button>
          <button type="button" onClick={() => nav("/")}>
            Cancel
          </button>
        </div>
      </form>
      </main>
    </div>
  );
}