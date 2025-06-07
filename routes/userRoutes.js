const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController.js');
const authMiddleware = require('../middleware/authMiddleware'); // Import the middleware

// Public routes (no authentication needed)
router.post('/', userController.createUser);       // Create a new user (Register)
router.post('/login', userController.loginUser);   // Login a user

// Protected routes (authentication required)
// To protect a route, simply add authMiddleware as the second argument before the controller function.
router.get('/', authMiddleware, userController.getAllUsers);     // Get all users (now protected)
router.get('/:id', authMiddleware, userController.getUserById);  // Get a single user by ID (now protected)
router.put('/:id', authMiddleware, userController.updateUser);   // Update a user by ID (now protected)
router.delete('/:id', authMiddleware, userController.deleteUser); // Delete a user by ID (now protected)

module.exports = router;
