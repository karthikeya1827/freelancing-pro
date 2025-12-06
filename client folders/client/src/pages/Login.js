import React, { useState, useEffect } from 'react';
import { Container, Form, Button, Alert } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import API from '../api/axios';



const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (localStorage.getItem('token')) {
      navigate('/dashboard');
    }
  }, [navigate]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    API.post('/users/login', { email, password })
      .then((res) => {
        // Save token (if backend returns it)
        if (res.data?.token) {
          localStorage.setItem('token', res.data.token);
        }
        // Optionally store basic user info
        if (res.data?.user) {
          localStorage.setItem('user', JSON.stringify(res.data.user));
        }
        // Redirect to dashboard after successful login
        navigate('/dashboard');
      })
      .catch((err) => {
        console.error('Login failed', err);
        setError(err.response?.data?.message || 'Login failed. Please check your credentials.');
      })
      .finally(() => {
        setLoading(false);
      });
  };



  return (
    <Container className="py-4" style={{ maxWidth: 400 }}>
      <h2>Login</h2>
      <p className="text-muted">
        Sign in to your account to continue.
      </p>

      {error && (
        <Alert variant="danger">
          {error}
        </Alert>
      )}



      <Form onSubmit={handleSubmit}>
        <Form.Group className="mb-3" controlId="loginEmail">
          <Form.Label>Email</Form.Label>
          <Form.Control
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </Form.Group>
        <Form.Group className="mb-3" controlId="loginPassword">
          <Form.Label>Password</Form.Label>
          <Form.Control
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </Form.Group>
        <Button type="submit" disabled={loading}>
          {loading ? 'Logging in...' : 'Login'}
        </Button>
      </Form>
    </Container>
  );
};

export default Login;


