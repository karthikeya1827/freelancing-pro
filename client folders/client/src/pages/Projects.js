import React, { useEffect, useState } from 'react';
import { Container, Row, Col, Card, Spinner, Alert, Badge, Button } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import API from '../api/axios';

const Projects = () => {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    setLoading(true);
    setError('');
    API.get('/projects')
      .then((res) => {
        setProjects((res.data || []).filter((p) => p.status === 'open'));
        if (!res.data || res.data.filter((p) => p.status === 'open').length === 0) {
          setError('No projects found. Be the first to create one!');
        }
      })
      .catch((err) => {
        console.error('Projects fetch error:', err);
        setError(
          err.response?.data?.message ||
          'Failed to load projects. Confirm the backend server (http://localhost:6001) is running.'
        );
      })
      .finally(() => setLoading(false));
  }, []);

  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const isClient = user?.accountType === 'client';

  return (
    <Container className="py-4">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h2>All Projects</h2>
        {isClient && (
          <Button
            variant="primary"
            onClick={() => navigate('/projects/new')}
          >
            + Post New Project
          </Button>
        )}
      </div>
      {loading && (
        <div className="text-center my-4">
          <Spinner animation="border" />
          <p className="mt-2">Loading projects...</p>
        </div>
      )}
      {error && !loading && (
        <Alert variant="info" className="mt-3">
          {error}
          {isClient && (
            <div className="mt-2">
              <Button
                variant="primary"
                size="sm"
                onClick={() => navigate('/projects/new')}
              >
                Create Your First Project
              </Button>
            </div>
          )}
        </Alert>
      )}
      {!loading && !error && projects.length === 0 && (
        <Alert variant="info" className="mt-3">
          No projects available yet. Check back later!
          {isClient && (
            <div className="mt-2">
              <Button
                variant="primary"
                size="sm"
                onClick={() => navigate('/projects/new')}
              >
                Create Your First Project
              </Button>
            </div>
          )}
        </Alert>
      )}
      {!loading && projects.length > 0 && (
        <Row className="mt-3">
          {projects.map((project) => (
            <Col md={6} lg={4} key={project._id}>
              <Card className="mb-3 h-100">
                <Card.Body>
                  <Card.Title>{project.title}</Card.Title>
                  <Card.Text>
                    {project.description?.substring(0, 150)}
                    {project.description?.length > 150 && '...'}
                  </Card.Text>
                  <div className="mb-2">
                    <strong>Budget:</strong> ₹{project.budgetMin} - ₹{project.budgetMax}
                  </div>
                  {project.skillsRequired && project.skillsRequired.length > 0 && (
                    <div className="mb-2">
                      {project.skillsRequired.map((skill, idx) => (
                        <Badge key={idx} bg="secondary" className="me-1">
                          {skill}
                        </Badge>
                      ))}
                    </div>
                  )}
                  <Badge bg={project.status === 'open' ? 'success' : 'secondary'}>
                    {project.status || 'open'}
                  </Badge>
                  {project.client && (
                    <Card.Text className="mt-2 text-muted small">
                      <strong>Client:</strong> {project.client.name || project.client.email}
                    </Card.Text>
                  )}
                  <div className="d-flex gap-2 mt-3">
                    <Button
                      variant="outline-secondary"
                      size="sm"
                      onClick={() => navigate(`/projects/${project._id}/chat`)}
                    >
                      View Project
                    </Button>
                  </div>
                </Card.Body>
              </Card>
            </Col>
          ))}
        </Row>
      )}
    </Container>
  );
};

export default Projects;


