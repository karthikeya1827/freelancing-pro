import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import 'bootstrap/dist/css/bootstrap.min.css';
import './App.css';

import SBNavbar from './components/Navbar';
import Home from './pages/Home';
import Projects from './pages/Projects';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import AdminPanel from './pages/AdminPanel';
import Profile from './pages/Profile';
import NewProject from './pages/NewProject';
import ProjectChat from './pages/ProjectChat';
import MyProjects from './pages/MyProjects';
import MyJobs from './pages/MyJobs';

const App = () => {
  return (
    <Router>
      <SBNavbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/projects" element={<Projects />} />
        <Route path="/projects/new" element={<NewProject />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/admin" element={<AdminPanel />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/my-projects" element={<MyProjects />} />
        <Route path="/my-jobs" element={<MyJobs />} />
        <Route path="/projects/:projectId/chat" element={<ProjectChat />} />
      </Routes>
    </Router>
  );
};

export default App;