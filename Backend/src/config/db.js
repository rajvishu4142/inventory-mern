const mongoose = require('mongoose');
const connectDB = async () => {
	const mongoURI = process.env.MONGODB_URI;
	if (!mongoURI) {
		throw new Error('MONGODB_URI is required in Backend/.env.');
	}

	let parsedURI;
	try {
		parsedURI = new URL(mongoURI);
	} catch {
		throw new Error('MONGODB_URI must be a valid MongoDB connection string.');
	}
	if (!['mongodb:', 'mongodb+srv:'].includes(parsedURI.protocol) || !parsedURI.hostname) {
		throw new Error('MONGODB_URI must start with mongodb:// or mongodb+srv:// and include a host.');
	}

	try {
		await mongoose.connect(mongoURI);
		console.log('Database Connected');
	} catch (error) {
		console.error('Database connection failed:', error.message);
		throw error;
	}
};

module.exports = connectDB;