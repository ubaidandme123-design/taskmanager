
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api";

export default function TaskList() {
  const { listId } = useParams();
  const navigate = useNavigate();

  const [list, setList] = useState(null);
  const [tasks, setTasks] = useState([]);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("Medium");

  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  const loadTasks = async () => {
    try {
      const [listResponse, taskResponse] = await Promise.all([
        api.get("/lists"),
        api.get(`/tasks?listId=${encodeURIComponent(listId)}`)
      ]);

      const foundList = (listResponse.data.lists || []).find(
        (item) => item._id === listId
      );

      if (!foundList) {
        navigate("/dashboard", { replace: true });
        return;
      }

      setList(foundList);
      setTasks(taskResponse.data.tasks || []);
    } catch (err) {
      if (err.response?.status === 401) {
        navigate("/login", { replace: true });
      } else {
        setError(
          err.response?.data?.message || "Could not load tasks."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTasks();
  }, [listId]);

  const addTask = async (e) => {
    e.preventDefault();

    if (!title.trim()) return;

    setError("");
    setCreating(true);

    try {
      const response = await api.post("/tasks", {
        listId,
        title: title.trim(),
        description: description.trim(),
        priority
      });

      setTasks((previous) => [
        response.data.task,
        ...previous
      ]);

      setTitle("");
      setDescription("");
      setPriority("Medium");
    } catch (err) {
      setError(
        err.response?.data?.message || "Could not create task."
      );
    } finally {
      setCreating(false);
    }
  };

  const toggleTask = async (task) => {
    setError("");

    try {
      const response = await api.put(`/tasks/${task._id}`, {
        completed: !task.completed
      });

      setTasks((previous) =>
        previous.map((item) =>
          item._id === task._id ? response.data.task : item
        )
      );
    } catch (err) {
      setError(
        err.response?.data?.message || "Could not update task."
      );
    }
  };

  const deleteTask = async (taskId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this task?"
    );

    if (!confirmed) return;

    setError("");

    try {
      await api.delete(`/tasks/${taskId}`);

      setTasks((previous) =>
        previous.filter((task) => task._id !== taskId)
      );
    } catch (err) {
      setError(
        err.response?.data?.message || "Could not delete task."
      );
    }
  };

  if (loading) {
    return <p style={{ padding: "25px" }}>Loading tasks...</p>;
  }

  return (
    <div
      style={{
        maxWidth: "900px",
        margin: "40px auto",
        padding: "20px"
      }}
    >
      <button
        onClick={() => navigate("/dashboard")}
        style={{ padding: "10px 15px" }}
      >
        ← Back to Dashboard
      </button>

      <h1 style={{ marginTop: "25px" }}>
        {list?.name || "My Tasks"}
      </h1>

      <p>Organize and manage your tasks.</p>

      <hr style={{ margin: "25px 0" }} />

      <h2>Add New Task</h2>

      <form onSubmit={addTask}>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Enter task title"
          maxLength={150}
          required
          style={{
            width: "100%",
            padding: "13px",
            marginBottom: "12px",
            boxSizing: "border-box",
            border: "1px solid #ddd",
            borderRadius: "8px"
          }}
        />

        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Enter task description (optional)"
          maxLength={1000}
          rows={3}
          style={{
            width: "100%",
            padding: "13px",
            marginBottom: "12px",
            boxSizing: "border-box",
            border: "1px solid #ddd",
            borderRadius: "8px"
          }}
        />

        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
          style={{
            padding: "11px",
            marginRight: "10px",
            borderRadius: "8px"
          }}
        >
          <option value="Low">Low Priority</option>
          <option value="Medium">Medium Priority</option>
          <option value="High">High Priority</option>
        </select>

        <button
          type="submit"
          disabled={creating}
          style={{
            padding: "11px 18px",
            background: "#6366f1",
            color: "white",
            border: "none",
            borderRadius: "8px",
            cursor: "pointer"
          }}
        >
          {creating ? "Adding..." : "+ Add Task"}
        </button>
      </form>

      {error && (
        <p style={{ color: "red", marginTop: "15px" }}>
          {error}
        </p>
      )}

      <h2 style={{ marginTop: "35px" }}>
        Your Tasks ({tasks.length})
      </h2>

      {tasks.map((task) => (
        <div
          key={task._id}
          style={{
            border: "1px solid #ddd",
            borderRadius: "10px",
            padding: "18px",
            marginBottom: "13px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "15px",
            flexWrap: "wrap"
          }}
        >
          <div style={{ flex: "1", minWidth: "180px" }}>
            <h3
              style={{
                margin: "0 0 8px",
                textDecoration: task.completed ? "line-through" : "none",
                color: task.completed ? "#888" : "inherit"
              }}
            >
              {task.title}
            </h3>

            {task.description && <p>{task.description}</p>}

            <small>Priority: {task.priority}</small>

            <p style={{ marginBottom: "0" }}>
              {task.completed ? "Completed" : "Pending"}
            </p>
          </div>

          <div style={{ display: "flex", gap: "8px" }}>
            <button
              onClick={() => toggleTask(task)}
              style={{ padding: "9px 12px" }}
            >
              {task.completed ? "Undo" : "Complete"}
            </button>

            <button
              onClick={() => deleteTask(task._id)}
              style={{
                padding: "9px 12px",
                background: "#dc2626",
                color: "white",
                border: "none",
                borderRadius: "7px"
              }}
            >
              Delete
            </button>
          </div>
        </div>
      ))}

      {tasks.length === 0 && (
        <p>You haven't added any tasks to this list yet.</p>
      )}
    </div>
  );
}
