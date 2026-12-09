import React, { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import 'bootstrap/dist/css/bootstrap.min.css';
import { AuthContext } from '../context/AuthContext';

function UpdateUser() {
      const navigate = useNavigate();
      const [error, setError] = useState('');
      const [loading, setLoading] = useState(false);
      const {user,updateUser}=useContext(AuthContext)
    
      const [formData, setFormData] = useState({
        fullName: '',
        email: '',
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
          
            const a = new FormData();
            const cover = new FormData();
            if (avatar) a.append('avatar', avatar);
            if (coverImage) cover.append('coverImage', coverImage);
    
            await updateUser({formData,avatar:a,cover});
            // After successful registration, log them in
            navigate('/');
          
        } catch (err) {
          setError(err.response?.data?.message || 'Authentication failed. Please try again.');
          console.log(err)
        }
      };
  return (
    <div>
      <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '80vh' }}>
      <div className="card shadow-lg bg-dark text-light border-secondary" style={{ width: '100%', maxWidth: '400px' }}>
        <div className="card-body p-4 p-sm-5">

          {error && <div className="alert alert-danger small py-2">{error}</div>}

          <form onSubmit={handleSubmit}>
            
              <>
                <div className="mb-3">
                  <label className="form-label text-light small">Full Name</label>
                  <input 
                    type="text" 
                    name="fullName"
                    value={formData.fullName}
                    onChange={handleInputChange}
                    className="form-control bg-secondary text-light border-0" 
                    placeholder={user?.fullName} 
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
                    placeholder={user?.email} 
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label text-light small">Avatar Image</label>
                  <input 
                    type="file" 
                    onChange={(e) => setAvatar(e.target.files[0])}
                    className="form-control bg-secondary text-light border-0" 
                    accept="image/*"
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

            <button type="submit" disabled={loading} className="btn btn-primary w-100 fw-bold py-2 mb-3 hover:bg-blue-900">
              Update Details
            </button>
            
          </form>
        </div>
      </div>
    </div>
    </div>
  )
}

export default UpdateUser
