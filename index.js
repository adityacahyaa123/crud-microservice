const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const { Pool } = require('pg');

const app = express();
app.use(cors());
app.use(express.json());

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const JWT_SECRET = process.env.JWT_SECRET || 'wood_warehouse_2026';

function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Access denied' });

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: 'Invalid token' });
    req.user = user;
    next();
  });
}

// CREATE - Add Wood Stock
app.post('/api/woods', authenticateToken, async (req, res) => {
  const { wood_type, wood_grade, dimensions, quantity, unit_price, supplier, storage_location, arrival_date, notes } = req.body;
  if (!wood_type || !wood_grade || !dimensions || quantity == null || unit_price == null || !supplier || !storage_location || !arrival_date) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  try {
    const result = await pool.query(
      `INSERT INTO wood_stocks(wood_type, wood_grade, dimensions, quantity, unit_price, supplier, storage_location, arrival_date, notes, user_id)
       VALUES($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING *`,
      [wood_type, wood_grade, dimensions, quantity, unit_price, supplier, storage_location, arrival_date, notes || null, req.user.userId]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to add wood stock' });
  }
});

// READ all wood stocks
app.get('/api/woods', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM wood_stocks WHERE user_id = $1 ORDER BY arrival_date DESC', [req.user.userId]);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch wood stocks' });
  }
});

// UPDATE wood stock
app.put('/api/woods/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;
  const { wood_type, wood_grade, dimensions, quantity, unit_price, supplier, storage_location, arrival_date, notes } = req.body;
  if (!wood_type || !wood_grade || !dimensions || quantity == null || unit_price == null || !supplier || !storage_location || !arrival_date) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  try {
    const result = await pool.query(
      `UPDATE wood_stocks SET wood_type=$1, wood_grade=$2, dimensions=$3, quantity=$4, unit_price=$5, supplier=$6, storage_location=$7, arrival_date=$8, notes=$9
       WHERE id=$10 AND user_id=$11 RETURNING *`,
      [wood_type, wood_grade, dimensions, quantity, unit_price, supplier, storage_location, arrival_date, notes || null, id, req.user.userId]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Wood stock not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update wood stock' });
  }
});

// DELETE wood stock
app.delete('/api/woods/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query('DELETE FROM wood_stocks WHERE id = $1 AND user_id = $2 RETURNING id', [id, req.user.userId]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Wood stock not found' });
    res.json({ message: 'Wood stock deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete wood stock' });
  }
});

const PORT = process.env.PORT || 3002;
app.listen(PORT, () => console.log(`🏭 Wood service running on port ${PORT}`));