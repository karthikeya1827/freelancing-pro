import React, { useEffect, useState } from 'react';
import { Container, Row, Col, Card, Spinner, Alert } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import API from '../api/axios';

const Dashboard = () => {
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState({ projects: 0, applications: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/login');
      return;
    }

    // Get current user
    API.get('/users/me')
      .then((res) => {
        setUser(res.data.user);
        // Fetch role-specific stats
        if (res.data.user.accountType === 'client') {
          API.get('/projects')
            .then((projRes) => {
              const myProjects = projRes.data.filter(
                (p) => p.client?._id === res.data.user.id || p.client === res.data.user.id
              );
              setStats({ projects: myProjects.length });
            })
            .catch(() => {});
        } else if (res.data.user.accountType === 'freelancer') {
          API.get('/applications')
            .then((appRes) => {
              setStats({ applications: appRes.data?.length || 0 });
            })
            .catch(() => {});
        }
      })
      .catch((err) => {
        console.error('Dashboard error:', err);
        setError(
          err.response?.data?.message ||
            'Failed to load dashboard. Make sure the backend server is running and you are signed in.'
        );
        if ([401, 404].includes(err.response?.status)) {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          navigate('/login');
        }
      })
      .finally(() => setLoading(false));
  }, [navigate]);

  if (loading) {
    return (
      <Container className="py-4 text-center">
        <Spinner animation="border" />
        <p className="mt-2">Loading dashboard...</p>
      </Container>
    );
  }

  if (error) {
    return (
      <Container className="py-4">
        <Alert variant="danger">{error}</Alert>
      </Container>
    );
  }

  return (
    <Container className="py-4">
      <h2>Dashboard</h2>
      <p className="text-muted">Welcome back, {user?.name || user?.email}!</p>

      <Row className="mt-4">
        {user?.accountType === 'client' && (
          <>
            <Col md={4}>
              <Card className="mb-3">
                <Card.Body>
                  <Card.Title>My Projects</Card.Title>
                  <h3>{stats.projects}</h3>
                  <p className="text-muted">Total projects posted</p>
                </Card.Body>
              </Card>
            </Col>
            <Col md={4}>
              <Card className="mb-3">
                <Card.Body>
                  <Card.Title>Quick Actions</Card.Title>
                  <button
                    className="btn btn-primary"
                    onClick={() => navigate('/projects')}
                  >
                    Post New Project
                  </button>
                </Card.Body>
              </Card>
            </Col>
          </>
        )}

        {user?.accountType === 'freelancer' && (
          <>
            <Col md={4}>
              <Card className="mb-3">
                <Card.Body>
                  <Card.Title>My Applications</Card.Title>
                  <h3>{stats.applications}</h3>
                  <p className="text-muted">Applications submitted</p>
                </Card.Body>
              </Card>
            </Col>
            <Col md={4}>
              <Card className="mb-3">
                <Card.Body>
                  <Card.Title>Browse Projects</Card.Title>
                  <button
                    className="btn btn-primary"
                    onClick={() => navigate('/projects')}
                  >
                    View All Projects
                  </button>
                </Card.Body>
              </Card>
            </Col>
          </>
        )}

        {user?.accountType === 'admin' && (
          <Col md={4}>
            <Card className="mb-3">
              <Card.Body>
                <Card.Title>Admin Panel</Card.Title>
                <p>Manage users, projects, and applications</p>
                <button
                  className="btn btn-outline-primary btn-sm"
                  onClick={() => navigate('/admin')}
                >
                  Open Admin
                </button>
              </Card.Body>
            </Card>
          </Col>
        )}
      </Row>
    </Container>
  );
};

export default Dashboard;


