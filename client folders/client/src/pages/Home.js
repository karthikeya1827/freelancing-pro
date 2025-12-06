import React from 'react';
import { Container, Row, Col, Card, ListGroup, Badge } from 'react-bootstrap';

const featureHighlights = [
  {
    title: 'For Clients',
    text: 'Post detailed briefs, review freelancer portfolios, and collaborate through integrated chat and notifications.'
  },
  {
    title: 'For Freelancers',
    text: 'Craft compelling bids, showcase work samples securely, and receive structured feedback on every delivery.'
  },
  {
    title: 'For Admins',
    text: 'Monitor projects end-to-end, enforce platform policies, and keep communication flowing smoothly.'
  }
];

const sarahJourney = [
  {
    stage: 'Finding the Perfect Project',
    detail: 'Sarah discovers the "Sugar Rush" logo redesign brief and instantly understands the goals thanks to rich project metadata.'
  },
  {
    stage: 'Bidding with Confidence',
    detail: 'She tailors a proposal, attaches portfolio pieces from her SB Works profile, and submits transparent pricing.'
  },
  {
    stage: 'Communication & Collaboration',
    detail: 'Real-time chat, file sharing, and milestone tracking keep Sarah and Sugar Rush aligned on every iteration.'
  },
  {
    stage: 'Delivery & Feedback',
    detail: 'Sarah delivers final assets, receives structured feedback, and action items are logged for quick revisions.'
  },
  {
    stage: 'Building a Thriving Career',
    detail: 'Glowing reviews elevate her visibility, unlocking curated project recommendations in her dashboard.'
  }
];

const architectureLayers = [
  'React frontend with Bootstrap + Material UI for rapid UI composition',
  'Axios-powered REST consumption and Socket.IO for real-time updates',
  'Express.js API gateway with layered middleware (auth, rate limiting, logging)',
  'MongoDB data layer storing users, projects, chats, notifications, and media',
  'Docker-ready backend for reproducible deployments and environment parity'
];

const Home = () => {
  return (
    <div className="sb-home">
      <section className="sb-hero">
        <Container>
          <Row className="align-items-center">
            <Col md={7}>
              <Badge bg="warning" text="dark" className="mb-3">
                Freelancing Application MERN
              </Badge>
              <h1 className="sb-hero-title">Welcome to SB Works</h1>
              <p className="sb-hero-subtitle">
                A transparent, real-time freelancing hub where clients post ambitious ideas,
                freelancers deliver their best work, and admins safeguard the experience.
              </p>
              <ListGroup horizontal className="sb-hero-pill-group">
                <ListGroup.Item className="sb-hero-pill">Project postings</ListGroup.Item>
                <ListGroup.Item className="sb-hero-pill">Smart bidding</ListGroup.Item>
                <ListGroup.Item className="sb-hero-pill">Secure delivery</ListGroup.Item>
              </ListGroup>
            </Col>
            <Col md={5} className="text-md-end mt-4 mt-md-0">
              <Card className="sb-stats-card">
                <Card.Body>
                  <Card.Title>Platform pulse</Card.Title>
                  <ListGroup variant="flush">
                    <ListGroup.Item>
                      <strong>250+</strong> active briefs this week
                    </ListGroup.Item>
                    <ListGroup.Item>
                      <strong>4.9/5</strong> average client satisfaction
                    </ListGroup.Item>
                    <ListGroup.Item>
                      <strong>24/7</strong> admin oversight & support
                    </ListGroup.Item>
                  </ListGroup>
                </Card.Body>
              </Card>
            </Col>
          </Row>
        </Container>
      </section>

      <section className="sb-section">
        <Container>
          <h2 className="sb-section-title">Why teams choose SB Works</h2>
          <Row>
            {featureHighlights.map(feature => (
              <Col md={4} key={feature.title} className="mb-4">
                <Card className="h-100 sb-feature-card">
                  <Card.Body>
                    <Card.Title>{feature.title}</Card.Title>
                    <Card.Text>{feature.text}</Card.Text>
                  </Card.Body>
                </Card>
              </Col>
            ))}
          </Row>
        </Container>
      </section>

      <section className="sb-section sb-section-alt">
        <Container>
          <h2 className="sb-section-title">Scenario: Sarah&apos;s journey</h2>
          <p className="sb-section-lead">
            Follow a recent graduate as she wins the Sugar Rush logo redesign and builds momentum on the platform.
          </p>
          <Row className="gy-4">
            {sarahJourney.map(step => (
              <Col md={6} key={step.stage}>
                <Card className="sb-journey-card h-100">
                  <Card.Body>
                    <Badge bg="primary" className="mb-2">{step.stage}</Badge>
                    <Card.Text>{step.detail}</Card.Text>
                  </Card.Body>
                </Card>
              </Col>
            ))}
          </Row>
        </Container>
      </section>

      <section className="sb-section">
        <Container>
          <h2 className="sb-section-title">Technical architecture</h2>
          <p className="sb-section-lead">
            SB Works runs on a modern MERN stack optimized for extensibility, observability, and speed.
          </p>
          <Card className="sb-architecture-card">
            <Card.Body>
              <ListGroup variant="flush">
                {architectureLayers.map(layer => (
                  <ListGroup.Item key={layer}>{layer}</ListGroup.Item>
                ))}
              </ListGroup>
            </Card.Body>
          </Card>
        </Container>
      </section>

      <section className="sb-section sb-section-alt">
        <Container>
          <h2 className="sb-section-title">Try the seeded walkthrough</h2>
          <p className="sb-section-lead">
            Use the preloaded credentials to experience the entire lifecycle before wiring up a real payment gateway.
          </p>
          <Row className="gy-4">
            <Col md={4}>
              <Card className="sb-feature-card h-100">
                <Card.Body>
                  <Card.Title>1. Client journey</Card.Title>
                  <Card.Text>
                    Log in as <strong>client@sbworks.dev</strong> (password <code>password123</code>), inspect the Bakery projects,
                    review Sarah&apos;s proposal, and experiment with accepting/rejecting bids plus releasing or disputing payments.
                  </Card.Text>
                </Card.Body>
              </Card>
            </Col>
            <Col md={4}>
              <Card className="sb-feature-card h-100">
                <Card.Body>
                  <Card.Title>2. Freelancer journey</Card.Title>
                  <Card.Text>
                    Switch to <strong>sarah@sbworks.dev</strong> to submit proposals, collaborate in chat, upload delivery links,
                    and verify that payout status updates mirror what the client does.
                  </Card.Text>
                </Card.Body>
              </Card>
            </Col>
            <Col md={4}>
              <Card className="sb-feature-card h-100">
                <Card.Body>
                  <Card.Title>3. Admin oversight</Card.Title>
                  <Card.Text>
                    Use <strong>admin@sbworks.dev</strong> to monitor users, applications, and payments in one place. When you are ready for real Stripe/PayPal flows, swap the manual payment handler while keeping these records as your source of truth.
                  </Card.Text>
                </Card.Body>
              </Card>
            </Col>
          </Row>
        </Container>
      </section>
    </div>
  );
};

export default Home;
