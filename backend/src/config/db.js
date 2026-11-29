const mongoose = require('mongoose');

mongoose.set('bufferCommands', false);

const connectDB = async () => {
  const connStr = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/bornomala_school_db';
  try {
    const conn = await mongoose.connect(connStr, {
      serverSelectionTimeoutMS: 8000
    });
    console.log(`[MongoDB Connected]: ${conn.connection.host}/${conn.connection.name}`);
    return true;
  } catch (error) {
    console.warn(`[MongoDB Warning]: Could not connect to MongoDB (${error.message}). Running in in-memory fallback mode.`);
    return false;
  }
};

module.exports = connectDB;
