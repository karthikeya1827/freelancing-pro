import React, { useEffect, useState } from 'react';
import {
  Container,
  Row,
  Col,
  Card,
  Spinner,
  Alert,
  Table,
  Badge,
  Button,
  Tabs,
  Tab,
} from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import API from '../api/axios';

const AdminPanel = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [applications, setApplications] = useState([]);
  const [disputes, setDisputes] = useState([]);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user') || '{}');

    if (!token) {
      navigate('/login');
      return;
    }
    if (user.accountType !== 'admin') {
      navigate('/dashboard');
      return;
    }

    setLoading(true);
    setError('');

    Promise.all([
      API.get('/admin/stats'),
      API.get('/admin/users'),
      API.get('/admin/projects'),
      API.get('/admin/projects'),
      API.get('/admin/applications'),
      API.get('/admin/disputes'),
    ])
      .then(([statsRes, usersRes, projectsRes, applicationsRes, disputesRes]) => {
        setStats(statsRes.data);
        setUsers(usersRes.data || []);
        setProjects(projectsRes.data || []);
        setApplications(applicationsRes.data || []);
        setDisputes(disputesRes.data || []);
      })
      .catch((err) => {
        console.error('Admin panel load error', err);
        setError(err.response?.data?.message || 'Failed to load admin data');
      })
      .finally(() => setLoading(false));
  }, [navigate]);

  const handleDeleteUser = async (userId) => {
    if (!window.confirm('Are you sure you want to delete this user?')) return;
    try {
      await API.delete(`/admin/users/${userId}`);
      setUsers((prev) => prev.filter((u) => u._id !== userId));
    } catch (err) {
      // eslint-disable-next-line no-alert
      alert('Failed to delete user');
    }
  };

  const handleResolveDispute = async (id, resolution) => {
    if (!window.confirm(`Are you sure you want to ${resolution} this payment?`)) return;
    try {
      await API.patch(`/admin/disputes/${id}/resolve`, { resolution });
      setDisputes((prev) => prev.filter((d) => d._id !== id));
      alert(`Dispute resolved: Payment ${resolution}ed`);
    } catch (err) {
      console.error('Resolve dispute error', err);
      alert('Failed to resolve dispute');
    }
  };

  if (loading) {
    return (
      <Container className="py-4 text-center">
        <Spinner animation="border" />
        <p className="mt-2">Loading admin panel...</p>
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
      <Row className="mb-3">
        <Col>
          <h2>Admin Panel</h2>
          <p className="text-muted">
            Monitor SB Works activity, manage users, and keep projects and applications healthy.
          </p>
        </Col>
      </Row>

      {stats && (
        <Row className="mb-4">
          <Col md={3}>
            <Card className="mb-3">
              <Card.Body>
                <Card.Title>Total Users</Card.Title>
                <h3>{stats.users}</h3>
              </Card.Body>
            </Card>
          </Col>
          <Col md={3}>
            <Card className="mb-3">
              <Card.Body>
                <Card.Title>Total Projects</Card.Title>
                <h3>{stats.projects}</h3>
              </Card.Body>
            </Card>
          </Col>
          <Col md={3}>
            <Card className="mb-3">
              <Card.Body>
                <Card.Title>Applications</Card.Title>
                <h3>{stats.applications}</h3>
              </Card.Body>
            </Card>
          </Col>
          <Col md={3}>
            <Card className="mb-3">
              <Card.Body>
                <Card.Title>Freelancers</Card.Title>
                <h3>{stats.freelancers}</h3>
              </Card.Body>
            </Card>
          </Col>
          <Col md={3}>
            <Card className="mb-3">
              <Card.Body>
                <Card.Title>Disputes</Card.Title>
                <h3 className="text-danger">{disputes.length}</h3>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      )}

      <Tabs activeKey={activeTab} onSelect={(k) => setActiveTab(k || 'overview')} className="mb-3">
        <Tab eventKey="overview" title="Recent Projects">
          <Table hover responsive size="sm" className="align-middle">
            <thead>
              <tr>
                <th>Title</th>
                <th>Client</th>
                <th>Status</th>
                <th>Budget</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {projects.slice(0, 10).map((p) => (
                <tr key={p._id}>
                  <td>{p.title}</td>
                  <td>{p.client?.name || p.client?.email || '-'}</td>
                  <td>
                    <Badge bg={p.status === 'open' ? 'success' : 'secondary'}>{p.status}</Badge>
                  </td>
                  <td>
                    ₹{p.budgetMin} - ₹{p.budgetMax}
                  </td>
                  <td>{new Date(p.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
              {projects.length === 0 && (
                <tr>
                  <td colSpan={5} className="text-muted text-center">
                    No projects yet.
                  </td>
                </tr>
              )}
            </tbody>
          </Table>
        </Tab>

        <Tab eventKey="users" title={`Users (${users.length})`}>
          <Table hover responsive size="sm" className="align-middle">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Joined</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u._id}>
                  <td>{u.name || '-'}</td>
                  <td>{u.email}</td>
                  <td>
                    <Badge bg={u.accountType === 'admin' ? 'dark' : 'info'}>
                      {u.accountType || 'client'}
                    </Badge>
                  </td>
                  <td>{new Date(u.createdAt).toLocaleDateString()}</td>
                  <td className="text-end">
                    <Button
                      variant="outline-danger"
                      size="sm"
                      onClick={() => handleDeleteUser(u._id)}
                    >
                      Delete
                    </Button>
                  </td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr>
                  <td colSpan={5} className="text-muted text-center">
                    No users found.
                  </td>
                </tr>
              )}
            </tbody>
          </Table>
        </Tab>

        <Tab eventKey="applications" title={`Applications (${applications.length})`}>
          <Table hover responsive size="sm" className="align-middle">
            <thead>
              <tr>
                <th>Project</th>
                <th>Freelancer</th>
                <th>Status</th>
                <th>Proposed Rate</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {applications.map((a) => (
                <tr key={a._id}>
                  <td>{a.project?.title || '-'}</td>
                  <td>{a.freelancer?.name || a.freelancer?.email || '-'}</td>
                  <td>
                    <Badge
                      bg={
                        a.status === 'accepted'
                          ? 'success'
                          : a.status === 'rejected'
                            ? 'secondary'
                            : 'warning'
                      }
                    >
                      {a.status}
                    </Badge>
                  </td>
                  <td>₹{a.proposedRate}</td>
                  <td>{new Date(a.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
              {applications.length === 0 && (
                <tr>
                  <td colSpan={5} className="text-muted text-center">
                    No applications yet.
                  </td>
                </tr>
              )}
            </tbody>
          </Table>
        </Tab>

        <Tab eventKey="disputes" title={`Disputes (${disputes.length})`}>
          <Table hover responsive size="sm" className="align-middle">
            <thead>
              <tr>
                <th>Project</th>
                <th>Client</th>
                <th>Freelancer</th>
                <th>Amount</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {disputes.map((d) => (
                <tr key={d._id}>
                  <td>{d.project?.title || '-'}</td>
                  <td>{d.project?.client?.name || d.project?.client?.email || 'Client'}</td>
                  <td>{d.freelancer?.name || d.freelancer?.email || 'Freelancer'}</td>
                  <td>₹{d.proposedRate}</td>
                  <td>
                    <Button
                      variant="success"
                      size="sm"
                      className="me-2"
                      onClick={() => handleResolveDispute(d._id, 'release')}
                    >
                      Release to Freelancer
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => handleResolveDispute(d._id, 'cancel')}
                    >
                      Refund Client
                    </Button>
                  </td>
                </tr>
              ))}
              {disputes.length === 0 && (
                <tr>
                  <td colSpan={5} className="text-muted text-center">
                    No active disputes.
                  </td>
                </tr>
              )}
            </tbody>
          </Table>
        </Tab>
      </Tabs>
    </Container>
  );
};

export default AdminPanel;


