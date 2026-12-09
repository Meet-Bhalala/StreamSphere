import React, { createContext, useState, useEffect } from 'react';
import api from '../api';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchCurrentUser = async () => {
    try {
      const response = await api.get('/users/current-user');
      setUser(response.data.data);
    } catch (error) {
      console.log('No active session found.');
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCurrentUser();
  }, []);

  const login = async (credentials) => {
    const response = await api.post('/users/login', credentials);
    localStorage.setItem('accessToken', response.data.data.accessToken);
    setUser(response.data.data.user);
    return response.data;
  };
  
  const updateUser = async ({formData,avatar,cover}) => {
    if(formData.fullName || formData.email)await api.patch('/users/update-account', formData);
    if(avatar.has('avatar')){
      await api.patch('/users/update-avatar', avatar);
    }
    if(cover.has('coverImage')) 
    {
      await api.patch('/users/update-cover-image', cover);
    }
  };

  const register = async (formData) => {
    const response = await api.post('/users/register', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  };

  const logout = async () => {
    try {
      await api.post('/users/logout');
    } finally {
      localStorage.removeItem('accessToken');
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout,updateUser }}>
      {children}
    </AuthContext.Provider>
  );
};
