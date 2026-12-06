const User = require('../models/User');
const jwt = require('jsonwebtoken');
const { verifyPassword } = require('../utils/password');

const addUser = async (req, res) => {
    try {
        const { name, username, password, email, phone, role, status } = req.body;
        const existingUser = await User.findOne({ $or: [{ username }, { email }] });
        if (existingUser) {
            return res.status(400).json({ message: 'Username or Email is already registered.' });
        }

        const newUser = new User({
            name,
            username,
            password,
            email,
            phone,
            role: req.isInitialAdmin ? 'admin' : role,
            status: req.isInitialAdmin ? 'active' : status,
            createdBy: req.user?._id,
            ...(req.isInitialAdmin && { bootstrapKey: 'initial-admin' })
        });
        if (req.isInitialAdmin) {
            newUser.createdBy = newUser._id;
        }

        await newUser.save();
        res.status(201).json({
            message: 'User added successfully!',
            user: {
                id: newUser._id,
                name: newUser.name,
                username: newUser.username,
                email: newUser.email,
                role: newUser.role,
                status: newUser.status
            }
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ message: 'Username or Email is already registered, or initial admin setup is complete.' });
        }
        console.error('User creation failed:', error);
        return res.status(500).json({ message: 'Server error.' });
    }
};

const loginUser = async (req, res) => {
    try {
        const { username, password } = req.body;

        if (typeof username !== 'string' || !username.trim() || typeof password !== 'string' || !password) {
            return res.status(400).json({ message: 'Username and password are required.' });
        }

        const user = await User.findOne({ username: username.trim() }).select('+password');
        if (!user) {
            return res.status(400).json({ message: 'Invalid username or password.' });
        }

        if (user.status === 'inactive') {
            return res.status(403).json({ message: 'Your account is inactive. Please contact admin.' });
        }

        if (!await verifyPassword(password, user.password)) {
            return res.status(400).json({ message: 'Invalid username or password.' });
        }

        if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
            throw new Error('JWT_SECRET must be set to a random value of at least 32 characters.');
        }
        const token = jwt.sign(
            { sub: user._id.toString() },
            process.env.JWT_SECRET,
            { algorithm: 'HS256', expiresIn: '8h' }
        );

        res.status(200).json({
            message: 'Login successful!',
            token,
            user: {
                id: user._id,
                name: user.name,
                username: user.username,
                email: user.email,
                role: user.role,
                status: user.status
            }
        });
    } catch (error) {
        console.error('Login failed:', error);
        res.status(500).json({ message: 'Server error.' });
    }
};

const getUsers = async (req, res) => {
    try {
        const users = await User.find().select('-password');
        res.status(200).json(users);
    } catch (error) {
        console.error('User lookup failed:', error);
        res.status(500).json({ message: 'Server error.' });
    }
};

module.exports = { addUser, loginUser, getUsers };