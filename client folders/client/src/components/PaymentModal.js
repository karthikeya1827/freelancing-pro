import React, { useState } from 'react';
import { Modal, Button, Form, Alert } from 'react-bootstrap';
import { QRCodeCanvas } from 'qrcode.react';
import API from '../api/axios';

const PaymentModal = ({ show, onHide, payment, onSuccess }) => {
    const [transactionId, setTransactionId] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    // In a real app, this would come from the freelancer/admin profile
    // For now, we'll use a placeholder VPA
    const payeeVPA = 'payee@upi';
    const payeeName = payment?.freelancer?.name || 'Freelancer';
    const amount = payment?.amount || 0;

    // UPI URI format
    const upiUri = `upi://pay?pa=${payeeVPA}&pn=${encodeURIComponent(payeeName)}&am=${amount}&cu=INR`;

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!transactionId) return;

        setLoading(true);
        setError('');

        API.post(`/payments/${payment._id}/confirm`, { transactionId })
            .then(() => {
                onSuccess();
                onHide();
            })
            .catch((err) => {
                console.error('Payment confirmation failed', err);
                setError(err.response?.data?.message || 'Failed to submit payment details.');
            })
            .finally(() => {
                setLoading(false);
            });
    };

    return (
        <Modal show={show} onHide={onHide} centered>
            <Modal.Header closeButton>
                <Modal.Title>Pay via UPI</Modal.Title>
            </Modal.Header>
            <Modal.Body className="text-center">
                <p className="text-muted mb-4">
                    Scan the QR code below with any UPI app (GPay, PhonePe, Paytm) to pay <strong>₹{amount}</strong>.
                </p>

                <div className="mb-4 p-3 bg-light d-inline-block rounded">
                    {payment?.freelancer?.qrCode ? (
                        <img
                            src={payment.freelancer.qrCode}
                            alt="Freelancer QR Code"
                            style={{ width: '250px', height: 'auto', objectFit: 'contain' }}
                        />
                    ) : payment?.freelancer?.upiId ? (
                        <QRCodeCanvas
                            value={`upi://pay?pa=${payment.freelancer.upiId}&pn=${encodeURIComponent(
                                payeeName
                            )}&am=${amount}&cu=INR`}
                            size={200}
                        />
                    ) : (
                        <div className="text-center p-4 border rounded bg-light">
                            <p className="text-danger mb-0">
                                This freelancer has not set up their payment details (UPI ID or QR Code) yet.
                            </p>
                        </div>
                    )}
                </div>

                <p className="small text-muted mb-4">
                    After paying, please enter the Transaction ID / UTR Number below to confirm your payment.
                </p>

                {error && <Alert variant="danger" className="text-start">{error}</Alert>}

                <Form onSubmit={handleSubmit} className="text-start">
                    <Form.Group className="mb-3">
                        <Form.Label>Transaction ID / UTR</Form.Label>
                        <Form.Control
                            type="text"
                            placeholder="e.g. 123456789012"
                            value={transactionId}
                            onChange={(e) => setTransactionId(e.target.value)}
                            required
                        />
                    </Form.Group>
                    <div className="d-grid">
                        <Button type="submit" variant="success" disabled={loading}>
                            {loading ? 'Verifying...' : 'Confirm Payment'}
                        </Button>
                    </div>
                </Form>
            </Modal.Body>
        </Modal>
    );
};

export default PaymentModal;
