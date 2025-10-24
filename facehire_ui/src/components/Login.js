// src/components/Login.js

import React, { useState } from 'react';
import { toast } from 'react-toastify';
import { auth, googleProvider, firestore } from '../firebase';

const systemFontStack =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Oxygen, Ubuntu, Cantarell, "Open Sans", "Helvetica Neue", sans-serif';

const styles = {
  container: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: '100vh',
    padding: '20px',
    backgroundColor: '#f5f5f7',
    fontFamily: systemFontStack,
  },
  formContainer: {
    width: '100%',
    maxWidth: '400px',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: '40px 32px',
    boxShadow: '0 4px 24px rgba(0,0,0,0.1)',
    textAlign: 'center',
  },
  title: {
    fontSize: '28px',
    fontWeight: 600,
    marginBottom: '32px',
    color: '#1d1d1f',
  },
  label: {
    display: 'block',
    textAlign: 'left',
    marginBottom: '8px',
    fontSize: '14px',
    fontWeight: 500,
    color: '#3c3c4399',
  },
  input: {
    width: '100%',
    padding: '14px 16px',
    marginBottom: '24px',
    borderRadius: 8,
    border: '1px solid #d2d2d7',
    backgroundColor: '#f5f5f7',
    fontSize: 16,
    color: '#1d1d1f',
    outline: 'none',
    boxSizing: 'border-box',
  },
  button: {
    width: '100%',
    padding: '14px 0',
    fontSize: 16,
    fontWeight: 600,
    color: '#fff',
    backgroundColor: '#0070f3',
    border: 'none',
    borderRadius: 8,
    cursor: 'pointer',
    boxShadow: '0 2px 8px rgba(0,118,255,0.3)',
  },
};

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      await auth.signInWithEmailAndPassword(email, password);
      toast.success("Logged in successfully!");
      // Your App.js routing will redirect based on auth state.
    } catch (error) {
      console.error("Login error:", error);
      toast.error(error.message);
    }
  };

  const handleGoogleLogin = async () => {
    try {
      const result = await auth.signInWithPopup(googleProvider);
      const user = result.user;
      // Ensure user profile exists in Firestore
      const usersRef = firestore.collection('users');
      const existing = await usersRef.where('uid', '==', user.uid).limit(1).get();
      if (existing.empty) {
        await usersRef.add({
          uid: user.uid,
          name: user.displayName || user.email,
          email: user.email,
          role: 'user',
          createdAt: new Date(),
        });
      }
      toast.success('Logged in with Google!');
    } catch (error) {
      console.error('Google sign-in error:', error);
      toast.error(error.message);
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.formContainer}>
        <h1 style={styles.title}>Log In</h1>
        <form onSubmit={handleLogin}>
          <label style={styles.label}>Email Address</label>
          <input
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={styles.input}
            required
          />

          <label style={styles.label}>Password</label>
          <input
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={styles.input}
            required
          />

          <button type="submit" style={styles.button}>
            Log In
          </button>
        <div style={{ marginTop: 12 }} />
        <button type="button" style={styles.button} onClick={handleGoogleLogin}>
          Continue with Google
        </button>
        </form>
      </div>
    </div>
  );
}
