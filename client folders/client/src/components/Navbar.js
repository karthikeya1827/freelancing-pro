import React from 'react';
import { Navbar, Container, Nav } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';

const SBNavbar = () => {
  const navigate = useNavigate();
  const token = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const isClient = user?.accountType === 'client';
  const isFreelancer = user?.accountType === 'freelancer';
  const isAdmin = user?.accountType === 'admin';

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  return (
    <Navbar bg="dark" variant="dark" expand="lg">
      <Container>
        <Navbar.Brand href="/">SB Works</Navbar.Brand>
        <Navbar.Toggle aria-controls="basic-navbar-nav" />
        <Navbar.Collapse id="basic-navbar-nav">
          <Nav className="me-auto">
            <Nav.Link href="/projects">Projects</Nav.Link>
            {token && (
              <>
                <Nav.Link href="/dashboard">Dashboard</Nav.Link>
                {isClient && (
                  <>
                    <Nav.Link href="/my-projects">My Projects</Nav.Link>
                    <Nav.Link href="/projects/new">New Project</Nav.Link>
                  </>
                )}
                {isFreelancer && (
                  <Nav.Link href="/my-jobs">My Jobs</Nav.Link>
                )}
                <Nav.Link href="/profile">Profile</Nav.Link>
                {isAdmin && <Nav.Link href="/admin">Admin</Nav.Link>}
              </>
            )}
          </Nav>
          <Nav>
            {token ? (
              <Nav.Link onClick={handleLogout} style={{ cursor: 'pointer' }}>
                Logout
              </Nav.Link>
            ) : (
              <>
                <Nav.Link href="/login">Login</Nav.Link>
                <Nav.Link href="/register">Register</Nav.Link>
              </>
            )}
          </Nav>
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
};

export default SBNavbar;


