import React, { useState } from 'react';
import { Container, Form, Button, Alert } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import API from '../api/axios';

const NewProject = () => {
  const [form, setForm] = useState({
    title: '',
    description: '',
    budgetMin: '',
    budgetMax: '',
    skillsRequired: '',
    location: '',
    deadline: '',
    attachments: [],
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const uploadData = new FormData();
    uploadData.append('file', file);

    try {
      const res = await API.post('/uploads', uploadData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setForm((prev) => ({
        ...prev,
        attachments: [...prev.attachments, res.data.url],
      }));
    } catch (err) {
      console.error('File upload error:', err);
      setError('Failed to upload file');
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    // Convert skills string to array
    const skillsArray = form.skillsRequired
      ? form.skillsRequired.split(',').map((s) => s.trim()).filter((s) => s)
      : [];

    const projectData = {
      title: form.title,
      description: form.description,
      budgetMin: Number(form.budgetMin),
      budgetMax: Number(form.budgetMax),
      skillsRequired: skillsArray,
      location: form.location,
      deadline: form.deadline || null,
      attachments: form.attachments,
    };

    API.post('/projects', projectData)
      .then(() => {
        alert('Project created successfully!');
        navigate('/projects');
      })
      .catch((err) => {
        console.error('Create project error:', err);
        setError(err.response?.data?.message || 'Failed to create project');
      })
      .finally(() => setLoading(false));
  };

  return (
    <Container className="py-4" style={{ maxWidth: 800 }}>
      <h2>Post New Project</h2>
      {error && (
        <Alert variant="danger" className="mt-3">
          {error}
        </Alert>
      )}
      <Form onSubmit={handleSubmit} className="mt-4">
        <Form.Group className="mb-3" controlId="projectTitle">
          <Form.Label>Project Title</Form.Label>
          <Form.Control
            type="text"
            name="title"
            value={form.title}
            onChange={handleChange}
            placeholder="Enter project title"
            required
          />
        </Form.Group>

        <Form.Group className="mb-3" controlId="projectDescription">
          <Form.Label>Description</Form.Label>
          <Form.Control
            as="textarea"
            rows={5}
            name="description"
            value={form.description}
            onChange={handleChange}
            placeholder="Provide a detailed description of your project, including deliverables and requirements"
            required
          />
        </Form.Group>

        <Form.Group className="mb-3" controlId="budgetMin">
          <Form.Label>Minimum Budget (₹)</Form.Label>
          <Form.Control
            type="number"
            name="budgetMin"
            value={form.budgetMin}
            onChange={handleChange}
            placeholder="e.g., 5000"
            min="0"
            required
          />
        </Form.Group>

        <Form.Group className="mb-3" controlId="budgetMax">
          <Form.Label>Maximum Budget (₹)</Form.Label>
          <Form.Control
            type="number"
            name="budgetMax"
            value={form.budgetMax}
            onChange={handleChange}
            placeholder="e.g., 10000"
            min={form.budgetMin || 0}
            required
          />
        </Form.Group>

        <Form.Group className="mb-3" controlId="skillsRequired">
          <Form.Label>Required Skills (separate each with comma)</Form.Label>
          <Form.Control
            type="text"
            name="skillsRequired"
            value={form.skillsRequired}
            onChange={handleChange}
            placeholder="e.g., React, Node.js, MongoDB, Express"
          />
          <Form.Text className="text-muted">
            Enter skills separated by commas (e.g., Python, JavaScript, Django)
          </Form.Text>
        </Form.Group>

        <Form.Group className="mb-3" controlId="location">
          <Form.Label>Location (Optional)</Form.Label>
          <Form.Control
            type="text"
            name="location"
            value={form.location}
            onChange={handleChange}
            placeholder="e.g., Remote, New York, London"
          />
        </Form.Group>

        <Form.Group className="mb-3" controlId="deadline">
          <Form.Label>Deadline (Optional)</Form.Label>
          <Form.Control
            type="date"
            name="deadline"
            value={form.deadline}
            onChange={handleChange}
          />
        </Form.Group>

        <Form.Group className="mb-3" controlId="attachments">
          <Form.Label>Attachments (Optional)</Form.Label>
          <Form.Control type="file" onChange={handleFileChange} />
          {form.attachments.length > 0 && (
            <div className="mt-2">
              <strong>Attached:</strong>
              <ul className="list-unstyled">
                {form.attachments.map((url, idx) => (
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

        <div className="d-flex gap-2">
          <Button type="submit" variant="primary" disabled={loading}>
            {loading ? 'Creating...' : 'Submit'}
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => navigate('/projects')}
          >
            Cancel
          </Button>
        </div>
      </Form>
    </Container>
  );
};

export default NewProject;



