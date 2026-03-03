import express from 'express';
import { createUser, findUserByUsername } from './db.js';
import crypto from 'crypto';

function hash(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

export const authRoutes = (() => {
  const router = express.Router();
  router.post('/register', (req, res) => {
    const { username, password, firstName = '', lastName = '' } = req.body;
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password required' });
    }
    if (findUserByUsername(username)) {
      return res.status(400).json({ error: 'Username already exists' });
    }
    const id = createUser(username, hash(password), firstName || '', lastName || '');
    req.session.userId = id;
    req.session.username = username;
    res.json({ success: true, username });
  });
  router.post('/login', (req, res) => {
    const { username, password } = req.body;
    const user = findUserByUsername(username);
    if (!user || user.password !== hash(password)) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    req.session.userId = user.id;
    req.session.username = user.username;
    res.json({ success: true, username: user.username });
  });
  router.post('/logout', (req, res) => {
    req.session.destroy();
    res.json({ success: true });
  });
  return router;
})();
