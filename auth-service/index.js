// auth-service/index.js
require('dotenv').config(); 
const express = require('express');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');
const jwt = require('jsonwebtoken');

const app = express();
app.use(cors());
app.use(express.json());

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

// Registro
app.post('/signup', async (req, res) => {
  const { email, password } = req.body;
  // Desestructuramos data y error
  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) return res.status(400).json({ error: error.message });
  // data.user es el usuario recién creado
  res.json({ user: data.user });
});


// Login
app.post('/login', async (req, res) => {
  const { email, password } = req.body;
  // Desestructuramos data y error
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return res.status(400).json({ error: error.message });

  const { session, user } = data;
  // Generamos nuestro propio JWT
  const token = jwt.sign(
    { sub: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '2h' }
  );
  res.json({ token, user });
});


const port = process.env.PORT_AUTH;
app.listen(port, () => console.log(`Auth Service escuchando en ${port}`));
