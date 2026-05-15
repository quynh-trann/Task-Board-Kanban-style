import { Routes, Route, Link } from "react-router-dom";
import BoardPage from "./pages/BoardPage";
import CreateTask from "./pages/CreateTask";
import "./App.css";


export default function App() {
  return (
    <div className="app-root">
      <header className="topbar">
        <div className="container topbar-row">
          <Link to="/" className="brand">TaskBoard</Link>
          <nav>
            <Link to="/create" className="btn">Create Task</Link>
          </nav>
        </div>
      </header>

      <main className="container">
        <Routes>
          <Route path="/" element={<BoardPage />} />
          <Route path="/create" element={<CreateTask />} />
        </Routes>
      </main>

    </div>
  );
}