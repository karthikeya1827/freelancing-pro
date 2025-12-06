import React, { useEffect, useState } from 'react';
import { Container, Card, Form, Button, Alert, Spinner, Badge, Row, Col } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import API from '../api/axios';

const Profile = () => {
  const [user, setUser] = useState(null);
  const [freelancerProfile, setFreelancerProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [editMode, setEditMode] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    location: '',
    skills: '',
    bio: '',
    hourlyRate: '',
    experienceYears: '',
    upiId: '',
    qrCode: '',
  });
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/login');
      return;
    }

    // Fetch user profile
    API.get('/users/me')
      .then((res) => {
        const userData = res.data.user;
        setUser(userData);

        // If freelancer, fetch freelancer profile
        if (userData.accountType === 'freelancer') {
          API.get('/freelancers/me')
            .then((freelancerRes) => {
              const freelancer = freelancerRes.data;
              setFreelancerProfile(freelancer);
              setFormData({
                name: userData.name || '',
                location: userData.location || '',
                skills: (freelancer.skills || []).join(', '),
                bio: freelancer.bio || '',
                hourlyRate: freelancer.hourlyRate || '',
                experienceYears: freelancer.experienceYears || '',
                upiId: freelancer.upiId || '',
                qrCode: freelancer.qrCode || '',
              });
            })
            .catch((err) => {
              // Freelancer profile might not exist yet, that's okay
              console.log('Freelancer profile not found:', err);
              setFormData({
                name: userData.name || '',
                location: userData.location || '',
                skills: '',
                bio: '',
                hourlyRate: '',
                experienceYears: '',
                upiId: '',
                qrCode: '',
              });
            });
        } else {
          // For non-freelancers, just set the name
          setFormData({
            name: userData.name || '',
            location: userData.location || '',
            skills: '',
            bio: '',
            hourlyRate: '',
            experienceYears: '',
            upiId: '',
            qrCode: '',
          });
        }
      })
      .catch((err) => {
        console.error('Profile fetch error:', err);
        setError(
          err.response?.data?.message ||
          'Failed to load profile. Please verify the backend server is running and you are still signed in.'
        );
        if ([401, 404].includes(err.response?.status)) {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          navigate('/login');
        }
      })
      .finally(() => setLoading(false));
  }, [navigate]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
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
      setFormData({ ...formData, qrCode: res.data.url });
    } catch (err) {
      console.error('File upload error:', err);
      setError('Failed to upload QR code image');
    }
  };

  const handleSave = () => {
    setSaving(true);
    setError('');
    setSuccess('');

    // Update user name and location
    API.put('/users/me', { name: formData.name, location: formData.location })
      .then((res) => {
        setUser(res.data.user);
        localStorage.setItem('user', JSON.stringify(res.data.user));

        // If freelancer, update freelancer profile
        if (user?.accountType === 'freelancer') {
          const skillsArray = formData.skills
            ? formData.skills.split(',').map((s) => s.trim()).filter((s) => s)
            : [];

          const freelancerData = {
            skills: skillsArray,
            bio: formData.bio,
            hourlyRate: formData.hourlyRate ? Number(formData.hourlyRate) : undefined,
            experienceYears: formData.experienceYears ? Number(formData.experienceYears) : undefined,
            upiId: formData.upiId,
            qrCode: formData.qrCode,
          };

          return API.put('/freelancers/me', freelancerData)
            .then((freelancerRes) => {
              setFreelancerProfile(freelancerRes.data);
            });
        }
      })
      .then(() => {
        setSuccess('Profile updated successfully!');
        setEditMode(false);
      })
      .catch((err) => {
        console.error('Update error:', err);
        setError(err.response?.data?.message || 'Failed to update profile');
      })
      .finally(() => setSaving(false));
  };

  if (loading) {
    return (
      <Container className="py-4 text-center">
        <Spinner animation="border" />
        <p className="mt-2">Loading profile...</p>
      </Container>
    );
  }

  if (!user) {
    return (
      <Container className="py-4">
        <Alert variant="danger">Failed to load profile</Alert>
      </Container>
    );
  }

  return (
    <Container className="py-4" style={{ maxWidth: 800 }}>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2>My Profile</h2>
        {!editMode && (
          <Button variant="primary" onClick={() => setEditMode(true)}>
            Edit Profile
          </Button>
        )}
      </div>

      {error && <Alert variant="danger">{error}</Alert>}
      {success && <Alert variant="success">{success}</Alert>}

      <Card className="mb-3">
        <Card.Body>
          <h5>Account Information</h5>
          <Row>
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label>Name</Form.Label>
                {editMode ? (
                  <Form.Control
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                  />
                ) : (
                  <Form.Control plaintext readOnly value={user.name || 'Not set'} />
                )}
              </Form.Group>
            </Col>
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label>Email</Form.Label>
                <Form.Control plaintext readOnly value={user.email} />
              </Form.Group>
            </Col>
          </Row>
          <Form.Group className="mb-3">
            <Form.Label>Location</Form.Label>
            {editMode ? (
              <Form.Control
                type="text"
                name="location"
                value={formData.location}
                onChange={handleChange}
                placeholder="e.g., New York, USA"
              />
            ) : (
              <Form.Control plaintext readOnly value={user.location || 'Not set'} />
            )}
          </Form.Group>
          <Form.Group className="mb-3">
            <Form.Label>Account Type</Form.Label>
            <div>
              <Badge bg={user.accountType === 'client' ? 'primary' : 'success'}>
                {user.accountType?.charAt(0).toUpperCase() + user.accountType?.slice(1)}
              </Badge>
            </div>
          </Form.Group>
        </Card.Body>
      </Card>

      {user.accountType === 'freelancer' && (
        <Card>
          <Card.Body>
            <h5>Freelancer Profile</h5>
            <Form.Group className="mb-3">
              <Form.Label>Skills</Form.Label>
              {editMode ? (
                <>
                  <Form.Control
                    type="text"
                    name="skills"
                    value={formData.skills}
                    onChange={handleChange}
                    placeholder="e.g., React, Node.js, MongoDB"
                  />
                  <Form.Text className="text-muted">
                    Separate skills with commas
                  </Form.Text>
                </>
              ) : (
                <div>
                  {freelancerProfile?.skills && freelancerProfile.skills.length > 0 ? (
                    freelancerProfile.skills.map((skill, idx) => (
                      <Badge key={idx} bg="secondary" className="me-1">
                        {skill}
                      </Badge>
                    ))
                  ) : (
                    <span className="text-muted">No skills added yet</span>
                  )}
                </div>
              )}
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Bio</Form.Label>
              {editMode ? (
                <Form.Control
                  as="textarea"
                  rows={4}
                  name="bio"
                  value={formData.bio}
                  onChange={handleChange}
                  placeholder="Tell clients about yourself..."
                />
              ) : (
                <Form.Control
                  plaintext
                  readOnly
                  value={freelancerProfile?.bio || 'No bio added yet'}
                />
              )}
            </Form.Group>

            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Hourly Rate (₹)</Form.Label>
                  {editMode ? (
                    <Form.Control
                      type="number"
                      name="hourlyRate"
                      value={formData.hourlyRate}
                      onChange={handleChange}
                      placeholder="e.g., 500"
                    />
                  ) : (
                    <Form.Control
                      plaintext
                      readOnly
                      value={freelancerProfile?.hourlyRate ? `₹${freelancerProfile.hourlyRate}/hr` : 'Not set'}
                    />
                  )}
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Years of Experience</Form.Label>
                  {editMode ? (
                    <Form.Control
                      type="number"
                      name="experienceYears"
                      value={formData.experienceYears}
                      onChange={handleChange}
                      placeholder="e.g., 3"
                      min="0"
                    />
                  ) : (
                    <Form.Control
                      plaintext
                      readOnly
                      value={freelancerProfile?.experienceYears ? `${freelancerProfile.experienceYears} years` : 'Not set'}
                    />
                  )}
                </Form.Group>
              </Col>
            </Row>

            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>UPI ID</Form.Label>
                  {editMode ? (
                    <Form.Control
                      type="text"
                      name="upiId"
                      value={formData.upiId}
                      onChange={handleChange}
                      placeholder="e.g., username@upi"
                    />
                  ) : (
                    <Form.Control
                      plaintext
                      readOnly
                      value={freelancerProfile?.upiId || 'Not set'}
                    />
                  )}
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>QR Code Image</Form.Label>
                  {editMode ? (
                    <div>
                      <Form.Control
                        type="file"
                        accept="image/*"
                        onChange={handleFileChange}
                        className="mb-2"
                      />
                      {formData.qrCode && (
                        <div className="mt-2">
                          <img
                            src={formData.qrCode}
                            alt="QR Code Preview"
                            style={{ width: '100px', height: '100px', objectFit: 'contain' }}
                          />
                        </div>
                      )}
                    </div>
                  ) : (
                    <div>
                      {freelancerProfile?.qrCode ? (
                        <img
                          src={freelancerProfile.qrCode}
                          alt="QR Code"
                          style={{ width: '100px', height: '100px', objectFit: 'contain' }}
                        />
                      ) : (
                        <span className="text-muted">No QR code uploaded</span>
                      )}
                    </div>
                  )}
                </Form.Group>
              </Col>
            </Row>

            {freelancerProfile && (
              <div className="mt-3">
                <h6>Statistics</h6>
                <p>
                  <strong>Completed Projects:</strong> {freelancerProfile.completedProjects || 0}
                </p>
                {freelancerProfile.rating > 0 && (
                  <p>
                    <strong>Rating:</strong> {freelancerProfile.rating}/5
                  </p>
                )}
              </div>
            )}
          </Card.Body>
        </Card>
      )}

      {editMode && (
        <div className="mt-3 d-flex gap-2">
          <Button variant="primary" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving...' : 'Save Changes'}
          </Button>
          <Button variant="secondary" onClick={() => {
            setEditMode(false);
            setError('');
            setSuccess('');
            // Reset form data
            setFormData({
              name: user.name || '',
              location: user.location || '',
              skills: (freelancerProfile?.skills || []).join(', '),
              bio: freelancerProfile?.bio || '',
              hourlyRate: freelancerProfile?.hourlyRate || '',
              experienceYears: freelancerProfile?.experienceYears || '',
              upiId: freelancerProfile?.upiId || '',
              qrCode: freelancerProfile?.qrCode || '',
            });
          }}>
            Cancel
          </Button>
        </div>
      )}
    </Container>
  );
};

export default Profile;


