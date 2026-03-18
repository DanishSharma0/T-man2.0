import React, { useContext, useEffect, useState } from 'react';
import api from '../services/api';
import { AuthContext } from '../context/AuthContext';
import { toast } from 'react-toastify';
import { validateFormField } from '../utils/validation';

export default function ProfileSection({ compact }) {
  const { user, login } = useContext(AuthContext);
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({
    name: '',
    email: '',
    role: '',
    bio: '',
    avatar: '',
    nickname: '',
    gender: '',
    country: '',
    language: '',
    timezone: ''
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);

  const validateField = (fieldName, value) => {
    const validation = validateFormField(fieldName, value);
    setFieldErrors(prev => ({
      ...prev,
      [fieldName]: validation.message
    }));
    return validation.valid;
  };

  const validateForm = () => {
    const errors = {};
    const nameValidation = validateFormField('name', form.name);
    if (!nameValidation.valid) errors.name = nameValidation.message;
    const emailValidation = validateFormField('email', form.email);
    if (!emailValidation.valid) errors.email = emailValidation.message;
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  useEffect(() => {
    if (!user) return;
    const uid = user.id || user._id;
    if (!uid) return;
    api
      .get(`/users/${uid}`)
      .then(res => {
        setProfile(res.data);
        setForm({
          name: res.data.name || '',
          email: res.data.email || '',
          role: res.data.role || '',
          bio: res.data.bio || '',
          avatar: res.data.avatar || '',
          nickname: res.data.nickname || '',
          gender: res.data.gender || '',
          country: res.data.country || '',
          language: res.data.language || '',
          timezone: res.data.timezone || ''
        });
        setFieldErrors({});
      })
      .catch(err => {
        console.error(err);
        toast.error('Failed to load profile');
      });
  }, [user]);

  const handleSave = async () => {
    if (!validateForm()) {
      toast.error('Please fix the errors in the form');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        email: form.email,
        bio: form.bio,
        nickname: form.nickname,
        gender: form.gender,
        country: form.country,
        language: form.language,
        timezone: form.timezone
      };
      if (user.role === 'manager' || user.role === 'admin') {
        payload.role = form.role;
      }
      if (form.avatar) {
        payload.avatar = form.avatar;
      }

      const uid = user.id || user._id;
      const res = await api.put(`/users/${uid}`, payload);
      let updated = res.data.user || res.data;
      // ensure id alias is present for context
      if (updated._id && !updated.id) {
        updated = { ...updated, id: updated._id };
      }
      setProfile(updated);
      // Update auth context so sidebar/topbar reflect new info
      if (login) {
        const token = localStorage.getItem('tman_token');
        login(updated, token);
      }
      setFieldErrors({});
      toast.success('Profile saved successfully');
      setEditing(false);
    } catch (err) {
      console.error(err);
      toast.error(err?.response?.data?.message || 'Could not save profile');
    }
    setSaving(false);
  };

  if (!profile) {
    return (
      <div className="card" style={{ padding: 20, textAlign: 'center' }}>
        Loading profile...
      </div>
    );
  }

  return (
    <div
      className="card profile-card animate-fade-in-up"
      style={{ maxWidth: compact ? 400 : 600, margin: compact ? 'auto' : '0 auto' }}
    >
      <div style={{ position:'relative', padding:'20px', borderRadius:'12px', background:'linear-gradient(135deg, #3b82f6, #10b981)', color:'#fff', marginBottom:24 }}>
        <div style={{ display:'flex', alignItems:'center', gap:16 }}>
          <img
            src={profile.avatar || 'https://via.placeholder.com/100'}
            alt="avatar"
            style={{
              width: 80,
              height: 80,
              borderRadius: '50%',
              objectFit: 'cover',
              boxShadow: '0 0 8px rgba(0,0,0,0.3)'
            }}
          />
          <div>
            <div style={{ fontSize:20, fontWeight:600 }}>{profile.name}</div>
            <div style={{ fontSize:14 }}>{profile.email}</div>
          </div>
        </div>
        <button
          onClick={() => {
            if (editing) {
              // cancel edits, restore form from profile
              setForm({
                name: profile.name || '',
                email: profile.email || '',
                role: profile.role || '',
                bio: profile.bio || '',
                avatar: profile.avatar || '',
                nickname: profile.nickname || '',
                gender: profile.gender || '',
                country: profile.country || '',
                language: profile.language || '',
                timezone: profile.timezone || ''
              });
            }
            setEditing(!editing);
          }}
          style={{
            position:'absolute',
            right:20,
            top:20,
            padding:'6px 12px',
            background:'#fff',
            color:'#3b82f6',
            border:'none',
            borderRadius:6,
            cursor:'pointer'
          }}
        >
          {editing ? 'Cancel' : 'Edit'}
        </button>
      </div>
      <div style={{ display:'flex', gap:24, alignItems:'center', marginBottom: 16 }}>
        <div style={{ flex: 1, display: 'grid', gap: 10 }}>
          <div>
            <input
              className="login-input-new"
              placeholder="Full Name"
              value={form.name}
              disabled={!editing}
              onChange={e => setForm({ ...form, name: e.target.value })}
              onBlur={() => validateField('name', form.name)}
              style={{borderColor: fieldErrors.name && editing ? '#ff6b6b' : 'rgba(255,255,255,0.2)'}}
            />
            {fieldErrors.name && editing && <div style={{fontSize:11,color:'#ff6b6b',marginTop:4}}>{fieldErrors.name}</div>}
          </div>
          <input
            className="login-input-new"
            placeholder="Nick Name"
            value={form.nickname}
            disabled={!editing}
            onChange={e => setForm({ ...form, nickname: e.target.value })}
          />
          <div>
            <input
              className="login-input-new"
              placeholder="Email"
              value={form.email}
              disabled={!editing}
              onChange={e => setForm({ ...form, email: e.target.value })}
              onBlur={() => validateField('email', form.email)}
              style={{borderColor: fieldErrors.email && editing ? '#ff6b6b' : 'rgba(255,255,255,0.2)'}}
            />
            {fieldErrors.email && editing && <div style={{fontSize:11,color:'#ff6b6b',marginTop:4}}>{fieldErrors.email}</div>}
          </div>
          <input
            className="login-input-new"
            placeholder="Avatar URL"
            value={form.avatar}
            disabled={!editing}
            onChange={e => setForm({ ...form, avatar: e.target.value })}
          />
        </div>
      </div>
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16, marginBottom:16 }}>
        <select
          className="login-input-new"
          value={form.gender}
          disabled={!editing}
          onChange={e => setForm({ ...form, gender: e.target.value })}
        >
          <option value="">Select gender</option>
          <option value="Male">Male</option>
          <option value="Female">Female</option>
          <option value="Other">Other</option>
        </select>
        <input
          className="login-input-new"
          placeholder="Country"
          value={form.country}
          disabled={!editing}
          onChange={e => setForm({ ...form, country: e.target.value })}
        />
      </div>
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16, marginBottom:16 }}>
        <select
          className="login-input-new"
          value={form.language}
          disabled={!editing}
          onChange={e => setForm({ ...form, language: e.target.value })}
        >
          <option value="">Select language</option>
          <option value="English">English</option>
          <option value="Spanish">Spanish</option>
          <option value="French">French</option>
          <option value="Other">Other</option>
        </select>
        <select
          className="login-input-new"
          value={form.timezone}
          disabled={!editing}
          onChange={e => setForm({ ...form, timezone: e.target.value })}
        >
          <option value="">Select time zone</option>
          <option value="America/New_York">America/New_York</option>
          <option value="Europe/London">Europe/London</option>
          <option value="Asia/Kolkata">Asia/Kolkata</option>
          <option value="Other">Other</option>
        </select>
      </div>
      <div style={{ marginBottom: 16 }}>
        <textarea
          className="login-input-new"
          placeholder="Bio (tell others a little about yourself)"
          rows={3}
          value={form.bio}
          disabled={!editing}
          onChange={e => setForm({ ...form, bio: e.target.value })}
        ></textarea>
      </div>
      {(user.role === 'manager' || user.role === 'admin') && (
        <div style={{ marginBottom: 16 }}>
          <select
            className="login-input-new"
            value={form.role}
            onChange={e => setForm({ ...form, role: e.target.value })}
          >
            <option value="assignee">Assignee</option>
            <option value="manager">Manager</option>
            <option value="admin">Admin</option>
          </select>
        </div>
      )}
      {editing && (
        <button
          className="cta cta-primary"
          disabled={saving}
          onClick={handleSave}
          style={{ width: compact ? '100%' : 'auto' }}
        >
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      )}
    </div>
  );
}
