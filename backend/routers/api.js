import express from 'express';
import authRote from './authRoute.js';

const api = express.Router();

api.use('/auth', authRote);

export default api;