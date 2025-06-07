const express = require('express');
const mongoose = require('mongoose'); // Import Mongoose
const app = express();
const port = process.env.PORT || 3000;
const userRoutes = require('./routes/userRoutes');

// Middleware to parse JSON bodies
app.use(express.json());

app.get('/', (req, res) => {
  res.send('Hello World!');
});

// Use user routes
app.use('/api/users', userRoutes);

// MongoDB Connection
const dbURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/myApiDB'; // Use environment variable or default
mongoose.connect(dbURI)
  .then(() => console.log('MongoDB connected successfully.'))
  .catch(err => console.error('MongoDB connection error:', err));

// Start server only if not in test environment
if (process.env.NODE_ENV !== 'test') {
  app.listen(port, () => {
    console.log(`Server listening on port ${port}`);
  });
}

module.exports = app; // Export the app for testing purposes
