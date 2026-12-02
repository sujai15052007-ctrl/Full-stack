require('dotenv').config();

const express = require('express');

const app = express();
const port = process.env.PORT || 5173;

app.get('/api', (req, res) => {
  res.send('Get api working');
});

app.listen(port, () => {
  console.log(`Server running on ${port}`);
});
