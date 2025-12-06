import React, { useEffect, useState } from 'react';
import { Container, Row, Col, Card, Spinner, Alert, Badge, Button, Tabs, Tab } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import API from '../api/axios';

const MyProjects = () => {
    const [projects, setProjects] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [key, setKey] = useState('open');
    const navigate = useNavigate();

    useEffect(() => {
        setLoading(true);
        setError('');
        API.get('/projects/my')
            .then((res) => {
                setProjects(res.data || []);
            })
            .catch((err) => {
                console.error('My Projects fetch error:', err);
                setError(
                    err.response?.data?.message ||
                    'Failed to load your projects.'
                );
            })
            .finally(() => setLoading(false));
    }, []);

    const getProjectsByStatus = (status) => {
        return projects.filter((p) => {
            if (status === 'open') return p.status === 'open';
            if (status === 'in_progress') return p.status === 'in_progress';
            if (status === 'completed') return p.status === 'completed';
            return false;
        });
    };

    const renderProjectCard = (project) => (
        <Col md={6} lg={4} key={project._id} className="mb-4">
            <Card className="h-100 shadow-sm">
                <Card.Body>
                    <div className="d-flex justify-content-between align-items-start mb-2">
                        <Card.Title className="mb-0">{project.title}</Card.Title>
                        <Badge bg={
                            project.status === 'open' ? 'success' :
                                project.status === 'in_progress' ? 'primary' :
                                    project.status === 'completed' ? 'secondary' : 'info'
                        }>
                            {project.status.replace('_', ' ')}
                        </Badge>
                    </div>
                    <Card.Text className="text-muted small mb-3">
                        Posted on {new Date(project.createdAt).toLocaleDateString()}
                    </Card.Text>
                    <Card.Text>
                        {project.description?.substring(0, 100)}
                        {project.description?.length > 100 && '...'}
                    </Card.Text>
                    <div className="mb-3">
                        <strong>Budget:</strong> ₹{project.budgetMin} - ₹{project.budgetMax}
                    </div>
                    <div className="d-grid gap-2">
                        <Button
                            variant="outline-primary"
                            onClick={() => navigate(`/projects/${project._id}/chat`)}
                        >
                            View Project & Chat
                        </Button>
                    </div>
                </Card.Body>
            </Card>
        </Col>
    );

    if (loading) {
        return (
            <Container className="py-4 text-center">
                <Spinner animation="border" />
                <p className="mt-2">Loading your projects...</p>
            </Container>
        );
    }

    return (
        <Container className="py-4">
            <div className="d-flex justify-content-between align-items-center mb-4">
                <h2>My Projects</h2>
                <Button variant="primary" onClick={() => navigate('/projects/new')}>
                    + Post New Project
                </Button>
            </div>

            {error && <Alert variant="danger">{error}</Alert>}

            {!loading && !error && projects.length === 0 ? (
                <Alert variant="info">
                    You haven't posted any projects yet. <Button variant="link" className="p-0" onClick={() => navigate('/projects/new')}>Post one now!</Button>
                </Alert>
            ) : (
                <Tabs
                    id="my-projects-tabs"
                    activeKey={key}
                    onSelect={(k) => setKey(k)}
                    className="mb-4"
                >
                    <Tab eventKey="open" title={`Open (${getProjectsByStatus('open').length})`}>
                        <Row>
                            {getProjectsByStatus('open').length > 0 ? (
                                getProjectsByStatus('open').map(renderProjectCard)
                            ) : (
                                <Col><p className="text-muted">No open projects.</p></Col>
                            )}
                        </Row>
                    </Tab>
                    <Tab eventKey="in_progress" title={`In Progress (${getProjectsByStatus('in_progress').length})`}>
                        <Row>
                            {getProjectsByStatus('in_progress').length > 0 ? (
                                getProjectsByStatus('in_progress').map(renderProjectCard)
                            ) : (
                                <Col><p className="text-muted">No projects in progress.</p></Col>
                            )}
                        </Row>
                    </Tab>
                    <Tab eventKey="completed" title={`Completed (${getProjectsByStatus('completed').length})`}>
                        <Row>
                            {getProjectsByStatus('completed').length > 0 ? (
                                getProjectsByStatus('completed').map(renderProjectCard)
                            ) : (
                                <Col><p className="text-muted">No completed projects.</p></Col>
                            )}
                        </Row>
                    </Tab>
                </Tabs>
            )}
        </Container>
    );
};

export default MyProjects;
