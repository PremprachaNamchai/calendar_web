import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Form, Alert, Button } from 'react-bootstrap'
import { useUserAuth } from '../context/UserAuthContext'

function Register() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { signUp } = useUserAuth();
  
  let navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await signUp(email, password);
      navigate('/');
    } catch (err) {
      setError(err.message || 'Failed to sign up');
    }
  };

  return (
    <div className="container">
      <div className="row justify-content-center align-items-center" style={{minHeight: '100vh'}}>
        <div className="col-md-6 col-lg-5">
          <div className="card shadow-sm p-4">
            <h2 className='mb-3 text-center'>Register</h2>
            {error && <Alert variant='danger'>{error}</Alert>}

            <Form onSubmit={handleSubmit}>
              <Form.Group className='mb-3' controlId='formBasicEmail'>
                <Form.Control
                  type='email'
                  placeholder='Email address'
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
            </Form.Group>

            <Form.Group className='mb-3' controlId='formBasicPassword'>
                <Form.Control
                  type='password'
                  placeholder='Password'
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
            </Form.Group>

              <div className="d-grid gap-2">
                <Button variant='primary' type='submit'>Sign Up</Button>
              </div>
              </Form>

              <div className="mt-3 text-center">
                Already have an account? <Link to="/login">Log in</Link>
              </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Register;
