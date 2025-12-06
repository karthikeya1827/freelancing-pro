import React, { useEffect, useState } from 'react';
import { Container, Row, Col, Card, Spinner, Alert, Badge, Button, Tabs, Tab } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import API from '../api/axios';

const MyJobs = () => {
    const [applications, setApplications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const navigate = useNavigate();

    useEffect(() => {
        const token = localStorage.getItem('token');
        const user = JSON.parse(localStorage.getItem('user') || '{}');

        if (!token) {
            navigate('/login');
            return;
        }
        if (user.accountType !== 'freelancer') {
            navigate('/dashboard');
            return;
        }

        setLoading(true);
        setError('');
        API.get('/applications/me')
            .then((res) => {
                setApplications(res.data || []);
            })
            .catch((err) => {
                console.error('My Jobs fetch error:', err);
                setError(
                    err.response?.data?.message ||
                    'Failed to load your jobs. Please verify the backend server is running.'
                );
            })
            .finally(() => setLoading(false));
    }, [navigate]);

    const activeJobs = applications.filter(
        (app) => app.status === 'accepted' && app.project?.status !== 'completed'
    );

    const completedJobs = applications.filter(
        (app) => app.status === 'accepted' && app.project?.status === 'completed'
    );

    const appliedJobs = applications.filter(
        (app) => app.status === 'pending' || app.status === 'rejected'
    );

    const JobCard = ({ app, showStatus = false }) => (
        <Col md={6} lg={4} key={app._id} className="mb-3">
            <Card className="h-100">
                <Card.Body>
                    <Card.Title>{app.project?.title || 'Unknown Project'}</Card.Title>
                    <Card.Subtitle className="mb-2 text-muted">
                        Proposed Rate: ₹{app.proposedRate}
                    </Card.Subtitle>
                    <Card.Text>
                        {app.coverLetter?.substring(0, 100)}
                        {app.coverLetter?.length > 100 && '...'}
                    </Card.Text>
                    {showStatus && (
                        <div className="mb-2">
                            <Badge
                                bg={
                                    app.status === 'accepted'
                                        ? 'success'
                                        : app.status === 'rejected'
                                            ? 'secondary'
                                            : 'warning'
                                }
                            >
                                {app.status.charAt(0).toUpperCase() + app.status.slice(1)}
                            </Badge>
                        </div>
                    )}
                    <Button
                        variant="outline-primary"
                        size="sm"
                        onClick={() => navigate(`/projects/${app.project?._id}/chat`)}
                    >
                        View Project & Chat
                    </Button>
                </Card.Body>
            </Card>
        </Col>
    );

    if (loading) {
        return (
            <Container className="py-4 text-center">
                <Spinner animation="border" />
                <p className="mt-2">Loading your jobs...</p>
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
            <h2 className="mb-4">My Jobs</h2>
            <Tabs defaultActiveKey="active" className="mb-3">
                <Tab eventKey="active" title={`Active (${activeJobs.length})`}>
                    <Row>
                        {activeJobs.length > 0 ? (
                            activeJobs.map((app) => <JobCard key={app._id} app={app} />)
                        ) : (
                            <Col>
                                <Alert variant="info">No active jobs at the moment.</Alert>
                            </Col>
                        )}
                    </Row>
                </Tab>
                <Tab eventKey="completed" title={`Completed (${completedJobs.length})`}>
                    <Row>
                        {completedJobs.length > 0 ? (
                            completedJobs.map((app) => <JobCard key={app._id} app={app} />)
                        ) : (
                            <Col>
                                <Alert variant="info">No completed jobs yet.</Alert>
                            </Col>
                        )}
                    </Row>
                </Tab>
                <Tab eventKey="applied" title={`Applied (${appliedJobs.length})`}>
                    <Row>
                        {appliedJobs.length > 0 ? (
                            appliedJobs.map((app) => <JobCard key={app._id} app={app} showStatus />)
                        ) : (
                            <Col>
                                <Alert variant="info">You haven't applied to any other projects.</Alert>
                            </Col>
                        )}
                    </Row>
                </Tab>
            </Tabs>
        </Container>
    );
};

export default MyJobs;
