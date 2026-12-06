require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const mongoose = require('mongoose');
const connectDB = require('../src/config/db');
const User = require('../src/models/User');
const { hashPassword, isPasswordHash } = require('../src/utils/password');

const migratePasswords = async () => {
    await connectDB();
    await User.init();

    let migratedCount = 0;
    const users = User.find().select('+password').cursor();
    for await (const user of users) {
        if (isPasswordHash(user.password)) {
            continue;
        }

        const hashedPassword = await hashPassword(user.password);
        const result = await User.updateOne(
            { _id: user._id, password: user.password },
            { $set: { password: hashedPassword } }
        );
        migratedCount += result.modifiedCount;
    }

    console.log(`Password migration complete. Updated ${migratedCount} user password(s).`);
};

migratePasswords()
    .catch((error) => {
        console.error('Password migration failed:', error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await mongoose.disconnect();
    });
