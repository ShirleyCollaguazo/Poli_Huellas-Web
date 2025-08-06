// pets-service/index.js
require('dotenv').config(); 
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { body, validationResult } = require('express-validator');
const { createClient } = require('@supabase/supabase-js');
const jwt = require('jsonwebtoken');

const app = express();
app.use(cors());
app.use(helmet());  
app.use(express.json());

// Cliente ADMIN (service role) — 
const supabaseAdmin = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE
);

// Middleware de autenticación (tu JWT de /login)
function checkAuth(req, res, next) {
  const auth = req.headers.authorization?.split(' ')[1];
  if (!auth) return res.status(401).send('No token');
  try {
    req.user = jwt.verify(auth, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).send('Token inválido');
  }
}

// GET: solo mis mascotas
app.get('/pets', checkAuth, async (req, res) => {
  const { data, error } = await supabaseAdmin
    .from('pets')
    .select('*')
    .eq('owner_id', req.user.sub)
    .order('created_at', { ascending: false });

  if (error) return res.status(400).json({ error: error.message });
  res.json({ pets: data });
});

// Validaciones para POST /pets
const petValidators = [
  body('name').trim().isLength({ min: 2, max: 50 }).withMessage('name 2-50 chars'),
  body('species').isIn(['dog', 'cat']).withMessage('species must be dog|cat'),
  body('sex').isIn(['male', 'female']).withMessage('sex must be male|female'),
  body('breed').trim().isLength({ min: 2, max: 60 }).withMessage('breed 2-60 chars'),
  body('age_months').isInt({ min: 0, max: 360 }).withMessage('age_months 0-360'),
  body('story').trim().isLength({ min: 10, max: 1000 }).withMessage('story 10-1000 chars'),
    // URL estricta: debe tener protocolo http/https y ser parseable
  body('photo_url').custom((value) => {
    try {
      const u = new URL(value);
      if (!['http:', 'https:'].includes(u.protocol)) {
        throw new Error('photo_url must use http or https');
      }
      return true;
    } catch {
      throw new Error('photo_url must be a valid URL with protocol');
    }
  }),
  body('status').optional().isIn(['available', 'adopted', 'paused']).withMessage('invalid status')
];

// POST: crear mascota para el dueño autenticado
app.post('/pets', checkAuth, petValidators, async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    // 400 con detalle de errores de validación
    return res.status(400).json({ errors: errors.array() });
  }

  const { name, species, sex, breed, age_months, story, photo_url, status } = req.body;

  const { data, error } = await supabaseAdmin
    .from('pets')
    .insert([{
      owner_id: req.user.sub,
      name, species, sex, breed, age_months, story, photo_url,
      status: status ?? 'available'
    }])
    .select()
    .single();

  if (error) return res.status(400).json({ error: error.message });
  res.json({ pet: data });
});




const port = process.env.PORT_PETS;
app.listen(port, () => console.log(`Pets Service escuchando en ${port}`));
