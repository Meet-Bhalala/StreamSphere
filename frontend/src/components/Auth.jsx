import React, { useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import 'bootstrap/dist/css/bootstrap.min.css';

const Auth = () => {
  const [isLogin, setIsLogin] = useState(true);
  const { login, register } = useContext(AuthContext);
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    fullName: '',
    username: '',
    email: '',
    password: '',
    identifier: '', // Used for login (can be username or email)
  });
  const [avatar, setAvatar] = useState(null);
  const [coverImage, setCoverImage] = useState(null);

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isLogin) {
        // Determine if the identifier is an email or username
        const isEmail = formData.identifier.includes('@');
        const loginPayload = {
          password: formData.password,
          ...(isEmail ? { email: formData.identifier } : { username: formData.identifier })
        };
        
        await login(loginPayload);
        navigate('/');
      } else {
        const data = new FormData();
        data.append('fullName', formData.fullName);
        data.append('username', formData.username);
        data.append('email', formData.email);
        data.append('password', formData.password);
        if (avatar) data.append('avatar', avatar);
        if (coverImage) data.append('coverImage', coverImage);

        await register(data);
        // After successful registration, log them in
        await login({ email: formData.email, password: formData.password });
        navigate('/');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Authentication failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '80vh' }}>
      <div className="card shadow-lg bg-dark text-light border-secondary" style={{ width: '100%', maxWidth: '400px' }}>
        <div className="card-body p-4 p-sm-5">
          <div className="text-center mb-4">
            <h2 className="fw-bold text-primary">{isLogin ? 'Welcome Back' : 'Create Account'}</h2>
            <p className="text-secondary small">
              {isLogin ? 'Login to continue to StreamSphere' : 'Join the ultimate creator platform'}
            </p>
          </div>

          {error && <div className="alert alert-danger small py-2">{error}</div>}

          <form onSubmit={handleSubmit}>
            {!isLogin ? (
              <>
                <div className="mb-3">
                  <label className="form-label text-light small">Full Name</label>
                  <input 
                    type="text" 
                    name="fullName"
                    value={formData.fullName}
                    onChange={handleInputChange}
                    className="form-control bg-secondary text-light border-0" 
                    placeholder="John Doe" 
                    required={!isLogin}
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label text-light small">Username</label>
                  <input 
                    type="text" 
                    name="username"
                    value={formData.username}
                    onChange={handleInputChange}
                    className="form-control bg-secondary text-light border-0" 
                    placeholder="Choose a username" 
                    required={!isLogin}
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label text-light small">Email address</label>
                  <input 
                    type="email" 
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    className="form-control bg-secondary text-light border-0" 
                    placeholder="name@example.com" 
                    required 
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label text-light small">Avatar Image</label>
                  <input 
                    type="file" 
                    onChange={(e) => setAvatar(e.target.files[0])}
                    className="form-control bg-secondary text-light border-0" 
                    accept="image/*"
                    required={!isLogin}
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label text-light small">Cover Image (Optional)</label>
                  <input 
                    type="file" 
                    onChange={(e) => setCoverImage(e.target.files[0])}
                    className="form-control bg-secondary text-light border-0" 
                    accept="image/*"
                  />
                </div>
              </>
            ) : (
              <div className="mb-3">
                <label className="form-label text-light small">Email or Username</label>
                <input 
                  type="text" 
                  name="identifier"
                  value={formData.identifier}
                  onChange={handleInputChange}
                  className="form-control bg-secondary text-light border-0" 
                  placeholder="Enter email or username" 
                  required 
                />
              </div>
            )}
            
            <div className="mb-4">
              <label className="form-label text-light small">Password</label>
              <input 
                type="password" 
                name="password"
                value={formData.password}
                onChange={handleInputChange}
                className="form-control bg-secondary text-light border-0" 
                placeholder="••••••••" 
                required 
              />
            </div>

            <button type="submit" disabled={loading} className="btn btn-primary w-100 fw-bold py-2 mb-3">
              {loading ? 'Processing...' : (isLogin ? 'Sign In' : 'Sign Up')}
            </button>
            
            <div className="text-center mt-3">
              <span className="text-secondary small">
                {isLogin ? "Don't have an account? " : "Already have an account? "}
              </span>
              <button 
                type="button" 
                className="btn btn-link p-0 text-decoration-none fw-bold"
                onClick={() => {
                  setIsLogin(!isLogin);
                  setError('');
                }}
              >
                {isLogin ? 'Register now' : 'Login instead'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Auth;
