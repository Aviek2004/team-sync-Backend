import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import User from "../models/User.js";

dotenv.config();

const seedUsers = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const users = [
      {
        name: "Test Admin",
        email: "admin@team-sync.co.in",
        password: "Admin@123",
        role: "admin",
      },
      {
        name: "Test Employee",
        email: "employee@team-sync.co.in",
        password: "Employee@123",
        role: "employee",
      },
    ];

    for (const user of users) {
      const existingUser = await User.findOne({
        email: user.email,
      });

      if (!existingUser) {
        user.password = await bcrypt.hash(user.password, 10);
        await User.create(user);

        console.log(`${user.role} created successfully`);
      }
    }

    console.log("Testing users seeded successfully");
  } catch (error) {
    console.error(error.message);
  } finally {
    await mongoose.disconnect();
  }
};

seedUsers();
