import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Container,
  Row,
  Col,
  Card,
  Badge,
  Alert,
  Spinner,
  Form,
  Button,
  Modal,
  Table,
} from 'react-bootstrap';
import { io } from 'socket.io-client';
import API from '../api/axios';
import PaymentModal from '../components/PaymentModal';

const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || 'http://localhost:6001';

const ProjectChat = () => {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [chatEnabled, setChatEnabled] = useState(false);
  const [chatStatusMessage, setChatStatusMessage] = useState('');
  const [projectApplications, setProjectApplications] = useState([]);
  const [applicationsLoading, setApplicationsLoading] = useState(false);
  const [applicationsError, setApplicationsError] = useState('');
  const [myApplication, setMyApplication] = useState(null);
  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [applyForm, setApplyForm] = useState({
    coverLetter: '',
    proposedRate: '',
    proposedRate: '',
    portfolioLink: '',
    attachments: [],
  });
  const [applySubmitting, setApplySubmitting] = useState(false);
  const [deliveryLink, setDeliveryLink] = useState('');
  const [deliverySubmitting, setDeliverySubmitting] = useState(false);
  const [reviewForm, setReviewForm] = useState({ clientFeedback: '', clientRating: '' });
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [paymentUpdating, setPaymentUpdating] = useState(false);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [activePayment, setActivePayment] = useState(null);
  const scrollRef = useRef(null);

  const token = localStorage.getItem('token');
  const user = useMemo(() => JSON.parse(localStorage.getItem('user') || '{}'), []);
  const isClient = user?.accountType === 'client';
  const isFreelancer = user?.accountType === 'freelancer';
  const isAdmin = user?.accountType === 'admin';
  const canViewApplications = isClient || isAdmin;

  useEffect(() => {
    if (!token) {
      navigate('/login');
      return;
    }

    const fetchData = async () => {
      setLoading(true);
      setError('');

      try {
        const projectRes = await API.get(`/projects/${projectId}`);
        setProject(projectRes.data);
      } catch (err) {
        console.error('Project fetch error', err);
        const status = err.response?.status;
        if (status === 404) {
          setError('Project not found.');
        } else if (status === 401) {
          localStorage.removeItem('token');
          navigate('/login');
          return;
        } else {
          setError(err.response?.data?.message || 'Failed to load project.');
        }
        setLoading(false);
        return;
      }

      try {
        const chatRes = await API.get(`/chats/${projectId}`);
        setMessages(chatRes.data?.messages || []);
        setChatEnabled(true);
        setChatStatusMessage('');
      } catch (err) {
        console.error('Chat fetch error', err);
        setChatEnabled(false);
        if (err.response?.status === 403) {
          setChatStatusMessage(
            'You are not authorized to view this chat yet. Once you are hired or become the project owner, the conversation will unlock.'
          );
        } else if (err.response?.status === 404) {
          setChatStatusMessage('Chat will become available once collaboration starts on this project.');
        } else {
          setChatStatusMessage('Chat is temporarily unavailable. Please try again later.');
        }
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [navigate, projectId, token]);

  const loadProjectApplications = async () => {
    if (!canViewApplications) return;
    setApplicationsLoading(true);
    setApplicationsError('');
    try {
      const res = await API.get(`/applications/project/${projectId}`);
      setProjectApplications(res.data || []);
    } catch (err) {
      console.error('Load project applications error', err);
      setApplicationsError(err.response?.data?.message || 'Failed to load applications');
    } finally {
      setApplicationsLoading(false);
    }
  };

  const loadMyApplication = async () => {
    if (!isFreelancer) return;
    try {
      const res = await API.get('/applications/me');
      const found = res.data?.find(
        (application) => application.project?._id === projectId || application.project === projectId
      );
      setMyApplication(found || null);
      if (found?.deliveryLink) {
        setDeliveryLink(found.deliveryLink);
      }
      if (found?.clientFeedback || found?.clientRating) {
        setReviewForm({
          clientFeedback: found.clientFeedback || '',
          clientRating: found.clientRating || '',
        });
      }
    } catch (err) {
      console.error('Load my applications error', err);
    }
  };

  useEffect(() => {
    if (!token) return;
    if (canViewApplications) {
      loadProjectApplications();
    }
    if (isFreelancer) {
      loadMyApplication();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId, token, canViewApplications, isFreelancer]);

  useEffect(() => {
    if (!chatEnabled) {
      return undefined;
    }

    const socket = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket'],
    });

    socket.emit('joinProject', projectId);
    socket.on('chat:message', ({ projectId: incomingId, message }) => {
      if (incomingId === projectId) {
        setMessages((prev) => [...prev, message]);
      }
    });

    socket.on('application:update', (updatedApp) => {
      if (updatedApp.project === projectId || updatedApp.project?._id === projectId) {
        setProjectApplications((prev) =>
          prev.map((app) => (app._id === updatedApp._id ? updatedApp : app))
        );

        if (updatedApp.freelancer?.user === user.id || updatedApp.freelancer === user.id) {
          setMyApplication(updatedApp);
        }

        if (updatedApp.status === 'accepted') {
          setProject((prev) => ({
            ...prev,
            status: 'in_progress',
            acceptedApplication: updatedApp._id,
          }));
        }

        // Sync project status if it changed (e.g. to 'completed' after review)
        if (
          updatedApp.project &&
          updatedApp.project.status &&
          updatedApp.project.status !== project?.status
        ) {
          setProject((prev) => ({ ...prev, status: updatedApp.project.status }));
        }
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [chatEnabled, projectId, token]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !chatEnabled) return;
    setSending(true);
    try {
      const res = await API.post(`/chats/${projectId}`, { content: newMessage.trim() });
      setMessages((prev) => [...prev, { ...res.data, sender: { _id: user.id } }]);
      setNewMessage('');
    } catch (err) {
      console.error('Send message error', err);
      // eslint-disable-next-line no-alert
      alert(err.response?.data?.message || 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const handleApplyFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const uploadData = new FormData();
    uploadData.append('file', file);

    try {
      const res = await API.post('/uploads', uploadData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setApplyForm((prev) => ({
        ...prev,
        attachments: [...prev.attachments, res.data.url],
      }));
    } catch (err) {
      console.error('File upload error:', err);
      // eslint-disable-next-line no-alert
      alert('Failed to upload file');
    }
  };

  const handleApplySubmit = async (e) => {
    e.preventDefault();
    if (!applyForm.coverLetter || !applyForm.proposedRate) {
      return;
    }
    setApplySubmitting(true);
    try {
      const payload = {
        projectId,
        coverLetter: applyForm.coverLetter,
        proposedRate: Number(applyForm.proposedRate),
        proposedRate: Number(applyForm.proposedRate),
        portfolioLink: applyForm.portfolioLink,
        attachments: applyForm.attachments,
      };
      const res = await API.post('/applications', payload);
      setMyApplication(res.data);
      setApplyModalOpen(false);
      setApplyForm({ coverLetter: '', proposedRate: '', portfolioLink: '', attachments: [] });
    } catch (err) {
      console.error('Submit application error', err);
      // eslint-disable-next-line no-alert
      alert(err.response?.data?.message || 'Failed to submit application');
    } finally {
      setApplySubmitting(false);
    }
  };

  const handleApplicationStatus = async (id, status) => {
    try {
      const res = await API.patch(`/applications/${id}/status`, { status });
      setProjectApplications((prev) =>
        prev.map((app) => (app._id === res.data._id ? res.data : app))
      );
      if (res.data.status === 'accepted') {
        setProject((prev) => ({ ...prev, status: 'in_progress', acceptedApplication: res.data._id }));
      } else if (status === 'rejected' && res.data._id === project?.acceptedApplication) {
        setProject((prev) => ({ ...prev, acceptedApplication: null }));
      }
      if (res.data.freelancer?.user === user.id) {
        setMyApplication(res.data);
      }
    } catch (err) {
      console.error('Update application status error', err);
      // eslint-disable-next-line no-alert
      alert(
        err.response?.data?.message ||
        'Failed to update status. ' + (err.message || '')
      );
    }
  };

  const handleDeliverySubmit = async (e) => {
    e.preventDefault();
    if (!myApplication?._id || !deliveryLink) return;
    setDeliverySubmitting(true);
    try {
      const res = await API.post(`/applications/${myApplication._id}/deliver`, { deliveryLink });
      setMyApplication(res.data);
      setDeliveryLink(res.data.deliveryLink || '');
      if (canViewApplications) {
        setProjectApplications((prev) =>
          prev.map((app) => (app._id === res.data._id ? res.data : app))
        );
      }
    } catch (err) {
      console.error('Submit delivery error', err);
      // eslint-disable-next-line no-alert
      alert(err.response?.data?.message || 'Failed to submit delivery');
    } finally {
      setDeliverySubmitting(false);
    }
  };

  const handleReviewSubmit = async (e, applicationId) => {
    e.preventDefault();
    if (!applicationId) return;
    setReviewSubmitting(true);
    try {
      const payload = {
        clientFeedback: reviewForm.clientFeedback,
        clientRating: reviewForm.clientRating ? Number(reviewForm.clientRating) : undefined,
      };
      const res = await API.patch(`/applications/${applicationId}/review`, payload);
      setReviewForm({
        clientFeedback: res.data.clientFeedback || '',
        clientRating: res.data.clientRating || '',
      });
      setProjectApplications((prev) =>
        prev.map((app) => (app._id === res.data._id ? res.data : app))
      );
      if (myApplication?._id === res.data._id) {
        setMyApplication(res.data);
      }
      setProject((prev) => ({ ...prev, status: res.data.project?.status || prev.status }));
    } catch (err) {
      console.error('Review submit error', err);
      // eslint-disable-next-line no-alert
      alert(err.response?.data?.message || 'Failed to submit review');
    } finally {
      setReviewSubmitting(false);
    }
  };

  const handlePaymentStatus = async (applicationId, paymentStatus) => {
    setPaymentUpdating(true);
    try {
      const res = await API.patch(`/applications/${applicationId}/payment`, { paymentStatus });
      setProjectApplications((prev) =>
        prev.map((app) => (app._id === res.data._id ? res.data : app))
      );
      if (myApplication?._id === res.data._id) {
        setMyApplication(res.data);
      }
    } catch (err) {
      console.error('Payment status error', err);
      // eslint-disable-next-line no-alert
      alert(err.response?.data?.message || 'Failed to update payment status');
    } finally {
      setPaymentUpdating(false);
    }
  };

  const handlePaymentClick = (app) => {
    setActivePayment({
      _id: app._id,
      amount: app.proposedRate,
      freelancer: app.freelancer,
      client: project.client,
    });
    setPaymentModalOpen(true);
  };

  const handlePaymentSuccess = () => {
    loadProjectApplications();
    if (isFreelancer) loadMyApplication();
    alert('Payment details submitted. Waiting for freelancer acknowledgement.');
  };

  const handleAcknowledgePayment = async (paymentId) => {
    if (!paymentId) return;
    setPaymentUpdating(true);
    try {
      // paymentId here is actually the PAYMENT ID, but we might need to find it from the application object
      // Wait, the button will be on the application row. The application object has 'payment' field if we populated it?
      // The backend populatePayment populates 'application' in Payment, but does Application populate Payment?
      // No, Application has paymentStatus.
      // We need the Payment ID to acknowledge.
      // Let's assume we can pass the payment object or ID if available.
      // If the application doesn't have the payment ID populated, we might need to fetch it or use the application ID
      // and let the backend find the payment.
      // My backend implementation for /acknowledge tries to find by ID, and if not found, tries to find by application ID.
      // So passing Application ID is safe!

      const res = await API.post(`/payments/${paymentId}/acknowledge`);

      // Update local state
      setProjectApplications((prev) =>
        prev.map((app) => {
          if (app._id === res.data.application || app._id === paymentId) {
            return { ...app, paymentStatus: 'released', paymentReleasedAt: new Date() };
          }
          return app;
        })
      );

      if (myApplication?._id === res.data.application || myApplication?._id === paymentId) {
        setMyApplication((prev) => ({ ...prev, paymentStatus: 'released', paymentReleasedAt: new Date() }));
      }

      alert('Payment acknowledged successfully!');
    } catch (err) {
      console.error('Acknowledge payment error', err);
      alert(err.response?.data?.message || 'Failed to acknowledge payment');
    } finally {
      setPaymentUpdating(false);
    }
  };

  const acceptedApplication =
    projectApplications.find((app) => app._id === project?.acceptedApplication) ||
    (myApplication?.status === 'accepted' ? myApplication : null);

  if (loading) {
    return (
      <Container className="py-4 text-center">
        <Spinner animation="border" />
        <p className="mt-2">Loading project workspace...</p>
      </Container>
    );
  }

  if (error) {
    return (
      <Container className="py-4">
        <Alert variant="danger">{error}</Alert>
        <Button variant="outline-primary" onClick={() => navigate('/projects')} className="mt-3">
          Back to Projects
        </Button>
      </Container>
    );
  }

  return (
    <Container className="py-4">
      <Row>
        <Col lg={7} className="mb-4">
          <Card className="sb-chat-project-card">
            <Card.Body>
              <div className="d-flex justify-content-between align-items-start mb-3">
                <div>
                  <h3>{project?.title}</h3>
                  <p className="text-muted mb-2">{project?.client?.name || project?.client?.email}</p>
                </div>
                <Badge bg={project?.status === 'open' ? 'success' : 'secondary'}>
                  {project?.status}
                </Badge>
              </div>
              <p className="text-body">{project?.description}</p>

              <div className="mt-4">
                <h6>Required skills</h6>
                {project?.skillsRequired?.length ? (
                  project.skillsRequired.map((skill) => (
                    <Badge key={skill} className="me-2 mb-2 sb-skill-badge">
                      {skill}
                    </Badge>
                  ))
                ) : (
                  <span className="text-muted">Not specified</span>
                )}
              </div>

              <div className="mt-4">
                <h6>Budget</h6>
                <p className="fs-5 fw-semibold">
                  ₹{project?.budgetMin} - ₹{project?.budgetMax}
                </p>
              </div>

              {project?.location && (
                <div className="mt-4">
                  <h6>Location</h6>
                  <p>{project.location}</p>
                </div>
              )}

              {project?.deadline && (
                <div className="mt-4">
                  <h6>Deadline</h6>
                  <p className="fw-bold text-danger">
                    {new Date(project.deadline).toLocaleDateString()}
                  </p>
                </div>
              )}

              {project?.attachments?.length > 0 && (
                <div className="mt-4">
                  <h6>Attachments</h6>
                  <ul className="list-unstyled">
                    {project.attachments.map((url, idx) => (
                      <li key={idx}>
                        <a href={url} target="_blank" rel="noopener noreferrer">
                          Attachment {idx + 1}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {isClient && user.id !== project?.client?._id && (
                <Alert variant="warning" className="mt-4">
                  You are viewing this project as a Client. Only Freelancers can submit proposals.
                </Alert>
              )}

              {!user?.id && (
                <Alert variant="info" className="mt-4">
                  Please <a href="/login">login</a> as a Freelancer to apply.
                </Alert>
              )}

              {isFreelancer && (
                <div className="mt-4">
                  {myApplication ? (
                    <Alert variant="info" className="mb-0">
                      <strong>Proposal status:</strong> {myApplication.status}
                      <br />
                      {myApplication.status === 'accepted' && (
                        <span>Client is collaborating with you on this project.</span>
                      )}
                      {myApplication.status === 'pending' && (
                        <span>Waiting for the client to review your proposal.</span>
                      )}
                      {myApplication.status === 'rejected' && (
                        <span>Unfortunately this proposal was rejected.</span>
                      )}
                      {myApplication.paymentStatus && (
                        <div className="mt-2">
                          <strong>Payment:</strong> {myApplication.paymentStatus}
                          {myApplication.paymentStatus === 'released' && myApplication.paymentReleasedAt && (
                            <span>
                              {' '}
                              on {new Date(myApplication.paymentReleasedAt).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                      )}
                    </Alert>
                  ) : (
                    <Button
                      variant="primary"
                      className="mt-2"
                      disabled={project?.status !== 'open'}
                      onClick={() => setApplyModalOpen(true)}
                    >
                      Apply to this project
                    </Button>
                  )}
                </div>
              )}
            </Card.Body>
          </Card>
        </Col>

        <Col lg={5}>
          <Card className="sb-chat-window">
            <Card.Header>
              <div>
                <h5 className="mb-0">Chat with the client</h5>
                <small className="text-muted">Discuss deliverables and share updates</small>
              </div>
            </Card.Header>
            <Card.Body className="d-flex flex-column">
              {chatStatusMessage && (
                <Alert variant={chatEnabled ? 'info' : 'warning'} className="mb-3">
                  {chatStatusMessage}
                </Alert>
              )}
              <div className="sb-chat-messages flex-grow-1" ref={scrollRef}>
                {messages.length === 0 && (
                  <p className="text-muted text-center mt-3">
                    No messages yet. Kick off the conversation!
                  </p>
                )}
                {messages.map((message, idx) => {
                  const isMine =
                    message.sender?._id === user.id ||
                    message.sender === user.id ||
                    message.sender === user?._id;
                  return (
                    <div
                      key={idx} // eslint-disable-line react/no-array-index-key
                      className={`sb-chat-bubble ${isMine ? 'mine' : 'theirs'}`}
                    >
                      <div className="sb-chat-text">{message.content}</div>
                      <small className="text-muted">
                        {new Date(message.createdAt).toLocaleString()}
                      </small>
                    </div>
                  );
                })}
              </div>
              <Form onSubmit={handleSend} className="mt-3">
                <Form.Group controlId="chatMessage">
                  <Form.Control
                    as="textarea"
                    rows={2}
                    placeholder={
                      chatEnabled ? 'Enter something...' : 'Chat locked until you join the project'
                    }
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    disabled={sending || !chatEnabled}
                  />
                </Form.Group>
                <Button
                  type="submit"
                  className="mt-2 w-100"
                  disabled={sending || !newMessage.trim() || !chatEnabled}
                >
                  {sending ? 'Sending...' : 'Send'}
                </Button>
              </Form>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {canViewApplications && (
        <Card className="mt-4">
          <Card.Header>
            <div className="d-flex justify-content-between align-items-center">
              <h5 className="mb-0">Applications</h5>
              {applicationsLoading && <Spinner animation="border" size="sm" />}
            </div>
          </Card.Header>
          <Card.Body>
            {applicationsError && <Alert variant="danger">{applicationsError}</Alert>}
            {!applicationsError && projectApplications.length === 0 && (
              <p className="text-muted mb-0">No proposals yet.</p>
            )}
            {projectApplications.length > 0 && (
              <Table responsive hover>
                <thead>
                  <tr>
                    <th>Freelancer</th>
                    <th>Rate</th>
                    <th>Status</th>
                    <th>Payment</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {projectApplications.map((app) => (
                    <tr key={app._id}>
                      <td>{app.freelancer?.name || app.freelancer?.email || 'Freelancer'}</td>
                      <td>₹{app.proposedRate}</td>
                      <td>
                        <Badge
                          bg={
                            app.status === 'accepted'
                              ? 'success'
                              : app.status === 'pending'
                                ? 'warning'
                                : 'secondary'
                          }
                        >
                          {app.status}
                        </Badge>
                      </td>
                      <td>
                        <div className="d-flex flex-column">
                          <Badge
                            bg={
                              app.paymentStatus === 'released'
                                ? 'success'
                                : app.paymentStatus === 'disputed'
                                  ? 'danger'
                                  : app.payment?.status === 'verification_pending' || (app.paymentStatus === 'pending' && app.payment) // We need to know if payment exists and is pending verification
                                    ? 'warning'
                                    : 'info'
                            }
                          >
                            {app.payment?.status === 'verification_pending' ? 'Verification Pending' : (app.paymentStatus || 'pending')}
                          </Badge>
                          {app.paymentStatus === 'released' && app.paymentReleasedAt && (
                            <small className="text-muted">
                              {new Date(app.paymentReleasedAt).toLocaleDateString()}
                            </small>
                          )}
                        </div>
                      </td>
                      <td className="text-end">
                        {app.status === 'pending' && (
                          <>
                            <Button
                              size="sm"
                              variant="outline-success"
                              className="me-2"
                              onClick={() => handleApplicationStatus(app._id, 'accepted')}
                            >
                              Accept
                            </Button>
                            <Button
                              size="sm"
                              variant="outline-danger"
                              onClick={() => handleApplicationStatus(app._id, 'rejected')}
                            >
                              Reject
                            </Button>
                          </>
                        )}
                        {app.status === 'accepted' && (
                          <>
                            {app.paymentStatus !== 'released' && (
                              <Button
                                size="sm"
                                variant="success"
                                className="me-2"
                                onClick={() => handlePaymentClick(app)}
                              >
                                Pay via UPI
                              </Button>
                            )}
                            <Button
                              size="sm"
                              variant="outline-primary"
                              className="me-2"
                              disabled={paymentUpdating}
                              onClick={() => handlePaymentStatus(app._id, 'released')}
                            >
                              Mark Paid (Manual)
                            </Button>
                            <Button
                              size="sm"
                              variant="outline-warning"
                              disabled={paymentUpdating}
                              onClick={() => handlePaymentStatus(app._id, 'disputed')}
                            >
                              Flag Issue
                            </Button>
                          </>
                        )}
                        {/* Freelancer Acknowledge Button */}
                        {isFreelancer && app.payment?.status === 'verification_pending' && (
                          <Button
                            size="sm"
                            variant="success"
                            className="me-2"
                            disabled={paymentUpdating}
                            onClick={() => handleAcknowledgePayment(app._id)} // Passing App ID, backend handles it
                          >
                            Acknowledge Receipt
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
          </Card.Body>
        </Card>
      )
      }

      {
        acceptedApplication && (
          <Row className="mt-4">
            {myApplication?.status === 'accepted' && (
              <Col md={6} className="mb-4">
                <Card>
                  <Card.Header>
                    <h5 className="mb-0">Submit delivery</h5>
                  </Card.Header>
                  <Card.Body>
                    <Form onSubmit={handleDeliverySubmit}>
                      <Form.Group>
                        <Form.Label>Delivery link</Form.Label>
                        <Form.Control
                          type="url"
                          placeholder="https://..."
                          value={deliveryLink}
                          onChange={(e) => setDeliveryLink(e.target.value)}
                          required
                        />
                      </Form.Group>
                      <Button type="submit" className="mt-3" disabled={deliverySubmitting}>
                        {deliverySubmitting ? 'Submitting...' : 'Submit work'}
                      </Button>
                    </Form>
                    {myApplication.deliveryLink && (
                      <p className="mt-3 text-muted">
                        Last submitted:{' '}
                        <a href={myApplication.deliveryLink} target="_blank" rel="noreferrer">
                          {myApplication.deliveryLink}
                        </a>
                      </p>
                    )}
                  </Card.Body>
                </Card>
              </Col>
            )}
            {(isClient || isAdmin) && (
              <Col md={6} className="mb-4">
                <Card>
                  <Card.Header>
                    <h5 className="mb-0">Review &amp; approval</h5>
                  </Card.Header>
                  <Card.Body>
                    {acceptedApplication.deliveryLink ? (
                      <>
                        <p>
                          Latest delivery:{' '}
                          <a
                            href={acceptedApplication.deliveryLink}
                            target="_blank"
                            rel="noreferrer"
                          >
                            {acceptedApplication.deliveryLink}
                          </a>
                        </p>
                        <Form onSubmit={(e) => handleReviewSubmit(e, acceptedApplication._id)}>
                          <Form.Group className="mb-3">
                            <Form.Label>Feedback</Form.Label>
                            <Form.Control
                              as="textarea"
                              rows={3}
                              value={reviewForm.clientFeedback}
                              onChange={(ev) =>
                                setReviewForm((prev) => ({
                                  ...prev,
                                  clientFeedback: ev.target.value,
                                }))
                              }
                            />
                          </Form.Group>
                          <Form.Group className="mb-3">
                            <Form.Label>Rating (1-5)</Form.Label>
                            <Form.Control
                              type="number"
                              min="1"
                              max="5"
                              value={reviewForm.clientRating}
                              onChange={(ev) =>
                                setReviewForm((prev) => ({
                                  ...prev,
                                  clientRating: ev.target.value,
                                }))
                              }
                            />
                          </Form.Group>
                          <Button type="submit" disabled={reviewSubmitting}>
                            {reviewSubmitting ? 'Saving...' : 'Submit review'}
                          </Button>
                        </Form>
                      </>
                    ) : (
                      <Alert variant="info" className="mb-0">
                        Waiting for the freelancer to submit a delivery link.
                      </Alert>
                    )}
                  </Card.Body>
                </Card>
              </Col>
            )}
          </Row>
        )
      }

      <Modal show={applyModalOpen} onHide={() => setApplyModalOpen(false)} centered>
        <Form onSubmit={handleApplySubmit}>
          <Modal.Header closeButton>
            <Modal.Title>Submit proposal</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <Form.Group className="mb-3">
              <Form.Label>Cover letter</Form.Label>
              <Form.Control
                as="textarea"
                rows={4}
                value={applyForm.coverLetter}
                onChange={(e) =>
                  setApplyForm((prev) => ({ ...prev, coverLetter: e.target.value }))
                }
                required
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Proposed rate (₹)</Form.Label>
              <Form.Control
                type="number"
                min="0"
                value={applyForm.proposedRate}
                onChange={(e) =>
                  setApplyForm((prev) => ({ ...prev, proposedRate: e.target.value }))
                }
                required
              />
            </Form.Group>
            <Form.Group>
              <Form.Label>Portfolio or work sample link</Form.Label>
              <Form.Control
                type="url"
                placeholder="https://..."
                value={applyForm.portfolioLink}
                onChange={(e) =>
                  setApplyForm((prev) => ({ ...prev, portfolioLink: e.target.value }))
                }
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Attachments (Optional)</Form.Label>
              <Form.Control type="file" onChange={handleApplyFileChange} />
              {applyForm.attachments.length > 0 && (
                <div className="mt-2">
                  <strong>Attached:</strong>
                  <ul className="list-unstyled">
                    {applyForm.attachments.map((url, idx) => (
                      <li key={idx}>
                        <a href={url} target="_blank" rel="noopener noreferrer">
                          Attachment {idx + 1}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setApplyModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={applySubmitting}>
              {applySubmitting ? 'Submitting...' : 'Submit proposal'}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
      <PaymentModal
        show={paymentModalOpen}
        onHide={() => setPaymentModalOpen(false)}
        payment={activePayment}
        onSuccess={handlePaymentSuccess}
      />
    </Container >
  );
};

export default ProjectChat;
