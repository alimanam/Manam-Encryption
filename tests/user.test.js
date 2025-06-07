const request = require('supertest');
const app = require('../app'); // Our Express app
const mongoose = require('mongoose');
const User = require('../models/userModel');

// Test database connection string (can be the same as dev if careful, or a dedicated test DB)
// For this example, we'll use the same DB and clear it.
// Ensure your MONGO_URI is set in your environment or app.js for this to work.
// If not, mongoose.connect in app.js might fail or use a default.

let token; // To store the JWT token for authenticated requests
let testUserId; // To store the ID of the user created for testing

describe('User API Endpoints', () => {
  // Connect to the database before running any tests
  beforeAll(async () => {
    // It's assumed that app.js already handles mongoose.connect()
    // If not, or if you need a separate test DB connection, you'd put it here.
    // For now, we rely on app.js having connected.
    // A short delay to ensure connection is established before clearing.
    await new Promise(resolve => setTimeout(resolve, 1000));
  });

  // Clear the User collection and get a token before each test
  beforeEach(async () => {
    await User.deleteMany({});
    // Create a new user for testing protected routes
    const testUser = {
      username: 'authTestUser',
      email: 'auth@example.com',
      password: 'password123',
      nickname: 'Authy',
      referralCode: 'AUTHREF001' // Added referral code
    };
    // Register the user
    const registerResponse = await request(app).post('/api/users').send(testUser);
    testUserId = registerResponse.body._id; // Save the user ID for later tests

    // Login to get a token
    const loginResponse = await request(app)
      .post('/api/users/login')
      .send({ email: testUser.email, password: testUser.password });
    token = loginResponse.body.token; // Save the token
  });

  // Disconnect from the database after all tests are done
  afterAll(async () => {
    await mongoose.connection.close();
  });

  // Test for POST /api/users (Create User)
  it('should create a new user', async () => {
    const newUser = {
      username: 'testuser',
      email: 'test@example.com',
      password: 'password123',
      nickname: 'Testy',
      referralCode: 'TESTREF002' // Added referral code
    };
    const response = await request(app)
      .post('/api/users')
      .send(newUser);
    expect(response.statusCode).toBe(201);
    expect(response.body.username).toBe(newUser.username);
    expect(response.body.email).toBe(newUser.email);
    expect(response.body.nickname).toBe(newUser.nickname);
    expect(response.body).toHaveProperty('_id');
    expect(response.body).toHaveProperty('password'); // Password should exist (hashed)
    expect(typeof response.body.password).toBe('string'); // Should be a string
    expect(response.body.password).not.toBe(newUser.password); // Should not be the plain password
  });

  // Test for GET /api/users (Get All Users)
  it('should get all users', async () => {
    // Create some other users to ensure we're listing multiple, not just the logged-in one.
    // Note: these users are created directly, so their passwords are not hashed by the model's pre-save hook.
    // This is fine for just listing them if we don't try to log in as them.
    // However, for consistency and if we needed to interact with them as if they were real users,
    // it would be better to create them via the API, or ensure their passwords are also hashed.
    // For now, we'll keep it simple as the focus is on testing the GET /api/users auth.
    // The logged-in user 'authTestUser' will also be in the list.
    await new User({ username: 'user1', email: 'user1@example.com', password: 'password1_hashed', referralCode: 'REF001' }).save();
    await new User({ username: 'user2', email: 'user2@example.com', password: 'password2_hashed', referralCode: 'REF002' }).save();

    const response = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${token}`); // Set the Authorization header
    expect(response.statusCode).toBe(200);
    // We expect 3 users: authTestUser, user1, user2
    expect(response.body.length).toBe(3);
    // Check if one of them is the authTestUser (order might vary)
    expect(response.body.some(u => u.username === 'authTestUser')).toBe(true);
  });

  // Test for GET /api/users/:id (Get User By ID) - Protected
  it('should get a single user by ID when authenticated', async () => {
    // testUserId is the ID of 'authTestUser' created in beforeEach
    const response = await request(app)
      .get(`/api/users/${testUserId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(response.statusCode).toBe(200);
    expect(response.body.username).toBe('authTestUser');
    expect(response.body._id.toString()).toBe(testUserId.toString());
  });

  it('should return 404 for a non-existent user ID when getting (authenticated)', async () => {
    const nonExistentId = new mongoose.Types.ObjectId();
    const response = await request(app)
      .get(`/api/users/${nonExistentId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(response.statusCode).toBe(404);
  });

  // Test for PUT /api/users/:id (Update User) - Protected
  it('should update the authenticated user by ID', async () => {
    const updates = { nickname: 'AuthUpdatedNick', email: 'authupdated@example.com' };
    // Using testUserId of the logged-in user for this update test
    const response = await request(app)
      .put(`/api/users/${testUserId}`)
      .set('Authorization', `Bearer ${token}`)
      .send(updates);
    expect(response.statusCode).toBe(200);
    expect(response.body.nickname).toBe(updates.nickname);
    expect(response.body.email).toBe(updates.email);
    // Username should be the original 'authTestUser' as we are not updating it here
    expect(response.body.username).toBe('authTestUser');
  });

  it('should return 404 when trying to update a non-existent user ID (authenticated)', async () => {
    const nonExistentId = new mongoose.Types.ObjectId();
    const updates = { nickname: 'NoOne' };
    const response = await request(app)
      .put(`/api/users/${nonExistentId}`)
      .set('Authorization', `Bearer ${token}`)
      .send(updates);
    expect(response.statusCode).toBe(404);
  });

  // Test for DELETE /api/users/:id (Delete User) - Protected
  it('should delete the authenticated user by ID', async () => {
    // Using testUserId of the logged-in user for this delete test
    const response = await request(app)
      .delete(`/api/users/${testUserId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(response.statusCode).toBe(200);
    expect(response.body.message).toBe('User deleted successfully');

    // Verify user is actually deleted
    const findResponse = await request(app)
      .get(`/api/users/${testUserId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(findResponse.statusCode).toBe(404);
  });

  it('should return 404 when trying to delete a non-existent user ID (authenticated)', async () => {
    const nonExistentId = new mongoose.Types.ObjectId();
    const response = await request(app)
      .delete(`/api/users/${nonExistentId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(response.statusCode).toBe(404);
  });

  // --- Authorization Tests ---
  it('should deny access to GET /api/users without a token', async () => {
    const response = await request(app).get('/api/users');
    expect(response.statusCode).toBe(401);
    expect(response.body.message).toBe('No token, authorization denied.');
  });

  it('should deny access to GET /api/users with an invalid token', async () => {
    const response = await request(app)
      .get('/api/users')
      .set('Authorization', 'Bearer aninvalidtoken123');
    expect(response.statusCode).toBe(401);
    // The exact message depends on the JWT library's error for malformed tokens
    expect(response.body.message).toMatch(/Token is not valid|jwt malformed/i);
  });

  // Add more tests for other protected endpoints (GET /:id, PUT /:id, DELETE /:id) without token
  it('should deny access to GET /api/users/:id without a token', async () => {
    const response = await request(app).get(`/api/users/${testUserId}`); // Use a valid ID
    expect(response.statusCode).toBe(401);
  });

  it('should deny access to PUT /api/users/:id without a token', async () => {
    const updates = { nickname: 'TryingToUpdate' };
    const response = await request(app).put(`/api/users/${testUserId}`).send(updates);
    expect(response.statusCode).toBe(401);
  });

  it('should deny access to DELETE /api/users/:id without a token', async () => {
    const response = await request(app).delete(`/api/users/${testUserId}`);
    expect(response.statusCode).toBe(401);
  });

});
