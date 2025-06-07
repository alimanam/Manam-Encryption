const jwt = require('jsonwebtoken');
// !!! IMPORTANT: Store this in an environment variable in a real application !!!
// This MUST be the same secret used to sign the tokens in userController.js
const JWT_SECRET = 'yourSuperSecretKey123!@#';

const authMiddleware = (req, res, next) => {
  // Get token from header
  const authHeader = req.header('Authorization');

  // Check if not token
  if (!authHeader) {
    return res.status(401).json({ message: 'No token, authorization denied.' });
  }

  // Check if token is in the correct 'Bearer <token>' format
  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return res.status(401).json({ message: 'Token is not in Bearer format.' });
  }
  const token = parts[1];

  try {
    // Verify token
    const decoded = jwt.verify(token, JWT_SECRET);

    // Add user from payload to request object
    req.user = decoded; // The payload typically contains userId, username etc.
                        // For example, req.user.userId will be available
    next(); // Proceed to the next middleware or route handler
  } catch (err) {
    console.error('Token verification error:', err.message);
    if (err.name === 'TokenExpiredError') {
        return res.status(401).json({ message: 'Token is expired.' });
    }
    if (err.name === 'JsonWebTokenError') {
        return res.status(401).json({ message: 'Token is not valid.' });
    }
    // For other errors during verification
    res.status(401).json({ message: 'Token verification failed, authorization denied.' });
  }
};

module.exports = authMiddleware;
