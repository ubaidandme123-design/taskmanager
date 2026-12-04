
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";

export default function Dashboard() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [lists, setLists] = useState([]);
  const [listName, setListName] = useState("");
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  const loadDashboard = async () => {
    try {
      const [userResponse, listsResponse] = await Promise.all([
        api.get("/auth/me"),
        api.get("/lists")
      ]);

      setUser(userResponse.data.user);
      setLists(listsResponse.data.lists || []);
    } catch (err) {
      navigate("/login", { replace: true });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const createList = async (e) => {
    e.preventDefault();

    if (!listName.trim()) return;

    setError("");
    setCreating(true);

    try {
      const response = await api.post("/lists", {
        name: listName.trim()
      });

      setLists((previous) => [
        response.data.list,
        ...previous
      ]);

      setListName("");
    } catch (err) {
      setError(
        err.response?.data?.message || "Could not create list."
      );
    } finally {
      setCreating(false);
    }
  };

  const deleteList = async (listId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this list and all its tasks?"
    );

    if (!confirmed) return;

    setError("");

    try {
      await api.delete(`/lists/${listId}`);

      setLists((previous) =>
        previous.filter((list) => list._id !== listId)
      );
    } catch (err) {
      setError(
        err.response?.data?.message || "Could not delete list."
      );
    }
  };

  const handleLogout = async () => {
    try {
      await api.post("/auth/logout");
    } catch (err) {
      console.error("Logout error:", err);
    } finally {
      navigate("/login", { replace: true });
    }
  };

  if (loading) {
    return <p style={{ padding: "30px" }}>Loading dashboard...</p>;
  }

  return (
    <div
      style={{
        maxWidth: "1000px",
        margin: "40px auto",
        padding: "20px"
      }}
    >
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "15px"
        }}
      >
        <div>
          <h1>My Dashboard</h1>
          <p>
            Welcome, {user?.firstName || "User"}!
          </p>
          <p>Plan Your Work. Manage Your Tasks.</p>
        </div>

        <div>
          <button
            onClick={() => navigate("/profile")}
            style={{ padding: "10px 15px", marginRight: "8px" }}
          >
            Profile
          </button>

          <button
            onClick={handleLogout}
            style={{ padding: "10px 15px" }}
          >
            Logout
          </button>
        </div>
      </header>

      <hr style={{ margin: "25px 0" }} />

      <h2>Create New List</h2>

      <form
        onSubmit={createList}
        style={{
          display: "flex",
          gap: "10px",
          flexWrap: "wrap"
        }}
      >
        <input
          type="text"
          value={listName}
          onChange={(e) => setListName(e.target.value)}
          placeholder="Enter list name"
          maxLength={60}
          required
          style={{
            padding: "13px",
            flex: "1",
            minWidth: "200px",
            border: "1px solid #ddd",
            borderRadius: "8px"
          }}
        />

        <button
          type="submit"
          disabled={creating}
          style={{
            padding: "12px 20px",
            background: "#6366f1",
            color: "white",
            border: "none",
            borderRadius: "8px",
            cursor: "pointer"
          }}
        >
          {creating ? "Creating..." : "+ Create List"}
        </button>
      </form>

      {error && (
        <p style={{ color: "red", marginTop: "15px" }}>
          {error}
        </p>
      )}

      <h2 style={{ marginTop: "35px" }}>My Lists</h2>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: "18px",
          marginTop: "20px"
        }}
      >
        {lists.map((list) => (
          <div
            key={list._id}
            style={{
              padding: "20px",
              border: "1px solid #ddd",
              borderRadius: "12px"
            }}
          >
            <h3>{list.name}</h3>

            <div
              style={{
                display: "flex",
                gap: "8px",
                flexWrap: "wrap"
              }}
            >
              <button
                onClick={() => navigate(`/lists/${list._id}`)}
                style={{
                  padding: "9px 14px",
                  background: "#6366f1",
                  color: "white",
                  border: "none",
                  borderRadius: "7px",
                  cursor: "pointer"
                }}
              >
                Open List
              </button>

              <button
                onClick={() => deleteList(list._id)}
                style={{
                  padding: "9px 14px",
                  background: "#dc2626",
                  color: "white",
                  border: "none",
                  borderRadius: "7px",
                  cursor: "pointer"
                }}
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      {lists.length === 0 && (
        <p style={{ marginTop: "20px" }}>
          You haven't created any lists yet.
        </p>
      )}
    </div>
  );
}
